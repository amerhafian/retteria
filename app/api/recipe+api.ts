import { CaptureFailure } from '../../src/capture/mistral';
import { readMistralEnv } from '../../src/capture/read-env';
import { suggestRecipe } from '../../src/capture/recipe';
import { captureAllowed } from '../../src/capture/serve';

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  if (!captureAllowed(request.headers.get('x-retteria-phase'), request.headers.get('x-retteria-consent'))) {
    return json({ error: 'ai_not_included' }, 403);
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
