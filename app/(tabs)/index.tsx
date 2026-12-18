import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { dateLabel, formatDe, groupByUrgency, parseDate, type Product, type Urgency } from '@/src/domain';
import { canCapture } from '@/src/roles/permissions';
import { AdBanner } from '@/src/components/AdBanner';
import { Screen } from '@/src/components/Screen';
import { Actions, Body, Button, Card, CardTitle, Feedback, Field, Muted, Title } from '@/src/components/ui';
import { useStore } from '@/src/store';
import { colors } from '@/src/theme';

const sections: { id: Urgency; title: string; accent: string }[] = [
  { id: 'heute', title: 'Heute', accent: colors.fruit },
  { id: 'woche', title: 'Diese Woche', accent: colors.week },
  { id: 'spaeter', title: 'Später', accent: colors.leaf },
];

export default function BestandScreen() {
  const store = useStore();
  const groups = groupByUrgency(store.products, store.today);
  const editing = store.role !== null && canCapture(store.role);
  const [note, setNote] = useState<string | null>(null);

  return (
    <Screen>
      <Title>Bestand</Title>
      <Body>Geteilt im Haushalt, sortiert nach Dringlichkeit.</Body>
      {editing ? null : <Muted>Du siehst den Bestand nur an.</Muted>}
      {note ? <Feedback tone="good">{note}</Feedback> : null}
      {store.entitlements.ads ? <AdBanner /> : null}
      {sections.map((section) => (
        <View key={section.id}>
          <View style={styles.sectionRow}>
            <View style={[styles.dot, { backgroundColor: section.accent }]} />
            <Text style={styles.section}>{`${section.title} · ${groups[section.id].length}`}</Text>
          </View>
          {groups[section.id].length === 0 ? <Muted>Nichts in diesem Abschnitt.</Muted> : null}
          {groups[section.id].map((product) => (
            <Card key={product.id}>
              <CardTitle>{product.name}</CardTitle>
              <Muted>{`${product.quantity} · ${dateLabel(product.expiresOn, store.today)}`}</Muted>
              {editing ? <ProductEditor onNote={setNote} product={product} /> : null}
            </Card>
          ))}
        </View>
      ))}
    </Screen>
  );
}

function ProductEditor({ product, onNote }: { product: Product; onNote: (message: string) => void }) {
  const store = useStore();
  const [name, setName] = useState(product.name);
  const [quantity, setQuantity] = useState(product.quantity);
  const [date, setDate] = useState(product.expiresOn ? formatDe(product.expiresOn) : '');
  const [dateError, setDateError] = useState<string | null>(null);

  function save() {
    const expiresOn = date.trim() ? parseDate(date) : null;
    if (date.trim() && !expiresOn) {
      setDateError('Das Datum muss als TT.MM.JJJJ gesetzt sein.');
      return;
    }
    setDateError(null);
    const problem = store.updateProduct(product.id, { name, quantity, expiresOn });
    onNote(problem ?? `${name} ist gespeichert.`);
  }

  return (
    <>
      <Field label="Name" onChangeText={setName} testID={`name-${product.id}`} value={name} />
      <Field label="Menge" onChangeText={setQuantity} testID={`menge-${product.id}`} value={quantity} />
      <Field label="Datum" onChangeText={setDate} placeholder="TT.MM.JJJJ" testID={`datum-${product.id}`} value={date} />
      {dateError ? <Muted>{dateError}</Muted> : null}
      <Actions>
        <Button label="Speichern" onPress={save} testID={`speichern-${product.id}`} />
        <Button
          label="Verbraucht"
          onPress={() => {
            const problem = store.setStatus(product.id, 'verbraucht');
            onNote(problem ?? `Verbraucht: ${product.name}.`);
          }}
          testID={`verbraucht-${product.id}`}
          tone="quiet"
        />
        <Button
          label="Entsorgt"
          onPress={() => {
            const problem = store.setStatus(product.id, 'entsorgt');
            onNote(problem ?? `Entsorgt: ${product.name}.`);
          }}
          testID={`entsorgt-${product.id}`}
          tone="quiet"
        />
        <Button
          label="Löschen"
          onPress={() => {
            const problem = store.deleteProduct(product.id);
            onNote(problem ?? `${product.name} ist gelöscht.`);
          }}
          testID={`loeschen-${product.id}`}
          tone="danger"
        />
      </Actions>
    </>
  );
}

const styles = StyleSheet.create({
  sectionRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    marginTop: 8,
  },
  dot: {
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  section: {
    color: colors.brown,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
});
