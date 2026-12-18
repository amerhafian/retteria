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

Foto und Diktat rufen in der Entwicklung die Server-Route `/api/mistral` auf. Dafür den Dev-Server laufen lassen, nicht einen rein statischen Export. Für ein gehostetes Web gilt `npx expo export --platform web` und danach ein Server, zum Beispiel `npx expo serve`.

## Mistral

`MISTRAL_API_KEY` nur in der Server-Umgebung setzen, zum Beispiel in `.env.local`. Die Datei bleibt lokal. Nicht mit dem Präfix `EXPO_PUBLIC_` versehen, sonst landet der Wert im Client.

Gelesen wird der Schlüssel nur in `app/api/mistral+api.ts`. Dieser Stand antwortet mit einem Stub und ruft Mistral nicht auf. Liegt ein Schlüssel, bleibt er auf dem Server und wird nicht benutzt.

## Abo

Monatlich pro Haushalt. Die Probe dauert einen Monat und hat alle Funktionen. Danach bleibt ohne Abo der Bestand, nur von Hand, mit Werbung. Bezahlt behält Erinnerungen, Foto und Diktat, ohne Werbung.

Ein Zahlungsanbieter ist nicht angebunden. Auf dem Screen Abo schaltest du Probe, ohne Abo und bezahlt für diese Ansicht um.

## Prüfungen

```bash
npm test
npm run typecheck
```
