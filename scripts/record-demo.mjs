// Capture the real Vite UI with the same test hooks and synthetic song as e2e.
// No microphone, recognition service, lyrics service, or FFmpeg is needed.
import { chromium, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'

process.env.VITE_RECOGNITION_URL = 'https://recognition.test'
const { createServer } = await import('vite')
const server = await createServer({ server: { host: '127.0.0.1', port: 4174, strictPort: true } })
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    channel: 'msedge',
    // External hosts cannot resolve, even for speculative preconnects.
    args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
  })
  const context = await browser.newContext({ viewport: { width: 1100, height: 760 }, serviceWorkers: 'block' })
  await context.route('**/*', (route) => {
    if (new URL(route.request().url()).hostname === '127.0.0.1') return route.continue()
    return route.abort()
  })
  const page = await context.newPage()
  await page.addInitScript(() => {
    window.__LYRICFIND_TEST__ = {
      sampleMs: 10_000, microphoneError: 'NotAllowedError',
      devices: [{ deviceId: 'test-mic', label: 'Studio microphone' }],
    }
  })
  await page.route('https://recognition.test/recognize', (route) => route.fulfill({ json: {
    status: 'match',
    track: { id: '1', title: 'Right on Time', artist: 'The Testers', album: 'Browser Sessions', isrc: 'USAAA2600001' },
    matchOffsetSeconds: 0, timeSkew: 0,
  } }))
  await page.route('https://lrclib.net/api/get**', (route) => route.fulfill({ status: 404, json: {} }))
  await page.route('https://lrclib.net/api/search**', (route) => route.fulfill({ json: [{
    id: 42, trackName: 'Right on Time', artistName: 'The Testers', albumName: 'Browser Sessions',
    instrumental: false, plainLyrics: 'First\nCurrent\nNext',
    syncedLyrics: '[00:00]First\n[00:05]Current\n[00:20]Next',
  }] }))
  mkdirSync('docs', { recursive: true })
  await page.goto('http://127.0.0.1:4174/')
  await expect(page.getByRole('heading', { name: 'Microphone access is blocked.' })).toBeVisible()
  await page.screenshot({ path: 'docs/demo-permission.png', fullPage: true })
  await page.evaluate(() => { window.__LYRICFIND_TEST__.microphoneError = undefined })
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'Right on Time' })).toBeVisible()
  await expect(page.getByText('Current', { exact: true })).toHaveAttribute('aria-current', 'true')
  await page.screenshot({ path: 'docs/demo-matched.png', fullPage: true })
  await page.getByRole('button', { name: 'Stop listening' }).click()
  await expect(page.getByText('Mic off', { exact: true })).toBeVisible()
  await page.screenshot({ path: 'docs/demo-stopped.png', fullPage: true })
  console.log('Saved permission, synchronized lyrics, and stopped screenshots under docs/.')
} finally {
  await browser?.close()
  await server.close()
}
