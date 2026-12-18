import { CheckoutRequestError, SurfaceMismatchError } from "./errors.ts";
import { assertHouseholdId } from "./ids.ts";
import { HOUSEHOLD_MONTHLY_PRODUCT_ID } from "./types.ts";
import type {
  BillingProviderId,
  CheckoutRequest,
  CheckoutSession,
  ClientSurface,
} from "./types.ts";

const SURFACE_PROVIDER: Record<ClientSurface, BillingProviderId> = {
  ios: "app_store",
  android: "play_store",
  web: "stripe",
};

export function billingProviderForSurface(surface: ClientSurface): BillingProviderId {
  return SURFACE_PROVIDER[surface];
}

export function assertCheckoutSurface(provider: BillingProviderId, request: CheckoutRequest): void {
  assertHouseholdId(request.householdId);
  if (billingProviderForSurface(request.surface) !== provider) {
    throw new SurfaceMismatchError(provider, request.surface);
  }
}

export function unconfiguredCheckout(
  provider: BillingProviderId,
  request: CheckoutRequest,
  message: string,
): CheckoutSession {
  assertCheckoutSurface(provider, request);
  return {
    provider,
    surface: request.surface,
    householdId: request.householdId,
    productId: HOUSEHOLD_MONTHLY_PRODUCT_ID,
    redirectUrl: null,
    configured: false,
    message,
  };
}

export function requireHttpUrl(value: string | undefined, field: string): string {
  if (!value) throw new CheckoutRequestError(`${field} is required.`);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new CheckoutRequestError(`${field} must be an absolute http(s) URL.`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new CheckoutRequestError(`${field} must be an absolute http(s) URL.`);
  }
  return url.toString();
}

export function readNonEmptyString(value: unknown, key: string): string | null {
  if (!value || typeof value !== "object") return null;
  const item = (value as Record<string, unknown>)[key];
  return typeof item === "string" && item.trim().length > 0 ? item : null;
}
