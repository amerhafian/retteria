import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import type { CaptureUpload } from '../capture-client';
import { Button } from './ui';

export function NativePhotoButtons({ disabled, onFile }: { disabled?: boolean; onFile: (file: CaptureUpload) => void }) {
  if (Platform.OS === 'web') return null;

  async function pick(camera: boolean) {
    const permission = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = camera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return;
    onFile({
      kind: 'uri',
      uri: asset.uri,
      filename: asset.fileName || 'foto.jpg',
      type: asset.mimeType || 'image/jpeg',
    });
  }

  return (
    <>
      <Button disabled={disabled} label="Foto aufnehmen" onPress={() => void pick(true)} testID="foto-kamera" />
      <Button disabled={disabled} label="Aus der Mediathek" onPress={() => void pick(false)} testID="foto-mediathek" />
    </>
  );
}
