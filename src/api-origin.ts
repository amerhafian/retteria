declare const process: { env: { EXPO_PUBLIC_API_ORIGIN?: string } };

/** Absolute origin for a native build. Web keeps a relative path, because the Expo server is the page. */
export function resolveApiUrl(path: string, platform: string, origin: string | undefined): string {
  if (!path.startsWith('/')) throw new Error('api_path');
  if (platform === 'web') return path;
  const base = (origin ?? '').trim().replace(/\/$/, '');
  if (!/^https?:\/\/[^/]+/i.test(base)) throw new Error('api_origin_missing');
  return `${base}${path}`;
}

export function configuredApiOrigin(): string | undefined {
  return process.env.EXPO_PUBLIC_API_ORIGIN;
}
