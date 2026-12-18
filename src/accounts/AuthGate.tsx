import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

type Props = {
  busy: boolean;
  error: string | null;
  onSubmit: (mode: 'register' | 'login', username: string, password: string) => void;
};

export function AuthGate({ busy, error, onSubmit }: Props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  return (
    <View style={styles.page}>
      <Text accessibilityRole="header" style={styles.title}>
        Retteria
      </Text>
      <Text style={styles.line}>Rezepte statt Reste</Text>
      <Text style={styles.line}>Konto anlegen oder anmelden. Ohne E-Mail.</Text>
      <TextInput
        autoCapitalize="none"
        onChangeText={setUsername}
        placeholder="Name"
        style={styles.input}
        testID="konto-name"
        value={username}
      />
      <TextInput
        onChangeText={setPassword}
        placeholder="Passwort"
        secureTextEntry
        style={styles.input}
        testID="konto-passwort"
        value={password}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable
        disabled={busy}
        onPress={() => onSubmit('register', username, password)}
        style={styles.primary}
        testID="konto-anlegen">
        <Text style={styles.primaryText}>Konto anlegen</Text>
      </Pressable>
      <Pressable
        disabled={busy}
        onPress={() => onSubmit('login', username, password)}
        style={styles.quiet}
        testID="konto-anmelden">
        <Text style={styles.quietText}>Anmelden</Text>
      </Pressable>
      <Pressable onPress={() => router.push('/datenschutz' as Href)} testID="datenschutz-link">
        <Text style={styles.quietText}>Datenschutz</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { alignSelf: 'center', gap: 12, maxWidth: 420, padding: 24, width: '100%' },
  title: { fontSize: 32, fontWeight: '700' },
  line: { fontSize: 16 },
  input: { borderColor: '#E4D8C6', borderRadius: 10, borderWidth: 1, fontSize: 16, padding: 12 },
  error: { color: '#C7362F' },
  primary: { backgroundColor: '#3C2415', borderRadius: 10, padding: 12 },
  primaryText: { color: '#FFFBF5', fontWeight: '600', textAlign: 'center' },
  quiet: { padding: 12 },
  quietText: { fontWeight: '600', textAlign: 'center' },
});
