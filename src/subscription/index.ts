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

export { createAppStoreBilling } from "./app-store";
export { billingProviderForSurface } from "./billing";
export { addCalendarMonths } from "./calendar";
export { entitlementsFor, hasPaidAccess, isTrialActive, requireFeature } from "./entitlements";
export {
  BillingNotConfiguredError,
  CheckoutRequestError,
  FeatureUnavailableError,
  InvalidHouseholdIdError,
  InvalidPurchaseProofError,
  LiveSecretRejectedError,
  SurfaceMismatchError,
  TrialNotStartedError,
} from "./errors";
export type { GatedFeature } from "./errors";
export { createMemorySubscriptionStore } from "./memory-store";
export { createPlayStoreBilling } from "./play-store";
export { createPreviewBilling } from "./preview";
export { assertNoProviderSecrets } from "./secrets";
export { createSubscriptionService } from "./service";
export type { SubscriptionService, SubscriptionSnapshot } from "./service";
export { createStripeBilling } from "./stripe";
export { HOUSEHOLD_MONTHLY_PRODUCT_ID, TRIAL_MONTHS } from "./types";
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
} from "./types";
