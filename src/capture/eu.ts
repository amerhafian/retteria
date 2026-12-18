/** Inference host that Mistral documents as processing inside EU and EFTA. */
export const MISTRAL_EU_ORIGIN = "https://api.eu.mistral.ai";

/**
 * Regional endpoints do not commit the control plane (keys, billing) to the EU.
 * Inference inputs and outputs for this origin are the part that stays in-region.
 * There is no per-request training switch. Opt out in the Mistral admin panel
 * under Privacy → Anonymous improvement data, and request zero data retention
 * for the stateless chat and transcription endpoints. This module never calls
 * the global host, the Files API, agents, or conversations.
 */
export function euOrigin(raw?: string): string {
  const value = (raw ?? MISTRAL_EU_ORIGIN).trim().replace(/\/+$/, "");
  if (value !== MISTRAL_EU_ORIGIN) {
    throw new Error("mistral_base_must_be_eu");
  }
  return value;
}
