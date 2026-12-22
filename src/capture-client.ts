import { Platform } from 'react-native';
import { authorizationHeader } from './accounts/session';
import { configuredApiOrigin, resolveApiUrl } from './api-origin';
import { normalizeCommittedItem } from './capture/policy';
import type { CaptureDraft, CaptureItem, CaptureSource } from './capture/types';

export type CaptureUpload =
  | { kind: 'blob'; file: Blob; filename: string }
  | { kind: 'uri'; uri: string; filename: string; type: string };

function apiUrl(path: string): string {
  return resolveApiUrl(path, Platform.OS, configuredApiOrigin());
}

function originError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message === 'api_origin_missing') {
    return 'Diese App braucht einen API-Server. Der Build hat keinen gesetzt.';
  }
  return fallback;
}

export type { CaptureDraft, CaptureItem, CaptureSource };

const errors: Record<string, string> = {
  missing_key: 'Auf dem Server liegt kein Mistral-Schlüssel. Es wurde kein Modell aufgerufen.',
  mistral: 'Mistral in der EU hat die Anfrage nicht angenommen.',
  invalid_model_json: 'Mistral hat keine lesbare Antwort geliefert.',
  ai_not_included: 'Foto und Diktat gibt es in der Probe und im Abo, und nur mit Einwilligung.',
  file_required: 'Bitte eine Datei wählen.',
  unsupported_type: 'Dieser Dateityp wird nicht gelesen.',
  file_size: 'Die Datei ist leer oder zu groß.',
  household_required: 'Der Haushalt fehlt.',
  mistral_base_must_be_eu: 'Mistral darf nur über den EU-Dienst aufgerufen werden.',
  capture_failed: 'Die Auswertung ist fehlgeschlagen.',
  empty_stock: 'Der Bestand ist leer. Ohne Zutaten gibt es keine Rezeptidee.',
  auth_required: 'Bitte erneut anmelden.',
};

const recipeErrors: Record<string, string> = {
  missing_key: 'Auf dem Server liegt kein Mistral-Schlüssel. Es wurde kein Modell aufgerufen.',
  mistral: 'Mistral in der EU hat die Anfrage nicht angenommen.',
  invalid_model_json: 'Mistral hat keine lesbare Antwort geliefert.',
  ai_not_included: 'Die Rezeptidee gibt es in der Probe und im Abo, und nur mit Einwilligung.',
  empty_stock: 'Der Bestand ist leer. Ohne Zutaten gibt es keine Rezeptidee.',
  auth_required: 'Bitte erneut anmelden.',
  mistral_base_must_be_eu: 'Mistral darf nur über den EU-Dienst aufgerufen werden.',
  capture_failed: 'Die Rezeptidee ist nicht verfügbar.',
};

export function recipeErrorText(code: string | undefined): string {
  if (!code) return 'Die Rezeptidee ist nicht verfügbar.';
  return recipeErrors[code] ?? 'Die Rezeptidee ist nicht verfügbar.';
}

export function captureErrorText(code: string | undefined): string {
  if (!code) return 'Die Auswertung ist nicht erreichbar.';
  return errors[code] ?? 'Die Auswertung ist nicht erreichbar.';
}

export async function readCaptureHealth(): Promise<{ aiConfigured: boolean; eu: string } | null> {
  try {
    const response = await fetch(apiUrl('/api/capture/health'), {
      headers: authorizationHeader(),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { aiConfigured?: unknown; eu?: unknown };
    if (typeof body.aiConfigured !== 'boolean' || typeof body.eu !== 'string') return null;
    return { aiConfigured: body.aiConfigured, eu: body.eu };
  } catch {
    return null;
  }
}

export async function requestCapture(input: {
  kind: 'photo' | 'dictation';
  upload: CaptureUpload;
  householdId: string;
  phase: string;
  consent: boolean;
}): Promise<{ ok: true; draft: CaptureDraft } | { ok: false; error: string }> {
  const body = new FormData();
  body.append('householdId', input.householdId);
  appendUpload(body, input.upload);
  let response: Response;
  try {
    response = await fetch(apiUrl(input.kind === 'photo' ? '/api/capture/photo' : '/api/capture/dictation'), {
      method: 'POST',
      headers: authorizationHeader(),
      body,
    });
  } catch (error) {
    return { ok: false, error: originError(error, captureErrorText(undefined)) };
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return { ok: false, error: captureErrorText(undefined) };
  }
  if (!response.ok) {
    const code = payload && typeof payload === 'object' && 'error' in payload ? String((payload as { error: unknown }).error) : '';
    return { ok: false, error: captureErrorText(code) };
  }
  if (!isDraft(payload)) return { ok: false, error: captureErrorText('invalid_model_json') };
  return { ok: true, draft: payload };
}

export async function requestRecipe(input: {
  phase: string;
  consent: boolean;
}): Promise<{ ok: true; title: string; text: string } | { ok: false; error: string }> {
  let response: Response;
  try {
    response = await fetch(apiUrl('/api/recipe'), {
      method: 'POST',
      headers: {
        ...authorizationHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
  } catch (error) {
    return { ok: false, error: originError(error, 'Die Rezeptidee ist nicht verfügbar.') };
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return { ok: false, error: 'Die Rezeptidee ist nicht verfügbar.' };
  }
  if (!response.ok || !payload || typeof payload !== 'object') {
    const code = payload && typeof payload === 'object' && 'error' in payload ? String((payload as { error: unknown }).error) : '';
    return { ok: false, error: recipeErrorText(code) };
  }
  const title = 'title' in payload && typeof payload.title === 'string' ? payload.title : '';
  const text = 'text' in payload && typeof payload.text === 'string' ? payload.text : '';
  if (!title || !text) return { ok: false, error: 'Die Rezeptidee ist nicht verfügbar.' };
  return { ok: true, title, text };
}

export function acceptDraft(
  source: CaptureSource,
  items: CaptureItem[],
): { ok: true; items: CaptureItem[] } | { ok: false; error: string } {
  try {
    return { ok: true, items: items.map((item) => normalizeCommittedItem(item, source)) };
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'item_name_required') return { ok: false, error: 'Name fehlt.' };
    if (message === 'photo_best_before_required') return { ok: false, error: 'Beim Foto fehlt das Datum.' };
    return { ok: false, error: 'Die Position ist unvollständig.' };
  }
}

function appendUpload(body: FormData, upload: CaptureUpload) {
  if (upload.kind === 'blob') {
    body.append('file', upload.file, upload.filename);
    return;
  }
  body.append('file', { uri: upload.uri, name: upload.filename, type: upload.type } as unknown as Blob);
}

function isDraft(value: unknown): value is CaptureDraft {
  if (!value || typeof value !== 'object') return false;
  const body = value as { source?: unknown; items?: unknown; needsConfirmation?: unknown; transcript?: unknown };
  if (body.source !== 'photo' && body.source !== 'dictation') return false;
  if (typeof body.needsConfirmation !== 'boolean') return false;
  if (body.transcript !== null && typeof body.transcript !== 'string') return false;
  return Array.isArray(body.items);
}
