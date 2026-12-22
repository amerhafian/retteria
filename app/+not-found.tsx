import { Link, Stack } from 'expo-router';
import { Text, View } from 'react-native';
import { Wordmark } from '@/src/components/Wordmark';
import { displayFont } from '@/src/components/type';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 items-center justify-center bg-cream px-6">
        <Wordmark />
        <Text accessibilityRole="header" className="text-center text-[28px] leading-9 text-ink" style={{ fontFamily: displayFont }}>
          Diese Seite gibt es nicht.
        </Text>
        <Link href="/" className="mt-4">
          <Text className="text-[16px] text-leaf" style={{ fontFamily: 'Outfit_700Bold' }}>
            Zum Bestand
          </Text>
        </Link>
      </View>
    </>
  );
}
