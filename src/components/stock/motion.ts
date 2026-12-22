import { FadeIn, FadeInDown, FadeInUp, FadeOut, FadeOutLeft, LinearTransition } from 'react-native-reanimated';

export const listEnter = FadeInDown.duration(280);
export const listExit = FadeOutLeft.duration(220);
export const listLayout = LinearTransition.duration(280);
export const cardEnter = FadeInUp.duration(360);
export const fadeEnter = FadeIn.duration(240);
export const fadeExit = FadeOut.duration(180);
export const expandLayout = LinearTransition.duration(260);
