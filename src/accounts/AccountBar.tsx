import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { PressScale, enterDown, layoutSpring } from '@/src/components/household-motion';
import { colors } from '@/src/theme';
import { useStore } from '../store';
import { downloadAccountExport } from './download-export';

function Chip({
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
      onPress={onPress}
      testID={testID}
      style={{
        borderRadius: 999,
        borderWidth: 1,
        borderColor: danger ? colors.fruit : colors.line,
        backgroundColor: colors.card,
        paddingHorizontal: 13,
        paddingVertical: 9,
      }}>
      <Text style={{ fontSize: 13, fontWeight: '700', color: danger ? colors.fruit : colors.brown }}>{label}</Text>
    </PressScale>
  );
}

export function AccountBar() {
  const store = useStore();
  const [confirmAccount, setConfirmAccount] = useState(false);
  const initial = store.actor.displayName.slice(0, 1).toUpperCase() || 'K';

  function download() {
    void downloadAccountExport(store.exportData());
  }

  return (
    <Animated.View
      entering={enterDown}
      layout={layoutSpring}
      style={{
        marginBottom: 16,
        borderRadius: 26,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.card,
        padding: 16,
      }}>
      <Text style={{ marginBottom: 10, fontSize: 11, fontWeight: '800', letterSpacing: 1.4, color: colors.brownSoft }}>
        KONTO
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <View
          style={{
            width: 46,
            height: 46,
            borderRadius: 16,
            backgroundColor: colors.cream,
            borderWidth: 1,
            borderColor: colors.line,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={{ color: colors.brown, fontSize: 18, fontWeight: '800' }}>{initial}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: colors.brown }}>{store.actor.displayName}</Text>
          <Text style={{ marginTop: 2, fontSize: 13, lineHeight: 18, color: colors.brownSoft }}>
            Export nur für dieses Konto, aus den gespeicherten Daten.
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip label="Export" onPress={download} testID="konto-export" />
        <Chip label="Datenschutz" onPress={() => router.push('/datenschutz' as Href)} testID="datenschutz-konto" />
        <Chip label="Abmelden" onPress={() => store.logout()} testID="konto-abmelden" />
        {confirmAccount ? (
          <Chip
            danger
            label="Konto endgültig löschen"
            onPress={() => store.deleteAccount()}
            testID="konto-loeschen-bestaetigen"
          />
        ) : (
          <Chip danger label="Konto löschen" onPress={() => setConfirmAccount(true)} testID="konto-loeschen" />
        )}
      </View>
    </Animated.View>
  );
}
