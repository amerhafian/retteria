import { parseDate } from './domain';

export type CapturedItem = {
  name: string;
  quantity: string;
  expiresOn: string;
  uncertain: boolean;
};

export type CaptureResult = {
  message: string;
  heard: string | null;
  items: CapturedItem[];
};

function isCapture(data: unknown, mode: 'foto' | 'diktat'): data is CaptureResult & { stub: true; mode: typeof mode } {
  if (!data || typeof data !== 'object') return false;
  const body = data as Record<string, unknown>;
  if (body.stub !== true || body.provider !== 'mistral' || body.mode !== mode) return false;
  if (typeof body.message !== 'string' || !body.message.includes('Mistral-Stub')) return false;
  if (body.heard !== null && typeof body.heard !== 'string') return false;
  if (!Array.isArray(body.items) || body.items.length === 0) return false;
  return body.items.every((item) => {
    if (!item || typeof item !== 'object') return false;
    const row = item as Record<string, unknown>;
    return (
      typeof row.name === 'string' &&
      row.name.trim().length > 0 &&
      typeof row.quantity === 'string' &&
      row.quantity.trim().length > 0 &&
      typeof row.expiresOn === 'string' &&
      parseDate(row.expiresOn) !== null &&
      typeof row.uncertain === 'boolean'
    );
  });
}

export async function askMistral(mode: 'foto' | 'diktat', transcript: string): Promise<CaptureResult> {
  let response: Response;
  try {
    response = await fetch('/api/mistral', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, transcript }),
    });
  } catch {
    throw new Error('Der Mistral-Stub ist nicht erreichbar.');
  }
  if (!response.ok) throw new Error('Der Mistral-Stub ist nicht erreichbar.');
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error('Der Mistral-Stub ist nicht erreichbar.');
  }
  if (!isCapture(data, mode)) throw new Error('Unerwartete Antwort vom Mistral-Stub.');
  return {
    message: data.message,
    heard: data.heard,
    items: data.items.map((item) => ({
      name: item.name.trim(),
      quantity: item.quantity.trim(),
      expiresOn: item.expiresOn,
      uncertain: item.uncertain,
    })),
  };
}
