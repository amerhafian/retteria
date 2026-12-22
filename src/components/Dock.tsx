import { Text, View } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { colors } from '../theme';
import { PressScale } from './PressScale';
import { TabMark } from './TabMark';
import { bodyBoldFont } from './type';

export function Dock({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View className="absolute bottom-0 left-0 right-0 px-3" style={{ paddingBottom: Math.max(insets.bottom, 10) }}>
      <View
        className="flex-row rounded-[28px] border px-1 py-1.5"
        style={{
          backgroundColor: '#161C18',
          borderColor: colors.line,
        }}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label = options.title ?? route.name;
          const color = focused ? colors.cream : colors.brownSoft;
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
              <View
                className="items-center rounded-full px-3 py-1"
                style={{ backgroundColor: focused ? colors.leaf : 'transparent' }}>
                <TabMark color={color} name={route.name} />
              </View>
              <Text
                className="mt-0.5 text-[10px]"
                numberOfLines={1}
                style={{ color: focused ? colors.leaf : colors.brownSoft, fontFamily: bodyBoldFont }}>
                {label}
              </Text>
            </PressScale>
          );
        })}
      </View>
    </View>
  );
}
