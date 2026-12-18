import { useRef, useState } from 'react';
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

export function WebRecordButton({ disabled, onFile }: { disabled?: boolean; onFile: FileHandler }) {
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  if (Platform.OS !== 'web' || typeof MediaRecorder === 'undefined') return null;
  return (
    <View className="mb-3">
      <Button
        disabled={disabled}
        label={recording ? 'Aufnahme stoppen' : 'Aufnahme starten'}
        onPress={() => {
          if (recorder.current && recorder.current.state === 'recording') {
            recorder.current.stop();
            setRecording(false);
            return;
          }
          void navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
            const next = new MediaRecorder(stream);
            const parts: Blob[] = [];
            next.addEventListener('dataavailable', (event) => {
              if (event.data.size > 0) parts.push(event.data);
            });
            next.addEventListener('stop', () => {
              stream.getTracks().forEach((track) => track.stop());
              const type = next.mimeType || 'audio/webm';
              onFile(new File(parts, 'aufnahme.webm', { type }));
            });
            recorder.current = next;
            next.start();
            setRecording(true);
          });
        }}
        testID="diktat-aufnahme"
      />
    </View>
  );
}
