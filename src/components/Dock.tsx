import { Text, View } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { colors } from '../theme';
import { PressScale } from './PressScale';
import { TabMark } from './TabMark';

export function Dock({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View className="border-t border-line bg-cream px-1" style={{ paddingBottom: Math.max(insets.bottom, 8) }}>
      <View className="flex-row pt-1.5">
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label = options.title ?? route.name;
          const color = focused ? colors.brown : colors.brownSoft;
          return (
            <PressScale
              accessibilityLabel={options.tabBarAccessibilityLabel}
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
              className="flex-1 items-center py-1"
              key={route.key}
              onLongPress={() => {
                emitter.emit({ type: 'tabLongPress', target: route.key });
              }}
              onPress={() => {
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              testID={options.tabBarButtonTestID}>
              <View className={`items-center rounded-full px-3 py-1 ${focused ? 'bg-ink/10' : ''}`}>
                <TabMark color={color} name={route.name} />
              </View>
              <Text className="mt-0.5 text-[10px] font-semibold" numberOfLines={1} style={{ color }}>
                {label}
              </Text>
            </PressScale>
          );
        })}
      </View>
    </View>
  );
}
