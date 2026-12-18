import { captureDepsFromEnv } from "./app-deps";
import { handleCapture } from "./handler";
import type { MistralEnv } from "./mistral";

export function captureAllowed(phase: string | null, consent: string | null): boolean {
  return consent === "yes" && (phase === "trial" || phase === "subscribed");
}

export function serveCapture(request: Request, env: MistralEnv): Promise<Response> {
  const allowed = captureAllowed(request.headers.get("x-retteria-phase"), request.headers.get("x-retteria-consent"));
  try {
    return handleCapture(request, captureDepsFromEnv(env, allowed));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "mistral_base_must_be_eu") {
      return Promise.resolve(Response.json({ error: "mistral_base_must_be_eu" }, { status: 500 }));
    }
    return Promise.resolve(Response.json({ error: "capture_failed" }, { status: 500 }));
  }
}
