# Photo and dictation capture

Server-side grocery capture for Retteria. The app shell mounts these routes. This package does not implement household roles, billing, or the rest of the app.

## What it does

- A product photo goes to Mistral vision on `https://api.eu.mistral.ai`. The model returns name, amount, and best-before.
- A spoken shopping list is transcribed on the same EU host (`POST /v1/audio/transcriptions`, model `voxtral-mini-transcribe-3` by default), then turned into items with a second EU chat call. Audio is sent in the request. The Files API is not used, because regional endpoints do not offer it.
- The person confirms only when a field is uncertain, confidence is below 0.8, the name is empty, or a photo has no readable best-before. A dictated line with no spoken date is stored without a date and without a prompt.
- `MISTRAL_API_KEY` is read from the server environment. The browser never sees it.

Mistral has an EU speech route: `POST https://api.eu.mistral.ai/v1/audio/transcriptions` answers `401` without credentials, which is the route existing rather than a missing path. Transcription is therefore live behind `Transcriber`, not a stub. `StubTranscriber` stays exported so tests, and a later second EU transcription vendor, can replace it. This code never falls back to `api.mistral.ai`. Model availability still varies by region; set `MISTRAL_TRANSCRIBE_MODEL` if the EU host rejects the default id. Confirm with `GET /v1/models` on the EU host once a key is configured.

There is no per-request training flag. API inputs are not a training set only when the Mistral workspace has opted out (Admin → Privacy → Anonymous improvement data off) and, if you need it, zero data retention is approved for `/v1/chat/completions` and `/v1/audio/transcriptions`. This module calls only those stateless endpoints.

## Mounting

`handleCapture(request, deps)` serves:

- `GET /api/capture/health`
- `POST /api/capture/photo` multipart `householdId`, `file`
- `POST /api/capture/dictation` multipart `householdId`, `file`
- `POST /api/capture/commit` JSON `{ householdId, source, items }`

Pass an `AiEntitlement` from the subscription module (`403 ai_not_included` when the household is outside the trial and the subscription) and a `StockSink` from household stock. Without a sink, commit returns `501`. This handler does not authenticate; the shell must expose it only to members of that household.

`capture/web` is the capture screen only (photo, dictation, correction when unsure). It is not the app shell.

```bash
cd capture
npm install
npm test
MISTRAL_API_KEY=... CAPTURE_ALLOW_AI=1 npm run dev
```

`CAPTURE_FAKE=1` serves a local stand-in for UI checks and is refused when `NODE_ENV=production`. Filenames containing `unsure` take the confirmation path.
