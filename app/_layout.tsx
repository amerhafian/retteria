import '../global.css';
import { Fraunces_700Bold } from '@expo-google-fonts/fraunces';
import { Outfit_400Regular, Outfit_500Medium, Outfit_700Bold } from '@expo-google-fonts/outfit';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { Text, TextInput, View } from 'react-native';
import { bodyFont } from '@/src/components/type';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '@/src/store';
import { colors } from '@/src/theme';

SplashScreen.preventAutoHideAsync();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.cream,
    border: colors.line,
    card: colors.cream,
    notification: colors.fruit,
    primary: colors.leaf,
    text: colors.brown,
  },
};

export { ErrorBoundary } from 'expo-router';

function applyBodyFont() {
  const textDefaults = Text as typeof Text & { defaultProps?: { style?: unknown } };
  textDefaults.defaultProps = {
    ...textDefaults.defaultProps,
    style: [{ fontFamily: bodyFont }, textDefaults.defaultProps?.style],
  };
  const inputDefaults = TextInput as typeof TextInput & { defaultProps?: { style?: unknown } };
  inputDefaults.defaultProps = {
    ...inputDefaults.defaultProps,
    style: [{ fontFamily: bodyFont }, inputDefaults.defaultProps?.style],
  };
}

export default function RootLayout() {
  const fontsApplied = useRef(false);
  const [loaded, error] = useFonts({
    Fraunces_700Bold,
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_700Bold,
  });

  useEffect(() => {
    if (loaded || error) {
      void SplashScreen.hideAsync();
    }
  }, [error, loaded]);

  if (!loaded && !error) return null;
  if (!fontsApplied.current) {
    applyBodyFont();
    fontsApplied.current = true;
  }

  return (
    <SafeAreaProvider>
      <StoreProvider>
        <ThemeProvider value={theme}>
          <StatusBar style="light" />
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
