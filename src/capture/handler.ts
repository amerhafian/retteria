import { CaptureFailure } from "./mistral";
import { normalizeCommittedItem } from "./policy";
import type { AudioInput, CaptureDeps, ImageInput } from "./types";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const AUDIO_TYPES = new Set([
  "audio/webm",
  "audio/ogg",
  "audio/wav",
  "audio/wave",
  "audio/x-wav",
  "audio/mpeg",
  "audio/mp4",
  "video/webm",
]);

const MAX_IMAGE_BYTES = 6_000_000;
const MAX_AUDIO_BYTES = 15_000_000;

export async function handleCapture(request: Request, deps: CaptureDeps): Promise<Response> {
  const url = new URL(request.url);
  if (request.method === "GET" && url.pathname === "/api/capture/health") {
    return json(200, {
      eu: "https://api.eu.mistral.ai",
      speech: deps.speech,
      aiConfigured: deps.aiConfigured,
      fake: deps.fake,
      stock: deps.stock ? "configured" : "unconfigured",
    });
  }

  if (request.method !== "POST") return json(405, { error: "method_not_allowed" });

  try {
    if (url.pathname === "/api/capture/photo") return await postPhoto(request, deps);
    if (url.pathname === "/api/capture/dictation") return await postDictation(request, deps);
    if (url.pathname === "/api/capture/commit") return await postCommit(request, deps);
  } catch (error) {
    return failureResponse(error);
  }
  return json(404, { error: "not_found" });
}

async function postPhoto(request: Request, deps: CaptureDeps): Promise<Response> {
  const actor = await requireActor(request, deps);
  if (actor instanceof Response) return actor;
  const image = await readFile(actor.form, IMAGE_TYPES, MAX_IMAGE_BYTES);
  const draft = await deps.extractPhoto(image);
  return json(200, draft);
}

async function postDictation(request: Request, deps: CaptureDeps): Promise<Response> {
  const actor = await requireActor(request, deps);
  if (actor instanceof Response) return actor;
  const audio = await readFile(actor.form, AUDIO_TYPES, MAX_AUDIO_BYTES);
  const draft = await deps.extractDictation(audio);
  return json(200, draft);
}

async function postCommit(request: Request, deps: CaptureDeps): Promise<Response> {
  const actor = await requireActor(request, deps, "json");
  if (actor instanceof Response) return actor;
  const body = actor.body as { source?: unknown; items?: unknown };
  const source = body.source === "photo" || body.source === "dictation" ? body.source : null;
  if (!source || !Array.isArray(body.items) || body.items.length === 0 || body.items.length > 40) {
    return json(400, { error: "invalid_commit" });
  }
  const items = body.items.map((item) => normalizeCommittedItem(item, source));
  if (!deps.stock) return json(501, { error: "stock_not_configured" });
  await deps.stock.commit({ householdId: actor.householdId }, source, items);
  return json(200, { committed: true, source, items });
}

async function requireActor(
  request: Request,
  deps: CaptureDeps,
  kind: "form" | "json" = "form",
): Promise<{ householdId: string; form: FormData; body: unknown } | Response> {
  let householdId = "";
  let form = new FormData();
  let body: unknown = null;
  if (kind === "json") {
    body = await request.json().catch(() => null);
    if (!isRecord(body)) return json(400, { error: "invalid_json" });
    householdId = typeof body.householdId === "string" ? body.householdId.trim() : "";
  } else {
    form = (await request.formData()) as unknown as FormData;
    const value = form.get("householdId");
    householdId = typeof value === "string" ? value.trim() : "";
  }
  if (!householdId || householdId.length > 80) return json(400, { error: "household_required" });
  const allowed = await deps.entitlement.allowsCapture({ householdId });
  if (!allowed) return json(403, { error: "ai_not_included" });
  return { householdId, form, body };
}

async function readFile(form: FormData, allowed: Set<string>, maxBytes: number): Promise<ImageInput & AudioInput> {
  const file = form.get("file");
  if (!(file instanceof File)) throw new ClientInputError("file_required");
  const mediaType = file.type.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!allowed.has(mediaType)) throw new ClientInputError("unsupported_type");
  if (file.size <= 0 || file.size > maxBytes) throw new ClientInputError("file_size");
  const bytes = new Uint8Array(await file.arrayBuffer());
  return { bytes, mediaType, filename: file.name || "upload" };
}

class ClientInputError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.name = "ClientInputError";
    this.code = code;
  }
}

function failureResponse(error: unknown): Response {
  if (error instanceof ClientInputError) return json(400, { error: error.code });
  if (error instanceof CaptureFailure) {
    if (error.code === "missing_key") return json(503, { error: "missing_key" });
    if (error.code === "invalid_model_json") return json(502, { error: "invalid_model_json" });
    return json(502, { error: "mistral" });
  }
  if (error instanceof Error && (error.message === "item_name_required" || error.message === "photo_best_before_required")) {
    return json(400, { error: error.message });
  }
  console.error("capture_failed", error instanceof Error ? error.name : "unknown");
  return json(500, { error: "capture_failed" });
}

function json(status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
