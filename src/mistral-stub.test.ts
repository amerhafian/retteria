import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanTranscript, isConfigured, stubPayload, stubStatus } from './mistral-stub.ts';

test('stub answers are fixed examples and never carry a key', () => {
  const secret = 'should-not-leak';
  assert.equal(isConfigured(undefined), false);
  assert.equal(isConfigured('  '), false);
  assert.equal(isConfigured(secret), true);
  const foto = stubPayload('foto', true, null, '2026-12-18');
  const diktat = stubPayload('diktat', false, 'zwei liter milch', '2026-12-18');
  const encoded = JSON.stringify({ foto, diktat, status: stubStatus(true) });
  assert.equal(encoded.includes(secret), false);
  assert.equal(foto.stub, true);
  assert.equal(foto.provider, 'mistral');
  assert.equal(foto.items[0]?.uncertain, true);
  assert.equal(foto.items[0]?.name, 'Naturjoghurt');
  assert.equal(diktat.heard, 'zwei liter milch');
  assert.equal(diktat.items.length, 2);
  assert.match(foto.message, /Mistral-Stub/);
  assert.match(diktat.message, /kein Schlüssel/);
  assert.equal(cleanTranscript('  hallo \n welt  '), 'hallo   welt');
  assert.equal(cleanTranscript('   '), null);
  assert.equal(cleanTranscript(12), null);
  assert.equal(cleanTranscript('x'.repeat(500))?.length, 200);
});
