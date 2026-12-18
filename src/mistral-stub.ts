import { addDays } from './domain';

export type StubMode = 'foto' | 'diktat';

export type StubItem = {
  name: string;
  quantity: string;
  expiresOn: string;
  uncertain: boolean;
};

export function isConfigured(value: string | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

export function cleanTranscript(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const clean = value.replace(/[\u0000-\u001F]/g, ' ').trim().slice(0, 200);
  return clean.length > 0 ? clean : null;
}

export function stubStatus(configured: boolean): {
  stub: true;
  provider: 'mistral';
  configured: boolean;
  message: string;
} {
  return {
    stub: true,
    provider: 'mistral',
    configured,
    message: configured
      ? 'Mistral-Stub. Der Schlüssel liegt auf dem Server und wird in diesem Stand nicht benutzt.'
      : 'Mistral-Stub. Auf dem Server liegt kein Schlüssel. Es gibt keinen Modellaufruf.',
  };
}

export function stubPayload(
  mode: StubMode,
  configured: boolean,
  heard: string | null,
  today: string,
): {
  stub: true;
  provider: 'mistral';
  mode: StubMode;
  configured: boolean;
  message: string;
  heard: string | null;
  items: StubItem[];
} {
  const items: StubItem[] =
    mode === 'foto'
      ? [{ name: 'Naturjoghurt', quantity: '500 g', expiresOn: addDays(today, 4), uncertain: true }]
      : [
          { name: 'Haferdrink', quantity: '1 L', expiresOn: addDays(today, 6), uncertain: false },
          { name: 'Knäckebrot', quantity: '1 Packung', expiresOn: addDays(today, 2), uncertain: true },
        ];
  const kind = mode === 'foto' ? 'fürs Foto' : 'fürs Diktat';
  const key = configured
    ? 'Der Schlüssel liegt auf dem Server und wird nicht benutzt.'
    : 'Auf dem Server liegt kein Schlüssel.';
  return {
    stub: true,
    provider: 'mistral',
    mode,
    configured,
    message: `Mistral-Stub ${kind}. Festes Beispiel, ohne Modellaufruf. ${key}`,
    heard,
    items,
  };
}
