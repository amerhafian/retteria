import { Tabs } from 'expo-router';
import { Dock } from '@/src/components/Dock';
import { colors } from '@/src/theme';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.cream },
        tabBarHideOnKeyboard: true,
      }}
      tabBar={(props) => <Dock {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Bestand' }} />
      <Tabs.Screen name="erfassen" options={{ title: 'Erfassen' }} />
      <Tabs.Screen name="erinnerung" options={{ title: 'Erinnerung' }} />
      <Tabs.Screen name="haushalt" options={{ title: 'Haushalt' }} />
      <Tabs.Screen name="abo" options={{ title: 'Abo' }} />
    </Tabs>
  );
}
