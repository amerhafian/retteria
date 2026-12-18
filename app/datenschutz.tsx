import { router } from 'expo-router';
import { Screen } from '@/src/components/Screen';
import { Body, Button, Title } from '@/src/components/ui';

export default function PrivacyScreen() {
  return (
    <Screen>
      <Title>Datenschutz</Title>
      <Body>
        Retteria speichert den Kontonamen, den Passwort-Hash, die Sitzung, den Haushalt, die Mitglieder, den Bestand, die
        Einladungscodes und den Beginn der Probe.
      </Body>
      <Body>
        Die Einwilligung speichert, wer zugestimmt hat, wann, und wozu: Bestand, Foto, Diktat und Rezeptidee. Ohne sie wird
        nichts davon gespeichert.
      </Body>
      <Body>Der Export lädt nur die gespeicherten Daten dieses Kontos. Konto löschen entfernt diese Daten aus dem Speicher.</Body>
      <Body>
        Foto, Diktat und Rezeptidee gehen an Mistral in der EU, wenn auf dem Server ein Schlüssel liegt. Der Aufruf selbst ist
        kein Opt-out vom Training.
      </Body>
      <Body>App Store, Play Store und Stripe sind nicht verbunden. In der App wird nichts berechnet.</Body>
      <Body>Push ist nicht verbunden. Die Anzeige ist ein Platzhalter, kein Werbenetz.</Body>
      <Body>Auf dem Telefon bleibt die Sitzung im geräteeigenen Speicher. Im Browser bleibt sie im lokalen Speicher dieses Geräts.</Body>
      <Button label="Zurück" onPress={() => router.back()} testID="datenschutz-zurueck" />
    </Screen>
  );
}
