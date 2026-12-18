import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { dateLabel, groupByUrgency, type Urgency } from '@/src/domain';
import { canCapture } from '@/src/roles/permissions';
import { AdBanner } from '@/src/components/AdBanner';
import { Screen } from '@/src/components/Screen';
import { Actions, Body, Button, Card, CardTitle, Feedback, Muted, Title } from '@/src/components/ui';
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
          <Text style={[styles.section, { color: section.accent }]}>{`${section.title} · ${groups[section.id].length}`}</Text>
          {groups[section.id].length === 0 ? <Muted>Nichts in diesem Abschnitt.</Muted> : null}
          {groups[section.id].map((product) => (
            <Card accent={section.accent} key={product.id}>
              <CardTitle>{product.name}</CardTitle>
              <Body>{`${product.quantity} · ${dateLabel(product.expiresOn, store.today)}`}</Body>
              {editing ? (
                <Actions>
                  <Button
                    label="Verbraucht"
                    onPress={() => {
                      const problem = store.setStatus(product.id, 'verbraucht');
                      setNote(problem ?? `Verbraucht: ${product.name}.`);
                    }}
                    testID={`verbraucht-${product.id}`}
                    tone="quiet"
                  />
                  <Button
                    label="Entsorgt"
                    onPress={() => {
                      const problem = store.setStatus(product.id, 'entsorgt');
                      setNote(problem ?? `Entsorgt: ${product.name}.`);
                    }}
                    testID={`entsorgt-${product.id}`}
                    tone="quiet"
                  />
                </Actions>
              ) : null}
            </Card>
          ))}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginBottom: 8,
    marginTop: 8,
    textTransform: 'uppercase',
  },
});
