import { LiveSecretRejectedError } from "./errors.ts";

const SECRET_PATTERN =
  /(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]+|whsec_[A-Za-z0-9]+|AKIA[0-9A-Z]{16}/;

export function assertNoProviderSecrets(value: unknown): void {
  walk(value, new Set());
}

function walk(value: unknown, seen: Set<object>): void {
  if (typeof value === "string") {
    if (SECRET_PATTERN.test(value)) throw new LiveSecretRejectedError();
    return;
  }
  if (value === null || typeof value !== "object") return;
  if (seen.has(value)) return;
  seen.add(value);
  if (Array.isArray(value)) {
    for (const item of value) walk(item, seen);
    return;
  }
  for (const key of Object.keys(value)) {
    if (SECRET_PATTERN.test(key)) throw new LiveSecretRejectedError();
    walk((value as Record<string, unknown>)[key], seen);
  }
}
