import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { addCalendarMonths } from "../src/subscription/calendar.ts";
import {
  entitlementsFor,
  hasPaidAccess,
  requireFeature,
} from "../src/subscription/entitlements.ts";
import {
  BillingNotConfiguredError,
  FeatureUnavailableError,
  InvalidPurchaseProofError,
  LiveSecretRejectedError,
  SurfaceMismatchError,
  TrialNotStartedError,
} from "../src/subscription/errors.ts";
import { createMemorySubscriptionStore } from "../src/subscription/memory-store.ts";
import { createPreviewBilling } from "../src/subscription/preview.ts";
import { createSubscriptionService } from "../src/subscription/service.ts";
import { createAppStoreBilling } from "../src/subscription/app-store.ts";
import { createPlayStoreBilling } from "../src/subscription/play-store.ts";
import { createStripeBilling } from "../src/subscription/stripe.ts";
import { billingProviderForSurface } from "../src/subscription/billing.ts";
import {
  HOUSEHOLD_MONTHLY_PRODUCT_ID,
  type BillingConfirmation,
  type HouseholdSubscription,
  type PaidPlan,
} from "../src/subscription/types.ts";

const NOW = new Date("2026-06-15T12:00:00.000Z");

describe("calendar months", () => {
  it("clamps the 31st and keeps the clock time", () => {
    assert.equal(
      addCalendarMonths(new Date("2026-01-31T23:30:00.000Z"), 1).toISOString(),
      "2026-02-28T23:30:00.000Z",
    );
    assert.equal(
      addCalendarMonths(new Date("2028-01-31T08:00:00.000Z"), 1).toISOString(),
      "2028-02-29T08:00:00.000Z",
    );
    assert.equal(
      addCalendarMonths(new Date("2026-03-31T00:00:00.000Z"), 1).toISOString(),
      "2026-04-30T00:00:00.000Z",
    );
    assert.equal(
      addCalendarMonths(new Date("2028-02-29T10:00:00.000Z"), 12).toISOString(),
      "2029-02-28T10:00:00.000Z",
    );
    assert.equal(
      addCalendarMonths(new Date("2026-12-31T00:00:00.000Z"), 1).toISOString(),
      "2027-01-31T00:00:00.000Z",
    );
  });
});

describe("entitlements", () => {
  it("keeps inventory in every phase and gates AI, reminders, and ads", () => {
    const phases = [
      entitlementsFor(null, NOW),
      entitlementsFor(record(null, "2026-06-01T00:00:00.000Z", "2026-07-01T00:00:00.000Z"), NOW),
      entitlementsFor(record(activePlan(), "2026-04-01T00:00:00.000Z", "2026-05-01T00:00:00.000Z"), NOW),
      entitlementsFor(record(null, "2026-04-01T00:00:00.000Z", "2026-05-01T00:00:00.000Z"), NOW),
    ];
    assert.deepEqual(
      phases.map((item) => item.phase),
      ["not_started", "trial", "subscribed", "free"],
    );
    for (const item of phases) {
      assert.equal(item.inventory, true);
      assert.equal(item.reminders, item.recipe);
      assert.equal(item.photo, item.reminders);
      assert.equal(item.dictation, item.reminders);
    }
    assert.equal(phases[0]?.ads, false);
    assert.equal(phases[1]?.ads, false);
    assert.equal(phases[1]?.photo, true);
    assert.equal(phases[2]?.ads, false);
    assert.equal(phases[2]?.reminders, true);
    assert.equal(phases[3]?.ads, true);
    assert.equal(phases[3]?.reminders, false);
    assert.equal(phases[3]?.photo, false);
    assert.equal(phases[3]?.dictation, false);
    assert.equal(phases[3]?.recipe, false);
  });

  it("ends the trial at the exact end instant and honors a canceled period", () => {
    const ending = record(null, "2026-05-15T12:00:00.000Z", "2026-06-15T12:00:00.000Z");
    assert.equal(entitlementsFor(ending, new Date("2026-06-15T11:59:59.999Z")).phase, "trial");
    assert.equal(entitlementsFor(ending, NOW).phase, "free");

    const canceled = activePlan();
    canceled.status = "canceled";
    assert.equal(hasPaidAccess(canceled, NOW), true);
    assert.equal(hasPaidAccess(canceled, new Date("2026-07-15T12:00:00.000Z")), false);

    const pastDue = activePlan();
    pastDue.status = "past_due";
    assert.equal(entitlementsFor(record(pastDue), NOW).phase, "free");

    const wrongProduct = activePlan();
    wrongProduct.productId = "other";
    assert.equal(hasPaidAccess(wrongProduct, NOW), false);
  });

  it("refuses a paid feature outside trial and plan", () => {
    const free = entitlementsFor(record(null, "2026-01-01T00:00:00.000Z", "2026-02-01T00:00:00.000Z"), NOW);
    assert.throws(() => requireFeature(free, "photo"), FeatureUnavailableError);
    assert.throws(() => requireFeature(free, "dictation"), FeatureUnavailableError);
    assert.throws(() => requireFeature(free, "reminders"), FeatureUnavailableError);
    const trial = entitlementsFor(record(null, "2026-06-01T00:00:00.000Z", "2026-07-01T00:00:00.000Z"), NOW);
    assert.doesNotThrow(() => requireFeature(trial, "recipe"));
  });
});

describe("subscription service", () => {
  it("starts one trial month once, then applies a confirmation without storing the proof", async () => {
    const service = createSubscriptionService({
      store: createMemorySubscriptionStore(),
      clock: () => NOW,
    });
    const first = await service.beginTrial("kueche");
    const second = await service.beginTrial("kueche");
    assert.equal(first.trialStartedAt, NOW.toISOString());
    assert.equal(first.trialEndsAt, "2026-07-15T12:00:00.000Z");
    assert.equal(second.trialStartedAt, first.trialStartedAt);

    const confirmation = confirmationFor();
    const saved = await service.applyConfirmation("kueche", confirmation);
    assert.equal(saved.plan?.externalId, "txn_1");
    assert.equal(JSON.stringify(saved).includes("signedTransaction"), false);
    const snapshot = await service.getSnapshot("kueche");
    assert.equal(snapshot.entitlements.phase, "subscribed");
    assert.equal(snapshot.entitlements.ads, false);

    saved.plan = null;
    const again = await service.getSnapshot("kueche");
    assert.equal(again.record?.plan?.externalId, "txn_1");
  });

  it("rejects a plan before the trial and a bad confirmation", async () => {
    const service = createSubscriptionService({
      store: createMemorySubscriptionStore(),
      clock: () => NOW,
    });
    await assert.rejects(() => service.applyConfirmation("kueche", confirmationFor()), TrialNotStartedError);
    await service.beginTrial("kueche");
    await assert.rejects(
      () =>
        service.applyConfirmation(
          "kueche",
          {
            ...confirmationFor(),
            productId: "other",
          } as unknown as BillingConfirmation,
        ),
      InvalidPurchaseProofError,
    );
  });
});

describe("billing ports", () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("maps each surface to one provider and stays offline without keys", async () => {
    assert.equal(billingProviderForSurface("ios"), "app_store");
    assert.equal(billingProviderForSurface("android"), "play_store");
    assert.equal(billingProviderForSurface("web"), "stripe");

    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      throw new Error("network");
    }) as typeof fetch;

    const appStore = createAppStoreBilling();
    const play = createPlayStoreBilling();
    const stripe = createStripeBilling();
    assert.equal(appStore.configured, false);
    assert.equal(play.configured, false);
    assert.equal(stripe.configured, false);

    const session = await appStore.prepareCheckout({ householdId: "kueche", surface: "ios" });
    assert.equal(session.configured, false);
    assert.equal(session.redirectUrl, null);
    assert.equal(session.productId, HOUSEHOLD_MONTHLY_PRODUCT_ID);
    await assert.rejects(
      () => play.acknowledge({ provider: "play_store", payload: { purchaseToken: "t", productId: "x" } }),
      BillingNotConfiguredError,
    );
    await assert.rejects(
      () => stripe.acknowledge({ provider: "stripe", payload: { sessionId: "cs_test" } }),
      BillingNotConfiguredError,
    );
    await assert.rejects(
      () => appStore.prepareCheckout({ householdId: "kueche", surface: "web" }),
      SurfaceMismatchError,
    );
    assert.equal(calls, 0);
  });

  it("rejects a pasted key without echoing it", () => {
    const secret = "sk_live_51RetteriaSecretValue";
    assert.throws(
      () => createStripeBilling({ priceId: "price_123", extra: secret } as { priceId: string }),
      (error: unknown) => {
        assert.ok(error instanceof LiveSecretRejectedError);
        assert.equal(error.message.includes(secret), false);
        return true;
      },
    );
  });

  it("turns a verified store or Stripe result into a monthly confirmation", async () => {
    let fetches = 0;
    globalThis.fetch = (async () => {
      fetches += 1;
      throw new Error("network");
    }) as typeof fetch;

    const appStore = createAppStoreBilling({
      verifier: {
        async verify(signed) {
          assert.equal(signed, "signed-jws");
          return {
            productId: HOUSEHOLD_MONTHLY_PRODUCT_ID,
            transactionId: "apple_1",
            purchaseDate: "2026-06-15T12:00:00.000Z",
            expiresAt: "2026-07-15T12:00:00.000Z",
          };
        },
      },
    });
    const apple = await appStore.acknowledge({
      provider: "app_store",
      payload: { signedTransactionInfo: "signed-jws" },
    });
    assert.equal(apple.externalId, "apple_1");
    assert.equal(apple.productId, HOUSEHOLD_MONTHLY_PRODUCT_ID);

    const play = createPlayStoreBilling({
      verifier: {
        async verify(input) {
          assert.equal(input.purchaseToken, "token");
          return {
            productId: input.productId,
            orderId: "GPA.1",
            startTime: "2026-06-15T12:00:00.000Z",
            expiryTime: "2026-07-15T12:00:00.000Z",
          };
        },
      },
    });
    const google = await play.acknowledge({
      provider: "play_store",
      payload: { purchaseToken: "token", productId: HOUSEHOLD_MONTHLY_PRODUCT_ID },
    });
    assert.equal(google.externalId, "GPA.1");

    const stripe = createStripeBilling({
      priceId: "price_household_monthly",
      gateway: {
        async createCheckoutSession(input) {
          assert.equal(input.priceId, "price_household_monthly");
          return { sessionId: "cs_1", url: "https://billing.example/checkout/cs_1" };
        },
        async completeCheckout() {
          return {
            subscriptionId: "sub_1",
            priceId: "price_household_monthly",
            currentPeriodStart: "2026-06-15T12:00:00.000Z",
            currentPeriodEnd: "2026-07-15T12:00:00.000Z",
            status: "active",
          };
        },
      },
    });
    const checkout = await stripe.prepareCheckout({
      householdId: "kueche",
      surface: "web",
      successUrl: "https://retteria.example/abo?ok=1",
      cancelUrl: "https://retteria.example/abo?ok=0",
    });
    assert.equal(checkout.redirectUrl, "https://billing.example/checkout/cs_1");
    const paid = await stripe.acknowledge({ provider: "stripe", payload: { sessionId: "cs_1" } });
    assert.equal(paid.externalId, "sub_1");
    assert.equal(fetches, 0);
  });

  it("previews one paid month without a provider call", async () => {
    const preview = createPreviewBilling("stripe", () => NOW);
    const session = await preview.prepareCheckout({ householdId: "kueche", surface: "web" });
    assert.equal(session.redirectUrl, null);
    assert.match(session.message, /preview/i);
    const confirmation = await preview.acknowledge({ provider: "stripe", payload: { card: "4242" } });
    assert.equal(confirmation.currentPeriodStart, NOW.toISOString());
    assert.equal(confirmation.currentPeriodEnd, "2026-07-15T12:00:00.000Z");
    assert.equal(confirmation.externalId.startsWith("preview-stripe-"), true);
    assert.equal(JSON.stringify(confirmation).includes("4242"), false);
  });
});

function record(
  plan: PaidPlan | null,
  trialStartedAt = "2026-04-01T00:00:00.000Z",
  trialEndsAt = "2026-05-01T00:00:00.000Z",
): HouseholdSubscription {
  return {
    householdId: "kueche",
    trialStartedAt,
    trialEndsAt,
    plan,
  };
}

function activePlan(): PaidPlan {
  return {
    provider: "stripe",
    productId: HOUSEHOLD_MONTHLY_PRODUCT_ID,
    status: "active",
    currentPeriodStart: "2026-06-15T12:00:00.000Z",
    currentPeriodEnd: "2026-07-15T12:00:00.000Z",
    externalId: "sub_seed",
  };
}

function confirmationFor(): BillingConfirmation {
  return {
    provider: "app_store",
    productId: HOUSEHOLD_MONTHLY_PRODUCT_ID,
    externalId: "txn_1",
    currentPeriodStart: NOW.toISOString(),
    currentPeriodEnd: "2026-07-15T12:00:00.000Z",
    status: "active",
  };
}
