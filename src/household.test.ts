import assert from 'node:assert/strict';
import test from 'node:test';
import { initialState, reduce } from './household.ts';

const today = '2026-12-18';

test('editors save products and readers do not', () => {
  const start = initialState(today);
  const saved = reduce(start, { type: 'add', items: [{ name: 'Butter', quantity: '250 g', expiresOn: '2026-12-28' }] });
  assert.equal(saved.products.at(-1)?.name, 'Butter');
  assert.equal(saved.products.at(-1)?.id, 'neu-1');
  const asReader = reduce(saved, { type: 'role', role: 'leser' });
  const blocked = reduce(asReader, { type: 'add', items: [{ name: 'Salz', quantity: '1', expiresOn: '2027-01-01' }] });
  assert.equal(blocked.products.some((product) => product.name === 'Salz'), false);
  const stillOpen = reduce(asReader, { type: 'status', id: 'milch', status: 'verbraucht' });
  assert.equal(stillOpen.products.find((product) => product.id === 'milch')?.status, 'offen');
});

test('owner manages members and can empty the household', () => {
  let state = initialState(today);
  state = reduce(state, { type: 'invite', name: '  Nachbar  ', role: 'leser' });
  assert.equal(state.members.at(-1)?.name, 'Nachbar');
  assert.equal(state.members.at(-1)?.role, 'leser');
  state = reduce(state, { type: 'member-role', id: 'mitglied-1', role: 'leser' });
  assert.equal(state.members.find((member) => member.id === 'mitglied-1')?.role, 'leser');
  state = reduce(state, { type: 'remove', id: 'du' });
  assert.equal(state.members.some((member) => member.id === 'du'), true);
  state = reduce(state, { type: 'plan', plan: 'bezahlt' });
  state = reduce(state, { type: 'delete-household' });
  assert.deepEqual(state.products, []);
  assert.deepEqual(state.members, [{ id: 'du', name: 'Du', role: 'inhaber' }]);
  assert.equal(state.plan, 'bezahlt');
  const reader = reduce(initialState(today), { type: 'role', role: 'leser' });
  const untouched = reduce(reader, { type: 'delete-household' });
  assert.equal(untouched.products.length > 0, true);
  assert.equal(reduce(reader, { type: 'invite', name: 'Jemand', role: 'mitglied' }).members.length, reader.members.length);
});
