import { assertHouseholdId } from "./ids.ts";
import { addCalendarMonths } from "./calendar.ts";
import { entitlementsFor } from "./entitlements.ts";
import { InvalidPurchaseProofError, TrialNotStartedError } from "./errors.ts";
import { HOUSEHOLD_MONTHLY_PRODUCT_ID, TRIAL_MONTHS } from "./types.ts";
import type {
  BillingConfirmation,
  Clock,
  Entitlements,
  HouseholdSubscription,
  PaidPlanStatus,
  SubscriptionStore,
} from "./types.ts";

const PLAN_STATUSES: readonly PaidPlanStatus[] = ["active", "canceled", "past_due"];

export interface SubscriptionSnapshot {
  householdId: string;
  record: HouseholdSubscription | null;
  entitlements: Entitlements;
}

export interface SubscriptionService {
  beginTrial(householdId: string): Promise<HouseholdSubscription>;
  getSnapshot(householdId: string): Promise<SubscriptionSnapshot>;
  applyConfirmation(householdId: string, confirmation: BillingConfirmation): Promise<HouseholdSubscription>;
}

export function createSubscriptionService(deps: {
  store: SubscriptionStore;
  clock?: Clock;
}): SubscriptionService {
  const clock = deps.clock ?? (() => new Date());

  return {
    async beginTrial(householdId) {
      assertHouseholdId(householdId);
      const existing = await deps.store.get(householdId);
      if (existing) return existing;
      const startedAt = clock();
      const record: HouseholdSubscription = {
        householdId,
        trialStartedAt: startedAt.toISOString(),
        trialEndsAt: addCalendarMonths(startedAt, TRIAL_MONTHS).toISOString(),
        plan: null,
      };
      await deps.store.save(record);
      return deps.store.get(householdId).then((saved) => {
        if (!saved) throw new Error("Trial was not stored.");
        return saved;
      });
    },

    async getSnapshot(householdId) {
      assertHouseholdId(householdId);
      const record = await deps.store.get(householdId);
      return {
        householdId,
        record,
        entitlements: entitlementsFor(record, clock()),
      };
    },

    async applyConfirmation(householdId, confirmation) {
      assertHouseholdId(householdId);
      assertConfirmation(confirmation);
      const existing = await deps.store.get(householdId);
      if (!existing) throw new TrialNotStartedError(householdId);
      const next: HouseholdSubscription = {
        ...existing,
        plan: {
          provider: confirmation.provider,
          productId: confirmation.productId,
          status: confirmation.status,
          currentPeriodStart: confirmation.currentPeriodStart,
          currentPeriodEnd: confirmation.currentPeriodEnd,
          externalId: confirmation.externalId,
        },
      };
      await deps.store.save(next);
      const saved = await deps.store.get(householdId);
      if (!saved) throw new Error("Plan was not stored.");
      return saved;
    },
  };
}

function assertConfirmation(confirmation: BillingConfirmation): void {
  if (
    confirmation.provider !== "app_store" &&
    confirmation.provider !== "play_store" &&
    confirmation.provider !== "stripe"
  ) {
    throw new InvalidPurchaseProofError("provider");
  }
  if (confirmation.productId !== HOUSEHOLD_MONTHLY_PRODUCT_ID) {
    throw new InvalidPurchaseProofError("product");
  }
  if (!confirmation.externalId || confirmation.externalId.length > 200) {
    throw new InvalidPurchaseProofError("external id");
  }
  if (!PLAN_STATUSES.includes(confirmation.status)) {
    throw new InvalidPurchaseProofError("status");
  }
  const start = Date.parse(confirmation.currentPeriodStart);
  const end = Date.parse(confirmation.currentPeriodEnd);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    throw new InvalidPurchaseProofError("period");
  }
}
