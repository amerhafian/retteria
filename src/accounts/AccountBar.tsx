import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { downloadAccountExport } from './download-export';
import type { AccountView } from './service';

type Props = {
  view: AccountView;
  onConsent: (value: boolean) => void;
  onCode: (role: 'mitglied' | 'leser') => void;
  onJoin: (code: string) => Promise<string | null>;
  onExport: () => void;
  onDeleteHousehold: () => void;
  onDeleteAccount: () => void;
  onLogout: () => void;
};

export function AccountBar({ view, onConsent, onCode, onJoin, onExport, onDeleteHousehold, onDeleteAccount, onLogout }: Props) {
  const [code, setCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [confirmAccount, setConfirmAccount] = useState(false);

  function download() {
    onExport();
    void downloadAccountExport(JSON.stringify(view.export, null, 2));
  }

  return (
    <View style={styles.bar}>
      <Text style={styles.name}>{view.account.username}</Text>
      <Pressable onPress={() => onConsent(!view.account.consent)} testID="konto-einwilligung">
        <Text style={styles.action}>{view.account.consent ? 'Einwilligung liegt vor' : 'Einwilligung erteilen'}</Text>
      </Pressable>
      {view.role === 'inhaber' ? (
        <Pressable onPress={() => onCode('mitglied')} testID="konto-code">
          <Text style={styles.action}>Code erzeugen</Text>
        </Pressable>
      ) : null}
      {view.role === null ? (
        <>
          <TextInput
            autoCapitalize="characters"
            onChangeText={setCode}
            placeholder="Code"
            style={styles.input}
            testID="konto-beitreten-code"
            value={code}
          />
          <Pressable
            onPress={() => {
              void onJoin(code).then((problem) => {
                setJoinError(problem);
                if (!problem) setCode('');
              });
            }}
            testID="konto-beitreten">
            <Text style={styles.action}>Code eingeben</Text>
          </Pressable>
          {joinError ? (
            <Text style={styles.danger} testID="konto-beitreten-fehler">
              {joinError}
            </Text>
          ) : null}
        </>
      ) : null}
      {view.codes.map((invite) => (
        <Text key={invite.code} style={styles.code}>{`${invite.role}: ${invite.code}`}</Text>
      ))}
      <Pressable onPress={download} testID="konto-export">
        <Text style={styles.action}>Export</Text>
      </Pressable>
      {view.role === 'inhaber' ? (
        <Pressable onPress={onDeleteHousehold} testID="konto-haushalt-loeschen">
          <Text style={styles.danger}>Haushalt löschen</Text>
        </Pressable>
      ) : null}
      {confirmAccount ? (
        <Pressable onPress={onDeleteAccount} testID="konto-loeschen-bestaetigen">
          <Text style={styles.danger}>Konto endgültig löschen</Text>
        </Pressable>
      ) : (
        <Pressable onPress={() => setConfirmAccount(true)} testID="konto-loeschen">
          <Text style={styles.danger}>Konto löschen</Text>
        </Pressable>
      )}
      <Pressable onPress={() => router.push('/datenschutz' as Href)} testID="datenschutz-konto">
        <Text style={styles.action}>Datenschutz</Text>
      </Pressable>
      <Pressable onPress={onLogout} testID="konto-abmelden">
        <Text style={styles.action}>Abmelden</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignItems: 'center',
    borderBottomColor: '#E4D8C6',
    borderBottomWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  name: { fontWeight: '700', marginRight: 8 },
  action: { fontSize: 14 },
  danger: { color: '#C7362F', fontSize: 14 },
  code: { fontSize: 14 },
  input: { borderColor: '#E4D8C6', borderRadius: 8, borderWidth: 1, minWidth: 96, paddingHorizontal: 8, paddingVertical: 4 },
});
