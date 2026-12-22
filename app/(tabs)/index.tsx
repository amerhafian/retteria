import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';
import { groupByUrgency, type Urgency } from '@/src/domain';
import { canCapture } from '@/src/roles/permissions';
import { AdBanner } from '@/src/components/AdBanner';
import { StockRow } from '@/src/components/stock/StockRow';
import { StockScreen } from '@/src/components/stock/StockScreen';
import { UrgencyBoard } from '@/src/components/stock/UrgencyBoard';
import { fadeEnter, fadeExit, listLayout } from '@/src/components/stock/motion';
import { Feedback } from '@/src/components/ui';
import { displayFont } from '@/src/components/type';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

const sections: { id: Urgency; title: string; empty: string; accent: string }[] = [
  { id: 'heute', title: 'Heute', empty: 'Nichts läuft heute ab.', accent: colors.fruit },
  { id: 'woche', title: 'Diese Woche', empty: 'In den nächsten sieben Tagen ist nichts fällig.', accent: colors.week },
  { id: 'spaeter', title: 'Später', empty: 'Hier liegt gerade nichts mit späterem Datum.', accent: colors.leaf },
];

export default function BestandScreen() {
  const store = useStore();
  const groups = groupByUrgency(store.products, store.today);
  const editing = store.role !== null && canCapture(store.role);
  const [note, setNote] = useState<string | null>(null);
  const [filter, setFilter] = useState<Urgency | 'alle'>('alle');
  const counts = useMemo(
    () => ({
      heute: groups.heute.length,
      woche: groups.woche.length,
      spaeter: groups.spaeter.length,
    }),
    [groups.heute.length, groups.spaeter.length, groups.woche.length],
  );
  const visible = filter === 'alle' ? sections : sections.filter((section) => section.id === filter);

  return (
    <StockScreen>
      <Text style={styles.title}>Bestand</Text>
      <Text style={styles.lead}>Geteilt im Haushalt, sortiert nach Dringlichkeit.</Text>
      <Text style={styles.hint}>
        {editing ? 'Tippe eine Zeile an, um sie zu ändern.' : 'Du siehst den Bestand nur an.'}
      </Text>
      {note ? (
        <Animated.View entering={fadeEnter} exiting={fadeExit}>
          <Feedback tone={/gespeichert|Verbraucht|Entsorgt|gelöscht/.test(note) ? 'good' : 'bad'}>{note}</Feedback>
        </Animated.View>
      ) : null}
      {store.entitlements.ads ? <AdBanner /> : null}
      <UrgencyBoard counts={counts} onSelect={setFilter} selected={filter} />
      <LayoutAnimationConfig skipEntering={false}>
        {visible.map((section) => (
          <Animated.View key={section.id} layout={listLayout} style={styles.section}>
            <View style={styles.sectionHead}>
              <View style={[styles.dot, { backgroundColor: section.accent }]} />
              <Text style={[styles.sectionTitle, { color: section.accent }]}>
                {`${section.title} · ${groups[section.id].length}`}
              </Text>
            </View>
            {groups[section.id].length === 0 ? (
              <Animated.View entering={fadeEnter} style={styles.empty}>
                <Text style={styles.emptyText}>{section.empty}</Text>
              </Animated.View>
            ) : null}
            {groups[section.id].map((product, index) => (
              <StockRow
                editing={editing}
                index={index}
                key={product.id}
                onNote={setNote}
                product={product}
                urgency={section.id}
              />
            ))}
          </Animated.View>
        ))}
      </LayoutAnimationConfig>
    </StockScreen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.brown, fontFamily: displayFont, fontSize: 32, lineHeight: 36, marginBottom: 4 },
  lead: { color: colors.brown, fontSize: 15, lineHeight: 21, marginBottom: 4 },
  hint: { color: colors.brownSoft, fontSize: 13, lineHeight: 18, marginBottom: 12 },
  section: { marginBottom: 10 },
  sectionHead: { marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  sectionTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase' },
  empty: {
    marginBottom: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  emptyText: { color: colors.brownSoft, fontSize: 14, lineHeight: 20 },
});
