import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { addCalendarMonths } from "../subscription/calendar.ts";
import {
  createAppStoreBilling,
  createPlayStoreBilling,
  createPreviewBilling,
  createStripeBilling,
  createSubscriptionService,
  HOUSEHOLD_MONTHLY_PRODUCT_ID,
} from "../subscription/index.ts";
import type { BillingProviderId, Clock, SubscriptionStore } from "../subscription/types.ts";
import { createMemorySubscriptionStore } from "../subscription/memory-store.ts";
import type { SubscriptionService } from "../subscription/service.ts";
import { renderAboPage } from "./render.ts";
import { buildAboPageModel, type ProviderCard } from "./view.ts";
import type { HouseholdSubscription } from "../subscription/types.ts";

const PROVIDERS = new Set<BillingProviderId>(["app_store", "play_store", "stripe"]);

export interface AboApp {
  service: SubscriptionService;
  store: SubscriptionStore;
  clock: Clock;
  handler(req: IncomingMessage, res: ServerResponse): Promise<void>;
  listen(port: number, host?: string): ReturnType<typeof createServer>;
}

export function createAboApp(options?: { clock?: Clock; store?: SubscriptionStore }): AboApp {
  const store = options?.store ?? createMemorySubscriptionStore();
  const clock = options?.clock ?? (() => new Date());
  const service = createSubscriptionService({ store, clock });

  async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    try {
      if (req.method === "GET" && url.pathname === "/favicon.ico") {
        res.writeHead(204, { "cache-control": "no-store" });
        res.end();
        return;
      }
      if (req.method === "GET" && url.pathname === "/") {
        const householdId = url.searchParams.get("household") ?? "probe";
        sendHtml(res, 200, await renderHousehold(service, clock, householdId));
        return;
      }
      if (req.method === "POST" && (url.pathname === "/trial" || url.pathname === "/subscribe")) {
        const form = new URLSearchParams(await readBody(req));
        const householdId = form.get("household") ?? "";
        if (url.pathname === "/trial") {
          await service.beginTrial(householdId);
        } else {
          const provider = form.get("provider");
          if (!provider || !PROVIDERS.has(provider as BillingProviderId)) {
            sendText(res, 400, "Unbekannter Anbieter.");
            return;
          }
          const billing = createPreviewBilling(provider as BillingProviderId, clock);
          const confirmation = await billing.acknowledge({
            provider: provider as BillingProviderId,
            payload: {},
          });
          await service.applyConfirmation(householdId, confirmation);
        }
        redirect(res, `/?household=${encodeURIComponent(householdId)}`);
        return;
      }
      sendText(res, 404, "Nicht gefunden.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Fehler.";
      const status = message.includes("Household id") ? 400 : message.includes("no trial") ? 409 : 500;
      sendText(res, status, message);
    }
  }

  return {
    service,
    store,
    clock,
    handler,
    listen(port, host = "127.0.0.1") {
      const server = createServer((req, res) => {
        void handler(req, res).catch((error: unknown) => {
          const message = error instanceof Error ? error.message : "Fehler.";
          if (!res.headersSent) sendText(res, 500, message);
          else res.end();
        });
      });
      server.listen(port, host);
      return server;
    },
  };
}

export async function seedDemoHouseholds(store: SubscriptionStore, now: Date): Promise<void> {
  const probeStart = now;
  const freiStart = addCalendarMonths(now, -2);
  await store.save(trialRecord("probe", probeStart));
  await store.save(trialRecord("frei", freiStart));
  await store.save({
    ...trialRecord("abo", freiStart),
    plan: {
      provider: "stripe",
      productId: HOUSEHOLD_MONTHLY_PRODUCT_ID,
      status: "active",
      currentPeriodStart: now.toISOString(),
      currentPeriodEnd: addCalendarMonths(now, 1).toISOString(),
      externalId: "seed-abo",
    },
  });
}

function trialRecord(householdId: string, startedAt: Date): HouseholdSubscription {
  return {
    householdId,
    trialStartedAt: startedAt.toISOString(),
    trialEndsAt: addCalendarMonths(startedAt, 1).toISOString(),
    plan: null,
  };
}

async function renderHousehold(service: SubscriptionService, clock: Clock, householdId: string): Promise<string> {
  const snapshot = await service.getSnapshot(householdId);
  const providers: ProviderCard[] = [
    card(createAppStoreBilling(), "App Store · iOS", "ios"),
    card(createPlayStoreBilling(), "Play Store · Android", "android"),
    card(createStripeBilling(), "Stripe · Browser", "web"),
  ];
  for (const provider of providers) {
    const session = await providerSession(provider.id, householdId);
    provider.configured = session.configured;
    provider.message = session.configured
      ? session.message
      : "Nicht konfiguriert. Keine Live-Schlüssel, kein Aufruf an den Anbieter.";
  }
  return renderAboPage(
    buildAboPageModel({
      householdId,
      record: snapshot.record,
      now: clock(),
      providers,
    }),
  );
}

function card(
  billing: { id: BillingProviderId; configured: boolean },
  title: string,
  surface: ProviderCard["surface"],
): ProviderCard {
  return {
    id: billing.id,
    surface,
    title,
    configured: billing.configured,
    message: "",
  };
}

function providerSession(id: BillingProviderId, householdId: string) {
  const surface = id === "app_store" ? "ios" : id === "play_store" ? "android" : "web";
  const billing =
    id === "app_store"
      ? createAppStoreBilling()
      : id === "play_store"
        ? createPlayStoreBilling()
        : createStripeBilling();
  return billing.prepareCheckout({ householdId, surface });
}

function sendHtml(res: ServerResponse, status: number, body: string): void {
  res.writeHead(status, {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-store",
    "content-security-policy":
      "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  });
  res.end(body);
}

function sendText(res: ServerResponse, status: number, body: string): void {
  res.writeHead(status, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
  res.end(body);
}

function redirect(res: ServerResponse, location: string): void {
  res.writeHead(303, { location, "cache-control": "no-store" });
  res.end();
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > 8_192) {
        reject(new Error("Body too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}
