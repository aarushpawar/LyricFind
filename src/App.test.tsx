import { StrictMode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import App from './App'

afterEach(() => {
  cleanup()
  delete window.__LYRICFIND_TEST__
})

it('recovers from denied permission after Strict Mode rehearses startup', async () => {
  window.__LYRICFIND_TEST__ = {
    microphoneError: 'NotAllowedError',
    sampleMs: 0,
    devices: [{ deviceId: 'test-mic', label: 'Test microphone' }],
  }
  render(<StrictMode><App /></StrictMode>)
  expect(await screen.findByRole('heading', { name: 'Microphone access is blocked.' })).toBeVisible()
  window.__LYRICFIND_TEST__.microphoneError = undefined
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('heading', { name: 'Listening for music.' })).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Stop listening' }))
  expect(await screen.findByText('Mic off')).toBeVisible()
})
