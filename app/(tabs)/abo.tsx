import { StyleSheet, Text, View } from 'react-native';
import { AdBanner } from '@/src/components/AdBanner';
import { Screen } from '@/src/components/Screen';
import { Body, Muted, Title } from '@/src/components/ui';
import { buildAboPageModel } from '@/src/subscription/abo-view';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

export default function AboScreen() {
  const store = useStore();
  const model = buildAboPageModel({
    householdId: store.householdId ?? 'kein-haushalt',
    record: store.subscription,
    now: new Date(),
    providers: [],
  });

  return (
    <Screen>
      <Title>Abo</Title>
      <Body>Monatlich, pro Haushalt. Die Probe startet mit dem Haushalt und läuft einen Monat.</Body>
      <Text style={styles.headline}>{model.headline}</Text>
      <Body>{model.summary}</Body>
      {model.trialLine ? <Muted>{model.trialLine}</Muted> : null}
      {model.planLine ? <Muted>{model.planLine}</Muted> : null}
      <Muted>App Store, Play Store und Stripe sind nicht verbunden.</Muted>
      {!store.householdId ? <Body>Leg zuerst einen Haushalt an. Die Probe startet mit dem Haushalt.</Body> : null}
      <View style={styles.list}>
        {model.features.map((feature, index) => (
          <Text key={feature.id} style={[styles.feature, index > 0 && styles.featureBorder, !feature.on && styles.featureOff]}>
            {`${feature.on ? 'An' : 'Aus'} · ${feature.label}. ${feature.note}`}
          </Text>
        ))}
      </View>
      {model.ads ? <AdBanner /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headline: {
    color: colors.brown,
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    marginBottom: 8,
  },
  list: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
    overflow: 'hidden',
  },
  feature: {
    color: colors.brown,
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  featureBorder: {
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  featureOff: {
    color: colors.brownSoft,
  },
});
