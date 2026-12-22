import { bearerToken, sessionCaptureDecision } from "../accounts/http";
import { peekAccountService } from "../accounts/runtime";
import { berlinToday } from "../domain";
import { CaptureFailure } from "./mistral";
import { readMistralEnv } from "./read-env";
import { openRecipeStock, suggestRecipe, type RecipeStockItem } from "./recipe";

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Recipe ideas come from the signed-in household stock, never from client-supplied names. */
export async function householdRecipeStock(request: Request): Promise<RecipeStockItem[] | null> {
  const token = bearerToken(request);
  if (!token) return null;
  const view = (await peekAccountService()).view(token);
  if (!view) return null;
  return openRecipeStock(
    view.household.items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      expiresOn: item.expiresOn,
      status: item.status,
    })),
  );
}

export async function serveRecipe(request: Request, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const decision = await sessionCaptureDecision(request);
  if (decision !== "allowed") {
    const status = decision === "denied" ? 403 : 401;
    return json({ error: status === 403 ? "ai_not_included" : "auth_required" }, status);
  }
  const stock = await householdRecipeStock(request);
  if (!stock) return json({ error: "auth_required" }, 401);
  if (stock.length === 0) return json({ error: "empty_stock" }, 400);
  try {
    const recipe = await suggestRecipe(readMistralEnv().MISTRAL_API_KEY ?? "", stock, fetchImpl, berlinToday());
    return json(recipe);
  } catch (error) {
    if (error instanceof CaptureFailure) {
      const status = error.code === "missing_key" ? 503 : 502;
      return json({ error: error.code }, status);
    }
    return json({ error: "capture_failed" }, 500);
  }
}
