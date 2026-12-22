function utcDay(iso: string): number {
  const [year, month, day] = iso.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

export function daysUntil(expiresOn: string | null, today: string): number | null {
  if (!expiresOn) return null;
  return Math.round((utcDay(expiresOn) - utcDay(today)) / 86_400_000);
}

export function countdownLabel(expiresOn: string | null, today: string): string {
  const days = daysUntil(expiresOn, today);
  if (days === null) return 'ohne Datum';
  if (days < 0) return days === -1 ? 'seit gestern' : `seit ${Math.abs(days)} Tagen`;
  if (days === 0) return 'heute';
  if (days === 1) return 'morgen';
  return `in ${days} Tagen`;
}
