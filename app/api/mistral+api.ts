import { berlinToday } from '../../src/domain';
import { cleanTranscript, isConfigured, stubPayload, stubStatus } from '../../src/mistral-stub';

function configured(): boolean {
  return isConfigured(process.env.MISTRAL_API_KEY);
}

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function GET(): Response {
  return json(stubStatus(configured()));
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'JSON erwartet.' }, 400);
  }
  const mode = body && typeof body === 'object' && 'mode' in body ? (body as { mode?: unknown }).mode : undefined;
  if (mode !== 'foto' && mode !== 'diktat') return json({ error: 'mode muss foto oder diktat sein.' }, 400);
  const transcript = body && typeof body === 'object' && 'transcript' in body ? (body as { transcript?: unknown }).transcript : undefined;
  return json(stubPayload(mode, configured(), cleanTranscript(transcript), berlinToday()));
}
