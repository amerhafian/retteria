import { Platform } from 'react-native';

export const displayFont =
  Platform.select({
    ios: 'Georgia',
    android: 'serif',
    web: 'Georgia, "Iowan Old Style", Palatino, "Palatino Linotype", serif',
    default: 'serif',
  }) ?? 'serif';
