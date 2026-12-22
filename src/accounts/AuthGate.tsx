import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { PressScale } from '../components/PressScale';
import { bodyBoldFont, bodyFont, bodyMediumFont, displayFont } from '../components/type';
import { colors } from '../theme';

type Props = {
  busy: boolean;
  error: string | null;
  onSubmit: (mode: 'register' | 'login', username: string, password: string) => void;
};

export function AuthGate({ busy, error, onSubmit }: Props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  return (
    <View className="flex-1 items-center justify-center bg-desk px-5">
      <View className="w-full max-w-[430px] rounded-[28px] border border-line bg-cream px-6 py-8">
        <Text accessibilityRole="header" className="text-[38px] leading-10 text-ink" style={{ fontFamily: displayFont }}>
          Retteria
        </Text>
        <Text className="mt-1 text-[13px] tracking-[1.6px] text-leaf" style={{ fontFamily: bodyMediumFont }}>
          Rezepte statt Reste
        </Text>
        <Text className="mb-4 mt-4 text-[16px] leading-6 text-ink" style={{ fontFamily: bodyFont }}>
          Konto anlegen oder anmelden. Ohne E-Mail.
        </Text>
        <TextInput
          autoCapitalize="none"
          className="mb-3 rounded-[18px] border border-line bg-desk px-3.5 py-3 text-[16px] text-ink"
          onChangeText={setUsername}
          placeholder="Name"
          placeholderTextColor={colors.brownSoft}
          style={{ fontFamily: bodyFont }}
          testID="konto-name"
          value={username}
        />
        <TextInput
          className="mb-3 rounded-[18px] border border-line bg-desk px-3.5 py-3 text-[16px] text-ink"
          onChangeText={setPassword}
          placeholder="Passwort"
          placeholderTextColor={colors.brownSoft}
          secureTextEntry
          style={{ fontFamily: bodyFont }}
          testID="konto-passwort"
          value={password}
        />
        {error ? (
          <Text className="mb-3 text-[15px] text-fruit" style={{ fontFamily: bodyBoldFont }}>
            {error}
          </Text>
        ) : null}
        <PressScale
          className={`min-h-12 items-center justify-center rounded-full bg-leaf px-4 py-2.5 ${busy ? 'opacity-40' : ''}`}
          disabled={busy}
          onPress={() => onSubmit('register', username, password)}
          testID="konto-anlegen">
          <Text className="text-center text-[15px] text-cream" style={{ fontFamily: bodyBoldFont }}>
            Konto anlegen
          </Text>
        </PressScale>
        <PressScale
          className={`mt-2 min-h-12 items-center justify-center rounded-full border border-line bg-card px-4 py-2.5 ${busy ? 'opacity-40' : ''}`}
          disabled={busy}
          onPress={() => onSubmit('login', username, password)}
          testID="konto-anmelden">
          <Text className="text-center text-[15px] text-ink" style={{ fontFamily: bodyBoldFont }}>
            Anmelden
          </Text>
        </PressScale>
        <PressScale className="mt-3 items-center py-2" onPress={() => router.push('/datenschutz' as Href)} testID="datenschutz-link">
          <Text className="text-center text-[14px] text-leaf" style={{ fontFamily: bodyBoldFont }}>
            Datenschutz
          </Text>
        </PressScale>
      </View>
    </View>
  );
}
