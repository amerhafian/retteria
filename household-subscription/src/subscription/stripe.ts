import {
  assertCheckoutSurface,
  readNonEmptyString,
  requireHttpUrl,
  unconfiguredCheckout,
} from "./billing.ts";
import { BillingNotConfiguredError, InvalidPurchaseProofError } from "./errors.ts";
import { assertNoProviderSecrets } from "./secrets.ts";
import { HOUSEHOLD_MONTHLY_PRODUCT_ID } from "./types.ts";
import type {
  BillingConfirmation,
  CheckoutRequest,
  CheckoutSession,
  HouseholdBilling,
  PurchaseProof,
  StripeGateway,
} from "./types.ts";

const UNCONFIGURED =
  "Stripe billing is not configured. No live keys are present, and this module does not contact Stripe.";

export function createStripeBilling(options?: {
  gateway?: StripeGateway;
  priceId?: string;
}): HouseholdBilling {
  assertNoProviderSecrets(options ?? {});
  const gateway = options?.gateway;
  const priceId = options?.priceId;
  const configured = Boolean(gateway && priceId);
  return {
    id: "stripe",
    surface: "web",
    configured,
    async prepareCheckout(request: CheckoutRequest): Promise<CheckoutSession> {
      if (!gateway || !priceId) return unconfiguredCheckout("stripe", request, UNCONFIGURED);
      assertCheckoutSurface("stripe", request);
      const successUrl = requireHttpUrl(request.successUrl, "successUrl");
      const cancelUrl = requireHttpUrl(request.cancelUrl, "cancelUrl");
      const session = await gateway.createCheckoutSession({
        householdId: request.householdId,
        priceId,
        successUrl,
        cancelUrl,
      });
      if (!session.url || !session.sessionId) throw new InvalidPurchaseProofError("checkout session");
      return {
        provider: "stripe",
        surface: "web",
        householdId: request.householdId,
        productId: HOUSEHOLD_MONTHLY_PRODUCT_ID,
        redirectUrl: session.url,
        configured: true,
        message: "Continue to Stripe Checkout for the monthly household plan.",
      };
    },
    async acknowledge(proof: PurchaseProof): Promise<BillingConfirmation> {
      if (proof.provider !== "stripe") throw new InvalidPurchaseProofError("provider");
      if (!gateway || !priceId) throw new BillingNotConfiguredError("stripe");
      const sessionId = readNonEmptyString(proof.payload, "sessionId");
      if (!sessionId) throw new InvalidPurchaseProofError("session");
      const completed = await gateway.completeCheckout({ sessionId });
      if (completed.priceId !== priceId) throw new InvalidPurchaseProofError("price");
      const start = Date.parse(completed.currentPeriodStart);
      const end = Date.parse(completed.currentPeriodEnd);
      if (
        !completed.subscriptionId ||
        Number.isNaN(start) ||
        Number.isNaN(end) ||
        end <= start ||
        (completed.status !== "active" &&
          completed.status !== "canceled" &&
          completed.status !== "past_due")
      ) {
        throw new InvalidPurchaseProofError("subscription");
      }
      return {
        provider: "stripe",
        productId: HOUSEHOLD_MONTHLY_PRODUCT_ID,
        externalId: completed.subscriptionId,
        currentPeriodStart: new Date(start).toISOString(),
        currentPeriodEnd: new Date(end).toISOString(),
        status: completed.status,
      };
    },
  };
}
