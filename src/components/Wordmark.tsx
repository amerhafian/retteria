import { Platform, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

const serif = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  web: 'Georgia, "Iowan Old Style", Palatino, "Palatino Linotype", serif',
  default: 'serif',
});

export function Wordmark() {
  return (
    <View accessibilityLabel="Retteria. Rezepte statt Reste." accessibilityRole="image" accessible style={styles.row}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.mark}>
        <View style={styles.leafLeft} />
        <View style={styles.leafRight} />
        <View style={styles.stem} />
        <View style={styles.fruit}>
          <View style={styles.highlight} />
        </View>
      </View>
      <View>
        <Text style={styles.name}>Retteria</Text>
        <Text style={styles.tag}>Rezepte statt Reste</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  mark: {
    height: 50,
    width: 46,
  },
  fruit: {
    backgroundColor: colors.fruit,
    borderRadius: 15,
    bottom: 0,
    height: 30,
    left: 8,
    position: 'absolute',
    width: 30,
  },
  highlight: {
    backgroundColor: colors.highlight,
    borderRadius: 4,
    height: 8,
    marginLeft: 6,
    marginTop: 6,
    width: 8,
  },
  leafRight: {
    backgroundColor: colors.leaf,
    borderRadius: 8,
    height: 10,
    position: 'absolute',
    right: 0,
    top: 8,
    transform: [{ rotate: '-32deg' }],
    width: 20,
  },
  leafLeft: {
    backgroundColor: colors.leaf,
    borderRadius: 8,
    height: 8,
    left: 2,
    position: 'absolute',
    top: 7,
    transform: [{ rotate: '38deg' }],
    width: 16,
  },
  stem: {
    backgroundColor: colors.brown,
    borderRadius: 2,
    height: 10,
    left: 21,
    position: 'absolute',
    top: 12,
    width: 3,
  },
  name: {
    color: colors.brown,
    fontFamily: serif,
    fontSize: 32,
    lineHeight: 36,
  },
  tag: {
    color: colors.brownSoft,
    fontSize: 14,
    lineHeight: 18,
  },
});
