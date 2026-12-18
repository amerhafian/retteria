import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { requestRecipe } from '@/src/capture-client';
import { AdBanner } from '@/src/components/AdBanner';
import { Screen } from '@/src/components/Screen';
import { Body, Card, CardTitle, Muted, Title } from '@/src/components/ui';
import { dateLabel, recipeFromStock, reminderProducts } from '@/src/domain';
import { roleReceivesReminders } from '@/src/roles/permissions';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

export default function ErinnerungScreen() {
  const store = useStore();
  const remind = store.role !== null && roleReceivesReminders(store.role) && store.entitlements.reminders;
  const recipeOn = store.entitlements.recipe;
  const due = reminderProducts(store.products, store.today);
  const local = recipeFromStock(store.products);
  const names = store.products
    .filter((product) => product.status === 'offen')
    .map((product) => product.name)
    .join('|');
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
    let cancelled = false;
    setAiError(null);
    void requestRecipe({
      names: names.split('|').filter(Boolean),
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
  }, [names, recipeOn, store.consent, store.phase]);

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
          {due.length === 0 ? <Text style={styles.empty}>In den nächsten drei Tagen läuft nichts ab.</Text> : null}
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
      {aiError && local ? (
        <Card accent={colors.leaf}>
          <CardTitle>Ohne Mistral</CardTitle>
          <Body>{local.title}</Body>
          <Body>{local.text}</Body>
          <Muted>Lokal aus dem Bestand gerechnet. Das ist keine Antwort von Mistral.</Muted>
        </Card>
      ) : null}
      {!aiError && !aiTitle && !local ? <Muted>Der Bestand ist leer. Ohne Zutaten gibt es keine Rezeptidee.</Muted> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: {
    color: colors.brownSoft,
    fontSize: 14,
    lineHeight: 22,
    paddingVertical: 24,
    textAlign: 'center',
  },
});
