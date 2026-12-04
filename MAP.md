# Map: lyricfind

Paths are relative to this repository; no external map generator is required.

| Path | Purpose | Entry point |
| --- | --- | --- |
| src/ | React UI, capture, fingerprinting, lyrics and timing | src/App.tsx |
| public/ | Browser AudioWorklet | public/audio-capture-worklet.js |
| worker/ | Recognition Cloudflare Worker | worker/README.md |
| tests/e2e/ | Mocked browser scenarios | tests/e2e/app.spec.ts |
| scripts/ | Offline screenshot capture | scripts/record-demo.mjs |
| docs/ | Demo assets | docs/demo-matched.png |
| .github/workflows/ | Checks and deployment | .github/workflows/ci.yml |

Generated folders (`node_modules/`, `dist/`, `test-results/`, `playwright-report/`) are ignored.
