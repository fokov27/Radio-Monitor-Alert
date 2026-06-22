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
**How to apply:** Use `API_BASE = "/api/scanrad"` in ScannerContext, not `SCANRAD_BASE = "https://scanrad.io"`.

**Audio URL formats**:
- Live stream: `https://scanrad.io/c/{channelId}/scanradio.mp3`
- Historical: `https://scanrad.io/c/{channelId}/decode?playfrom={timestamp}`
- Note: Historical URL uses the website decode path, not a direct MP3. Audio is served from within that path.
