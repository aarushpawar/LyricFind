// Own the preview server in this process so Windows does not need to kill an
// npm -> shell -> Vite process tree when Playwright finishes.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

process.env.VITE_RECOGNITION_URL = 'https://recognition.test'

function run(modulePath, args) {
  return new Promise((resolve, reject) => {
    const executable = fileURLToPath(new URL(`../node_modules/${modulePath}`, import.meta.url))
    const child = spawn(process.execPath, [executable, ...args], { stdio: 'inherit' })
    child.on('error', reject)
    child.on('exit', (code, signal) => {
      if (code === 0) resolve()
      else reject(new Error(`${modulePath} exited with ${signal ?? code}`))
    })
  })
}

await run('typescript/bin/tsc', ['-b'])
const { build, preview } = await import('vite')
await build()
const server = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
try {
  await run('@playwright/test/cli.js', ['test', ...process.argv.slice(2)])
} finally {
  await new Promise((resolve, reject) => {
    server.httpServer.close((error) => error ? reject(error) : resolve())
    server.httpServer.closeAllConnections()
  })
}
