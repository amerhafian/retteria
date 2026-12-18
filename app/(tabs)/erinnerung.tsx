import { dateLabel, recipeFromStock, recipeVisible, reminderProducts, remindersEnabled, showsAds } from '@/src/domain';
import { AdBanner } from '@/src/components/AdBanner';
import { Screen } from '@/src/components/Screen';
import { Body, Card, CardTitle, Muted, Title } from '@/src/components/ui';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

export default function ErinnerungScreen() {
  const store = useStore();
  const remind = remindersEnabled(store.sessionRole, store.plan);
  const recipe = recipeVisible(store.plan) ? recipeFromStock(store.products) : null;
  const due = reminderProducts(store.products, store.today);

  if (!recipeVisible(store.plan)) {
    return (
      <Screen>
        <Title>Erinnerung</Title>
        <Body>Erinnerungen und Rezeptideen gibt es in der Probe und im Abo.</Body>
        {showsAds(store.plan) ? <AdBanner /> : null}
      </Screen>
    );
  }

  return (
    <Screen>
      <Title>Erinnerung</Title>
      <Body>
        {remind
          ? 'Drei Tage vor Ablauf, an Inhaber und Mitglieder.'
          : 'Als Leser siehst du die Rezeptidee. Eine Erinnerung bekommst du nicht.'}
      </Body>
      {remind ? (
        <Card accent={colors.fruit}>
          <CardTitle>Läuft bald ab</CardTitle>
          {due.length === 0 ? <Muted>In den nächsten drei Tagen läuft nichts ab.</Muted> : null}
          {due.map((product) => (
            <Body key={product.id}>{`${product.name}, ${product.quantity}, ${dateLabel(product.expiresOn, store.today)}`}</Body>
          ))}
        </Card>
      ) : null}
      {recipe ? (
        <Card accent={colors.leaf}>
          <CardTitle>Rezeptidee</CardTitle>
          <Body>{recipe.title}</Body>
          <Body>{recipe.text}</Body>
          <Muted>Beispiel aus dem, was im Bestand liegt.</Muted>
        </Card>
      ) : (
        <Muted>Der Bestand ist leer. Ohne Zutaten gibt es keine Rezeptidee.</Muted>
      )}
    </Screen>
  );
}
