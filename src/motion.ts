import { Easing } from 'react-native-reanimated';

export const motion = {
  pressInMs: 90,
  pressOut: { damping: 16, stiffness: 320, mass: 0.7 },
  screenMs: 280,
  tabSpring: { damping: 18, stiffness: 240, mass: 0.8 },
  choiceMs: 180,
  easeOut: Easing.out(Easing.cubic),
} as const;
