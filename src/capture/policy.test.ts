import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyConfirmation, normalizeCommittedItem, normalizeItem, normalizePhotoItem } from "./policy";

const sure = {
  name: "Vollmilch",
  quantity: 1,
  unit: "l",
  amountLabel: "1 l",
  bestBefore: "2026-12-24",
  confidence: 0.95,
  uncertainFields: [],
};

describe("confirmation", () => {
  it("accepts a confident photo with name, amount, and best-before", () => {
    const draft = applyConfirmation({
      source: "photo",
      transcript: null,
      needsConfirmation: false,
      items: [normalizeItem(sure, "photo")],
    });
    assert.equal(draft.needsConfirmation, false);
    assert.equal(draft.items[0]?.bestBefore, "2026-12-24");
    assert.deepEqual(draft.items[0]?.uncertainFields, []);
  });

  it("asks when a photo is marked illegible even if the model was confident", () => {
    const item = normalizePhotoItem({ ...sure, confidence: 0.98, legible: false });
    assert.deepEqual(item.uncertainFields, ["name", "amount", "bestBefore"]);
    assert.equal(item.confidence < 0.8, true);
    const draft = applyConfirmation({
      source: "photo",
      transcript: null,
      needsConfirmation: false,
      items: [item],
    });
    assert.equal(draft.needsConfirmation, true);
  });

  it("asks when a photo has no readable best-before", () => {
    const item = normalizeItem({ ...sure, bestBefore: null, confidence: 0.99 }, "photo");
    assert.ok(item.uncertainFields.includes("bestBefore"));
    const draft = applyConfirmation({
      source: "photo",
      transcript: null,
      needsConfirmation: false,
      items: [item],
    });
    assert.equal(draft.needsConfirmation, true);
  });

  it("asks when confidence is low or the model flagged a field", () => {
    const low = normalizeItem({ ...sure, confidence: 0.79 }, "photo");
    const flagged = normalizeItem({ ...sure, confidence: 0.99, uncertainFields: ["name"] }, "photo");
    assert.equal(applyConfirmation({ source: "photo", items: [low], needsConfirmation: false, transcript: null }).needsConfirmation, true);
    assert.equal(applyConfirmation({ source: "photo", items: [flagged], needsConfirmation: false, transcript: null }).needsConfirmation, true);
  });

  it("stores a dictated line without a date and without a prompt", () => {
    const item = normalizeItem(
      { name: "Brot", quantity: null, unit: null, amountLabel: "", bestBefore: null, confidence: 0.92, uncertainFields: [] },
      "dictation",
    );
    assert.equal(item.bestBefore, null);
    assert.equal(item.amount.label, "1 Stück");
    assert.deepEqual(item.uncertainFields, []);
    assert.equal(
      applyConfirmation({ source: "dictation", items: [item], needsConfirmation: false, transcript: "Brot" }).needsConfirmation,
      false,
    );
  });

  it("stores a counted dictation amount as Stück when no unit was spoken", () => {
    const item = normalizeItem(
      { name: "Eier", quantity: 10, unit: null, amountLabel: "10", bestBefore: null, confidence: 0.92, uncertainFields: [] },
      "dictation",
    );
    assert.equal(item.amount.quantity, 10);
    assert.equal(item.amount.unit, "Stück");
    assert.equal(item.amount.label, "10 Stück");
  });

  it("does not invent a quantity when the spoken amount was unclear", () => {
    const item = normalizeItem(
      { name: "Käse", quantity: null, unit: null, amountLabel: "", bestBefore: null, confidence: 0.9, uncertainFields: ["amount"] },
      "dictation",
    );
    assert.equal(item.amount.quantity, null);
    assert.equal(item.amount.label, "");
    assert.ok(item.uncertainFields.includes("amount"));
  });

  it("asks when a photo leaves the amount blank", () => {
    const item = normalizeItem(
      { ...sure, quantity: null, unit: null, amountLabel: "", confidence: 0.99 },
      "photo",
    );
    assert.ok(item.uncertainFields.includes("amount"));
  });

  it("reads a European best-before date from a photo", () => {
    const item = normalizePhotoItem({ ...sure, bestBefore: "28.12.2026", legible: true });
    assert.equal(item.bestBefore, "2026-12-28");
    assert.deepEqual(item.uncertainFields, []);
  });

  it("drops an impossible date and asks again", () => {
    const item = normalizeItem({ ...sure, bestBefore: "2026-02-31" }, "photo");
    assert.equal(item.bestBefore, null);
    assert.ok(item.uncertainFields.includes("bestBefore"));
  });

  it("asks when nothing was extracted", () => {
    const draft = applyConfirmation({ source: "dictation", items: [], needsConfirmation: false, transcript: "" });
    assert.equal(draft.needsConfirmation, true);
  });

  it("refuses to commit a photo until it has a date and a name", () => {
    assert.throws(() => normalizeCommittedItem({ ...sure, name: "  " }, "photo"), /item_name_required/);
    assert.throws(() => normalizeCommittedItem({ ...sure, bestBefore: null }, "photo"), /photo_best_before_required/);
    const committed = normalizeCommittedItem({ name: "Brot", bestBefore: null, confidence: 0.2, uncertainFields: ["amount"] }, "dictation");
    assert.equal(committed.name, "Brot");
    assert.equal(committed.bestBefore, null);
  });
});
