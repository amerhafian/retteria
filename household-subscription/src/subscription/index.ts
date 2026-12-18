/**
 * Household subscription for Retteria.
 *
 * One calendar month of trial unlocks every paid feature. After that, with no
 * paid month, inventory stays usable, reminders and AI stay off, and ads are on.
 * A monthly plan per household turns reminders (with a recipe idea), photo, and
 * dictation on, and turns ads off.
 *
 * App Store, Play Store, and Stripe are ports. This package ships no live keys
 * and does not call those providers unless the app injects a verifier or gateway.
 * Who receives a reminder is a roles decision; this module only says whether the
 * household may send one.
 */

export { createAppStoreBilling } from "./app-store.ts";
export { billingProviderForSurface } from "./billing.ts";
export { addCalendarMonths } from "./calendar.ts";
export { entitlementsFor, hasPaidAccess, isTrialActive, requireFeature } from "./entitlements.ts";
export {
  BillingNotConfiguredError,
  CheckoutRequestError,
  FeatureUnavailableError,
  InvalidHouseholdIdError,
  InvalidPurchaseProofError,
  LiveSecretRejectedError,
  SurfaceMismatchError,
  TrialNotStartedError,
} from "./errors.ts";
export type { GatedFeature } from "./errors.ts";
export { createMemorySubscriptionStore } from "./memory-store.ts";
export { createPlayStoreBilling } from "./play-store.ts";
export { createPreviewBilling } from "./preview.ts";
export { assertNoProviderSecrets } from "./secrets.ts";
export { createSubscriptionService } from "./service.ts";
export type { SubscriptionService, SubscriptionSnapshot } from "./service.ts";
export { createStripeBilling } from "./stripe.ts";
export { HOUSEHOLD_MONTHLY_PRODUCT_ID, TRIAL_MONTHS } from "./types.ts";
export type {
  AppStoreTransactionVerifier,
  AppStoreVerifiedTransaction,
  BillingConfirmation,
  BillingProviderId,
  CheckoutRequest,
  CheckoutSession,
  ClientSurface,
  Clock,
  Entitlements,
  HouseholdBilling,
  HouseholdSubscription,
  PaidPlan,
  PaidPlanStatus,
  PlayPurchaseVerifier,
  PlayVerifiedPurchase,
  PurchaseProof,
  StripeCheckoutResult,
  StripeCompletedCheckout,
  StripeGateway,
  SubscriptionPhase,
  SubscriptionStore,
} from "./types.ts";
