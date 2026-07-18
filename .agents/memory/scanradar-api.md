---
name: ScanRadar scanrad.io API quirks
description: Non-obvious behaviors of the scanrad.io API used in ScanRadar mobile app
---

## Key quirks

**Unix timestamps required for decodeindex**: The `/decodeindex/{channel}?after=...&before=...` endpoint returns 400 for ISO date strings. Must pass unix epoch seconds.
**Why:** The scanrad.io JS bundle's `ve()` function parses `after`/`before` as epoch seconds via `Math.floor(h/1e3)`.
**How to apply:** Always compute `Math.floor(date.getTime() / 1000)` before passing to the API.

**CORS proxy required**: scanrad.io blocks direct requests from browser origins. All API calls must go through the Express proxy at `/api/scanrad/*`.
**Why:** `No 'Access-Control-Allow-Origin' header is present` error when fetching directly.
**How to apply:** Use `SCANRAD_API_BASE` from `lib/api-base.ts` (platform-aware: relative on web, absolute on native).

**Real audio URL is `/playback/{channel}/{timestamp}`, NOT `/c/{channel}/decode?playfrom=`**:
- The `.mp3`/`decode` paths at `/c/{channel}/...` are nginx SPA catch-all routes that serve the index.html page, not audio.
- The actual scanrad.io JS bundle sets audio src to `/playback/{channelId}/{timestamp}` for historical recordings.
- This endpoint returns `audio/mpeg` without authentication and works via proxy at `/api/scanrad/playback/:channel/:timestamp`.
- **Live stream**: scanrad.io has NO continuous stream URL. "Live" = fetch latest timestamp from decodeindex, play it via `/playback/`.
**Why:** nginx serves the React SPA for all unrecognized paths; the real audio backend only handles `/playback/`.
**How to apply:** `playTimestamp(channelId, ts)` → `${SCANRAD_API_BASE}/playback/${channelId}/${ts}`. Live mode fetches latest decode first.
