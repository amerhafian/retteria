import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { requestRecipe } from '@/src/capture-client';
import { AdBanner } from '@/src/components/AdBanner';
import { countdownLabel } from '@/src/components/stock/countdown';
import { StockScreen } from '@/src/components/stock/StockScreen';
import { cardEnter, fadeEnter, listEnter, listExit, listLayout } from '@/src/components/stock/motion';
import { RecipeShimmer } from '@/src/components/stock/RecipeShimmer';
import { UrgencyPulse } from '@/src/components/stock/UrgencyPulse';
import { displayFont } from '@/src/components/type';
import { Muted } from '@/src/components/ui';
import { dateLabel, reminderProducts, urgency } from '@/src/domain';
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
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!recipeOn) {
      setAiTitle(null);
      setAiText(null);
      setAiError(null);
      setLoading(false);
      return;
    }
    if (!store.consent) {
      setAiTitle(null);
      setAiText(null);
      setAiError('Für die Rezeptidee fehlt die Einwilligung.');
      setLoading(false);
      return;
    }
    if (open.length === 0) {
      setAiTitle(null);
      setAiText(null);
      setAiError(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setAiError(null);
    setLoading(true);
    void requestRecipe({
      phase: store.phase,
      consent: true,
    }).then((result) => {
      if (cancelled) return;
      setLoading(false);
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
      <StockScreen>
        <Text style={styles.title}>Erinnerung</Text>
        <Text style={styles.lead}>Erinnerungen und Rezeptideen gibt es in der Probe und im Abo.</Text>
        {store.entitlements.ads ? <AdBanner /> : null}
        <View style={styles.lock}>
          <Text style={styles.lockKicker}>Gerade still</Text>
          <Text style={styles.lockTitle}>Keine Erinnerung, kein Rezept.</Text>
          <Text style={styles.lockCopy}>Der Bestand bleibt. Foto, Diktat und die Idee zum Kochen kommen mit Probe oder Abo zurück.</Text>
        </View>
      </StockScreen>
    );
  }

  const showRecipe = Boolean(aiTitle && aiText);

  return (
    <StockScreen>
      <Text style={styles.title}>Erinnerung</Text>
      <Text style={styles.lead}>
        {remind
          ? 'Drei Tage vor Ablauf, an Inhaber und Mitglieder. Push ist nicht verbunden.'
          : 'Als Leser siehst du die Rezeptidee. Eine Erinnerung bekommst du nicht.'}
      </Text>
      {remind ? (
        <Animated.View layout={listLayout} style={styles.dueHero}>
          <View style={styles.dueHead}>
            <UrgencyPulse active={due.length > 0} color={colors.cream} />
            <Text style={styles.dueKicker}>Läuft bald ab</Text>
          </View>
          <Animated.Text entering={fadeEnter} key={due.length} style={styles.dueCount}>
            {String(due.length)}
          </Animated.Text>
          <Text style={styles.dueCopy}>
            {due.length === 0
              ? 'In den nächsten drei Tagen läuft nichts ab.'
              : due.length === 1
                ? 'Ein Produkt braucht in den nächsten drei Tagen Aufmerksamkeit.'
                : `${due.length} Produkte brauchen in den nächsten drei Tagen Aufmerksamkeit.`}
          </Text>
        </Animated.View>
      ) : null}
      {remind
        ? due.map((product, index) => {
            const tone = product.expiresOn ? urgency(product.expiresOn, store.today) : 'spaeter';
            const accent = tone === 'heute' ? colors.fruit : colors.week;
            return (
              <Animated.View
                entering={listEnter.delay(Math.min(index, 6) * 45)}
                exiting={listExit}
                key={product.id}
                layout={listLayout}
                style={styles.dueRow}>
                <View style={[styles.stripe, { backgroundColor: accent }]} />
                <View style={styles.dueBody}>
                  <Text style={styles.dueName}>{product.name}</Text>
                  <Text style={styles.dueMeta}>{`${product.quantity} · ${dateLabel(product.expiresOn, store.today)}`}</Text>
                </View>
                <View style={[styles.pill, { borderColor: accent, backgroundColor: tone === 'heute' ? colors.fruit : 'transparent' }]}>
                  <Text style={[styles.pillText, { color: tone === 'heute' ? colors.cream : accent }]}>
                    {countdownLabel(product.expiresOn, store.today)}
                  </Text>
                </View>
              </Animated.View>
            );
          })
        : null}
      {loading && !showRecipe ? <RecipeShimmer /> : null}
      {showRecipe ? (
        <Animated.View entering={cardEnter} layout={listLayout} style={styles.recipe} testID="rezept-karte">
          <Text style={styles.recipeKicker}>Rezeptidee</Text>
          <Text style={styles.recipeTitle}>{aiTitle}</Text>
          <Text style={styles.recipeText}>{aiText}</Text>
          <Text style={styles.recipeFoot}>Von Mistral in der EU, aus dem, was im Bestand liegt.</Text>
        </Animated.View>
      ) : null}
      {aiError ? (
        <Animated.View entering={cardEnter} style={styles.recipeMiss} testID="rezept-fehler">
          <Text style={styles.missKicker}>Rezeptidee</Text>
          <Text style={styles.missTitle}>Gerade keine Idee vom Modell.</Text>
          <Text style={styles.missText}>{aiError}</Text>
        </Animated.View>
      ) : null}
      {!loading && !aiError && !aiTitle && open.length === 0 ? (
        <Muted>Der Bestand ist leer. Ohne Zutaten gibt es keine Rezeptidee.</Muted>
      ) : null}
    </StockScreen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.brown, fontFamily: displayFont, fontSize: 32, lineHeight: 36, marginBottom: 4 },
  lead: { color: colors.brown, fontSize: 15, lineHeight: 21, marginBottom: 14 },
  lock: {
    marginTop: 8,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingHorizontal: 20,
    paddingVertical: 22,
  },
  lockKicker: {
    color: colors.brownSoft,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  lockTitle: {
    marginTop: 8,
    color: colors.brown,
    fontFamily: displayFont,
    fontSize: 28,
    lineHeight: 32,
  },
  lockCopy: { marginTop: 10, color: colors.brownSoft, fontSize: 15, lineHeight: 22 },
  dueHero: {
    marginBottom: 12,
    borderRadius: 24,
    backgroundColor: colors.fruit,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dueHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dueKicker: {
    color: '#F8DDD8',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  dueCount: {
    marginTop: 4,
    color: colors.cream,
    fontFamily: displayFont,
    fontSize: 42,
    lineHeight: 46,
  },
  dueCopy: { marginTop: 4, color: '#FBECEA', fontSize: 15, lineHeight: 21 },
  dueRow: {
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingRight: 12,
    minHeight: 70,
  },
  stripe: { width: 6, alignSelf: 'stretch' },
  dueBody: { flex: 1, paddingHorizontal: 12, paddingVertical: 12 },
  dueName: { color: colors.brown, fontFamily: displayFont, fontSize: 20, lineHeight: 24 },
  dueMeta: { marginTop: 4, color: colors.brownSoft, fontSize: 13, lineHeight: 18 },
  pill: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6 },
  pillText: { fontSize: 12, fontWeight: '700' },
  recipe: {
    marginTop: 6,
    marginBottom: 14,
    borderRadius: 28,
    backgroundColor: colors.leaf,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  recipeKicker: {
    marginBottom: 8,
    color: '#D7E8D4',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  recipeTitle: {
    color: colors.cream,
    fontFamily: displayFont,
    fontSize: 28,
    lineHeight: 32,
  },
  recipeText: { marginTop: 10, color: '#F4F8F1', fontSize: 16, lineHeight: 23 },
  recipeFoot: { marginTop: 14, color: '#D7E8D4', fontSize: 13, lineHeight: 18 },
  recipeMiss: {
    marginTop: 6,
    marginBottom: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  missKicker: {
    marginBottom: 6,
    color: colors.leaf,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  missTitle: { color: colors.brown, fontFamily: displayFont, fontSize: 22, lineHeight: 26 },
  missText: { marginTop: 8, color: colors.brownSoft, fontSize: 14, lineHeight: 20 },
});
