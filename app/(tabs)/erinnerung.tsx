import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { requestRecipe } from '@/src/capture-client';
import { AdBanner } from '@/src/components/AdBanner';
import { Screen } from '@/src/components/Screen';
import { bodyFont } from '@/src/components/type';
import { Body, Card, CardTitle, Muted, Title } from '@/src/components/ui';
import { dateLabel, reminderProducts } from '@/src/domain';
import { roleReceivesReminders } from '@/src/roles/permissions';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

export default function ErinnerungScreen() {
  const store = useStore();
  const remind = store.role !== null && roleReceivesReminders(store.role) && store.entitlements.reminders;
  const recipeOn = store.entitlements.recipe;
  const due = reminderProducts(store.products, store.today);
  const open = store.products.filter((product) => product.status === 'offen');
  const stockKey = open.map((product) => `${product.id}:${product.name}:${product.quantity}:${product.expiresOn ?? ''}`).join('|');
  const [aiTitle, setAiTitle] = useState<string | null>(null);
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (!recipeOn) {
      setAiTitle(null);
      setAiText(null);
      setAiError(null);
      return;
    }
    if (!store.consent) {
      setAiTitle(null);
      setAiText(null);
      setAiError('Für die Rezeptidee fehlt die Einwilligung.');
      return;
    }
    if (open.length === 0) {
      setAiTitle(null);
      setAiText(null);
      setAiError(null);
      return;
    }
    let cancelled = false;
    setAiError(null);
    void requestRecipe({
      phase: store.phase,
      consent: true,
    }).then((result) => {
      if (cancelled) return;
      if (result.ok) {
        setAiTitle(result.title);
        setAiText(result.text);
        setAiError(null);
        return;
      }
      setAiTitle(null);
      setAiText(null);
      setAiError(result.error);
    });
    return () => {
      cancelled = true;
    };
  }, [stockKey, recipeOn, store.consent, store.phase, open.length]);

  if (!recipeOn) {
    return (
      <Screen>
        <Title>Erinnerung</Title>
        <Body>Erinnerungen und Rezeptideen gibt es in der Probe und im Abo.</Body>
        {store.entitlements.ads ? <AdBanner /> : null}
      </Screen>
    );
  }

  return (
    <Screen>
      <Title>Erinnerung</Title>
      <Body>
        {remind
          ? 'Drei Tage vor Ablauf, an Inhaber und Mitglieder. Push ist nicht verbunden.'
          : 'Als Leser siehst du die Rezeptidee. Eine Erinnerung bekommst du nicht.'}
      </Body>
      {remind ? (
        <Card accent={colors.fruit}>
          <CardTitle>Läuft bald ab</CardTitle>
          {due.length === 0 ? (
            <Text className="py-4 text-center text-[14px] leading-6 text-inkSoft" style={{ fontFamily: bodyFont }}>
              In den nächsten drei Tagen läuft nichts ab.
            </Text>
          ) : null}
          {due.map((product) => (
            <Body key={product.id}>{`${product.name}, ${product.quantity}, ${dateLabel(product.expiresOn, store.today)}`}</Body>
          ))}
        </Card>
      ) : null}
      {aiTitle && aiText ? (
        <Card accent={colors.leaf}>
          <CardTitle>Rezeptidee</CardTitle>
          <Body>{aiTitle}</Body>
          <Body>{aiText}</Body>
          <Muted>Von Mistral in der EU, aus dem, was im Bestand liegt.</Muted>
        </Card>
      ) : null}
      {aiError ? <Muted>{aiError}</Muted> : null}
      {!aiError && !aiTitle && open.length === 0 ? (
        <Muted>Der Bestand ist leer. Ohne Zutaten gibt es keine Rezeptidee.</Muted>
      ) : null}
    </Screen>
  );
}
