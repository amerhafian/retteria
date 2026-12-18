import { addCalendarMonths } from './calendar';
import { createPreviewBilling } from './preview';
import type { HouseholdSubscription } from './types';

/** One calendar month of trial from `now`, with no paid plan. */
export function trialSubscription(householdId: string, now: Date): HouseholdSubscription {
  return {
    householdId,
    trialStartedAt: now.toISOString(),
    trialEndsAt: addCalendarMonths(now, 1).toISOString(),
    plan: null,
  };
}

/** Trial already over, no paid month. Inventory stays, ads come on. */
export function freeSubscription(householdId: string, now: Date): HouseholdSubscription {
  const started = addCalendarMonths(now, -2);
  return {
    householdId,
    trialStartedAt: started.toISOString(),
    trialEndsAt: addCalendarMonths(started, 1).toISOString(),
    plan: null,
  };
}

/**
 * Local monthly plan. `createPreviewBilling` does not call Stripe, the App Store, or Play.
 */
export async function previewPaidSubscription(householdId: string, now: Date): Promise<HouseholdSubscription> {
  const billing = createPreviewBilling('stripe', () => now);
  const confirmation = await billing.acknowledge({ provider: 'stripe', payload: { preview: true } });
  return {
    ...freeSubscription(householdId, now),
    plan: {
      provider: confirmation.provider,
      productId: confirmation.productId,
      status: confirmation.status,
      currentPeriodStart: confirmation.currentPeriodStart,
      currentPeriodEnd: confirmation.currentPeriodEnd,
      externalId: confirmation.externalId,
    },
  };
}
