import { Text, View } from 'react-native';
import { bodyBoldFont, bodyFont } from './type';

export function AdBanner() {
  return (
    <View
      accessibilityRole="text"
      className="mb-4 rounded-[18px] border border-dashed border-inkSoft/40 bg-card px-4 py-3"
      testID="ad-banner">
      <Text className="mb-1 text-[11px] uppercase tracking-[1.4px] text-inkSoft" style={{ fontFamily: bodyBoldFont }}>
        Anzeige
      </Text>
      <Text className="text-[14px] leading-5 text-ink" style={{ fontFamily: bodyFont }}>
        Platzhalter. Es ist kein Werbenetz verbunden.
      </Text>
    </View>
  );
}
