import { useEffect, useState } from 'react';
import { acceptDraft, readCaptureHealth, requestCapture, type CaptureItem, type CaptureSource, type CaptureUpload } from '@/src/capture-client';
import { NativePhotoButtons, NativeRecordButton } from '@/src/components/NativeCapture';
import { WebFileButton, WebRecordButton } from '@/src/components/WebCapture';
import { Screen } from '@/src/components/Screen';
import { Actions, Body, Button, Card, CardTitle, Choice, Feedback, Field, Muted, Title } from '@/src/components/ui';
import { addDays, formatDe, parseDate, readProductForm } from '@/src/domain';
import { canCapture } from '@/src/roles/permissions';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

type Mode = 'foto' | 'diktat' | 'manuell';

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

export default function ErfassenScreen() {
  const store = useStore();
  const editing = store.role !== null && canCapture(store.role);
  const ai = store.entitlements.photo && store.entitlements.dictation;
  const [mode, setMode] = useState<Mode>('manuell');
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [date, setDate] = useState('');
  const [photo, setPhoto] = useState<CaptureUpload | null>(null);
  const [audio, setAudio] = useState<CaptureUpload | null>(null);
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

  function clearResult() {
    setDrafts(null);
    setSource(null);
    setTranscript(null);
  }

  function saveRows(items: { name: string; quantity: string; expiresOn: string | null }[], lead: string) {
    const problem = store.addStock(items);
    if (problem) {
      setError(problem);
      setSaved(null);
      return;
    }
    clearResult();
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
      setError(kind === 'photo' ? 'Bitte ein Foto wählen.' : 'Bitte eine Aufnahme oder Audiodatei wählen.');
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
      <Body>Foto, Diktat oder von Hand. Nach der Probe ohne Abo nur von Hand.</Body>
      {health ? <Muted>{health}</Muted> : null}
      <Choice
        onChange={(next) => {
          setMode(next);
          clearResult();
          setError(null);
          setSaved(null);
        }}
        options={[
          { id: 'foto', label: 'Foto', testID: 'mode-foto' },
          { id: 'diktat', label: 'Diktat', testID: 'mode-diktat' },
          { id: 'manuell', label: 'Manuell', testID: 'mode-manuell' },
        ]}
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
      {mode === 'manuell' ? (
        <Card accent={colors.leaf}>
          <CardTitle>Manuell</CardTitle>
          <Muted>Name, Menge und Datum selbst eintragen.</Muted>
          <Field label="Name" onChangeText={setName} placeholder="zum Beispiel Milch" testID="manuell-name" value={name} />
          <Field label="Menge" onChangeText={setQuantity} placeholder="zum Beispiel 1 L" testID="manuell-menge" value={quantity} />
          <Field label="Datum" onChangeText={setDate} placeholder="TT.MM.JJJJ" testID="manuell-datum" value={date} />
          <Actions>
            <Button label="Heute" onPress={() => setDate(formatDe(store.today))} testID="datum-heute" tone="quiet" />
            <Button label="In 3 Tagen" onPress={() => setDate(formatDe(addDays(store.today, 3)))} testID="datum-woche" tone="quiet" />
            <Button label="In 14 Tagen" onPress={() => setDate(formatDe(addDays(store.today, 14)))} testID="datum-spaeter" tone="quiet" />
          </Actions>
          <Button block label="Speichern" onPress={saveManual} testID="erfassen-speichern" />
        </Card>
      ) : null}
      {mode === 'foto' ? (
        <Card accent={colors.fruit}>
          <CardTitle>Foto</CardTitle>
          <Muted>Foto von Produkt oder Mindesthaltbarkeitsdatum. Die Auswertung läuft auf dem Server, nur in der EU.</Muted>
          {ai ? (
            <>
              <WebFileButton
                accept="image/jpeg,image/png,image/webp"
                disabled={busy || !store.consent}
                label={photo ? photo.filename : 'Foto wählen'}
                onFile={(file) => setPhoto({ kind: 'blob', file, filename: file.name || 'foto.jpg' })}
                testID="foto-datei"
              />
              <NativePhotoButtons disabled={busy || !store.consent} onFile={setPhoto} />
              <Button
                disabled={busy || !store.consent}
                label={busy ? 'Wird gelesen …' : 'Foto auswerten'}
                onPress={() => void runCapture('photo', photo)}
                testID="erfassen-foto-senden"
              />
            </>
          ) : (
            <Body>Foto gibt es in der Probe und im Abo.</Body>
          )}
        </Card>
      ) : null}
      {mode === 'diktat' ? (
        <Card accent={colors.week}>
          <CardTitle>Diktat</CardTitle>
          <Muted>Gesprochener Einkauf. Die Sprache wird in der EU transkribiert und danach in Positionen zerlegt.</Muted>
          {ai ? (
            <>
              <WebRecordButton
                disabled={busy || !store.consent}
                onFile={(file) => setAudio({ kind: 'blob', file, filename: file.name || 'aufnahme.webm' })}
              />
              <NativeRecordButton disabled={busy || !store.consent} onFile={setAudio} />
              <WebFileButton
                accept="audio/webm,audio/wav,audio/mpeg,audio/mp4,audio/ogg"
                disabled={busy || !store.consent}
                label={audio ? audio.filename : 'Audiodatei wählen'}
                onFile={(file) => setAudio({ kind: 'blob', file, filename: file.name || 'aufnahme.webm' })}
                testID="diktat-datei"
              />
              <Button
                disabled={busy || !store.consent}
                label={busy ? 'Wird gelesen …' : 'Diktat auswerten'}
                onPress={() => void runCapture('dictation', audio)}
                testID="erfassen-diktat-senden"
              />
            </>
          ) : (
            <Body>Diktat gibt es in der Probe und im Abo.</Body>
          )}
        </Card>
      ) : null}
      {drafts && source ? (
        <Card>
          <CardTitle>Prüfen</CardTitle>
          <Body>Etwas war unklar. Erst danach kommt es in den Bestand.</Body>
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
        </Card>
      ) : null}
    </Screen>
  );
}
