import { assertCheckoutSurface, readNonEmptyString, unconfiguredCheckout } from "./billing.ts";
import { BillingNotConfiguredError, InvalidPurchaseProofError } from "./errors.ts";
import { assertNoProviderSecrets } from "./secrets.ts";
import { HOUSEHOLD_MONTHLY_PRODUCT_ID } from "./types.ts";
import type {
  AppStoreTransactionVerifier,
  BillingConfirmation,
  CheckoutRequest,
  CheckoutSession,
  HouseholdBilling,
  PurchaseProof,
} from "./types.ts";

const UNCONFIGURED =
  "App Store billing is not configured. No live keys are present, and this module does not contact Apple.";

export function createAppStoreBilling(options?: {
  verifier?: AppStoreTransactionVerifier;
}): HouseholdBilling {
  assertNoProviderSecrets(options ?? {});
  const verifier = options?.verifier;
  return {
    id: "app_store",
    surface: "ios",
    configured: Boolean(verifier),
    async prepareCheckout(request: CheckoutRequest): Promise<CheckoutSession> {
      if (!verifier) return unconfiguredCheckout("app_store", request, UNCONFIGURED);
      assertCheckoutSurface("app_store", request);
      return {
        provider: "app_store",
        surface: "ios",
        householdId: request.householdId,
        productId: HOUSEHOLD_MONTHLY_PRODUCT_ID,
        redirectUrl: null,
        configured: true,
        message:
          "Complete the monthly household plan in the App Store sheet, then send the signed transaction to acknowledge.",
      };
    },
    async acknowledge(proof: PurchaseProof): Promise<BillingConfirmation> {
      if (proof.provider !== "app_store") throw new InvalidPurchaseProofError("provider");
      if (!verifier) throw new BillingNotConfiguredError("app_store");
      const signed = readNonEmptyString(proof.payload, "signedTransactionInfo");
      if (!signed) throw new InvalidPurchaseProofError("signed transaction");
      const verified = await verifier.verify(signed);
      if (verified.productId !== HOUSEHOLD_MONTHLY_PRODUCT_ID) {
        throw new InvalidPurchaseProofError("product");
      }
      const start = Date.parse(verified.purchaseDate);
      const end = Date.parse(verified.expiresAt);
      if (!verified.transactionId || Number.isNaN(start) || Number.isNaN(end) || end <= start) {
        throw new InvalidPurchaseProofError("transaction");
      }
      return {
        provider: "app_store",
        productId: HOUSEHOLD_MONTHLY_PRODUCT_ID,
        externalId: verified.transactionId,
        currentPeriodStart: new Date(start).toISOString(),
        currentPeriodEnd: new Date(end).toISOString(),
        status: "active",
      };
    },
  };
}
