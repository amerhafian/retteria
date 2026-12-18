import type { MistralEnv } from "./mistral";

declare const process: {
  env: {
    MISTRAL_API_KEY?: string;
    MISTRAL_API_BASE?: string;
    MISTRAL_VISION_MODEL?: string;
    MISTRAL_TRANSCRIBE_MODEL?: string;
  };
};

/** Server only. The value is never returned to the browser. */
export function readMistralEnv(): MistralEnv {
  return {
    MISTRAL_API_KEY: process.env.MISTRAL_API_KEY,
    MISTRAL_API_BASE: process.env.MISTRAL_API_BASE,
    MISTRAL_VISION_MODEL: process.env.MISTRAL_VISION_MODEL,
    MISTRAL_TRANSCRIBE_MODEL: process.env.MISTRAL_TRANSCRIBE_MODEL,
  };
}
