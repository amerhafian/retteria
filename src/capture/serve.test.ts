import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { captureDepsFromEnv } from './app-deps';
import { suggestRecipe } from './recipe';
import { serveCapture } from './serve';

describe('server capture', () => {
  it('fails clearly when the EU key is missing and does not call Mistral', async () => {
    let called = false;
    const deps = captureDepsFromEnv({}, true);
    assert.equal(deps.aiConfigured, false);
    await assert.rejects(deps.extractPhoto({ bytes: Uint8Array.from([1]), mediaType: 'image/png', filename: 'a.png' }), /missing_key/);
    assert.equal(called, false);

    const form = new FormData();
    form.set('householdId', 'haus');
    form.set('file', new File([Uint8Array.from([1, 2, 3])], 'm.png', { type: 'image/png' }));
    const response = await serveCapture(
      new Request('http://app.test/api/capture/photo', {
        method: 'POST',
        headers: { 'x-retteria-phase': 'trial', 'x-retteria-consent': 'yes' },
        body: form,
      }),
      {},
    );
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'missing_key' });
  });

  it('refuses photo and dictation outside the trial, the subscription, or consent', async () => {
    const form = new FormData();
    form.set('householdId', 'haus');
    form.set('file', new File([Uint8Array.from([1])], 'm.png', { type: 'image/png' }));
    const response = await serveCapture(
      new Request('http://app.test/api/capture/photo', {
        method: 'POST',
        headers: { 'x-retteria-phase': 'free', 'x-retteria-consent': 'yes' },
        body: form,
      }),
      { MISTRAL_API_KEY: 'test-key' },
    );
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: 'ai_not_included' });
  });

  it('asks Mistral in the EU for a recipe and refuses a missing key first', async () => {
    let called = false;
    await assert.rejects(suggestRecipe('', ['Milch'], async () => {
      called = true;
      return new Response('no');
    }), /missing_key/);
    assert.equal(called, false);

    const recipe = await suggestRecipe('test-key', ['Milch', 'Reis'], async (url) => {
      assert.equal(String(url), 'https://api.eu.mistral.ai/v1/chat/completions');
      return Response.json({ choices: [{ message: { content: JSON.stringify({ title: 'Milchreis', text: 'Reis in Milch köcheln.' }) } }] });
    });
    assert.equal(recipe.title, 'Milchreis');
  });
});
