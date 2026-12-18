import assert from 'node:assert/strict';
import test from 'node:test';
import { createDemoDirectory, demoPeople } from './demo-household';
import { groupByUrgency } from './domain';
import { canCapture, roleReceivesReminders } from './roles/permissions';

const today = '2026-12-18';

test('the seeded household shares stock and keeps readers from editing or reminders', () => {
  const directory = createDemoDirectory(today);
  const listed = directory.listInventory(demoPeople.leser);
  assert.equal(listed.ok, true);
  if (!listed.ok) return;
  const products = listed.value.map((item) => ({
    id: item.id,
    name: item.name,
    quantity: item.quantity,
    expiresOn: item.expiresOn,
    status: item.status === 'aktiv' ? ('offen' as const) : item.status,
  }));
  assert.deepEqual(groupByUrgency(products, today).heute.map((product) => product.name), ['Milch', 'Tomaten']);
  assert.equal(canCapture('leser'), false);
  assert.equal(roleReceivesReminders('leser'), false);
  const blocked = directory.captureItem(demoPeople.leser, { name: 'Salz', quantity: '1', expiresOn: '2027-01-01' });
  assert.equal(blocked.ok, false);
  const saved = directory.captureItem(demoPeople.du, { name: 'Butter', quantity: '250 g', expiresOn: null });
  assert.equal(saved.ok, true);
  assert.equal(directory.reminderRecipients('haus').some((member) => member.role === 'leser'), false);
  assert.equal(directory.reminderRecipients('haus').some((member) => member.role === 'mitglied'), true);
});
