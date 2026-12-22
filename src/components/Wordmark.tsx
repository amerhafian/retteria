import { Text, View } from 'react-native';
import { colors } from '../theme';
import { bodyMediumFont, displayFont } from './type';

export function Wordmark() {
  return (
    <View accessibilityLabel="Retteria. Rezepte statt Reste." accessibilityRole="image" accessible className="mb-6 mt-1">
      <View className="flex-row items-center gap-3">
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="h-[52px] w-[46px]">
          <View className="absolute left-0 top-2 h-2.5 w-4 rounded-full bg-leaf" style={{ transform: [{ rotate: '38deg' }] }} />
          <View className="absolute right-0 top-1.5 h-3 w-5 rounded-full bg-leaf" style={{ transform: [{ rotate: '-30deg' }] }} />
          <View className="absolute left-[20px] top-3 h-3 w-[3px] rounded-full bg-ink" />
          <View className="absolute bottom-0 left-[7px] h-[32px] w-[32px] rounded-full bg-fruit">
            <View className="ml-1.5 mt-1.5 h-2.5 w-2.5 rounded-full bg-highlight" />
          </View>
        </View>
        <View>
          <Text className="text-[34px] leading-9 text-ink" style={{ fontFamily: displayFont }}>
            Retteria
          </Text>
          <Text className="mt-0.5 text-[13px] leading-4 tracking-[1.6px] text-leaf" style={{ fontFamily: bodyMediumFont }}>
            Rezepte statt Reste
          </Text>
        </View>
      </View>
      <View className="mt-5 h-px" style={{ backgroundColor: colors.line }} />
    </View>
  );
}
