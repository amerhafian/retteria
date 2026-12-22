import { applyConfirmation } from "./policy";
import type { CaptureDraft, CaptureItem } from "./types";

const NUMBER_WORDS: Record<string, number> = {
  ein: 1,
  eine: 1,
  einen: 1,
  einem: 1,
  eins: 1,
  zwei: 2,
  drei: 3,
  vier: 4,
  fünf: 5,
  fuenf: 5,
  sechs: 6,
  sieben: 7,
  acht: 8,
  neun: 9,
  zehn: 10,
  elf: 11,
  zwölf: 12,
  zwoelf: 12,
  hundert: 100,
  fünfhundert: 500,
  fuenfhundert: 500,
};

const UNITS: Record<string, string> = {
  liter: "Liter",
  l: "l",
  gramm: "g",
  g: "g",
  kilogramm: "kg",
  kilo: "kg",
  kg: "kg",
  stück: "Stück",
  stueck: "Stück",
  packung: "Packung",
  packungen: "Packung",
  flasche: "Flasche",
  flaschen: "Flasche",
  becher: "Becher",
  dose: "Dose",
  dosen: "Dose",
  bund: "Bund",
};

const MONTHS: Record<string, number> = {
  januar: 1,
  februar: 2,
  märz: 3,
  maerz: 3,
  april: 4,
  mai: 5,
  juni: 6,
  juli: 7,
  august: 8,
  september: 9,
  oktober: 10,
  november: 11,
  dezember: 12,
};

/**
 * The chat model sometimes drops a spoken count or flags a clearly spoken
 * product name. Recover those fields from the German transcript.
 */
export function settleDictationDraft(draft: CaptureDraft): CaptureDraft {
  if (draft.source !== "dictation" || !draft.transcript) return applyConfirmation(draft);
  return applyConfirmation({
    ...draft,
    items: draft.items.map((item) => settleDictationItem(item, draft.transcript ?? "")),
  });
}

export function settleDictationItem(item: CaptureItem, transcript: string): CaptureItem {
  const clause = clauseFor(transcript, item.name);
  const spokenAmount = parseSpokenAmount(clause, item.name);
  const spokenDate = parseSpokenDate(clause);
  const uncertain = new Set(item.uncertainFields);

  let name = item.name;
  if (name && spokenIn(transcript, name)) uncertain.delete("name");

  let quantity = item.amount.quantity;
  let unit = item.amount.unit;
  let label = item.amount.label;
  if (spokenAmount) {
    quantity = spokenAmount.quantity;
    unit = spokenAmount.unit;
    label = spokenAmount.label;
    uncertain.delete("amount");
  } else if (quantity != null && !unit) {
    unit = "Stück";
    label = `${formatQuantity(quantity)} Stück`;
    uncertain.delete("amount");
  } else if (quantity != null && unit && (!label || label === formatQuantity(quantity))) {
    label = `${formatQuantity(quantity)} ${unit}`;
  }

  let bestBefore = item.bestBefore;
  if (spokenDate) {
    bestBefore = spokenDate;
    uncertain.delete("bestBefore");
  }

  return {
    ...item,
    name,
    amount: { quantity, unit, label },
    bestBefore,
    uncertainFields: item.uncertainFields.filter((field) => uncertain.has(field)),
  };
}

function clauseFor(transcript: string, name: string): string {
  if (!name.trim()) return transcript;
  const parts = transcript.split(/[.!?;]+/).map((part) => part.trim()).filter(Boolean);
  return parts.find((part) => spokenIn(part, name)) ?? transcript;
}

function spokenIn(text: string, name: string): boolean {
  const haystack = fold(text);
  const needle = fold(name);
  if (!needle) return false;
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapeRegExp(needle)}(?:$|[^\\p{L}\\p{N}])`, "u").test(haystack);
}

function parseSpokenAmount(clause: string, name: string): { quantity: number; unit: string; label: string } | null {
  if (!name.trim()) return null;
  const folded = fold(clause);
  const needle = fold(name);
  const before = folded.split(needle)[0] ?? "";
  const tokens = before.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;

  let unit: string | null = null;
  let quantity: number | null = null;
  for (let index = tokens.length - 1; index >= 0; index -= 1) {
    const token = tokens[index] ?? "";
    if (unit == null && UNITS[token]) {
      unit = UNITS[token] ?? null;
      continue;
    }
    const parsed = readNumber(token);
    if (parsed != null) {
      quantity = parsed;
      break;
    }
    if (unit != null) break;
  }
  if (quantity == null) return null;
  const resolvedUnit = unit ?? "Stück";
  return {
    quantity,
    unit: resolvedUnit,
    label: `${formatQuantity(quantity)} ${resolvedUnit}`,
  };
}

function parseSpokenDate(clause: string): string | null {
  const folded = fold(clause);
  const dotted = /\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/.exec(clause);
  if (dotted) return isoDate(Number(dotted[3]), Number(dotted[2]), Number(dotted[1]));
  const named = /\b(\d{1,2})\.?\s+(januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember)\s+(\d{4})\b/.exec(folded);
  if (!named) return null;
  const month = MONTHS[named[2] ?? ""];
  if (!month) return null;
  return isoDate(Number(named[3]), month, Number(named[1]));
}

function readNumber(token: string): number | null {
  if (/^\d+(?:[.,]\d+)?$/.test(token)) return Number(token.replace(",", "."));
  return NUMBER_WORDS[token] ?? null;
}

function isoDate(year: number, month: number, day: number): string | null {
  if (year < 2000 || year > 2100) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

function formatQuantity(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value);
}

function fold(value: string): string {
  return value.toLocaleLowerCase("de-DE");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
