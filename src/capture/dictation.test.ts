import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { settleDictationDraft, settleDictationItem } from "./dictation";
import type { CaptureItem } from "./types";

const transcript =
  "2 Liter Milch, haltbar bis zum 24. Dezember 2026. Ein Brot. 500 g Butter, Mindesthaltbarkeitsdatum 30. Januar 2027. 10 Eier.";

function item(partial: Partial<CaptureItem> & Pick<CaptureItem, "name">): CaptureItem {
  return {
    amount: { quantity: null, unit: null, label: "" },
    bestBefore: null,
    confidence: 1,
    uncertainFields: [],
    ...partial,
  };
}

describe("dictation settlement", () => {
  it("recovers spoken amounts, units, and best-before dates from the German transcript", () => {
    const draft = settleDictationDraft({
      source: "dictation",
      transcript,
      needsConfirmation: true,
      items: [
        item({ name: "Milch", amount: { quantity: 2, unit: "Liter", label: "2 Liter" }, bestBefore: "2026-12-24" }),
        item({ name: "Brot", uncertainFields: ["name", "amount"] }),
        item({ name: "Butter", amount: { quantity: 500, unit: "g", label: "500 g" }, bestBefore: "2027-01-30" }),
        item({ name: "Eier", amount: { quantity: 10, unit: null, label: "10" } }),
      ],
    });
    assert.equal(draft.needsConfirmation, false);
    assert.deepEqual(
      draft.items.map((row) => [row.name, row.amount.label, row.bestBefore, row.uncertainFields]),
      [
        ["Milch", "2 Liter", "2026-12-24", []],
        ["Brot", "1 Stück", null, []],
        ["Butter", "500 g", "2027-01-30", []],
        ["Eier", "10 Stück", null, []],
      ],
    );
  });

  it("leaves a missing unspoken date empty", () => {
    const settled = settleDictationItem(item({ name: "Brot" }), "Ein Brot.");
    assert.equal(settled.bestBefore, null);
    assert.equal(settled.amount.label, "1 Stück");
  });
});
