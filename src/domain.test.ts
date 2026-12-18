import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addDays,
  addOneMonth,
  aiEnabled,
  berlinToday,
  dateLabel,
  formatDe,
  groupByUrgency,
  parseDate,
  readProductForm,
  recipeFromStock,
  recipeVisible,
  reminderProducts,
  remindersEnabled,
  sampleProducts,
  showsAds,
  urgency,
} from './domain.ts';

const today = '2026-12-18';

test('dates stay on the Berlin calendar', () => {
  assert.equal(addDays('2026-12-18', 7), '2026-12-25');
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(addOneMonth('2026-12-18'), '2027-01-18');
  assert.equal(addOneMonth('2026-01-31'), '2026-02-28');
  assert.equal(formatDe('2026-12-18'), '18.12.2026');
  assert.match(berlinToday(new Date('2026-12-18T23:30:00Z')), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(berlinToday(new Date('2026-12-18T23:30:00Z')), '2026-12-19');
});

test('parses German and ISO dates', () => {
  assert.equal(parseDate('18.12.2026'), '2026-12-18');
  assert.equal(parseDate('2026-12-18'), '2026-12-18');
  assert.equal(parseDate('31.02.2026'), null);
  assert.equal(parseDate('gestern'), null);
  const missing = readProductForm('  ', '1 L', '18.12.2026');
  assert.equal(missing.ok, false);
  const ok = readProductForm(' Milch ', '1 L', '18.12.2026');
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.value.expiresOn, '2026-12-18');
});

test('urgency buckets and reminder window', () => {
  assert.equal(urgency('2026-12-17', today), 'heute');
  assert.equal(urgency('2026-12-18', today), 'heute');
  assert.equal(urgency('2026-12-25', today), 'woche');
  assert.equal(urgency('2026-12-26', today), 'spaeter');
  assert.equal(dateLabel('2026-12-17', today), 'abgelaufen am 17.12.2026');
  assert.equal(dateLabel(today, today), 'heute');
  assert.equal(dateLabel('2026-12-20', today), 'bis 20.12.2026');
  const groups = groupByUrgency(sampleProducts(today), today);
  assert.deepEqual(groups.heute.map((product) => product.name), ['Milch', 'Tomaten']);
  assert.deepEqual(groups.woche.map((product) => product.name), ['Joghurt', 'Spinat', 'Eier']);
  assert.deepEqual(groups.spaeter.map((product) => product.name), ['Karotten', 'Haferflocken', 'Reis']);
  assert.deepEqual(reminderProducts(sampleProducts(today), today).map((product) => product.name), [
    'Milch',
    'Tomaten',
    'Joghurt',
    'Spinat',
  ]);
});

test('plan and role gates', () => {
  assert.equal(showsAds('frei'), true);
  assert.equal(showsAds('probe'), false);
  assert.equal(showsAds('bezahlt'), false);
  assert.equal(aiEnabled('frei'), false);
  assert.equal(recipeVisible('frei'), false);
  assert.equal(recipeVisible('probe'), true);
  assert.equal(remindersEnabled('leser', 'probe'), false);
  assert.equal(remindersEnabled('mitglied', 'probe'), true);
  assert.equal(remindersEnabled('inhaber', 'bezahlt'), true);
  assert.equal(remindersEnabled('inhaber', 'frei'), false);
});

test('recipe comes from what is in stock', () => {
  const idea = recipeFromStock(sampleProducts(today));
  assert.equal(idea?.title, 'Spinatpfanne mit Joghurt');
  assert.match(idea?.text ?? '', /Tomaten/);
  assert.equal(recipeFromStock([]), null);
  const rice = recipeFromStock([
    { id: 'reis', name: 'Reis', quantity: '1 kg', expiresOn: '2027-07-01', status: 'offen' },
  ]);
  assert.equal(rice?.title, 'Reste-Pfanne');
  assert.match(rice?.text ?? '', /Reis/);
});
