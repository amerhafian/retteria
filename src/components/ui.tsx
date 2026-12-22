import { type ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import { colors } from '../theme';
import { PressScale } from './PressScale';
import { bodyBoldFont, bodyFont, bodyMediumFont, displayFont } from './type';

const accentClass: Record<string, string> = {
  [colors.fruit]: 'bg-fruit',
  [colors.week]: 'bg-week',
  [colors.leaf]: 'bg-leaf',
  [colors.brown]: 'bg-ink',
  [colors.line]: 'bg-line',
};

export function Title({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="mb-2 text-[38px] leading-[42px] text-ink" style={{ fontFamily: displayFont }}>
      {children}
    </Text>
  );
}

export function Body({ children }: { children: ReactNode }) {
  return (
    <Text className="mb-3 text-[16px] leading-6 text-ink" style={{ fontFamily: bodyFont }}>
      {children}
    </Text>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return (
    <Text className="mb-3 text-[14px] leading-5 text-inkSoft" style={{ fontFamily: bodyFont }}>
      {children}
    </Text>
  );
}

export function Feedback({ tone, children, testID }: { tone: 'good' | 'bad'; children: string; testID?: string }) {
  const good = tone === 'good';
  return (
    <View className={`mb-3 rounded-[18px] px-3.5 py-3 ${good ? 'bg-leaf/15' : 'bg-fruit/15'}`} testID={testID}>
      <Text className={`text-[15px] leading-5 ${good ? 'text-leaf' : 'text-fruit'}`} style={{ fontFamily: bodyBoldFont }}>
        {children}
      </Text>
    </View>
  );
}

export function Card({ children, accent }: { children: ReactNode; accent?: string }) {
  const tone = accentClass[accent ?? colors.line] ?? 'bg-line';
  return (
    <View className="mb-3 overflow-hidden rounded-[28px] border border-line bg-card">
      <View className="flex-row">
        <View className={`w-1.5 ${tone}`} />
        <View className="flex-1 px-4 py-4">{children}</View>
      </View>
    </View>
  );
}

export function CardTitle({ children }: { children: string }) {
  return (
    <Text className="mb-1 text-[22px] leading-7 text-ink" style={{ fontFamily: displayFont }}>
      {children}
    </Text>
  );
}

export function Button({
  label,
  onPress,
  testID,
  disabled,
  tone = 'primary',
  block,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
  disabled?: boolean;
  tone?: 'primary' | 'quiet' | 'danger';
  block?: boolean;
}) {
  const surface =
    tone === 'primary' ? 'border-leaf bg-leaf' : tone === 'danger' ? 'border-fruit bg-card' : 'border-line bg-card';
  const text = tone === 'primary' ? 'text-cream' : tone === 'danger' ? 'text-fruit' : 'text-ink';
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      className={`min-h-12 items-center justify-center self-stretch rounded-full border px-3 py-3 ${surface} ${
        block ? 'mt-3' : ''
      } ${disabled ? 'opacity-40' : ''}`}
      disabled={disabled}
      onPress={onPress}
      testID={testID}>
      <Text className={`text-center text-[15px] leading-4 ${text}`} style={{ fontFamily: bodyBoldFont }}>
        {label}
      </Text>
    </PressScale>
  );
}

export function Choice<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string; testID: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <View className="mb-4 flex-row gap-1 rounded-full bg-ink/10 p-1">
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <PressScale
            accessibilityRole="button"
            accessibilityState={{ selected }}
            className={`min-h-11 flex-1 items-center justify-center rounded-full px-2 py-2 ${selected ? 'bg-leaf' : ''}`}
            key={option.id}
            onPress={() => onChange(option.id)}
            testID={option.testID}>
            <Text
              className={`text-center text-[13px] leading-4 ${selected ? 'text-cream' : 'text-ink'}`}
              style={{ fontFamily: bodyBoldFont }}>
              {option.label}
            </Text>
          </PressScale>
        );
      })}
    </View>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  testID,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  testID?: string;
  multiline?: boolean;
}) {
  return (
    <View className="mb-3">
      <Text className="mb-1.5 text-[13px] text-inkSoft" style={{ fontFamily: bodyMediumFont }}>
        {label}
      </Text>
      <TextInput
        autoCorrect={false}
        className={`rounded-[18px] border border-line bg-desk px-3.5 py-3 text-[16px] text-ink ${multiline ? 'min-h-[88px]' : ''}`}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.brownSoft}
        style={{ fontFamily: bodyFont }}
        testID={testID}
        textAlignVertical={multiline ? 'top' : 'center'}
        value={value}
      />
    </View>
  );
}

export function Actions({ children }: { children: ReactNode }) {
  return <View className="mt-1 flex-row flex-wrap gap-2 border-t border-line pt-3">{children}</View>;
}
