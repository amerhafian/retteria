import { useRef } from 'react';
import { Platform, View } from 'react-native';
import { Button } from './ui';

type FileHandler = (file: File) => void;

export function WebFileButton({
  label,
  accept,
  testID,
  disabled,
  onFile,
}: {
  label: string;
  accept: string;
  testID: string;
  disabled?: boolean;
  onFile: FileHandler;
}) {
  const input = useRef<HTMLInputElement | null>(null);
  if (Platform.OS !== 'web') return null;
  return (
    <View className="mb-3">
      <input
        accept={accept}
        data-testid={testID}
        disabled={disabled}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) onFile(file);
          event.currentTarget.value = '';
        }}
        ref={input}
        style={{ height: 1, opacity: 0, position: 'absolute', width: 1 }}
        type="file"
      />
      <Button disabled={disabled} label={label} onPress={() => input.current?.click()} testID={`${testID}-button`} />
    </View>
  );
}
