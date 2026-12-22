import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../theme';
import { displayFont } from '../type';

export function StockScreen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" style={styles.scroll}>
        <View accessibilityLabel="Retteria. Rezepte statt Reste." accessibilityRole="image" accessible style={styles.brand}>
          <View style={styles.mark}>
            <View style={[styles.leaf, styles.leafLeft]} />
            <View style={[styles.leaf, styles.leafRight]} />
            <View style={styles.stem} />
            <View style={styles.fruit}>
              <View style={styles.shine} />
            </View>
          </View>
          <View>
            <Text style={styles.word}>Retteria</Text>
            <Text style={styles.tag}>Rezepte statt Reste</Text>
          </View>
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 18, paddingBottom: 112 },
  brand: { marginTop: 6, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: { width: 34, height: 38 },
  leaf: { position: 'absolute', borderRadius: 99, backgroundColor: colors.leaf },
  leafLeft: { left: 0, top: 6, width: 12, height: 7, transform: [{ rotate: '38deg' }] },
  leafRight: { right: 0, top: 4, width: 14, height: 8, transform: [{ rotate: '-30deg' }] },
  stem: { position: 'absolute', left: 15, top: 9, width: 3, height: 9, borderRadius: 99, backgroundColor: colors.brown },
  fruit: {
    position: 'absolute',
    left: 5,
    bottom: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.fruit,
  },
  shine: { marginLeft: 5, marginTop: 5, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.highlight },
  word: { color: colors.brown, fontFamily: displayFont, fontSize: 24, lineHeight: 28 },
  tag: { color: colors.brownSoft, fontSize: 12, lineHeight: 15 },
});
