import { addOneMonth, formatDe, showsAds, type PlanChoice } from '@/src/domain';
import { AdBanner } from '@/src/components/AdBanner';
import { Screen } from '@/src/components/Screen';
import { Body, Muted, Title } from '@/src/components/ui';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const plans: { id: PlanChoice; title: string; body: string; testID: string }[] = [
  {
    id: 'probe',
    title: 'Probe',
    body: 'Ein Monat, alle Funktionen: Bestand, Erinnerungen mit Rezept, Foto und Diktat, ohne Werbung.',
    testID: 'abo-probe',
  },
  {
    id: 'frei',
    title: 'Ohne Abo',
    body: 'Danach nur der Bestand, von Hand. Keine Erinnerungen, kein Foto, kein Diktat, keine Rezepte. Mit Werbung.',
    testID: 'abo-frei',
  },
  {
    id: 'bezahlt',
    title: 'Bezahlt',
    body: 'Monatlich pro Haushalt. Erinnerungen mit Rezept, Foto und Diktat, ohne Werbung.',
    testID: 'abo-bezahlt',
  },
];

export default function AboScreen() {
  const store = useStore();
  const trialEnd = formatDe(addOneMonth(store.today));

  return (
    <Screen>
      <Title>Abo</Title>
      <Body>Monatlich, pro Haushalt.</Body>
      <Muted>{`Die Probe läuft einen Monat, bis ${trialEnd}.`}</Muted>
      <Muted>Der Tarif gilt in dieser Ansicht. Zahlung ist in diesem Stand nicht angebunden.</Muted>
      {plans.map((plan) => {
        const active = store.plan === plan.id;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            key={plan.id}
            onPress={() => store.setPlan(plan.id)}
            style={[styles.card, active && styles.cardOn]}
            testID={plan.testID}>
            <View style={styles.heading}>
              <Text style={styles.cardTitle}>{plan.title}</Text>
              {active ? <Text style={styles.active}>Aktiv</Text> : null}
            </View>
            <Text style={styles.cardBody}>{plan.body}</Text>
          </Pressable>
        );
      })}
      {showsAds(store.plan) ? <AdBanner /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    padding: 14,
  },
  cardOn: {
    borderColor: colors.brown,
    borderWidth: 2,
  },
  heading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  cardTitle: {
    color: colors.brown,
    fontSize: 18,
    fontWeight: '700',
  },
  active: {
    color: colors.leaf,
    fontSize: 13,
    fontWeight: '700',
  },
  cardBody: {
    color: colors.brown,
    fontSize: 16,
    lineHeight: 22,
  },
});
