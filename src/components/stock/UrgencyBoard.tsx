import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import type { Urgency } from '../../domain';
import { colors } from '../../theme';
import { displayFont } from '../type';
import { fadeEnter, listLayout } from './motion';
import { UrgencyPulse } from './UrgencyPulse';

const tiles: { id: Urgency; title: string; hint: string; accent: string; wash: string }[] = [
  { id: 'heute', title: 'Heute', hint: 'jetzt retten', accent: colors.fruit, wash: '#F8DDD8' },
  { id: 'woche', title: 'Woche', hint: 'bald dran', accent: colors.week, wash: '#F3E4D4' },
  { id: 'spaeter', title: 'Später', hint: 'hat Zeit', accent: colors.leaf, wash: '#DCE8D8' },
];

export function UrgencyBoard({
  counts,
  selected,
  onSelect,
}: {
  counts: Record<Urgency, number>;
  selected: Urgency | 'alle';
  onSelect: (id: Urgency | 'alle') => void;
}) {
  const total = counts.heute + counts.woche + counts.spaeter;
  return (
    <View style={styles.wrap}>
      <View style={styles.hero}>
        <Text style={styles.kicker}>Im Haushalt offen</Text>
        <Animated.Text entering={fadeEnter} key={total} style={styles.total}>
          {String(total)}
        </Animated.Text>
        <Text style={styles.heroCopy}>
          {counts.heute === 0
            ? 'Heute läuft nichts ab. Der Rest bleibt im Blick.'
            : counts.heute === 1
              ? 'Ein Produkt will heute weg.'
              : `${counts.heute} Produkte wollen heute weg.`}
        </Text>
      </View>
      <View style={styles.row}>
        {tiles.map((tile) => {
          const active = selected === tile.id;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              key={tile.id}
              onPress={() => onSelect(active ? 'alle' : tile.id)}
              style={[styles.tile, { backgroundColor: tile.wash }, active ? { borderColor: tile.accent } : null]}
              testID={`filter-${tile.id}`}>
              <View style={styles.tileHead}>
                <UrgencyPulse active={tile.id === 'heute' && counts.heute > 0} color={tile.accent} />
                <Text style={[styles.tileTitle, { color: tile.accent }]}>{tile.title}</Text>
              </View>
              <Animated.Text layout={listLayout} style={[styles.tileCount, { color: colors.brown }]}>
                {String(counts[tile.id])}
              </Animated.Text>
              <Text style={styles.tileHint}>{tile.hint}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  hero: {
    marginBottom: 10,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  kicker: {
    color: colors.brownSoft,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  total: {
    marginTop: 2,
    color: colors.brown,
    fontFamily: displayFont,
    fontSize: 42,
    lineHeight: 46,
  },
  heroCopy: {
    marginTop: 2,
    color: colors.brownSoft,
    fontSize: 14,
    lineHeight: 19,
  },
  row: { flexDirection: 'row', gap: 8 },
  tile: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tileTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
  tileCount: {
    marginTop: 4,
    fontFamily: displayFont,
    fontSize: 24,
    lineHeight: 28,
  },
  tileHint: { marginTop: 1, color: colors.brownSoft, fontSize: 11, lineHeight: 14 },
});
