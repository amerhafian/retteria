export const HOUSEHOLD_MONTHLY_PRODUCT_ID = "retteria.household.monthly";

export const TRIAL_MONTHS = 1;

export type BillingProviderId = "app_store" | "play_store" | "stripe";

export type ClientSurface = "ios" | "android" | "web";

/** not_started: trial clock has not begun. free: trial over, no paid month. */
export type SubscriptionPhase = "not_started" | "trial" | "subscribed" | "free";

export type PaidPlanStatus = "active" | "canceled" | "past_due";

export interface PaidPlan {
  provider: BillingProviderId;
  productId: string;
  status: PaidPlanStatus;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  /** Store transaction id or Stripe subscription id. Not a secret. */
  externalId: string;
}

export interface HouseholdSubscription {
  householdId: string;
  trialStartedAt: string;
  trialEndsAt: string;
  plan: PaidPlan | null;
}

export interface Entitlements {
  phase: SubscriptionPhase;
  /** Manual inventory stays available in every phase, including before the trial. */
  inventory: true;
  reminders: boolean;
  /** Recipe idea on a reminder. Same household gate as reminders. */
  recipe: boolean;
  photo: boolean;
  dictation: boolean;
  /** On only after the trial, when the household has no paid month. */
  ads: boolean;
}

export interface CheckoutRequest {
  householdId: string;
  surface: ClientSurface;
  successUrl?: string;
  cancelUrl?: string;
}

export interface CheckoutSession {
  provider: BillingProviderId;
  surface: ClientSurface;
  householdId: string;
  productId: typeof HOUSEHOLD_MONTHLY_PRODUCT_ID;
  redirectUrl: string | null;
  configured: boolean;
  message: string;
}

export interface PurchaseProof {
  provider: BillingProviderId;
  payload: unknown;
}

export interface BillingConfirmation {
  provider: BillingProviderId;
  productId: typeof HOUSEHOLD_MONTHLY_PRODUCT_ID;
  externalId: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  status: PaidPlanStatus;
}

export interface HouseholdBilling {
  readonly id: BillingProviderId;
  readonly surface: ClientSurface;
  readonly configured: boolean;
  prepareCheckout(request: CheckoutRequest): Promise<CheckoutSession>;
  acknowledge(proof: PurchaseProof): Promise<BillingConfirmation>;
}

export interface SubscriptionStore {
  get(householdId: string): Promise<HouseholdSubscription | null>;
  save(record: HouseholdSubscription): Promise<void>;
}

export type Clock = () => Date;

export interface AppStoreVerifiedTransaction {
  productId: string;
  transactionId: string;
  purchaseDate: string;
  expiresAt: string;
}

export interface AppStoreTransactionVerifier {
  verify(signedTransactionInfo: string): Promise<AppStoreVerifiedTransaction>;
}

export interface PlayVerifiedPurchase {
  productId: string;
  orderId: string;
  startTime: string;
  expiryTime: string;
}

export interface PlayPurchaseVerifier {
  verify(input: { purchaseToken: string; productId: string }): Promise<PlayVerifiedPurchase>;
}

export interface StripeCheckoutResult {
  sessionId: string;
  url: string;
}

export interface StripeCompletedCheckout {
  subscriptionId: string;
  priceId: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  status: PaidPlanStatus;
}

export interface StripeGateway {
  createCheckoutSession(input: {
    householdId: string;
    priceId: string;
    successUrl: string;
    cancelUrl: string;
  }): Promise<StripeCheckoutResult>;
  completeCheckout(input: { sessionId: string }): Promise<StripeCompletedCheckout>;
}
