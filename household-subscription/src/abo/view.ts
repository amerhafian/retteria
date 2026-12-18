import { entitlementsFor } from "../subscription/entitlements.ts";
import type {
  BillingProviderId,
  ClientSurface,
  HouseholdSubscription,
  SubscriptionPhase,
} from "../subscription/types.ts";

export interface ProviderCard {
  id: BillingProviderId;
  surface: ClientSurface;
  title: string;
  configured: boolean;
  message: string;
}

export interface FeatureRow {
  id: string;
  label: string;
  on: boolean;
  note: string;
}

export interface AboPageModel {
  householdId: string;
  phase: SubscriptionPhase;
  headline: string;
  summary: string;
  trialLine: string | null;
  planLine: string | null;
  features: FeatureRow[];
  ads: boolean;
  providers: ProviderCard[];
  showStartTrial: boolean;
  canPreviewPlan: boolean;
  households: Array<{ id: string; label: string; current: boolean }>;
}

export const DEMO_HOUSEHOLDS = [
  { id: "probe", label: "Probe" },
  { id: "frei", label: "Ohne Abo" },
  { id: "abo", label: "Monatlich" },
] as const;

const DISPLAY_ZONE = "Europe/Berlin";

const PROVIDER_LABEL: Record<BillingProviderId, string> = {
  app_store: "App Store",
  play_store: "Play Store",
  stripe: "Stripe",
};

export function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const formatted = new Intl.DateTimeFormat("de-DE", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: DISPLAY_ZONE,
  }).format(date);
  return `${formatted} (Berlin)`;
}

export function buildAboPageModel(input: {
  householdId: string;
  record: HouseholdSubscription | null;
  now: Date;
  providers: ProviderCard[];
}): AboPageModel {
  const entitlements = entitlementsFor(input.record, input.now);
  const phase = entitlements.phase;
  return {
    householdId: input.householdId,
    phase,
    headline: headlineFor(phase),
    summary: summaryFor(phase),
    trialLine: input.record
      ? `Probe: ${formatWhen(input.record.trialStartedAt)} bis ${formatWhen(input.record.trialEndsAt)}.`
      : null,
    planLine: planLine(input.record),
    features: featureRows(entitlements),
    ads: entitlements.ads,
    providers: input.providers,
    showStartTrial: phase === "not_started",
    canPreviewPlan: input.record !== null,
    households: DEMO_HOUSEHOLDS.map((household) => ({
      ...household,
      current: household.id === input.householdId,
    })),
  };
}

function headlineFor(phase: SubscriptionPhase): string {
  switch (phase) {
    case "not_started":
      return "Probe starten";
    case "trial":
      return "Probe läuft";
    case "subscribed":
      return "Monatliches Abo";
    case "free":
      return "Ohne Abo";
  }
}

function summaryFor(phase: SubscriptionPhase): string {
  switch (phase) {
    case "not_started":
      return "Ein Monat Probe mit allen Funktionen. Danach bleibt der Bestand, ohne Erinnerungen und ohne AI.";
    case "trial":
      return "Alle Funktionen bis zum Ende der Probe. Keine Werbung.";
    case "subscribed":
      return "Erinnerungen mit Rezept, Foto und Diktat. Keine Werbung. Monatlich pro Haushalt.";
    case "free":
      return "Bestand bleibt nutzbar. Keine Erinnerungen, kein Foto, kein Diktat, keine Rezepte. Werbung ist an.";
  }
}

function planLine(record: HouseholdSubscription | null): string | null {
  if (!record?.plan) return null;
  const plan = record.plan;
  const preview = plan.externalId.startsWith("preview-") ? " Vorschau, keine Zahlung." : "";
  return `${PROVIDER_LABEL[plan.provider]} bis ${formatWhen(plan.currentPeriodEnd)}. Status: ${plan.status}.${preview}`;
}

function featureRows(entitlements: ReturnType<typeof entitlementsFor>): FeatureRow[] {
  return [
    {
      id: "inventory",
      label: "Bestand",
      on: entitlements.inventory,
      note: "Bleibt im Haushalt und ist ohne Abo nur manuell nutzbar.",
    },
    {
      id: "reminders",
      label: "Erinnerungen",
      on: entitlements.reminders,
      note: entitlements.reminders ? "Vor dem Ablauf." : "Keine Erinnerungen.",
    },
    {
      id: "recipe",
      label: "Rezeptidee",
      on: entitlements.recipe,
      note: entitlements.recipe ? "In der Erinnerung, aus dem, was da ist." : "Keine Rezepte.",
    },
    {
      id: "photo",
      label: "Foto",
      on: entitlements.photo,
      note: entitlements.photo ? "AI liest Produkt oder MHD." : "Kein Foto.",
    },
    {
      id: "dictation",
      label: "Diktat",
      on: entitlements.dictation,
      note: entitlements.dictation ? "AI schreibt den Einkauf in den Bestand." : "Kein Diktat.",
    },
    {
      id: "ads",
      label: "Werbung",
      on: entitlements.ads,
      note: entitlements.ads ? "Sichtbar ohne Abo nach der Probe." : "Keine Werbung.",
    },
  ];
}
