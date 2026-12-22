import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../../theme';

export function RecipeShimmer() {
  const reduceMotion = useReducedMotion();
  const glow = useSharedValue(0.45);

  useEffect(() => {
    if (reduceMotion) {
      glow.value = 0.7;
      return;
    }
    glow.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [glow, reduceMotion]);

  const bar = useAnimatedStyle(() => ({ opacity: glow.value }));

  return (
    <View style={styles.card} testID="rezept-laden">
      <Text style={styles.kicker}>Rezeptidee</Text>
      <Text style={styles.wait}>Die Idee kommt gleich aus dem Bestand.</Text>
      <Animated.View style={[styles.line, styles.wide, bar]} />
      <Animated.View style={[styles.line, bar]} />
      <Animated.View style={[styles.line, styles.short, bar]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 14,
    borderRadius: 28,
    backgroundColor: colors.leaf,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  kicker: {
    marginBottom: 8,
    color: '#D7E8D4',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  wait: {
    marginBottom: 16,
    color: colors.cream,
    fontSize: 16,
    lineHeight: 22,
  },
  line: {
    height: 12,
    marginBottom: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(246,241,231,0.35)',
  },
  wide: { width: '78%' },
  short: { width: '52%', marginBottom: 0 },
});
