This is the Retteria Expo app (SDK 58, Expo Router, TypeScript) for iOS, Android, and web.

Routes live in `app/`. Shared code lives in `src/`. Do not add product scope beyond the five screens Bestand, Erfassen, Erinnerung, Haushalt, and Abo.

Before writing code that touches an Expo, EAS, or React Native API, read the major `expo` version in `package.json` and the matching docs at `https://docs.expo.dev/versions/v<major>.0.0/`. Expo ships breaking changes every SDK release.

The Mistral key stays server-side. See the README. Do not put it in client code. Photo, dictation, and the recipe idea call `https://api.eu.mistral.ai` only when the key is set, and fail clearly when it is not.

Use `npx expo install` for SDK-compatible packages. `ios/` and `android/` are generated; configure native behavior in `app.json`.
