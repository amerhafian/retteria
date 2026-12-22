import type { InventoryItem } from '../roles/data/types';
import { peekAccountService, withAccounts } from './runtime';
import type { AccountView } from './service';

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function bearerToken(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match?.[1]?.trim() || null;
}

export async function sessionCaptureDecision(request: Request): Promise<'anonymous' | 'allowed' | 'denied' | 'unauthorized'> {
  const token = bearerToken(request);
  if (!token) return 'anonymous';
  try {
    const access = (await peekAccountService()).access(token);
    if (!access) return 'unauthorized';
    return access.consent && (access.phase === 'trial' || access.phase === 'subscribed') ? 'allowed' : 'denied';
  } catch {
    return 'unauthorized';
  }
}

export async function handleBackend(request: Request): Promise<Response> {
  if (request.method === 'GET') {
    const token = bearerToken(request);
    if (!token) return json({ error: 'Bitte erneut anmelden.' }, 401);
    const view = (await peekAccountService()).view(token);
    if (!view) return json({ error: 'Bitte erneut anmelden.' }, 401);
    return json({ view });
  }
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  let body: Record<string, unknown>;
  try {
    const parsed = (await request.json()) as unknown;
    if (!parsed || typeof parsed !== 'object') return json({ error: 'invalid_json' }, 400);
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }
  const action = typeof body.action === 'string' ? body.action : '';
  const token = bearerToken(request);
  try {
    const result = await withAccounts(async (service) => {
      if (action === 'register') return service.register(stringField(body, 'username'), stringField(body, 'password'));
      if (action === 'login') return service.login(stringField(body, 'username'), stringField(body, 'password'));
      if (!token) return { ok: false as const, error: 'Bitte erneut anmelden.' };
      if (action === 'logout') {
        service.logout(token);
        return { ok: true as const, token: '', view: null };
      }
      if (action === 'consent') return service.setConsent(token, body.consent === true);
      if (action === 'createHousehold') return service.createHousehold(token, stringField(body, 'name'));
      if (action === 'createCode') return service.createCode(token, stringField(body, 'role'));
      if (action === 'join') return service.join(token, stringField(body, 'code'));
      if (action === 'saveItems') return service.saveItems(token, readItems(body.items));
      if (action === 'removeMember') return service.removeMember(token, stringField(body, 'userId'));
      if (action === 'setRole') return service.setRole(token, stringField(body, 'userId'), stringField(body, 'role'));
      if (action === 'deleteHousehold') return service.deleteHousehold(token);
      if (action === 'deleteAccount') return service.deleteAccount(token);
      return { ok: false as const, error: 'Diese Aktion gibt es nicht.' };
    });
    if (!result.ok) return json({ error: result.error }, action === 'register' || action === 'login' ? 400 : 403);
    return json({ token: result.token, view: result.view });
  } catch (error) {
    console.error(error);
    return json({ error: 'Die Daten konnten nicht gespeichert werden.' }, 500);
  }
}

function stringField(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === 'string' ? value : '';
}

function readItems(value: unknown): InventoryItem[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is InventoryItem => {
    if (!item || typeof item !== 'object') return false;
    const record = item as Partial<InventoryItem>;
    return (
      typeof record.id === 'string' &&
      typeof record.householdId === 'string' &&
      typeof record.name === 'string' &&
      typeof record.quantity === 'string' &&
      (record.expiresOn === null || typeof record.expiresOn === 'string') &&
      typeof record.status === 'string' &&
      typeof record.createdBy === 'string' &&
      typeof record.updatedBy === 'string' &&
      typeof record.createdAt === 'string' &&
      typeof record.updatedAt === 'string'
    );
  });
}

export type BackendResult =
  | { ok: true; token: string; view: AccountView | null }
  | { ok: false; error: string };
