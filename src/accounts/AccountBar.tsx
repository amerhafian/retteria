import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { PressScale } from '../components/PressScale';
import { useStore } from '../store';
import { downloadAccountExport } from './download-export';

function Pill({
  label,
  onPress,
  testID,
  danger,
}: {
  label: string;
  onPress: () => void;
  testID: string;
  danger?: boolean;
}) {
  return (
    <PressScale
      className={`rounded-full border bg-card px-3 py-2 ${danger ? 'border-fruit' : 'border-line'}`}
      onPress={onPress}
      testID={testID}>
      <Text className={`text-[13px] font-semibold ${danger ? 'text-fruit' : 'text-ink'}`}>{label}</Text>
    </PressScale>
  );
}

export function AccountBar() {
  const store = useStore();
  const [confirmAccount, setConfirmAccount] = useState(false);

  function download() {
    void downloadAccountExport(store.exportData());
  }

  return (
    <View className="mb-4">
      <Text className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-inkSoft">Konto</Text>
      <Text className="mb-1 text-[15px] font-bold text-ink">{store.actor.displayName}</Text>
      <Text className="mb-2 text-[13px] leading-5 text-inkSoft">Export nur für dieses Konto, aus den gespeicherten Daten.</Text>
      <View className="flex-row flex-wrap items-center gap-2">
        <Pill label="Export" onPress={download} testID="konto-export" />
        <Pill label="Datenschutz" onPress={() => router.push('/datenschutz' as Href)} testID="datenschutz-konto" />
        <Pill label="Abmelden" onPress={() => store.logout()} testID="konto-abmelden" />
        {confirmAccount ? (
          <Pill danger label="Konto endgültig löschen" onPress={() => store.deleteAccount()} testID="konto-loeschen-bestaetigen" />
        ) : (
          <Pill danger label="Konto löschen" onPress={() => setConfirmAccount(true)} testID="konto-loeschen" />
        )}
      </View>
    </View>
  );
}
