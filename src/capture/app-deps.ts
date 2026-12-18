import { createEuExtractor, CaptureFailure, type MistralEnv } from "./mistral";
import type { CaptureDeps } from "./types";

/**
 * Builds the EU capture dependencies for the Expo server route.
 * A missing key does not call Mistral. The route answers with missing_key instead.
 */
export function captureDepsFromEnv(env: MistralEnv, allowed: boolean): CaptureDeps {
  const entitlement = { allowsCapture: () => allowed };
  try {
    const extractor = createEuExtractor(env);
    return {
      entitlement,
      stock: null,
      extractPhoto: (image) => extractor.extractPhoto(image),
      extractDictation: (audio) => extractor.extractDictation(audio),
      fake: false,
      speech: "mistral-eu",
      aiConfigured: true,
    };
  } catch (error) {
    if (!(error instanceof CaptureFailure) || error.code !== "missing_key") throw error;
    return {
      entitlement,
      stock: null,
      extractPhoto: () => Promise.reject(new CaptureFailure("missing_key")),
      extractDictation: () => Promise.reject(new CaptureFailure("missing_key")),
      fake: false,
      speech: "mistral-eu",
      aiConfigured: false,
    };
  }
}
