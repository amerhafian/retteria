import { Tabs } from 'expo-router';
import { Platform, View } from 'react-native';
import { colors } from '@/src/theme';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.cream },
        tabBarActiveTintColor: colors.brown,
        tabBarInactiveTintColor: colors.brownSoft,
        tabBarHideOnKeyboard: true,
        tabBarIcon: ({ color }) => (
          <View style={{ backgroundColor: color, borderRadius: 5, height: 10, width: 10 }} />
        ),
        tabBarItemStyle: { paddingHorizontal: 0 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: {
          backgroundColor: colors.cream,
          borderTopColor: colors.line,
          ...(Platform.OS === 'web' ? { height: 64, paddingBottom: 10 } : null),
        },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Bestand' }} />
      <Tabs.Screen name="erfassen" options={{ title: 'Erfassen' }} />
      <Tabs.Screen name="erinnerung" options={{ title: 'Erinnerung' }} />
      <Tabs.Screen name="haushalt" options={{ title: 'Haushalt' }} />
      <Tabs.Screen name="abo" options={{ title: 'Abo' }} />
    </Tabs>
  );
}
