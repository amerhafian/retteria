import type { BillingProviderId, ClientSurface, SubscriptionPhase } from "./types.ts";

export type GatedFeature = "reminders" | "recipe" | "photo" | "dictation";

export class InvalidHouseholdIdError extends Error {
  readonly code = "invalid_household_id";

  constructor() {
    super("Household id must be 1–64 letters, digits, hyphens, or underscores.");
    this.name = "InvalidHouseholdIdError";
  }
}

export class TrialNotStartedError extends Error {
  readonly code = "trial_not_started";
  readonly householdId: string;

  constructor(householdId: string) {
    super(`Household ${householdId} has no trial yet.`);
    this.name = "TrialNotStartedError";
    this.householdId = householdId;
  }
}

export class FeatureUnavailableError extends Error {
  readonly code = "feature_unavailable";
  readonly feature: GatedFeature;
  readonly phase: SubscriptionPhase;

  constructor(feature: GatedFeature, phase: SubscriptionPhase) {
    super(`${feature} is available during the household trial and with a monthly plan.`);
    this.name = "FeatureUnavailableError";
    this.feature = feature;
    this.phase = phase;
  }
}

export class BillingNotConfiguredError extends Error {
  readonly code = "billing_not_configured";
  readonly provider: BillingProviderId;

  constructor(provider: BillingProviderId) {
    super(
      `${provider} billing is not configured. This build has no live keys and does not contact the provider.`,
    );
    this.name = "BillingNotConfiguredError";
    this.provider = provider;
  }
}

export class LiveSecretRejectedError extends Error {
  readonly code = "live_secret_rejected";

  constructor() {
    super("Billing configuration contains a store or Stripe key. This module does not accept keys.");
    this.name = "LiveSecretRejectedError";
  }
}

export class InvalidPurchaseProofError extends Error {
  readonly code = "invalid_purchase_proof";
  readonly reason: string;

  constructor(reason: string) {
    super(`Purchase proof is not valid (${reason}).`);
    this.name = "InvalidPurchaseProofError";
    this.reason = reason;
  }
}

export class SurfaceMismatchError extends Error {
  readonly code = "surface_mismatch";

  constructor(provider: BillingProviderId, surface: ClientSurface) {
    super(`${provider} does not bill on ${surface}.`);
    this.name = "SurfaceMismatchError";
  }
}

export class CheckoutRequestError extends Error {
  readonly code = "checkout_request";

  constructor(message: string) {
    super(message);
    this.name = "CheckoutRequestError";
  }
}
