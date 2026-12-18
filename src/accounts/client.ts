import type { AccountView } from './service';

const TOKEN_KEY = 'retteria-session';

export function readSessionToken(): string | null {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function writeSessionToken(token: string | null): void {
  if (typeof localStorage === 'undefined') return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function accountRequest(
  token: string | null,
  body?: Record<string, unknown>,
): Promise<{ ok: true; token: string; view: AccountView | null } | { ok: false; error: string }> {
  let response: Response;
  try {
    response = await fetch('/api/backend', {
      method: body ? 'POST' : 'GET',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    return { ok: false, error: 'Der Server ist nicht erreichbar.' };
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return { ok: false, error: 'Der Server ist nicht erreichbar.' };
  }
  if (!response.ok) {
    const error =
      payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : 'Das hat nicht geklappt.';
    return { ok: false, error };
  }
  if (!payload || typeof payload !== 'object' || !('view' in payload)) {
    return { ok: false, error: 'Das hat nicht geklappt.' };
  }
  const view = payload.view as AccountView | null;
  const next = 'token' in payload && typeof payload.token === 'string' ? payload.token : (token ?? '');
  return { ok: true, token: next, view };
}
