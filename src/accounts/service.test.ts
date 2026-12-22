import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { sampleProducts } from '../domain';
import { freeSubscription, trialSubscription } from '../subscription/preview-states';
import { entitlementsFor } from '../subscription/entitlements';
import { handleBackend, sessionCaptureDecision } from './http';
import { reminderList } from './reminders';
import { AccountService, type AccountView } from './service';

const folder = mkdtempSync(join(tmpdir(), 'retteria-accounts-'));
const file = join(folder, 'retteria.json');

before(() => {
  process.env.RETTERIA_DATA = file;
});

after(() => {
  delete process.env.RETTERIA_DATA;
  rmSync(folder, { recursive: true, force: true });
});

test('reminders stay inside the window, for owner and member, and only during trial or paid', () => {
  const now = new Date('2026-12-18T12:00:00.000Z');
  const products = sampleProducts('2026-12-18');
  const trial = trialSubscription('haus', now);
  assert.deepEqual(
    reminderList(products, 'mitglied', trial, now).map((product) => product.name),
    ['Milch', 'Tomaten', 'Joghurt', 'Spinat'],
  );
  assert.deepEqual(reminderList(products, 'inhaber', trial, now).map((product) => product.name), [
    'Milch',
    'Tomaten',
    'Joghurt',
    'Spinat',
  ]);
  assert.deepEqual(reminderList(products, 'leser', trial, now), []);
  const free = freeSubscription('haus', now);
  assert.deepEqual(reminderList(products, 'mitglied', free, now), []);
  const afterTrial = entitlementsFor(free, now);
  assert.equal(afterTrial.reminders, false);
  assert.equal(afterTrial.photo, false);
  assert.equal(afterTrial.dictation, false);
});

test('account, consent, invite code, export, and delete survive a new process', async () => {
  const ada = await call('POST', null, { action: 'register', username: 'Ada', password: 'password12' });
  assert.equal(ada.status, 200);
  const adaToken = tokenOf(ada.body);
  const created = await call('POST', adaToken, { action: 'createHousehold', name: 'Zuhause' });
  const createdView = viewOf(created.body);
  const householdId = createdView.household.households[0]?.id ?? '';
  assert.ok(householdId);
  assert.equal(createdView.role, 'inhaber');
  assert.equal(createdView.phase, 'trial');

  const blocked = await call('POST', adaToken, {
    action: 'saveItems',
    items: [item(householdId, createdView.account.id, 'milch')],
  });
  assert.equal(blocked.status, 403);
  assert.match(text(blocked.body), /Einwilligung/);

  const consent = await call('POST', adaToken, { action: 'consent', consent: true });
  const consentView = viewOf(consent.body);
  assert.equal(consentView.account.consent, true);
  const record = consentView.export.consent as { username?: string; at?: string; granted?: boolean; scope?: string[] };
  assert.equal(record.username, 'ada');
  assert.equal(record.granted, true);
  assert.equal(typeof record.at, 'string');
  assert.deepEqual(record.scope, ['bestand', 'foto', 'diktat', 'rezept']);
  const denied = await sessionCaptureDecision(authorized(adaToken));
  assert.equal(denied, 'allowed');

  const saved = await call('POST', adaToken, {
    action: 'saveItems',
    items: [item(householdId, createdView.account.id, 'milch')],
  });
  assert.equal(viewOf(saved.body).household.items[0]?.name, 'Milch');
  assert.equal(JSON.stringify(viewOf(saved.body).export).includes('passwordHash'), false);

  const reloaded = AccountService.fromJSON(JSON.parse(readFileSync(file, 'utf8')));
  const again = reloaded.view(adaToken);
  assert.equal(again?.household.items[0]?.name, 'Milch');
  assert.equal(again?.account.consent, true);

  const code = await call('POST', adaToken, { action: 'createCode', role: 'leser' });
  const invite = viewOf(code.body).codes[0]?.code ?? '';
  assert.equal(invite.length, 8);

  const ben = await call('POST', null, { action: 'register', username: 'ben', password: 'password12' });
  const benToken = tokenOf(ben.body);
  const joined = await call('POST', benToken, { action: 'join', code: invite.toLowerCase() });
  const benView = viewOf(joined.body);
  assert.equal(benView.role, 'leser');
  assert.equal(benView.household.items[0]?.name, 'Milch');
  assert.equal(benView.codes.length, 0);
  const reused = await call('POST', benToken, { action: 'join', code: invite });
  assert.equal(reused.status, 403);

  const removed = await call('POST', adaToken, { action: 'deleteHousehold' });
  assert.equal(viewOf(removed.body).household.items.length, 0);
  const benAfter = await call('GET', benToken);
  assert.equal(viewOf(benAfter.body).role, null);
  assert.equal(viewOf(benAfter.body).household.items.length, 0);

  const gone = await call('POST', adaToken, { action: 'deleteAccount' });
  assert.equal(gone.status, 200);
  const login = await call('POST', null, { action: 'login', username: 'ada', password: 'password12' });
  assert.equal(login.status, 400);
  const stored = readFileSync(file, 'utf8');
  assert.equal(stored.includes('Ada') || stored.includes('"ada"'), false);
});

test('register and login create a missing data directory and write the account file', async () => {
  const nested = join(folder, 'fresh', 'retteria.json');
  process.env.RETTERIA_DATA = nested;
  try {
    const registered = await call('POST', null, {
      action: 'register',
      username: 'lk-kl67',
      password: 'dfgdfgdfgdfgdfgdfgdfg',
    });
    assert.equal(registered.status, 200);
    const stored = JSON.parse(readFileSync(nested, 'utf8')) as { accounts: { username: string }[] };
    assert.equal(
      stored.accounts.some((account) => account.username === 'lk-kl67'),
      true,
    );
    const login = await call('POST', null, {
      action: 'login',
      username: 'lk-kl67',
      password: 'dfgdfgdfgdfgdfgdfgdfg',
    });
    assert.equal(login.status, 200);
  } finally {
    process.env.RETTERIA_DATA = file;
  }
});

test('two members cannot drop each other when they write at once', async () => {
  const [left, right] = await Promise.all([
    call('POST', null, { action: 'register', username: 'cecil', password: 'password12' }),
    call('POST', null, { action: 'register', username: 'dora', password: 'password12' }),
  ]);
  assert.equal(left.status, 200);
  assert.equal(right.status, 200);
  const stored = readFileSync(file, 'utf8');
  assert.match(stored, /"cecil"/);
  assert.match(stored, /"dora"/);
});

function item(householdId: string, accountId: string, id: string) {
  return {
    id,
    householdId,
    name: 'Milch',
    quantity: '1 L',
    expiresOn: '2026-12-18',
    status: 'aktiv',
    createdBy: accountId,
    updatedBy: accountId,
    createdAt: '2026-12-18T00:00:00.000Z',
    updatedAt: '2026-12-18T00:00:00.000Z',
  };
}

function authorized(token: string): Request {
  return new Request('http://localhost/api/backend', { headers: { authorization: `Bearer ${token}` } });
}

async function call(
  method: 'GET' | 'POST',
  token: string | null,
  body?: Record<string, unknown>,
): Promise<{ status: number; body: unknown }> {
  const response = await handleBackend(
    new Request('http://localhost/api/backend', {
      method,
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    }),
  );
  return { status: response.status, body: await response.json() };
}

function tokenOf(body: unknown): string {
  assert.ok(body && typeof body === 'object' && 'token' in body && typeof body.token === 'string');
  return body.token;
}

function viewOf(body: unknown): AccountView {
  assert.ok(body && typeof body === 'object' && 'view' in body && body.view && typeof body.view === 'object');
  return body.view as AccountView;
}

function text(body: unknown): string {
  return body && typeof body === 'object' && 'error' in body ? String(body.error) : '';
}
