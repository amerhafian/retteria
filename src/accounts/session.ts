import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'retteria-session';

let memory: string | null = null;

export function readSessionToken(): string | null {
  return memory;
}

export function authorizationHeader(): Record<string, string> {
  return memory ? { Authorization: `Bearer ${memory}` } : {};
}

export async function hydrateSessionToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    memory = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
    return memory;
  }
  memory = await SecureStore.getItemAsync(KEY);
  return memory;
}

export async function writeSessionToken(token: string | null): Promise<void> {
  memory = token;
  if (Platform.OS === 'web') {
    if (typeof localStorage === 'undefined') return;
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
    return;
  }
  if (token) await SecureStore.setItemAsync(KEY, token);
  else await SecureStore.deleteItemAsync(KEY);
}
