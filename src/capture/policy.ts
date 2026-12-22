import {
  CAPTURE_FIELDS,
  type Amount,
  type CaptureDraft,
  type CaptureField,
  type CaptureItem,
  type CaptureSource,
} from "./types";

export const CONFIDENCE_THRESHOLD = 0.8;

const NAME_MAX = 120;
const LABEL_MAX = 40;
const UNIT_MAX = 24;

export function itemNeedsConfirmation(item: CaptureItem): boolean {
  if (!item.name.trim()) return true;
  if (item.confidence < CONFIDENCE_THRESHOLD) return true;
  return item.uncertainFields.length > 0;
}

export function applyConfirmation(draft: CaptureDraft): CaptureDraft {
  const needsConfirmation =
    draft.items.length === 0 || draft.items.some(itemNeedsConfirmation);
  return { ...draft, needsConfirmation };
}

export function normalizePhotoItem(raw: unknown): CaptureItem {
  const item = normalizeItem(raw, "photo");
  if (isRecord(raw) && raw.legible === true) return item;
  const uncertain = new Set(item.uncertainFields);
  uncertain.add("name");
  uncertain.add("amount");
  uncertain.add("bestBefore");
  return {
    ...item,
    confidence: Math.min(item.confidence, CONFIDENCE_THRESHOLD - 0.01),
    uncertainFields: CAPTURE_FIELDS.filter((field) => uncertain.has(field)),
  };
}

export function normalizeItem(
  raw: unknown,
  source: CaptureSource,
): CaptureItem {
  const record = isRecord(raw) ? raw : {};
  const uncertain = new Set<CaptureField>();
  for (const field of readUncertain(record.uncertainFields)) uncertain.add(field);

  let name = cleanText(record.name, NAME_MAX);
  if (!name) uncertain.add("name");

  const amount = normalizeAmount(record, uncertain, source);
  let bestBefore = parseBestBefore(record.bestBefore);
  if (record.bestBefore != null && record.bestBefore !== "" && !bestBefore) {
    uncertain.add("bestBefore");
  }
  if (source === "photo" && !bestBefore) uncertain.add("bestBefore");

  let confidence = typeof record.confidence === "number" ? record.confidence : 0;
  if (!Number.isFinite(confidence)) confidence = 0;
  confidence = Math.min(1, Math.max(0, confidence));

  return {
    name,
    amount,
    bestBefore,
    confidence,
    uncertainFields: CAPTURE_FIELDS.filter((field) => uncertain.has(field)),
  };
}

export function normalizeCommittedItem(raw: unknown, source: CaptureSource): CaptureItem {
  const item = normalizeItem(raw, source);
  if (!item.name.trim()) {
    throw new Error("item_name_required");
  }
  if (source === "photo" && !item.bestBefore) {
    throw new Error("photo_best_before_required");
  }
  return item;
}

function normalizeAmount(
  record: Record<string, unknown>,
  uncertain: Set<CaptureField>,
  source: CaptureSource,
): Amount {
  const amountRecord = isRecord(record.amount) ? record.amount : record;
  let quantity = readQuantity(amountRecord.quantity);
  let unit = cleanText(amountRecord.unit, UNIT_MAX) || null;
  let label = cleanText(amountRecord.amountLabel ?? amountRecord.label, LABEL_MAX);

  const amountUncertain = uncertain.has("amount");
  if (source === "dictation" && !amountUncertain && quantity == null && !label) {
    quantity = 1;
    unit = unit ?? "Stück";
    label = "1 Stück";
  }
  if (source === "dictation" && !amountUncertain && quantity != null && !unit) {
    unit = "Stück";
    if (!label || label === formatQuantity(quantity)) label = `${formatQuantity(quantity)} Stück`;
  }
  if (source === "photo" && quantity == null && !label) uncertain.add("amount");
  if (!label && quantity != null) {
    label = unit ? `${formatQuantity(quantity)} ${unit}` : formatQuantity(quantity);
  }
  if (amountUncertain && !label && quantity == null) {
    label = "";
  }
  return { quantity, unit, label };
}

function readQuantity(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 1000) / 1000;
}

function formatQuantity(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value);
}

function readUncertain(value: unknown): CaptureField[] {
  if (!Array.isArray(value)) return [];
  const allowed = new Set<string>(CAPTURE_FIELDS);
  return value.filter((field): field is CaptureField => typeof field === "string" && allowed.has(field));
}

function parseBestBefore(value: unknown): string | null {
  const iso = parseIsoDate(value);
  if (iso) return iso;
  if (typeof value !== "string") return null;
  const match = /^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/.exec(value.trim());
  if (!match) return null;
  const day = match[1]?.padStart(2, "0");
  const month = match[2]?.padStart(2, "0");
  const year = match[3]?.length === 2 ? `20${match[3]}` : match[3];
  return parseIsoDate(`${year}-${month}-${day}`);
}

function parseIsoDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    year < 2000 ||
    year > 2100
  ) {
    return null;
  }
  return value;
}

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
