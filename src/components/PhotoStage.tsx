import { useRef } from 'react';
import { Image, Platform, Text, View } from 'react-native';
import { PressScale } from './PressScale';

export function PhotoStage({
  previewUri,
  filename,
  disabled,
  busy,
  onPick,
  onCamera,
  onLibrary,
  onEvaluate,
}: {
  previewUri: string | null;
  filename: string | null;
  disabled?: boolean;
  busy?: boolean;
  onPick?: (file: File) => void;
  onCamera?: () => void;
  onLibrary?: () => void;
  onEvaluate: () => void;
}) {
  const input = useRef<HTMLInputElement | null>(null);
  const locked = !!disabled || !!busy;
  const web = Platform.OS === 'web';

  function openWebPicker() {
    if (locked) return;
    input.current?.click();
  }

  return (
    <View className="overflow-hidden rounded-[28px] border border-line bg-card" testID="foto-buehne">
      {web ? (
        <input
          accept="image/jpeg,image/png,image/webp"
          data-testid="foto-datei"
          disabled={locked}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) onPick?.(file);
            event.currentTarget.value = '';
          }}
          ref={input}
          style={{ height: 1, opacity: 0, position: 'absolute', width: 1 }}
          type="file"
        />
      ) : null}
      <View className="relative min-h-[200px] items-center justify-center px-5 py-5">
        <View className="absolute left-4 top-4 h-7 w-7 border-l-2 border-t-2 border-fruit/50" />
        <View className="absolute right-4 top-4 h-7 w-7 border-r-2 border-t-2 border-fruit/50" />
        <View className="absolute bottom-4 left-4 h-7 w-7 border-b-2 border-l-2 border-fruit/50" />
        <View className="absolute bottom-4 right-4 h-7 w-7 border-b-2 border-r-2 border-fruit/50" />
        {previewUri ? (
          <Image
            accessibilityLabel={filename ? `Gewähltes Foto ${filename}` : 'Gewähltes Foto'}
            resizeMode="cover"
            source={{ uri: previewUri }}
            style={{ borderRadius: 16, height: 220, width: '100%' }}
          />
        ) : (
          <View className="items-center px-4">
            <View className="mb-4 h-16 w-16 items-center justify-center rounded-full border-2 border-fruit/30">
              <View className="h-7 w-9 rounded-md border-2 border-ink" />
              <View className="absolute h-3 w-3 rounded-full border-2 border-ink" />
            </View>
            <Text className="text-center text-[20px] font-semibold text-ink">Produkt oder MHD</Text>
            <Text className="mt-2 text-center text-[14px] leading-5 text-inkSoft">
              Ein Foto reicht. Die Auswertung bleibt in der EU.
            </Text>
          </View>
        )}
      </View>
      <View className="border-t border-line px-4 pb-5 pt-4">
        {previewUri ? (
          <>
            {filename ? <Text className="mb-3 text-center text-[13px] text-inkSoft">{filename}</Text> : null}
            <PressScale
              accessibilityRole="button"
              className={`min-h-12 items-center justify-center rounded-full bg-fruit px-4 ${locked ? 'opacity-40' : ''}`}
              disabled={locked}
              onPress={onEvaluate}
              testID="erfassen-foto-senden">
              <Text className="text-[15px] font-bold text-cream">{busy ? 'Wird gelesen …' : 'Foto auswerten'}</Text>
            </PressScale>
            <PressScale
              accessibilityRole="button"
              className={`mt-2 min-h-11 items-center justify-center rounded-full border border-line bg-white px-4 ${locked ? 'opacity-40' : ''}`}
              disabled={locked}
              onPress={web ? openWebPicker : onLibrary}
              testID={web ? 'foto-datei-button' : 'foto-mediathek'}>
              <Text className="text-[14px] font-bold text-ink">Anderes Foto</Text>
            </PressScale>
          </>
        ) : (
          <View className="flex-row items-center justify-center">
            {web ? (
              <View className="h-12 w-12" />
            ) : (
              <PressScale
                accessibilityLabel="Aus der Mediathek"
                accessibilityRole="button"
                className={`h-12 w-12 items-center justify-center rounded-2xl border border-line bg-white ${locked ? 'opacity-40' : ''}`}
                disabled={locked}
                onPress={onLibrary}
                testID="foto-mediathek">
                <View className="h-5 w-6 rounded-sm border-2 border-ink" />
              </PressScale>
            )}
            <PressScale
              accessibilityLabel={web ? 'Foto wählen' : 'Foto aufnehmen'}
              accessibilityRole="button"
              className={`mx-6 h-[76px] w-[76px] items-center justify-center rounded-full border-[5px] border-fruit ${
                locked ? 'opacity-40' : ''
              }`}
              disabled={locked}
              onPress={web ? openWebPicker : onCamera}
              testID={web ? 'foto-datei-button' : 'foto-kamera'}>
              <View className="h-[58px] w-[58px] rounded-full bg-fruit" />
            </PressScale>
            <View className="h-12 w-12 items-center justify-center">
              {web ? null : <Text className="text-[11px] font-semibold text-inkSoft">Kamera</Text>}
            </View>
          </View>
        )}
        {!previewUri ? (
          <Text className="mt-3 text-center text-[13px] text-inkSoft">
            {web ? 'Tippen, um ein Foto zu wählen.' : 'Auslöser für die Kamera, links die Mediathek.'}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
