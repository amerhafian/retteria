import { sessionCaptureDecision } from '../../src/accounts/http';
import { CaptureFailure } from '../../src/capture/mistral';
import { readMistralEnv } from '../../src/capture/read-env';
import { suggestRecipe } from '../../src/capture/recipe';

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  const decision = await sessionCaptureDecision(request);
  if (decision !== 'allowed') {
    const status = decision === 'denied' ? 403 : 401;
    return json({ error: status === 403 ? 'ai_not_included' : 'auth_required' }, status);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }
  const names =
    body && typeof body === 'object' && 'names' in body && Array.isArray((body as { names?: unknown }).names)
      ? (body as { names: unknown[] }).names.filter((name): name is string => typeof name === 'string')
      : [];
  try {
    const recipe = await suggestRecipe(readMistralEnv().MISTRAL_API_KEY ?? '', names);
    return json(recipe);
  } catch (error) {
    if (error instanceof CaptureFailure) {
      const status = error.code === 'missing_key' ? 503 : 502;
      return json({ error: error.code }, status);
    }
    return json({ error: 'capture_failed' }, 500);
  }
}
