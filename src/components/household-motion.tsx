import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '@/src/theme';

export const springSnappy = { duration: 380, dampingRatio: 0.86 } as const;
export const springSoft = { duration: 520, dampingRatio: 0.92 } as const;
export const easeOut = Easing.bezier(0.22, 1, 0.36, 1);

export const enterDown = FadeInDown.springify().damping(22).stiffness(180).mass(0.7);
export const enterFade = FadeIn.duration(280).easing(easeOut);
export const exitFade = FadeOut.duration(180);
export const layoutSpring = LinearTransition.springify().damping(24).stiffness(200).mass(0.8);

export function PressScale({
  children,
  style,
  disabled,
  ...props
}: PressableProps & { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const pressed = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(pressed.value, [0, 1], [1, 0.97]) }],
    opacity: interpolate(pressed.value, [0, 1], [1, 0.92]),
  }));

  return (
    <Pressable
      disabled={disabled}
      onPressIn={() => {
        pressed.value = withTiming(1, { duration: 90, easing: easeOut });
      }}
      onPressOut={() => {
        pressed.value = withSpring(0, springSnappy);
      }}
      {...props}>
      <Animated.View style={[style, animated]}>{children}</Animated.View>
    </Pressable>
  );
}

export function ConsentSwitch({
  on,
  onToggle,
  testID,
}: {
  on: boolean;
  onToggle: () => void;
  testID?: string;
}) {
  const progress = useSharedValue(on ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(on ? 1 : 0, springSoft);
  }, [on, progress]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], ['#E4D8C6', colors.leaf]),
  }));
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(progress.value, [0, 1], [3, 29]) }],
  }));
  const glow = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 0.22]),
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.7, 1.15]) }],
  }));

  return (
    <PressScale
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      onPress={onToggle}
      testID={testID}>
      <Animated.View
        style={[
          {
            width: 58,
            height: 34,
            borderRadius: 999,
            justifyContent: 'center',
          },
          track,
        ]}>
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              right: -6,
              width: 34,
              height: 34,
              borderRadius: 999,
              backgroundColor: colors.leaf,
            },
            glow,
          ]}
        />
        <Animated.View
          style={[
            {
              width: 26,
              height: 26,
              borderRadius: 999,
              backgroundColor: colors.card,
              shadowColor: colors.brown,
              shadowOpacity: 0.18,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 2 },
              elevation: 3,
            },
            thumb,
          ]}
        />
      </Animated.View>
    </PressScale>
  );
}

export function RoleRail<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string; testID: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  const index = Math.max(
    0,
    options.findIndex((option) => option.id === value),
  );
  const slide = useSharedValue(index);
  const slot = useSharedValue(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    slide.value = withSpring(index, springSnappy);
  }, [index, slide]);

  const pill = useAnimatedStyle(() => ({
    width: slot.value,
    transform: [{ translateX: slide.value * slot.value }],
    opacity: slot.value > 0 ? 1 : 0,
  }));

  return (
    <Animated.View
      layout={layoutSpring}
      onLayout={(event) => {
        const inner = Math.max(0, event.nativeEvent.layout.width - 8);
        slot.value = inner / options.length;
        setReady(true);
      }}
      style={{
        flexDirection: 'row',
        backgroundColor: 'rgba(60,36,21,0.08)',
        borderRadius: 999,
        padding: 4,
        marginBottom: 14,
        position: 'relative',
      }}>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            top: 4,
            bottom: 4,
            left: 4,
            borderRadius: 999,
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.line,
          },
          pill,
        ]}
      />
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            key={option.id}
            onPress={() => onChange(option.id)}
            style={{ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', zIndex: 1 }}
            testID={option.testID}>
            <Animated.Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: selected && ready ? colors.fruit : colors.brown,
              }}>
              {option.label}
            </Animated.Text>
          </Pressable>
        );
      })}
    </Animated.View>
  );
}

export function FeaturePulse({ on, children }: { on: boolean; children: ReactNode }) {
  const progress = useSharedValue(on ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(on ? 1 : 0, { duration: 320, easing: easeOut });
  }, [on, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0.55, 1]),
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.98, 1]) }],
    backgroundColor: interpolateColor(progress.value, [0, 1], ['#FFFBF5', '#F3F7F1']),
    borderColor: interpolateColor(progress.value, [0, 1], ['#E4D8C6', '#B7D0B8']),
  }));

  return (
    <Animated.View
      layout={layoutSpring}
      style={[
        {
          borderWidth: 1,
          borderRadius: 22,
          paddingHorizontal: 14,
          paddingVertical: 13,
          marginBottom: 8,
        },
        style,
      ]}>
      {children}
    </Animated.View>
  );
}

export function PlanHero({
  phase,
  children,
}: {
  phase: 'not_started' | 'trial' | 'subscribed' | 'free';
  children: ReactNode;
}) {
  const tone = useSharedValue(phaseIndex(phase));

  useEffect(() => {
    tone.value = withTiming(phaseIndex(phase), { duration: 420, easing: easeOut });
  }, [phase, tone]);

  const card = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      tone.value,
      [0, 1, 2, 3],
      [colors.card, colors.leaf, colors.card, colors.card],
    ),
    borderColor: interpolateColor(
      tone.value,
      [0, 1, 2, 3],
      [colors.line, colors.leaf, colors.line, colors.line],
    ),
  }));

  return (
    <Animated.View
      layout={layoutSpring}
      style={[
        {
          borderRadius: 28,
          borderWidth: 1,
          paddingHorizontal: 20,
          paddingVertical: 22,
          marginBottom: 14,
          overflow: 'hidden',
        },
        card,
      ]}>
      {children}
    </Animated.View>
  );
}

function phaseIndex(phase: 'not_started' | 'trial' | 'subscribed' | 'free'): number {
  if (phase === 'trial') return 1;
  if (phase === 'subscribed') return 2;
  if (phase === 'free') return 3;
  return 0;
}
