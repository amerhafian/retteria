import { handleBackend } from '../../src/accounts/http';

export function GET(request: Request): Promise<Response> {
  return handleBackend(request);
}

export function POST(request: Request): Promise<Response> {
  return handleBackend(request);
}
