import assert from 'node:assert/strict';
import test from 'node:test';
import { entitlementsFor } from './entitlements';
import { freeSubscription, previewPaidSubscription, trialSubscription } from './preview-states';

const now = new Date('2026-12-18T12:00:00.000Z');

test('trial, free, and the local monthly preview match the household rules', async () => {
  const trial = entitlementsFor(trialSubscription('haus', now), now);
  assert.equal(trial.phase, 'trial');
  assert.equal(trial.inventory, true);
  assert.equal(trial.reminders, true);
  assert.equal(trial.recipe, true);
  assert.equal(trial.photo, true);
  assert.equal(trial.dictation, true);
  assert.equal(trial.ads, false);

  const free = entitlementsFor(freeSubscription('haus', now), now);
  assert.equal(free.phase, 'free');
  assert.equal(free.inventory, true);
  assert.equal(free.reminders, false);
  assert.equal(free.recipe, false);
  assert.equal(free.photo, false);
  assert.equal(free.dictation, false);
  assert.equal(free.ads, true);

  const paidRecord = await previewPaidSubscription('haus', now);
  assert.equal(paidRecord.plan?.provider, 'stripe');
  assert.equal(paidRecord.plan?.externalId.startsWith('preview-'), true);
  const paid = entitlementsFor(paidRecord, now);
  assert.equal(paid.phase, 'subscribed');
  assert.equal(paid.reminders, true);
  assert.equal(paid.photo, true);
  assert.equal(paid.dictation, true);
  assert.equal(paid.recipe, true);
  assert.equal(paid.ads, false);
  assert.equal(JSON.stringify(paidRecord).includes('sk_'), false);
});
