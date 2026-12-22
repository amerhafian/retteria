import { type ReactNode, useEffect } from 'react';
import { ScrollView } from 'react-native';
import { useIsFocused } from 'expo-router';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { motion } from '../motion';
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
    progress.value = withTiming(1, { duration: motion.screenMs, easing: motion.easeOut });
  }, [focused, progress, reduced]);

  const enter = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 16 }],
  }));

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-cream">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-36"
        keyboardShouldPersistTaps="handled">
        <Animated.View style={[{ width: '100%' }, enter]}>
          <Wordmark />
          {children}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
