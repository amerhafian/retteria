import { readMistralEnv } from '../../../src/capture/read-env';
import { serveCapture } from '../../../src/capture/serve';

export function GET(request: Request): Promise<Response> {
  const url = new URL(request.url, 'http://localhost');
  url.pathname = '/api/capture/health';
  return serveCapture(new Request(url, { method: 'GET', headers: request.headers }), readMistralEnv());
}
