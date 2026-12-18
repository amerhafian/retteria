import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AdBanner } from '@/src/components/AdBanner';
import { Screen } from '@/src/components/Screen';
import { Body, Muted, Title } from '@/src/components/ui';
import { buildAboPageModel } from '@/src/subscription/abo-view';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

const actions = [
  { id: 'trial' as const, title: 'Probe', testID: 'abo-probe' },
  { id: 'free' as const, title: 'Ohne Abo', testID: 'abo-frei' },
  { id: 'subscribed' as const, title: 'Bezahlt', testID: 'abo-bezahlt' },
];

export default function AboScreen() {
  const store = useStore();
  const model = buildAboPageModel({
    householdId: store.householdId ?? 'kein-haushalt',
    record: store.subscription,
    now: new Date(),
    providers: [],
  });
  const selected =
    model.phase === 'trial' ? 'trial' : model.phase === 'free' ? 'free' : model.phase === 'subscribed' ? 'subscribed' : null;

  return (
    <Screen>
      <Title>Abo</Title>
      <Body>Monatlich, pro Haushalt.</Body>
      <Muted>{model.headline}</Muted>
      <Body>{model.summary}</Body>
      {model.trialLine ? <Muted>{model.trialLine}</Muted> : null}
      {model.planLine ? <Muted>{model.planLine}</Muted> : null}
      <Muted>App Store, Play Store und Stripe sind nicht angebunden. Bezahlt ist eine lokale Vorschau ohne Zahlung.</Muted>
      {!store.householdId ? <Body>Leg zuerst einen Haushalt an. Die Probe startet mit dem Haushalt.</Body> : null}
      {actions.map((action) => {
        const active = selected === action.id;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            disabled={!store.householdId}
            key={action.id}
            onPress={() => void store.showPhase(action.id)}
            style={[styles.card, active && styles.cardOn]}
            testID={action.testID}>
            <View style={styles.heading}>
              <Text style={styles.cardTitle}>{action.title}</Text>
              {active ? <Text style={styles.active}>Aktiv</Text> : null}
            </View>
          </Pressable>
        );
      })}
      {model.features.map((feature) => (
        <Text key={feature.id} style={styles.feature}>{`${feature.on ? 'An' : 'Aus'} · ${feature.label}. ${feature.note}`}</Text>
      ))}
      {model.ads ? <AdBanner /> : null}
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
  feature: {
    color: colors.brown,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 6,
  },
});
