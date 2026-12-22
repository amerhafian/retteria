import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { AdBanner } from '@/src/components/AdBanner';
import { FeaturePulse, PlanHero, easeOut, enterDown, layoutSpring } from '@/src/components/household-motion';
import { Screen } from '@/src/components/Screen';
import { displayFont } from '@/src/components/type';
import { buildAboPageModel } from '@/src/subscription/abo-view';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

function trialProgress(startedAt: string | undefined, endsAt: string | undefined, now: Date): number | null {
  if (!startedAt || !endsAt) return null;
  const start = Date.parse(startedAt);
  const end = Date.parse(endsAt);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;
  return Math.min(1, Math.max(0, (now.getTime() - start) / (end - start)));
}

function TrialMeter({ progress }: { progress: number }) {
  const value = useSharedValue(0);

  useEffect(() => {
    value.value = withTiming(progress, { duration: 700, easing: easeOut });
  }, [progress, value]);

  const fill = useAnimatedStyle(() => ({
    width: `${interpolate(value.value, [0, 1], [0, 100])}%`,
  }));

  return (
    <View
      style={{
        marginTop: 16,
        height: 8,
        borderRadius: 999,
        backgroundColor: 'rgba(246,241,231,0.28)',
        overflow: 'hidden',
      }}>
      <Animated.View style={[{ height: 8, minWidth: 8, borderRadius: 999, backgroundColor: colors.cream }, fill]} />
    </View>
  );
}

export default function AboScreen() {
  const store = useStore();
  const now = new Date();
  const model = buildAboPageModel({
    householdId: store.householdId ?? 'kein-haushalt',
    record: store.subscription,
    now,
    providers: [],
  });
  const meter = trialProgress(store.subscription?.trialStartedAt, store.subscription?.trialEndsAt, now);
  const trial = model.phase === 'trial';
  const heroKicker = trial ? 'rgba(246,241,231,0.72)' : colors.brownSoft;
  const heroTitle = trial ? colors.cream : colors.brown;
  const heroBody = trial ? colors.cream : colors.brown;
  const heroMuted = trial ? 'rgba(246,241,231,0.78)' : colors.brownSoft;

  return (
    <Screen>
      <Text style={{ marginBottom: 6, fontSize: 11, fontWeight: '800', letterSpacing: 1.6, color: colors.brownSoft }}>
        ABO
      </Text>
      <Text
        accessibilityRole="header"
        style={{ fontFamily: displayFont, fontSize: 36, lineHeight: 40, color: colors.brown, marginBottom: 8 }}>
        Plan für den Haushalt
      </Text>
      <Text style={{ marginBottom: 16, fontSize: 16, lineHeight: 23, color: colors.brown }}>
        Monatlich, pro Haushalt. Die Probe startet mit dem Haushalt und läuft einen Monat.
      </Text>

      <PlanHero phase={model.phase}>
        <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1.5, color: heroKicker }}>
          AKTUELLER STAND
        </Text>
        <Text style={{ marginTop: 8, fontFamily: displayFont, fontSize: 32, lineHeight: 36, color: heroTitle }}>
          {model.headline}
        </Text>
        <Text style={{ marginTop: 10, fontSize: 15, lineHeight: 22, color: heroBody }}>{model.summary}</Text>
        {model.trialLine ? (
          <Text style={{ marginTop: 10, fontSize: 13, lineHeight: 19, color: heroMuted }}>{model.trialLine}</Text>
        ) : null}
        {model.planLine ? (
          <Text style={{ marginTop: 6, fontSize: 13, lineHeight: 19, color: heroMuted }}>{model.planLine}</Text>
        ) : null}
        {model.phase === 'trial' && meter !== null ? <TrialMeter progress={meter} /> : null}
      </PlanHero>

      <Animated.View
        entering={enterDown}
        layout={layoutSpring}
        style={{
          marginBottom: 14,
          borderRadius: 22,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.card,
          paddingHorizontal: 16,
          paddingVertical: 14,
        }}>
        <Text style={{ fontSize: 14, lineHeight: 20, fontWeight: '700', color: colors.brown }}>
          App Store, Play Store und Stripe sind nicht verbunden.
        </Text>
        <Text style={{ marginTop: 6, fontSize: 13, lineHeight: 19, color: colors.brownSoft }}>
          Die Funktionen folgen der Probe. Es gibt keinen Schalter, der eine Zahlung vortäuscht.
        </Text>
      </Animated.View>

      {!store.householdId ? (
        <Animated.View entering={enterDown} style={{ marginBottom: 14 }}>
          <Text style={{ fontSize: 16, lineHeight: 23, color: colors.brown }}>
            Leg zuerst einen Haushalt an. Die Probe startet mit dem Haushalt.
          </Text>
        </Animated.View>
      ) : null}

      <Text style={{ marginBottom: 10, fontSize: 11, fontWeight: '800', letterSpacing: 1.5, color: colors.brownSoft }}>
        FUNKTIONEN
      </Text>
      {model.features.map((feature) => (
        <FeaturePulse key={feature.id} on={feature.on}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <Text style={{ flex: 1, fontSize: 16, fontWeight: '800', color: colors.brown }}>{feature.label}</Text>
            <View
              style={{
                borderRadius: 999,
                paddingHorizontal: 10,
                paddingVertical: 4,
                backgroundColor: feature.on ? colors.leaf : 'rgba(60,36,21,0.08)',
              }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: feature.on ? colors.cream : colors.brownSoft }}>
                {feature.on ? 'An' : 'Aus'}
              </Text>
            </View>
          </View>
          <Text style={{ marginTop: 6, fontSize: 13, lineHeight: 19, color: colors.brownSoft }}>{feature.note}</Text>
        </FeaturePulse>
      ))}
      {model.ads ? <AdBanner /> : null}
    </Screen>
  );
}
