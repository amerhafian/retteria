import { type ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Wordmark } from './Wordmark';

export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-cream">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-28"
        keyboardShouldPersistTaps="handled">
        <Wordmark />
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
