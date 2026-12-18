import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function AdBanner() {
  return (
    <View accessibilityRole="text" style={styles.ad} testID="ad-banner">
      <Text style={styles.label}>Anzeige</Text>
      <Text style={styles.text}>Platzhalter. Es ist kein Werbenetz verbunden.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ad: {
    backgroundColor: '#EFE6D6',
    borderColor: colors.line,
    borderRadius: 12,
    borderStyle: 'dashed',
    borderWidth: 1,
    marginBottom: 16,
    padding: 12,
  },
  label: {
    color: colors.brownSoft,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  text: {
    color: colors.brown,
    fontSize: 14,
    lineHeight: 20,
  },
});
