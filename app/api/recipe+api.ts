import { serveRecipe } from '../../src/capture/serve-recipe';

export async function POST(request: Request): Promise<Response> {
  return serveRecipe(request);
}
