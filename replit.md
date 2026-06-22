# ScanRadar

A police scanner mobile app (iOS + Android) that streams live and historical audio from scanrad.io, with AI-powered keyword watch alerts.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/mobile run dev` — run Expo mobile app
- `pnpm run typecheck` — full typecheck across all packages

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Mobile: Expo 54 + React Native 0.81, expo-router, expo-audio
- API: Express 5 (proxy for scanrad.io to bypass CORS)
- State: AsyncStorage (local only, no database needed)
- AI: OpenRouter via `OPENROUTER_API_KEY` secret

## Where things live

- `artifacts/mobile/` — Expo React Native app
  - `app/(tabs)/index.tsx` — Scanner screen (transmission list)
  - `app/(tabs)/keywords.tsx` — Keyword watch configuration
  - `app/(tabs)/alerts.tsx` — Triggered alerts list
  - `app/(tabs)/settings.tsx` — Settings
  - `app/channel-picker.tsx` — Channel selection modal
  - `app/alert-detail.tsx` — Alert detail with transcription
  - `context/ScannerContext.tsx` — Global state (channels, decodes, keywords, alerts)
  - `context/PlayerContext.tsx` — expo-audio player state
  - `components/PlayerBar.tsx` — Persistent audio player bar
  - `lib/ai.ts` — OpenRouter transcription + AI keyword matching
  - `lib/revenuecat.tsx` — RevenueCat stub (pending connection)
- `artifacts/api-server/src/routes/scanrad.ts` — Proxy routes for scanrad.io API

## Architecture decisions

- **CORS proxy**: scanrad.io blocks direct browser requests. All API calls go through `/api/scanrad/*` on the Express server, which proxies to scanrad.io.
- **Unix timestamps**: scanrad.io's `/decodeindex/{channel}` API requires unix epoch seconds for `after`/`before` params, not ISO strings.
- **Audio URLs**: Live stream = `https://scanrad.io/c/{channel}/scanradio.mp3`; Historical = `https://scanrad.io/c/{channel}/decode?playfrom={timestamp}`
- **expo-audio**: Using `expo-audio` (not deprecated `expo-av`) for audio playback with background audio mode enabled.
- **No database**: All state persisted locally via AsyncStorage.

## Product

- Browse 150+ radio channels (police, fire, marine, etc.) from the Santa Cruz / Bay Area region
- View timestamped transmission history by date/channel
- Play live stream or historical recordings with a persistent player bar
- Add keywords to watch list; AI semantic matching via OpenRouter detects related phrases
- Alerts screen captures matched transmissions; detail screen shows transcription

## User preferences

- No emojis in UI
- Dark theme (navy/amber color scheme)

## Gotchas

- Metro bundler crashes if pnpm install runs while Metro is watching — `_tmp_*` dirs inside pnpm packages cause the watcher to fail. Always restart the mobile workflow after installing packages.
- The scanrad.io `decodeindex` API returns 400 for ISO date strings — must pass unix timestamps.
- RevenueCat integration is stubbed (`lib/revenuecat.tsx`) until the user connects their RevenueCat account.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
