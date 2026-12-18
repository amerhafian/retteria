import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../theme';

export function Title({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" style={styles.title}>
      {children}
    </Text>
  );
}

export function Body({ children }: { children: ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text style={styles.muted}>{children}</Text>;
}

export function Feedback({ tone, children }: { tone: 'good' | 'bad'; children: string }) {
  return <Text style={tone === 'good' ? styles.good : styles.bad}>{children}</Text>;
}

export function Card({ children, accent }: { children: ReactNode; accent?: string }) {
  return <View style={[styles.card, { borderLeftColor: accent ?? colors.line }]}>{children}</View>;
}

export function CardTitle({ children }: { children: string }) {
  return <Text style={styles.cardTitle}>{children}</Text>;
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        block && styles.block,
        block && styles.blockGap,
        tone === 'primary' && styles.primary,
        tone === 'quiet' && styles.quiet,
        tone === 'danger' && styles.danger,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}>
      <Text
        style={[
          styles.buttonText,
          tone === 'primary' && styles.primaryText,
          tone === 'quiet' && styles.quietText,
          tone === 'danger' && styles.dangerText,
        ]}>
        {label}
      </Text>
    </Pressable>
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
    <View style={styles.choiceRow}>
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            key={option.id}
            onPress={() => onChange(option.id)}
            style={[styles.choice, selected && styles.choiceOn]}
            testID={option.testID}>
            <Text style={[styles.choiceText, selected && styles.choiceTextOn]}>{option.label}</Text>
          </Pressable>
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
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        autoCorrect={false}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.brownSoft}
        style={[styles.input, multiline && styles.multiline]}
        testID={testID}
        textAlignVertical={multiline ? 'top' : 'center'}
        value={value}
      />
    </View>
  );
}

export function Actions({ children }: { children: ReactNode }) {
  return <View style={styles.actions}>{children}</View>;
}

const styles = StyleSheet.create({
  title: {
    color: colors.brown,
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  body: {
    color: colors.brown,
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 12,
  },
  muted: {
    color: colors.brownSoft,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  good: {
    color: colors.leaf,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  bad: {
    color: colors.fruit,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderLeftWidth: 4,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    padding: 14,
  },
  cardTitle: {
    color: colors.brown,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  button: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  block: {
    alignSelf: 'stretch',
  },
  blockGap: {
    marginTop: 12,
  },
  primary: {
    backgroundColor: colors.brown,
    borderColor: colors.brown,
  },
  quiet: {
    backgroundColor: colors.card,
    borderColor: colors.line,
  },
  danger: {
    backgroundColor: colors.card,
    borderColor: colors.fruit,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  primaryText: {
    color: colors.cream,
  },
  quietText: {
    color: colors.brown,
  },
  dangerText: {
    color: colors.fruit,
  },
  choiceRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  choice: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  choiceOn: {
    backgroundColor: colors.brown,
    borderColor: colors.brown,
  },
  choiceText: {
    color: colors.brown,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  choiceTextOn: {
    color: colors.cream,
  },
  field: {
    marginBottom: 12,
  },
  fieldLabel: {
    color: colors.brownSoft,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: colors.line,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.brown,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  multiline: {
    minHeight: 88,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
});
