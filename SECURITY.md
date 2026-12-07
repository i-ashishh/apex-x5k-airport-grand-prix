# Security Policy

- **Client-Side Only**: All simulation, rendering, audio synthesis, and session history (`localStorage`) run locally in the browser.
- **No Credentials or Telemetry Exfiltration**: No API keys, tokens, or external analytics endpoints are included.
- **Safe Error Handling**: `localStorage` and Web Audio API calls are guarded against browser sandbox restrictions.
