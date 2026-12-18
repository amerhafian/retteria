import { readMistralEnv } from '../../../src/capture/read-env';
import { serveCapture } from '../../../src/capture/serve';

export function POST(request: Request): Promise<Response> {
  return serveCapture(request, readMistralEnv());
}
