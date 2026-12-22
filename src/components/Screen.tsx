import { type ReactNode, useEffect } from 'react';
import { ScrollView } from 'react-native';
import { useIsFocused } from 'expo-router';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Wordmark } from './Wordmark';

export function Screen({ children }: { children: ReactNode }) {
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const progress = useSharedValue(1);

  useEffect(() => {
    if (!focused) return;
    if (reduced) {
      progress.value = 1;
      return;
    }
    progress.value = 0;
    progress.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) });
  }, [focused, progress, reduced]);

  const motion = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 10 }],
  }));

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-cream">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-28"
        keyboardShouldPersistTaps="handled">
        <Animated.View style={[{ width: '100%' }, motion]}>
          <Wordmark />
          {children}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
