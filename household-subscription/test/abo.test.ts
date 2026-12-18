import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createAboApp, seedDemoHouseholds } from "../src/abo/app.ts";
import { renderAboPage } from "../src/abo/render.ts";
import { buildAboPageModel } from "../src/abo/view.ts";
import { createServer } from "node:http";

const NOW = new Date("2026-06-15T12:00:00.000Z");

describe("abo screen", () => {
  it("shows the trial, the free tier with ads, and the monthly plan", async () => {
    const app = createAboApp({ clock: () => NOW });
    await seedDemoHouseholds(app.store, NOW);

    const probe = await text(app, "/?household=probe");
    assert.match(probe, /data-phase="trial"/);
    assert.match(probe, /data-ads="off"/);
    assert.equal(probe.includes("data-ad-slot"), false);
    assert.match(probe, /data-feature="reminders" data-state="on"/);
    assert.match(probe, /data-feature="photo" data-state="on"/);
    assert.match(probe, /data-feature="dictation" data-state="on"/);
    assert.match(probe, /data-feature="recipe" data-state="on"/);
    assert.match(probe, /data-feature="inventory" data-state="on"/);
    assert.match(probe, /data-configured="false"/);
    assert.match(probe, /Keine Live-Schlüssel/);

    const free = await text(app, "/?household=frei");
    assert.match(free, /data-phase="free"/);
    assert.match(free, /data-ads="on"/);
    assert.match(free, /data-ad-slot="household-free"/);
    assert.match(free, /data-feature="photo" data-state="off"/);
    assert.match(free, /data-feature="reminders" data-state="off"/);
    assert.match(free, /data-feature="inventory" data-state="on"/);

    const paid = await text(app, "/?household=abo");
    assert.match(paid, /data-phase="subscribed"/);
    assert.match(paid, /data-ads="off"/);
    assert.match(paid, /Erinnerungen mit Rezept/);
  });

  it("starts a trial and then activates a preview plan for each provider", async () => {
    const app = createAboApp({ clock: () => NOW });
    const fresh = await text(app, "/?household=neu");
    assert.match(fresh, /data-phase="not_started"/);
    assert.match(fresh, /data-ads="off"/);
    assert.match(fresh, /Probe starten/);
    assert.equal(fresh.includes("data-ad-slot"), false);

    const trialing = await submit(app, "/trial", { household: "neu" });
    assert.match(trialing, /data-phase="trial"/);
    assert.match(trialing, /data-feature="dictation" data-state="on"/);

    for (const provider of ["app_store", "play_store", "stripe"]) {
      const page = await submit(app, "/subscribe", { household: "neu", provider });
      assert.match(page, /data-phase="subscribed"/);
      assert.match(page, /data-ads="off"/);
      assert.match(page, new RegExp(`Vorschau, keine Zahlung`));
      assert.match(page, new RegExp(provider === "app_store" ? "App Store" : provider === "play_store" ? "Play Store" : "Stripe"));
    }
  });

  it("answers a favicon request without a page", async () => {
    const app = createAboApp({ clock: () => NOW });
    const server = createServer((req, res) => {
      void app.handler(req, res);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    try {
      const address = server.address();
      if (!address || typeof address === "string") throw new Error("no port");
      const response = await fetch(`http://127.0.0.1:${address.port}/favicon.ico`);
      assert.equal(response.status, 204);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    }
  });

  it("escapes household text and does not ship a script", () => {
    const html = renderAboPage(
      buildAboPageModel({
        householdId: "kueche",
        record: null,
        now: NOW,
        providers: [
          {
            id: "stripe",
            surface: "web",
            title: "Stripe <script>",
            configured: false,
            message: `Tom & "Jerry"`,
          },
        ],
      }),
    );
    assert.equal(html.includes("<script"), false);
    assert.match(html, /Stripe &lt;script&gt;/);
    assert.match(html, /Tom &amp; &quot;Jerry&quot;/);
  });
});

async function text(
  app: ReturnType<typeof createAboApp>,
  path: string,
): Promise<string> {
  const server = createServer((req, res) => {
    void app.handler(req, res);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("no port");
    const response = await fetch(`http://127.0.0.1:${address.port}${path}`);
    return response.text();
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}

async function submit(
  app: ReturnType<typeof createAboApp>,
  path: string,
  fields: Record<string, string>,
): Promise<string> {
  const server = createServer((req, res) => {
    void app.handler(req, res);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("no port");
    const response = await fetch(`http://127.0.0.1:${address.port}${path}`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(fields),
      redirect: "follow",
    });
    assert.equal(response.status, 200);
    return response.text();
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}
