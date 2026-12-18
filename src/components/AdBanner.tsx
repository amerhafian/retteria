import { Text, View } from 'react-native';

export function AdBanner() {
  return (
    <View accessibilityRole="text" className="mb-4 rounded-2xl border border-dashed border-inkSoft/40 bg-desk px-4 py-3" testID="ad-banner">
      <Text className="mb-1 text-[11px] font-bold uppercase tracking-[1.2px] text-inkSoft">Anzeige</Text>
      <Text className="text-[14px] leading-5 text-ink">Platzhalter. Es ist kein Werbenetz verbunden.</Text>
    </View>
  );
}
