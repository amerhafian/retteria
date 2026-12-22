import { View } from 'react-native';
import { colors } from '../theme';

export function TabMark({ name, color }: { name: string; color: string }) {
  if (name === 'erfassen') {
    return (
      <View className="h-6 w-6 items-center justify-center">
        <View className="absolute h-[2px] w-3.5 rounded-full" style={{ backgroundColor: color }} />
        <View className="absolute h-3.5 w-[2px] rounded-full" style={{ backgroundColor: color }} />
      </View>
    );
  }
  if (name === 'erinnerung') {
    return (
      <View className="h-6 w-6 items-center justify-center">
        <View className="h-4 w-4 rounded-full border-2" style={{ borderColor: color }} />
        <View className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      </View>
    );
  }
  if (name === 'haushalt') {
    return (
      <View className="h-6 w-6 flex-row items-end justify-center">
        <View className="-mr-1 h-3 w-3 rounded-full border-2" style={{ borderColor: color, backgroundColor: colors.card }} />
        <View className="h-4 w-4 rounded-full border-2" style={{ borderColor: color, backgroundColor: colors.card }} />
      </View>
    );
  }
  if (name === 'abo') {
    return (
      <View className="h-6 w-6 items-center justify-center">
        <View className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: color }} />
        <View className="absolute left-[7px] top-[5px] h-1.5 w-1.5 rounded-full bg-highlight" />
      </View>
    );
  }
  return (
    <View className="h-6 w-6 justify-center gap-1">
      <View className="h-[2px] w-4 rounded-full" style={{ backgroundColor: color }} />
      <View className="h-[2px] w-3 rounded-full" style={{ backgroundColor: color }} />
      <View className="h-[2px] w-[18px] rounded-full" style={{ backgroundColor: color }} />
    </View>
  );
}
