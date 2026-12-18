import { addCalendarMonths } from "./calendar.ts";
import { assertCheckoutSurface } from "./billing.ts";
import { InvalidPurchaseProofError } from "./errors.ts";
import { HOUSEHOLD_MONTHLY_PRODUCT_ID } from "./types.ts";
import type {
  BillingConfirmation,
  BillingProviderId,
  CheckoutRequest,
  CheckoutSession,
  ClientSurface,
  Clock,
  HouseholdBilling,
  PurchaseProof,
} from "./types.ts";

const SURFACE: Record<BillingProviderId, ClientSurface> = {
  app_store: "ios",
  play_store: "android",
  stripe: "web",
};

let previewSequence = 0;

/**
 * Local stand-in for a configured provider. It never charges and never calls
 * App Store, Play Store, or Stripe. Use it to exercise the plan transition.
 */
export function createPreviewBilling(
  provider: BillingProviderId,
  clock: Clock = () => new Date(),
): HouseholdBilling {
  const surface = SURFACE[provider];
  return {
    id: provider,
    surface,
    configured: true,
    async prepareCheckout(request: CheckoutRequest): Promise<CheckoutSession> {
      assertCheckoutSurface(provider, request);
      return {
        provider,
        surface,
        householdId: request.householdId,
        productId: HOUSEHOLD_MONTHLY_PRODUCT_ID,
        redirectUrl: null,
        configured: true,
        message: "Local preview only. No charge and no call to the provider.",
      };
    },
    async acknowledge(proof: PurchaseProof): Promise<BillingConfirmation> {
      if (proof.provider !== provider) throw new InvalidPurchaseProofError("provider");
      const start = clock();
      previewSequence += 1;
      return {
        provider,
        productId: HOUSEHOLD_MONTHLY_PRODUCT_ID,
        externalId: `preview-${provider}-${start.getTime()}-${previewSequence}`,
        currentPeriodStart: start.toISOString(),
        currentPeriodEnd: addCalendarMonths(start, 1).toISOString(),
        status: "active",
      };
    },
  };
}
