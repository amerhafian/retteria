import { assertCheckoutSurface, readNonEmptyString, unconfiguredCheckout } from "./billing.ts";
import { BillingNotConfiguredError, InvalidPurchaseProofError } from "./errors.ts";
import { assertNoProviderSecrets } from "./secrets.ts";
import { HOUSEHOLD_MONTHLY_PRODUCT_ID } from "./types.ts";
import type {
  BillingConfirmation,
  CheckoutRequest,
  CheckoutSession,
  HouseholdBilling,
  PlayPurchaseVerifier,
  PurchaseProof,
} from "./types.ts";

const UNCONFIGURED =
  "Play Store billing is not configured. No live keys are present, and this module does not contact Google.";

export function createPlayStoreBilling(options?: {
  verifier?: PlayPurchaseVerifier;
}): HouseholdBilling {
  assertNoProviderSecrets(options ?? {});
  const verifier = options?.verifier;
  return {
    id: "play_store",
    surface: "android",
    configured: Boolean(verifier),
    async prepareCheckout(request: CheckoutRequest): Promise<CheckoutSession> {
      if (!verifier) return unconfiguredCheckout("play_store", request, UNCONFIGURED);
      assertCheckoutSurface("play_store", request);
      return {
        provider: "play_store",
        surface: "android",
        householdId: request.householdId,
        productId: HOUSEHOLD_MONTHLY_PRODUCT_ID,
        redirectUrl: null,
        configured: true,
        message:
          "Complete the monthly household plan in the Play Store sheet, then send the purchase token to acknowledge.",
      };
    },
    async acknowledge(proof: PurchaseProof): Promise<BillingConfirmation> {
      if (proof.provider !== "play_store") throw new InvalidPurchaseProofError("provider");
      if (!verifier) throw new BillingNotConfiguredError("play_store");
      const purchaseToken = readNonEmptyString(proof.payload, "purchaseToken");
      const productId = readNonEmptyString(proof.payload, "productId");
      if (!purchaseToken || !productId) throw new InvalidPurchaseProofError("purchase token");
      if (productId !== HOUSEHOLD_MONTHLY_PRODUCT_ID) {
        throw new InvalidPurchaseProofError("product");
      }
      const verified = await verifier.verify({ purchaseToken, productId });
      if (verified.productId !== HOUSEHOLD_MONTHLY_PRODUCT_ID) {
        throw new InvalidPurchaseProofError("product");
      }
      const start = Date.parse(verified.startTime);
      const end = Date.parse(verified.expiryTime);
      if (!verified.orderId || Number.isNaN(start) || Number.isNaN(end) || end <= start) {
        throw new InvalidPurchaseProofError("purchase");
      }
      return {
        provider: "play_store",
        productId: HOUSEHOLD_MONTHLY_PRODUCT_ID,
        externalId: verified.orderId,
        currentPeriodStart: new Date(start).toISOString(),
        currentPeriodEnd: new Date(end).toISOString(),
        status: "active",
      };
    },
  };
}
