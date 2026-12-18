import '../global.css';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '@/src/store';
import { colors } from '@/src/theme';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.cream,
    border: colors.line,
    card: colors.cream,
    notification: colors.fruit,
    primary: colors.brown,
    text: colors.brown,
  },
};

export { ErrorBoundary } from 'expo-router';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <ThemeProvider value={theme}>
          <StatusBar style="dark" />
          <View className="flex-1 items-center bg-desk">
            <View className="w-full max-w-[430px] flex-1 overflow-hidden bg-cream web:border-x web:border-line">
              <Stack screenOptions={{ contentStyle: { backgroundColor: colors.cream }, headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="datenschutz" />
              </Stack>
            </View>
          </View>
        </ThemeProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
