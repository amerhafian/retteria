import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { dateLabel, formatDe, parseDate, type Product, type Urgency } from '../../domain';
import { useStore } from '../../store';
import { colors } from '../../theme';
import { Actions, Button, Field, Muted } from '../ui';
import { displayFont } from '../type';
import { countdownLabel } from './countdown';
import { expandLayout, listEnter, listExit, listLayout } from './motion';
import { UrgencyPulse } from './UrgencyPulse';

const accentFor: Record<Urgency, string> = {
  heute: colors.fruit,
  woche: colors.week,
  spaeter: colors.leaf,
};

export function StockRow({
  product,
  urgency,
  editing,
  index,
  onNote,
}: {
  product: Product;
  urgency: Urgency;
  editing: boolean;
  index: number;
  onNote: (message: string) => void;
}) {
  const store = useStore();
  const [open, setOpen] = useState(false);
  const accent = accentFor[urgency];
  const urgent = urgency === 'heute';

  return (
    <Animated.View
      entering={listEnter.delay(Math.min(index, 6) * 40)}
      exiting={listExit}
      layout={listLayout}
      style={[styles.card, urgent ? styles.cardUrgent : null]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: editing ? open : undefined }}
        onPress={() => {
          if (editing) setOpen((value) => !value);
        }}
        style={styles.head}
        testID={`zeile-${product.id}`}>
        <View style={[styles.stripe, { backgroundColor: accent }]} />
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <UrgencyPulse active={urgent} color={accent} />
            <Text style={styles.name}>{product.name}</Text>
          </View>
          <Text style={styles.meta}>{`${product.quantity} · ${dateLabel(product.expiresOn, store.today)}`}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: urgent ? colors.fruit : 'transparent', borderColor: accent }]}>
          <Text style={[styles.pillText, { color: urgent ? colors.cream : accent }]}>
            {countdownLabel(product.expiresOn, store.today)}
          </Text>
        </View>
      </Pressable>
      {editing && open ? (
        <Animated.View layout={expandLayout} style={styles.editor}>
          <ProductEditor onNote={onNote} product={product} />
        </Animated.View>
      ) : null}
    </Animated.View>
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
  card: {
    marginBottom: 10,
    overflow: 'hidden',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  cardUrgent: {
    borderColor: '#E7B2AD',
    backgroundColor: '#FFF6F3',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingRight: 12,
  },
  stripe: {
    width: 6,
    alignSelf: 'stretch',
  },
  body: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    flex: 1,
    color: colors.brown,
    fontFamily: displayFont,
    fontSize: 20,
    lineHeight: 24,
  },
  meta: {
    marginTop: 4,
    marginLeft: 26,
    color: colors.brownSoft,
    fontSize: 13,
    lineHeight: 18,
  },
  pill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  editor: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
});
