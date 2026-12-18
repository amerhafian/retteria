# Retteria

Mindesthaltbarkeit im Haushalt. Rezepte statt Reste.

Öffentliches Repo: https://github.com/amerhafian/retteria

## Web starten

```bash
npm install
npm run web
```

Expo öffnet die App im Browser, standardmäßig unter http://localhost:8081. Dieselbe Codebasis gilt für Android und iOS:

```bash
npm start
npm run android
npm run ios
```

Ein iOS-Build braucht macOS. `ios/` und `android/` erzeugt Expo beim Build, sie liegen nicht im Repo.

Foto und Diktat rufen `/api/capture/photo` und `/api/capture/dictation` auf. Die Rezeptidee ruft `/api/recipe` auf. Dafür den Dev-Server laufen lassen, nicht einen rein statischen Export. Für ein gehostetes Web gilt `npx expo export --platform web` und danach ein Server, zum Beispiel `npx expo serve`.

## Mistral

`MISTRAL_API_KEY` nur in der Server-Umgebung setzen, zum Beispiel in `.env.local`. Die Datei bleibt lokal. Nicht mit dem Präfix `EXPO_PUBLIC_` versehen, sonst landet der Wert im Client.

Liegt ein Schlüssel, gehen Foto, Transkription und Rezept an `https://api.eu.mistral.ai`. Ein anderer Host wird abgelehnt. Fehlt der Schlüssel, antworten die Routen mit `missing_key` und die App sagt das klar. Es gibt keinen Beispiel-Bestand aus einem Stub.

Die Einwilligung schaltest du im Haushalt. Ohne sie bleiben Foto, Diktat und Rezept aus.

## Abo

Monatlich pro Haushalt. Die Probe dauert einen Kalendermonat und hat alle Funktionen. Danach bleibt ohne Abo der Bestand, nur von Hand, mit Werbung. Bezahlt behält Erinnerungen, Foto und Diktat, ohne Werbung.

App Store, Play Store und Stripe sind nicht angebunden. Auf dem Screen Abo schaltest du Probe, ohne Abo und eine lokale Monatsvorschau um. Die Vorschau ruft keinen Zahlungsanbieter auf.

## Haushalt

Inhaber, Mitglied und Leser teilen den Bestand. Die Ansicht wechselt die Person in diesem Haushalt. Ein Konto über Geräte gibt es noch nicht. Einladungen bleiben in der Sitzung, es geht keine E-Mail raus. Export lädt die Haushaltsdaten als JSON. Haushalt löschen entfernt Bestand, Mitglieder und Einladungen.

## Prüfungen

```bash
npm test
npm run typecheck
```
