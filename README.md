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

Foto und Diktat rufen `/api/capture/photo` und `/api/capture/dictation` auf. Die Rezeptidee ruft `/api/recipe` auf. Im Browser bleibt der Pfad relativ, weil der Expo-Server die Seite ist. Ein iOS- oder Android-Build setzt `EXPO_PUBLIC_API_ORIGIN`. Das Produktionsprofil in `eas.json` zeigt auf `https://de.retteria.app` für `de.retteria.app`. Das Vorschau-Profil `preview` erzeugt ein installierbares Android-APK und zeigt auf `https://retteria.hafian.tech`. Dafür den Dev-Server laufen lassen, nicht einen rein statischen Export. Für ein gehostetes Web gilt `npx expo export --platform web` und danach ein Server, zum Beispiel `npx expo serve`.

## Mistral

`MISTRAL_API_KEY` nur in der Server-Umgebung setzen, zum Beispiel in `.env.local`. Die Datei bleibt lokal. Nicht mit dem Präfix `EXPO_PUBLIC_` versehen, sonst landet der Wert im Client.

Liegt ein Schlüssel, gehen Foto, Transkription und Rezept an `https://api.eu.mistral.ai`. Ein anderer Host wird abgelehnt. Fehlt der Schlüssel, antworten die Routen mit `missing_key` und die App sagt das klar. Es gibt keinen Beispiel-Bestand aus einem Stub.

Ein Konto bleibt nach dem Neuladen erhalten. Anmelden geht mit Name und Passwort, ohne E-Mail. Im Browser liegt die Sitzung im lokalen Speicher, auf iOS und Android im geräteeigenen Speicher, und Foto, Diktat und Rezept senden dasselbe Token. Zwei Geräte teilen einen Haushalt nur über einen Code, den der Inhaber erzeugt. Die Einwilligung liegt am Konto. Ohne sie wird kein Produkt, kein Foto und kein Diktat gespeichert. Die Rezeptidee kommt nur von Mistral. Ohne Schlüssel sagt der Screen, dass sie nicht verfügbar ist. Der Aufruf selbst ist kein Opt-out vom Training. Die Datenschutzseite liegt in der App.

## Abo

Monatlich pro Haushalt. Die Probe dauert einen Kalendermonat und hat alle Funktionen. Danach bleibt ohne Abo der Bestand, nur von Hand, mit Werbung. Bezahlt behält Erinnerungen, Foto und Diktat, ohne Werbung.

App Store, Play Store und Stripe sind nicht verbunden. Die Funktionen folgen der Probe. Es gibt keinen Schalter, der eine Zahlung vortäuscht.

## Haushalt

Inhaber, Mitglied und Leser teilen den Bestand. Erinnerungen gelten drei Tage vor dem Datum, nur für Inhaber und Mitglied, und nur während der Probe. Danach ist die Liste leer, Foto und Diktat bleiben aus. Ein Leser bekommt keine Erinnerung. Push ist nicht verbunden. Auf iOS und Android kommen Foto aus Kamera oder Mediathek und Diktat vom Mikrofon. Export lädt die gespeicherten Daten dieses Kontos als JSON, auch auf dem Telefon. Konto löschen und Haushalt löschen entfernen diese Daten aus dem Speicher. App Store, Play und Stripe sind nicht verbunden, und ohne Mistral-Schlüssel wird kein Modell aufgerufen.

## Prüfungen

```bash
npm test
npm run typecheck
```
