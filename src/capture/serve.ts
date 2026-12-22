import { sessionCaptureDecision } from "../accounts/http";
import { captureDepsFromEnv } from "./app-deps";
import { handleCapture } from "./handler";
import type { MistralEnv } from "./mistral";

export function captureAllowed(phase: string | null, consent: string | null): boolean {
  return consent === "yes" && (phase === "trial" || phase === "subscribed");
}

export async function serveCapture(request: Request, env: MistralEnv): Promise<Response> {
  const url = new URL(request.url);
  const health = request.method === "GET" && url.pathname === "/api/capture/health";
  if (!health) {
    const decision = await sessionCaptureDecision(request);
    if (decision !== "allowed") {
      const status = decision === "denied" ? 403 : 401;
      const error = decision === "denied" ? "ai_not_included" : "auth_required";
      return Response.json({ error }, { status });
    }
  }
  try {
    return handleCapture(request, captureDepsFromEnv(env, true));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "mistral_base_must_be_eu") {
      return Promise.resolve(Response.json({ error: "mistral_base_must_be_eu" }, { status: 500 }));
    }
    return Promise.resolve(Response.json({ error: "capture_failed" }, { status: 500 }));
  }
}
