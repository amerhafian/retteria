import { Text, View } from 'react-native';
import { colors } from '../theme';
import { PressScale } from './PressScale';

export type CaptureMode = 'foto' | 'diktat' | 'manuell';

const modes: { id: CaptureMode; label: string; hint: string; testID: string }[] = [
  { id: 'foto', label: 'Foto', hint: 'MHD', testID: 'mode-foto' },
  { id: 'diktat', label: 'Diktat', hint: 'Stimme', testID: 'mode-diktat' },
  { id: 'manuell', label: 'Manuell', hint: 'Tippen', testID: 'mode-manuell' },
];

function ModeGlyph({ id, active }: { id: CaptureMode; active: boolean }) {
  const ink = active ? colors.fruit : colors.brown;
  if (id === 'foto') {
    return (
      <View className="h-7 w-8 items-center justify-center">
        <View className="h-5 w-7 rounded-md border-2" style={{ borderColor: ink }} />
        <View className="absolute h-2.5 w-2.5 rounded-full border-2" style={{ borderColor: ink }} />
        <View className="absolute -top-0.5 h-1.5 w-3 rounded-sm" style={{ backgroundColor: ink }} />
      </View>
    );
  }
  if (id === 'diktat') {
    return (
      <View className="h-7 w-6 items-center">
        <View className="h-3.5 w-2.5 rounded-full" style={{ backgroundColor: ink }} />
        <View
          className="mt-0.5 h-2 w-4 rounded-b-full border-b-2 border-l-2 border-r-2"
          style={{ borderColor: ink }}
        />
        <View className="h-1.5 w-0.5" style={{ backgroundColor: ink }} />
      </View>
    );
  }
  return (
    <View className="h-7 w-6 items-center justify-center">
      <View className="h-5 w-4 rounded-sm border-2" style={{ borderColor: ink }} />
      <View className="absolute top-2 h-0.5 w-2.5" style={{ backgroundColor: ink }} />
      <View className="absolute top-3.5 h-0.5 w-2.5" style={{ backgroundColor: ink }} />
    </View>
  );
}

export function CaptureModes({
  value,
  onChange,
}: {
  value: CaptureMode;
  onChange: (mode: CaptureMode) => void;
}) {
  return (
    <View className="mb-4 flex-row gap-2">
      {modes.map((mode) => {
        const active = mode.id === value;
        return (
          <PressScale
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            className={`min-h-[76px] flex-1 items-center justify-center rounded-[22px] px-2 py-2.5 ${
              active ? 'border-2 border-fruit bg-card' : 'border border-line bg-card'
            }`}
            key={mode.id}
            onPress={() => onChange(mode.id)}
            testID={mode.testID}>
            <ModeGlyph active={active} id={mode.id} />
            <Text className={`mt-1 text-[13px] font-bold ${active ? 'text-fruit' : 'text-ink'}`}>{mode.label}</Text>
            <Text className={`text-[11px] ${active ? 'text-fruit' : 'text-inkSoft'}`}>{mode.hint}</Text>
          </PressScale>
        );
      })}
    </View>
  );
}
