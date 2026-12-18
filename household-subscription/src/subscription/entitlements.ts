import type { GatedFeature } from "./errors.ts";
import { FeatureUnavailableError } from "./errors.ts";
import { HOUSEHOLD_MONTHLY_PRODUCT_ID } from "./types.ts";
import type { Entitlements, HouseholdSubscription, PaidPlan } from "./types.ts";

function parseInstant(value: string): number {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? Number.NaN : parsed;
}

export function hasPaidAccess(plan: PaidPlan | null, now: Date): boolean {
  if (!plan) return false;
  if (plan.productId !== HOUSEHOLD_MONTHLY_PRODUCT_ID) return false;
  if (plan.status !== "active" && plan.status !== "canceled") return false;
  const start = parseInstant(plan.currentPeriodStart);
  const end = parseInstant(plan.currentPeriodEnd);
  if (Number.isNaN(start) || Number.isNaN(end)) return false;
  const time = now.getTime();
  return time >= start && time < end;
}

export function isTrialActive(record: HouseholdSubscription, now: Date): boolean {
  const start = parseInstant(record.trialStartedAt);
  const end = parseInstant(record.trialEndsAt);
  if (Number.isNaN(start) || Number.isNaN(end)) return false;
  const time = now.getTime();
  return time >= start && time < end;
}

/**
 * Trial and a paid month include reminders, a recipe idea, photo, and dictation, with ads off.
 * After the trial, without a paid month, inventory stays and ads are on.
 * Before the trial starts, inventory stays, paid features stay off, and ads stay off.
 * Reminder delivery (owner and member, not reader) is decided by roles, not here.
 */
export function entitlementsFor(record: HouseholdSubscription | null, now: Date): Entitlements {
  if (!record) {
    return {
      phase: "not_started",
      inventory: true,
      reminders: false,
      recipe: false,
      photo: false,
      dictation: false,
      ads: false,
    };
  }

  const paid = hasPaidAccess(record.plan, now);
  const trial = isTrialActive(record, now);
  const phase = paid ? "subscribed" : trial ? "trial" : "free";
  const full = phase === "subscribed" || phase === "trial";
  return {
    phase,
    inventory: true,
    reminders: full,
    recipe: full,
    photo: full,
    dictation: full,
    ads: phase === "free",
  };
}

export function requireFeature(entitlements: Entitlements, feature: GatedFeature): void {
  if (!entitlements[feature]) {
    throw new FeatureUnavailableError(feature, entitlements.phase);
  }
}
