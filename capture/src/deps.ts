import { createEuExtractor, type MistralEnv } from "./mistral.ts";
import type { AiEntitlement, CaptureDeps, StockSink } from "./types.ts";

export function createEuCaptureDeps(
  env: MistralEnv,
  entitlement: AiEntitlement,
  stock: StockSink | null,
  fetchImpl: typeof fetch = fetch,
): CaptureDeps {
  const extractor = createEuExtractor(env, fetchImpl);
  return {
    entitlement,
    stock,
    extractPhoto: (image) => extractor.extractPhoto(image),
    extractDictation: (audio) => extractor.extractDictation(audio),
    fake: false,
    speech: "mistral-eu",
    aiConfigured: true,
  };
}
