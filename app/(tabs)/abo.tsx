import { Text, View } from 'react-native';
import { AdBanner } from '@/src/components/AdBanner';
import { Screen } from '@/src/components/Screen';
import { bodyFont, displayFont } from '@/src/components/type';
import { Body, Muted, Title } from '@/src/components/ui';
import { buildAboPageModel } from '@/src/subscription/abo-view';
import { useStore } from '@/src/store';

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
      <Text className="mb-2 text-[28px] leading-8 text-ink" style={{ fontFamily: displayFont }}>
        {model.headline}
      </Text>
      <Body>{model.summary}</Body>
      {model.trialLine ? <Muted>{model.trialLine}</Muted> : null}
      {model.planLine ? <Muted>{model.planLine}</Muted> : null}
      <Muted>App Store, Play Store und Stripe sind nicht verbunden.</Muted>
      {!store.householdId ? <Body>Leg zuerst einen Haushalt an. Die Probe startet mit dem Haushalt.</Body> : null}
      <View className="mb-4 overflow-hidden rounded-3xl border border-line bg-card">
        {model.features.map((feature, index) => (
          <Text
            className={`px-4 py-3 text-[14px] leading-5 ${index > 0 ? 'border-t border-line' : ''} ${feature.on ? 'text-ink' : 'text-inkSoft'}`}
            style={{ fontFamily: bodyFont }}
            key={feature.id}>
            {`${feature.on ? 'An' : 'Aus'} · ${feature.label}. ${feature.note}`}
          </Text>
        ))}
      </View>
      {model.ads ? <AdBanner /> : null}
    </Screen>
  );
}
