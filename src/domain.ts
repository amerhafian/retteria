export type Role = 'inhaber' | 'mitglied' | 'leser';
export type PlanChoice = 'probe' | 'frei' | 'bezahlt';
export type Urgency = 'heute' | 'woche' | 'spaeter';

export type Product = {
  id: string;
  name: string;
  quantity: string;
  expiresOn: string | null;
  status: 'offen' | 'verbraucht' | 'entsorgt';
};

export type ProductInput = {
  name: string;
  quantity: string;
  expiresOn: string;
};

export function berlinToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Berlin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function addOneMonth(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  const firstOfNext = new Date(Date.UTC(year, month, 1));
  const lastDay = new Date(Date.UTC(firstOfNext.getUTCFullYear(), firstOfNext.getUTCMonth() + 1, 0)).getUTCDate();
  const clamped = Math.min(day, lastDay);
  return new Date(Date.UTC(firstOfNext.getUTCFullYear(), firstOfNext.getUTCMonth(), clamped)).toISOString().slice(0, 10);
}

export function formatDe(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}.${month}.${year}`;
}

export function parseDate(input: string): string | null {
  const value = input.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const de = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(value);
  let year: number;
  let month: number;
  let day: number;
  if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else if (de) {
    day = Number(de[1]);
    month = Number(de[2]);
    year = Number(de[3]);
  } else {
    return null;
  }
  if (year < 2000 || year > 2100) return null;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return null;
  return parsed.toISOString().slice(0, 10);
}

export function readProductForm(
  name: string,
  quantity: string,
  date: string,
): { ok: true; value: ProductInput } | { ok: false; error: string } {
  const trimmedName = name.trim();
  const trimmedQuantity = quantity.trim();
  const expiresOn = parseDate(date);
  if (!trimmedName) return { ok: false, error: 'Name fehlt.' };
  if (trimmedName.length > 80) return { ok: false, error: 'Der Name ist zu lang.' };
  if (!trimmedQuantity) return { ok: false, error: 'Menge fehlt.' };
  if (trimmedQuantity.length > 40) return { ok: false, error: 'Die Menge ist zu lang.' };
  if (!expiresOn) return { ok: false, error: 'Datum fehlt oder ist ungültig. Format TT.MM.JJJJ.' };
  return { ok: true, value: { name: trimmedName, quantity: trimmedQuantity, expiresOn } };
}

export function urgency(expiresOn: string, today: string): Urgency {
  if (expiresOn <= today) return 'heute';
  if (expiresOn <= addDays(today, 7)) return 'woche';
  return 'spaeter';
}

export function dateLabel(expiresOn: string | null, today: string): string {
  if (!expiresOn) return 'ohne Datum';
  if (expiresOn < today) return `abgelaufen am ${formatDe(expiresOn)}`;
  if (expiresOn === today) return 'heute';
  return `bis ${formatDe(expiresOn)}`;
}

export function canEdit(role: Role): boolean {
  return role === 'inhaber' || role === 'mitglied';
}

export function aiEnabled(plan: PlanChoice): boolean {
  return plan === 'probe' || plan === 'bezahlt';
}

export function showsAds(plan: PlanChoice): boolean {
  return plan === 'frei';
}

export function recipeVisible(plan: PlanChoice): boolean {
  return aiEnabled(plan);
}

export function remindersEnabled(role: Role, plan: PlanChoice): boolean {
  return canEdit(role) && aiEnabled(plan);
}

function byDateThenName(a: Product, b: Product): number {
  const left = a.expiresOn ?? '9999-99-99';
  const right = b.expiresOn ?? '9999-99-99';
  return left.localeCompare(right) || a.name.localeCompare(b.name, 'de');
}

function bucket(expiresOn: string | null, today: string): Urgency {
  if (!expiresOn) return 'spaeter';
  return urgency(expiresOn, today);
}

export function groupByUrgency(products: Product[], today: string): Record<Urgency, Product[]> {
  const open = products.filter((product) => product.status === 'offen').sort(byDateThenName);
  return {
    heute: open.filter((product) => bucket(product.expiresOn, today) === 'heute'),
    woche: open.filter((product) => bucket(product.expiresOn, today) === 'woche'),
    spaeter: open.filter((product) => bucket(product.expiresOn, today) === 'spaeter'),
  };
}

export function reminderProducts(products: Product[], today: string): Product[] {
  const limit = addDays(today, 3);
  return products
    .filter((product) => product.status === 'offen' && product.expiresOn !== null && product.expiresOn <= limit)
    .sort(byDateThenName);
}

export function sampleProducts(today: string): Product[] {
  const row = (id: string, name: string, quantity: string, days: number): Product => ({
    id,
    name,
    quantity,
    expiresOn: addDays(today, days),
    status: 'offen',
  });
  return [
    row('milch', 'Milch', '1 L', 0),
    row('tomaten', 'Tomaten', '4 Stück', 0),
    row('joghurt', 'Joghurt', '500 g', 2),
    row('spinat', 'Spinat', '200 g', 3),
    row('eier', 'Eier', '6 Stück', 6),
    row('karotten', 'Karotten', '1 kg', 14),
    row('hafer', 'Haferflocken', '500 g', 90),
    row('reis', 'Reis', '1 kg', 200),
  ];
}

function hasName(products: Product[], part: string): boolean {
  return products.some((product) => product.name.toLowerCase().includes(part));
}

export function recipeFromStock(products: Product[]): { title: string; text: string } | null {
  const open = products.filter((product) => product.status === 'offen').sort(byDateThenName);
  if (open.length === 0) return null;
  if (hasName(open, 'spinat') && hasName(open, 'joghurt')) {
    const veg = hasName(open, 'tomaten') ? 'Spinat und Tomaten' : 'Spinat';
    return {
      title: 'Spinatpfanne mit Joghurt',
      text: `${veg} anbraten, Joghurt unterziehen.`,
    };
  }
  if (hasName(open, 'eier') && hasName(open, 'spinat')) {
    return {
      title: 'Spinat-Omelett',
      text: 'Eier stocken lassen und den Spinat unterheben.',
    };
  }
  const names = open.slice(0, 3).map((product) => product.name);
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`;
  return {
    title: 'Reste-Pfanne',
    text: `Nimm ${list}, bevor das Datum kommt.`,
  };
}
