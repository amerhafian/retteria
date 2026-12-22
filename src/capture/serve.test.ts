import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { handleBackend } from '../accounts/http';
import { readAccountFile, writeAccountFile } from '../accounts/disk';
import { captureDepsFromEnv } from './app-deps';
import { recipeStockMessage, suggestRecipe } from './recipe';
import { serveRecipe } from './serve-recipe';
import { serveCapture } from './serve';

const folder = mkdtempSync(join(tmpdir(), 'retteria-capture-'));

before(() => {
  process.env.RETTERIA_DATA = join(folder, 'retteria.json');
});

after(() => {
  delete process.env.RETTERIA_DATA;
  rmSync(folder, { recursive: true, force: true });
});

describe('server capture', () => {
  it('reports capture health without a session and without the key', async () => {
    const response = await serveCapture(new Request('http://app.test/api/capture/health'), {
      MISTRAL_API_KEY: 'test-key',
    });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.eu, 'https://api.eu.mistral.ai');
    assert.equal(body.aiConfigured, true);
    assert.equal(JSON.stringify(body).includes('test-key'), false);
  });

  it('fails clearly when the EU key is missing and does not call Mistral', async () => {
    let called = false;
    const deps = captureDepsFromEnv({}, true);
    assert.equal(deps.aiConfigured, false);
    await assert.rejects(deps.extractPhoto({ bytes: Uint8Array.from([1]), mediaType: 'image/png', filename: 'a.png' }), /missing_key/);
    assert.equal(called, false);

    const open = await serveCapture(photoRequest(null), {});
    assert.equal(open.status, 401);

    const token = await account('ada', true);
    const response = await serveCapture(photoRequest(token), {});
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'missing_key' });
  });

  it('refuses photo and dictation outside the trial or without stored consent', async () => {
    const headersOnly = await serveCapture(
      photoRequest(null, { 'x-retteria-phase': 'trial', 'x-retteria-consent': 'yes' }),
      { MISTRAL_API_KEY: 'test-key' },
    );
    assert.equal(headersOnly.status, 401);

    const pending = await account('ben', false);
    const noConsent = await serveCapture(photoRequest(pending), { MISTRAL_API_KEY: 'test-key' });
    assert.equal(noConsent.status, 403);
    assert.deepEqual(await noConsent.json(), { error: 'ai_not_included' });

    const token = await account('cara', true);
    const stored = await readAccountFile();
    assert.ok(stored.subscriptions.length > 0);
    for (const subscription of stored.subscriptions) {
      subscription.trialStartedAt = '1999-01-01T00:00:00.000Z';
      subscription.trialEndsAt = '1999-02-01T00:00:00.000Z';
    }
    await writeAccountFile(stored);
    const expired = await serveCapture(photoRequest(token), { MISTRAL_API_KEY: 'test-key' });
    assert.equal(expired.status, 403);
  });

  it('asks Mistral in the EU for a recipe and refuses a missing key first', async () => {
    let called = false;
    await assert.rejects(suggestRecipe('', ['Milch'], async () => {
      called = true;
      return new Response('no');
    }), /missing_key/);
    assert.equal(called, false);

    const recipe = await suggestRecipe('test-key', ['Milch', 'Reis'], async (url, init) => {
      assert.equal(String(url), 'https://api.eu.mistral.ai/v1/chat/completions');
      const payload = JSON.parse(String(init?.body ?? '{}')) as {
        response_format?: { json_schema?: { schema?: unknown; schema_definition?: unknown } };
      };
      assert.equal(payload.response_format?.json_schema?.schema_definition, undefined);
      assert.equal(typeof payload.response_format?.json_schema?.schema, 'object');
      return Response.json({ choices: [{ message: { content: JSON.stringify({ title: 'Milchreis', text: 'Reis in Milch köcheln.' }) } }] });
    });
    assert.equal(recipe.title, 'Milchreis');
  });

  it('builds the recipe prompt from household stock and ignores invented client names', async () => {
    const token = await account('rezept', true);
    const view = await handleBackend(
      new Request('http://localhost/api/backend', { headers: { authorization: `Bearer ${token}` } }),
    );
    const body = (await view.json()) as {
      view?: { account?: { id?: string }; household?: { households?: Array<{ id: string }> } };
    };
    const householdId = body.view?.household?.households?.[0]?.id ?? '';
    const accountId = body.view?.account?.id ?? '';
    const now = '2026-12-22T08:00:00.000Z';
    await handleBackend(
      jsonRequest(token, {
        action: 'saveItems',
        items: [
          {
            id: 'milch',
            householdId,
            name: 'Milch',
            quantity: '1 L',
            expiresOn: '2026-12-22',
            status: 'aktiv',
            createdBy: accountId,
            updatedBy: accountId,
            createdAt: now,
            updatedAt: now,
          },
          {
            id: 'reis',
            householdId,
            name: 'Reis',
            quantity: '1 kg',
            expiresOn: '2027-06-01',
            status: 'aktiv',
            createdBy: accountId,
            updatedBy: accountId,
            createdAt: now,
            updatedAt: now,
          },
        ],
      }),
    );

    process.env.MISTRAL_API_KEY = 'test-key';
    const response = await serveRecipe(
      new Request('http://app.test/api/recipe', {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ names: ['Einhornsteak'] }),
      }),
      async (url, init) => {
        assert.equal(String(url), 'https://api.eu.mistral.ai/v1/chat/completions');
        const payload = JSON.parse(String(init?.body ?? '{}')) as { messages?: Array<{ content?: string }> };
        const prompt = payload.messages?.map((message) => message.content).join('\n') ?? '';
        assert.match(prompt, /Milch/);
        assert.match(prompt, /Reis/);
        assert.equal(prompt.includes('Einhornsteak'), false);
        return Response.json({
          choices: [{ message: { content: JSON.stringify({ title: 'Milchreis', text: 'Reis in Milch köcheln.' }) } }],
        });
      },
    );
    delete process.env.MISTRAL_API_KEY;
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { title: 'Milchreis', text: 'Reis in Milch köcheln.' });
  });

  it('names soon-to-expire stock before the rest of the household', () => {
    const message = recipeStockMessage(
      [
        { name: 'Reis', quantity: '1 kg', expiresOn: '2027-06-01', status: 'aktiv' },
        { name: 'Milch', quantity: '1 L', expiresOn: '2026-12-22', status: 'aktiv' },
        { name: 'Brot', quantity: '1 Stück', expiresOn: '2026-12-20', status: 'verbraucht' },
      ],
      '2026-12-22',
    );
    assert.equal(message, 'Bald ablaufend: Milch (1 L). Weiterer Bestand: Reis (1 kg). Verwende die bald ablaufenden Zutaten.');
  });
});

async function account(username: string, consent: boolean): Promise<string> {
  const registered = await handleBackend(
    new Request('http://localhost/api/backend', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'register', username, password: 'password12' }),
    }),
  );
  const body = (await registered.json()) as { token?: string };
  const token = body.token ?? '';
  await handleBackend(jsonRequest(token, { action: 'createHousehold', name: 'Zuhause' }));
  if (consent) await handleBackend(jsonRequest(token, { action: 'consent', consent: true }));
  return token;
}

function jsonRequest(token: string, body: Record<string, unknown>): Request {
  return new Request('http://localhost/api/backend', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function photoRequest(token: string | null, extra?: Record<string, string>): Request {
  const form = new FormData();
  form.set('householdId', 'haus');
  form.set('file', new File([Uint8Array.from([1, 2, 3])], 'm.png', { type: 'image/png' }));
  return new Request('http://app.test/api/capture/photo', {
    method: 'POST',
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...extra,
    },
    body: form,
  });
}
