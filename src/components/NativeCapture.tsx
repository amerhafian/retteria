import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import type { CaptureUpload } from '../capture-client';

export async function pickNativePhoto(camera: boolean): Promise<CaptureUpload | null> {
  if (Platform.OS === 'web') return null;
  const permission = camera
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return null;
  const result = camera
    ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  return {
    kind: 'uri',
    uri: asset.uri,
    filename: asset.fileName || 'foto.jpg',
    type: asset.mimeType || 'image/jpeg',
  };
}
