import { useEffect, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { acceptDraft, readCaptureHealth, requestCapture, type CaptureItem, type CaptureSource, type CaptureUpload } from '@/src/capture-client';
import { CaptureModes, type CaptureMode } from '@/src/components/CaptureModes';
import { DictationControl } from '@/src/components/DictationControl';
import { pickNativePhoto } from '@/src/components/NativeCapture';
import { PhotoStage } from '@/src/components/PhotoStage';
import { Screen } from '@/src/components/Screen';
import { Body, Button, Card, CardTitle, Feedback, Field, Muted, Title } from '@/src/components/ui';
import { previewFromUpload } from '@/src/components/WebCapture';
import { addDays, formatDe, parseDate, readProductForm } from '@/src/domain';
import { canCapture } from '@/src/roles/permissions';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

type DraftRow = {
  key: string;
  name: string;
  quantity: string;
  date: string;
  confidence: number;
  uncertainFields: CaptureItem['uncertainFields'];
  quantityValue: number | null;
  unit: string | null;
};

function ModePane({ mode, children }: { mode: CaptureMode; children: ReactNode }) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(1);

  useEffect(() => {
    if (reduced) {
      progress.value = 1;
      return;
    }
    progress.value = 0;
    progress.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) });
  }, [mode, progress, reduced]);

  const motion = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 12 }],
  }));

  return <Animated.View style={motion}>{children}</Animated.View>;
}

export default function ErfassenScreen() {
  const store = useStore();
  const editing = store.role !== null && canCapture(store.role);
  const ai = store.entitlements.photo && store.entitlements.dictation;
  const [mode, setMode] = useState<CaptureMode>(ai ? 'diktat' : 'manuell');
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [date, setDate] = useState('');
  const [photo, setPhoto] = useState<CaptureUpload | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [source, setSource] = useState<CaptureSource | null>(null);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<DraftRow[] | null>(null);
  const [health, setHealth] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void readCaptureHealth().then((result) => {
      if (cancelled || !result) return;
      setHealth(
        result.aiConfigured
          ? `Auswertung über ${result.eu}. Der Schlüssel bleibt auf dem Server.`
          : 'Auf dem Server liegt kein Mistral-Schlüssel. Foto und Diktat schlagen fehl, ohne ein Modell aufzurufen.',
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUri && previewUri.startsWith('blob:')) URL.revokeObjectURL(previewUri);
    };
  }, [previewUri]);

  function clearResult() {
    setDrafts(null);
    setSource(null);
    setTranscript(null);
  }

  function rememberPhoto(next: CaptureUpload) {
    setPhoto(next);
    setPreviewUri((current) => {
      if (current && current.startsWith('blob:')) URL.revokeObjectURL(current);
      return previewFromUpload(next);
    });
  }

  function saveRows(items: { name: string; quantity: string; expiresOn: string | null }[], lead: string) {
    const problem = store.addStock(items);
    if (problem) {
      setError(problem);
      setSaved(null);
      return;
    }
    clearResult();
    setPhoto(null);
    setPreviewUri((current) => {
      if (current && current.startsWith('blob:')) URL.revokeObjectURL(current);
      return null;
    });
    setError(null);
    setSaved(lead);
  }

  function rowsFromItems(items: CaptureItem[]): DraftRow[] {
    return items.map((item, index) => ({
      key: `${index}-${item.name}`,
      name: item.name,
      quantity: item.amount.label,
      date: item.bestBefore ? formatDe(item.bestBefore) : '',
      confidence: item.confidence,
      uncertainFields: item.uncertainFields,
      quantityValue: item.amount.quantity,
      unit: item.amount.unit,
    }));
  }

  async function runCapture(kind: 'photo' | 'dictation', file: CaptureUpload | null) {
    if (!store.householdId) {
      setError('Leg zuerst einen Haushalt an.');
      return;
    }
    if (!store.consent) {
      setError('Für Foto und Diktat fehlt die Einwilligung. Sie gilt nur für Mistral in der EU.');
      return;
    }
    if (!file) {
      setError(kind === 'photo' ? 'Bitte ein Foto wählen.' : 'Bitte eine Aufnahme machen.');
      return;
    }
    setBusy(true);
    setError(null);
    setSaved(null);
    clearResult();
    const result = await requestCapture({
      kind,
      upload: file,
      householdId: store.householdId,
      phase: store.phase,
      consent: store.consent,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const accepted = acceptDraft(result.draft.source, result.draft.items);
    if (!result.draft.needsConfirmation && accepted.ok) {
      saveRows(
        accepted.items.map((item) => ({
          name: item.name,
          quantity: item.amount.label,
          expiresOn: item.bestBefore,
        })),
        'Ohne Rückfrage in den Bestand übernommen.',
      );
      return;
    }
    setSource(result.draft.source);
    setTranscript(result.draft.transcript);
    setDrafts(rowsFromItems(result.draft.items));
    if (!accepted.ok && !result.draft.needsConfirmation) setError(accepted.error);
  }

  function saveDrafts() {
    if (!drafts || !source) return;
    const items: CaptureItem[] = drafts.map((draft) => ({
      name: draft.name,
      amount: { quantity: draft.quantityValue, unit: draft.unit, label: draft.quantity.trim() },
      bestBefore: draft.date.trim() ? parseDate(draft.date) : null,
      confidence: draft.confidence,
      uncertainFields: draft.uncertainFields,
    }));
    const accepted = acceptDraft(source, items);
    if (!accepted.ok) {
      setError(accepted.error);
      setSaved(null);
      return;
    }
    saveRows(
      accepted.items.map((item) => ({
        name: item.name,
        quantity: item.amount.label,
        expiresOn: item.bestBefore,
      })),
      'Im Bestand gespeichert.',
    );
  }

  function saveManual() {
    const parsed = readProductForm(name, quantity, date);
    if (!parsed.ok) {
      setError(parsed.error);
      setSaved(null);
      return;
    }
    const problem = store.addProducts([parsed.value]);
    if (problem) {
      setError(problem);
      setSaved(null);
      return;
    }
    setName('');
    setQuantity('');
    setDate('');
    setError(null);
    setSaved(`${parsed.value.name} ist im Bestand.`);
  }

  if (!store.householdId) {
    return (
      <Screen>
        <Title>Erfassen</Title>
        <Body>Leg zuerst einen Haushalt an.</Body>
      </Screen>
    );
  }

  if (!editing) {
    return (
      <Screen>
        <Title>Erfassen</Title>
        <Body>Als Leser änderst du nichts. Bestand und Rezeptideen bleiben sichtbar.</Body>
      </Screen>
    );
  }

  return (
    <Screen>
      <Title>Erfassen</Title>
      <Muted>{ai ? 'Foto, Stimme oder von Hand. Ein Weg, ein Einkauf.' : 'Nach der Probe ohne Abo nur von Hand.'}</Muted>
      {health ? (
        <View className="mb-3 rounded-2xl bg-ink/5 px-3.5 py-2.5">
          <Text className="text-[13px] leading-5 text-inkSoft">{health}</Text>
        </View>
      ) : null}
      <CaptureModes
        onChange={(next) => {
          setMode(next);
          clearResult();
          setError(null);
          setSaved(null);
        }}
        value={mode}
      />
      {saved ? <Feedback tone="good">{saved}</Feedback> : null}
      {error ? <Feedback tone="bad">{error}</Feedback> : null}
      {!store.consent ? (
        <Card>
          <CardTitle>Einwilligung</CardTitle>
          <Body>Die Einwilligung gilt für Bestand, Foto, Diktat und Rezeptidee. Ohne sie wird nichts gespeichert, auch nicht von Hand.</Body>
          <Button label="Einwilligung erteilen" onPress={() => store.setConsent(true)} testID="einwilligung-erfassen" />
        </Card>
      ) : null}
      <ModePane mode={mode}>
        {mode === 'manuell' ? (
          <View className="rounded-[28px] border border-line bg-card px-4 pb-5 pt-5">
            <Text className="text-[12px] font-bold uppercase tracking-[1.4px] text-leaf">Von Hand</Text>
            <Text className="mb-4 mt-1 text-[22px] leading-7 text-ink">Name, Menge, Datum.</Text>
            <Field label="Name" onChangeText={setName} placeholder="zum Beispiel Milch" testID="manuell-name" value={name} />
            <Field label="Menge" onChangeText={setQuantity} placeholder="zum Beispiel 1 L" testID="manuell-menge" value={quantity} />
            <Field label="Datum" onChangeText={setDate} placeholder="TT.MM.JJJJ" testID="manuell-datum" value={date} />
            <View className="mb-4 flex-row flex-wrap gap-2">
              <Button label="Heute" onPress={() => setDate(formatDe(store.today))} testID="datum-heute" tone="quiet" />
              <Button label="In 3 Tagen" onPress={() => setDate(formatDe(addDays(store.today, 3)))} testID="datum-woche" tone="quiet" />
              <Button label="In 14 Tagen" onPress={() => setDate(formatDe(addDays(store.today, 14)))} testID="datum-spaeter" tone="quiet" />
            </View>
            <Button block label="Speichern" onPress={saveManual} testID="erfassen-speichern" />
          </View>
        ) : null}
        {mode === 'foto' ? (
          ai ? (
            <PhotoStage
              busy={busy}
              disabled={busy || !store.consent}
              filename={photo?.filename ?? null}
              onCamera={() => {
                void pickNativePhoto(true).then((file) => {
                  if (file) rememberPhoto(file);
                });
              }}
              onEvaluate={() => void runCapture('photo', photo)}
              onLibrary={() => {
                void pickNativePhoto(false).then((file) => {
                  if (file) rememberPhoto(file);
                });
              }}
              onPick={(file) => rememberPhoto({ kind: 'blob', file, filename: file.name || 'foto.jpg' })}
              previewUri={previewUri}
            />
          ) : (
            <View className="rounded-[28px] border border-line bg-card px-4 py-5">
              <Body>Foto gibt es in der Probe und im Abo.</Body>
            </View>
          )
        ) : null}
        {mode === 'diktat' ? (
          ai ? (
            <DictationControl
              busy={busy}
              disabled={busy || !store.consent}
              onComplete={(file) => void runCapture('dictation', file)}
              onError={setError}
            />
          ) : (
            <View className="rounded-[28px] border border-line bg-card px-4 py-5">
              <Body>Diktat gibt es in der Probe und im Abo.</Body>
            </View>
          )
        ) : null}
      </ModePane>
      {drafts && source ? (
        <View className="mt-4 rounded-[28px] border border-line bg-card px-4 py-5">
          <Text className="text-[12px] font-bold uppercase tracking-[1.4px] text-week">Prüfen</Text>
          <Text className="mb-3 mt-1 text-[22px] leading-7 text-ink">Etwas war unklar.</Text>
          <Body>Erst nach der Korrektur kommt es in den Bestand.</Body>
          {transcript ? <Muted>{`Gesagt: ${transcript}`}</Muted> : null}
          {drafts.map((draft) => (
            <Card accent={colors.fruit} key={draft.key}>
              <Field
                label="Name"
                onChangeText={(value) =>
                  setDrafts((current) => current?.map((row) => (row.key === draft.key ? { ...row, name: value } : row)) ?? null)
                }
                value={draft.name}
              />
              <Field
                label="Menge"
                onChangeText={(value) =>
                  setDrafts((current) => current?.map((row) => (row.key === draft.key ? { ...row, quantity: value } : row)) ?? null)
                }
                value={draft.quantity}
              />
              <Field
                label="Datum"
                onChangeText={(value) =>
                  setDrafts((current) => current?.map((row) => (row.key === draft.key ? { ...row, date: value } : row)) ?? null)
                }
                placeholder={source === 'photo' ? 'TT.MM.JJJJ' : 'leer lassen, wenn keins gesagt wurde'}
                value={draft.date}
              />
            </Card>
          ))}
          <Button block label="In den Bestand übernehmen" onPress={saveDrafts} testID="erfassen-uebernehmen" />
        </View>
      ) : null}
    </Screen>
  );
}
