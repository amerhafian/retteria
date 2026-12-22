import { type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { motion } from '../motion';

export function PressScale({
  children,
  disabled,
  style,
  className,
  onPressIn,
  onPressOut,
  ...props
}: PressableProps & { children: ReactNode; style?: StyleProp<ViewStyle>; className?: string }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const tokens = typeof className === 'string' ? className.split(/\s+/) : [];
  const stretch = tokens.includes('self-stretch');
  const grow = tokens.includes('flex-1');

  return (
    <Animated.View style={[grow ? { flex: 1 } : null, stretch ? { alignSelf: 'stretch' } : null, animated]}>
      <Pressable
        {...props}
        className={className}
        disabled={disabled}
        onPressIn={(event) => {
          if (!disabled && !reduced) scale.value = withTiming(0.96, { duration: motion.pressInMs });
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          if (!reduced) scale.value = withSpring(1, motion.pressOut);
          onPressOut?.(event);
        }}
        style={style}>
        {children}
      </Pressable>
    </Animated.View>
  );
}
