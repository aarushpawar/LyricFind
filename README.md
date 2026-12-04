# LyricFind

Identify music through your microphone and follow synchronized lyrics, with audio fingerprinting kept in the browser.

![LyricFind highlighting the current lyric in a real Edge capture with synthetic audio and mocked services.](docs/demo-matched.png)

[Permission denied](docs/demo-permission.png) → [Matched lyrics](docs/demo-matched.png) → [Stopped listening](docs/demo-stopped.png)

These screenshots show the running Vite app using the existing browser-test hooks and synthetic song fixtures. Microphone input, recognition, and LRCLIB are mocked; external requests are blocked. They demonstrate the UI, not real-song recognition accuracy.

[Hosted app](https://aarushpawar.github.io/LyricFind/) · [CI](https://github.com/aarushpawar/LyricFind/actions/workflows/ci.yml) · [MIT license](LICENSE)

## Verified results

Local Windows verification using the existing dependencies:

| Check | Result |
| --- | --- |
| Frontend unit and component tests | 20 passed across 10 files |
| Recognition Worker tests | 14 passed |
| Browser scenarios | 12 passed: desktop and mobile viewport emulation in Edge |
| TypeScript lint and production build | Passed |
| Worker typecheck / local Wrangler server | Blocked: local Worker dependencies are missing |

Real-song match accuracy and time to first lyric have **not been measured**. Worker tests currently resolve Vitest from the frontend installation; they do not prove a local Wrangler deployment works. CI installs both lockfiles before checking them.

## How matching works

```mermaid
flowchart LR
    Mic[Microphone] --> Worklet[AudioWorklet: mono PCM]
    Worklet --> WASM[Web Worker: WASM fingerprint]
    WASM --> Worker[Cloudflare Worker]
    Worker --> Shazam[Shazam recognition]
    Shazam --> Track[Track and timing]
    Track --> LRCLIB[LRCLIB lyrics lookup]
    LRCLIB --> UI[Synchronized lyric display]
```

The browser retains a rolling audio buffer, generates a Shazam-compatible signature with `shazamio-core`, and sends the fingerprint to the recognition Worker. Raw PCM stays in the browser; transferred samples are wiped after fingerprinting. The Worker validates requests, enforces per-client and per-IP limits, and returns normalized track metadata. LRCLIB supplies synchronized or plain lyrics, and a monotonic clock selects the active line.

Automatic scans pause in hidden tabs. When synchronized lyrics include a duration, scanning waits until the song ends; use **Scan again** to detect an earlier song change. One no-match retains the last song, a second clears it, and network failures keep existing lyrics. **Stop listening** releases the microphone and cancels pending work.

## Quickstart

Use Node.js 22.12 or newer and npm. Python is not required. Run these commands from the repository root; on Windows, `npm.cmd` avoids PowerShell execution-policy issues.

```powershell
npm.cmd ci
npm.cmd ci --prefix worker
Copy-Item .env.example .env.local
```

Set `VITE_RECOGNITION_URL` in `.env.local` to your recognition Worker origin, without `/recognize`. For a local Worker use `http://127.0.0.1:8787`.

In one terminal:

```powershell
npm.cmd --prefix worker run dev
```

In another:

```powershell
npm.cmd run dev
```

Open `http://localhost:5173`, allow microphone access, and play music nearby. Microphone capture needs localhost or HTTPS. Live recognition and lyrics require internet access. If dependencies already exist, skip installation; this portfolio pass used the existing frontend `node_modules` and did not download packages. On this PC, `worker/node_modules` contains only test caches, so Worker startup and typechecking require restoring its dependencies first.

## Checks and offline demo

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run worker:test
npm.cmd --prefix worker run typecheck
npm.cmd run build
```

For browser checks on Windows with installed Microsoft Edge:

```powershell
$env:PLAYWRIGHT_CHANNEL = 'msedge'
npm.cmd run test:browser
npm.cmd run demo
```

`demo` starts its own Vite server, uses Edge with mocked services and no external requests, and overwrites the three screenshots under `docs/`. No microphone permission, Worker deployment, or FFmpeg is needed. Browser tests use a production build and service mocks. The mobile project emulates a viewport; it is not a physical-device test.

CI runs TypeScript lint (including unused-symbol checks), frontend and Worker tests, Worker typechecking, and Chromium browser checks on pushes and pull requests. The browser command also builds the production bundle. CI installs Chromium; for a local Chromium run, install it with `npx playwright install chromium` and unset `PLAYWRIGHT_CHANNEL`.

## Stack and structure

React, TypeScript, Vite, Web Audio / AudioWorklet, WebAssembly (`shazamio-core`), Cloudflare Workers, LRCLIB, Vitest, Testing Library, and Playwright.

| Path | Purpose |
| --- | --- |
| `src/App.tsx` | Microphone lifecycle, recognition, and lyric state |
| `src/audio/` | Audio capture, rolling PCM buffer, fingerprint worker |
| `public/audio-capture-worklet.js` | Audio-thread capture and mono mixing |
| `src/lib/` | LRC parsing, lyric selection, scheduling, timing |
| `src/components/` | Active-line lyric display |
| `worker/` | Recognition proxy, validation, CORS, rate limiting |
| `tests/e2e/` | Mocked desktop and mobile browser scenarios |
| `scripts/record-demo.mjs` | Reproducible offline screenshot sequence |
| `docs/` | Captured demo assets |
| `.github/workflows/` | CI and separate Pages / Worker deployment workflows |

## Deployment and limits

The existing `pages.yml` and `worker.yml` workflows deploy on `main`. Set the repository variable `VITE_RECOGNITION_URL`, secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, and Pages source to **GitHub Actions**. See [Worker setup](worker/README.md) for origin and rate-limit configuration. CI also runs on the current `portfolio` branch; deployment settings have not been changed.

Recognition depends on an unofficial Shazam endpoint that may change. LRCLIB coverage and timestamps vary. Lyrics are fetched on demand and are not persisted by the app. Live speaker-audio recognition, physical mobile devices, and cross-browser microphone behavior still need manual verification.
