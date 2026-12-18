import { useState } from 'react';
import { addDays, aiEnabled, canEdit, formatDe, readProductForm } from '@/src/domain';
import { askMistral } from '@/src/mistral-client';
import { Screen } from '@/src/components/Screen';
import { Actions, Body, Button, Card, CardTitle, Choice, Feedback, Field, Muted, Title } from '@/src/components/ui';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

type Mode = 'foto' | 'diktat' | 'manuell';

type Draft = {
  key: string;
  name: string;
  quantity: string;
  date: string;
  uncertain: boolean;
};

export default function ErfassenScreen() {
  const store = useStore();
  const editing = canEdit(store.sessionRole);
  const ai = aiEnabled(store.plan);
  const [mode, setMode] = useState<Mode>('manuell');
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [date, setDate] = useState('');
  const [transcript, setTranscript] = useState('');
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [stubMessage, setStubMessage] = useState<string | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  function clearResult() {
    setDrafts(null);
    setStubMessage(null);
    setHeard(null);
  }

  async function runStub(next: 'foto' | 'diktat') {
    setBusy(true);
    setError(null);
    setSaved(null);
    clearResult();
    try {
      const result = await askMistral(next, transcript);
      setStubMessage(result.message);
      setHeard(result.heard);
      setDrafts(
        result.items.map((item, index) => ({
          key: `${next}-${index}`,
          name: item.name,
          quantity: item.quantity,
          date: formatDe(item.expiresOn),
          uncertain: item.uncertain,
        })),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Der Mistral-Stub ist nicht erreichbar.');
    } finally {
      setBusy(false);
    }
  }

  function saveManual() {
    const parsed = readProductForm(name, quantity, date);
    if (!parsed.ok) {
      setError(parsed.error);
      setSaved(null);
      return;
    }
    store.addProducts([parsed.value]);
    setName('');
    setQuantity('');
    setDate('');
    setError(null);
    setSaved(`${parsed.value.name} ist im Bestand.`);
  }

  function saveDrafts() {
    if (!drafts) return;
    const values = [];
    for (const draft of drafts) {
      const parsed = readProductForm(draft.name, draft.quantity, draft.date);
      if (!parsed.ok) {
        setError(parsed.error);
        setSaved(null);
        return;
      }
      values.push(parsed.value);
    }
    store.addProducts(values);
    clearResult();
    setError(null);
    setSaved('Im Bestand gespeichert.');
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
      {mode === 'manuell' ? (
        <Card accent={colors.leaf}>
          <CardTitle>Manuell</CardTitle>
          <Muted>Name, Menge und Datum selbst eintragen.</Muted>
          <Field label="Name" onChangeText={setName} placeholder="zum Beispiel Milch" testID="manuell-name" value={name} />
          <Field label="Menge" onChangeText={setQuantity} placeholder="zum Beispiel 1 L" testID="manuell-menge" value={quantity} />
          <Field label="Datum" onChangeText={setDate} placeholder="TT.MM.JJJJ" testID="manuell-datum" value={date} />
          <Actions>
            <Button label="Heute" onPress={() => setDate(formatDe(store.today))} testID="datum-heute" tone="quiet" />
            <Button
              label="In 3 Tagen"
              onPress={() => setDate(formatDe(addDays(store.today, 3)))}
              testID="datum-woche"
              tone="quiet"
            />
            <Button
              label="In 14 Tagen"
              onPress={() => setDate(formatDe(addDays(store.today, 14)))}
              testID="datum-spaeter"
              tone="quiet"
            />
          </Actions>
          <Button block label="Speichern" onPress={saveManual} testID="erfassen-speichern" />
        </Card>
      ) : null}
      {mode === 'foto' ? (
        <Card accent={colors.fruit}>
          <CardTitle>Foto</CardTitle>
          <Muted>Foto von Produkt oder Mindesthaltbarkeitsdatum. Die Auswertung läuft auf dem Server.</Muted>
          {ai ? (
            <Button
              disabled={busy}
              label={busy ? 'Wird geholt …' : 'Foto auswerten'}
              onPress={() => runStub('foto')}
              testID="erfassen-foto-senden"
            />
          ) : (
            <Body>Foto gibt es in der Probe und im Abo.</Body>
          )}
        </Card>
      ) : null}
      {mode === 'diktat' ? (
        <Card accent={colors.week}>
          <CardTitle>Diktat</CardTitle>
          <Muted>Diktat eines Einkaufs. Die Auswertung läuft auf dem Server.</Muted>
          {ai ? (
            <>
              <Field
                label="Gesprochener Text"
                multiline
                onChangeText={setTranscript}
                placeholder="Was du gesagt hättest"
                testID="diktat-text"
                value={transcript}
              />
              <Button
                disabled={busy}
                label={busy ? 'Wird geholt …' : 'Diktat auswerten'}
                onPress={() => runStub('diktat')}
                testID="erfassen-diktat-senden"
              />
            </>
          ) : (
            <Body>Diktat gibt es in der Probe und im Abo.</Body>
          )}
        </Card>
      ) : null}
      {stubMessage ? (
        <Card>
          <CardTitle>Mistral-Stub</CardTitle>
          <Body>{stubMessage}</Body>
          {heard ? <Muted>{`Eingabe, nicht ausgewertet: ${heard}`}</Muted> : null}
          {drafts?.map((draft) => (
            <Card accent={draft.uncertain ? colors.fruit : colors.leaf} key={draft.key}>
              <Muted>{draft.uncertain ? 'Unsicher, bitte prüfen.' : 'Sieht eindeutig aus. Du kannst es noch ändern.'}</Muted>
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
                  setDrafts((current) =>
                    current?.map((row) => (row.key === draft.key ? { ...row, quantity: value } : row)) ?? null,
                  )
                }
                value={draft.quantity}
              />
              <Field
                label="Datum"
                onChangeText={(value) =>
                  setDrafts((current) => current?.map((row) => (row.key === draft.key ? { ...row, date: value } : row)) ?? null)
                }
                value={draft.date}
              />
            </Card>
          ))}
          <Button block label="In den Bestand übernehmen" onPress={saveDrafts} testID="erfassen-stub-speichern" />
        </Card>
      ) : null}
    </Screen>
  );
}
