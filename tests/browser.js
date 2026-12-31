// Minimal tools for the tests: a static web server and Chrome driven through its debugging protocol. No dependency.
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join, normalize } from 'node:path'

const ROOT = join(import.meta.dirname, '..')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm' }

// Serves the app in a subfolder, like a fork published on name.github.io/app/. `extra`: files added for a test, name -> content.
export async function serve (extra = {}) {
  const server = createServer(async (req, res) => {
    try {
      let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))
      if (!path.startsWith('/app/')) throw new Error('outside of the app')
      path = path.slice(5)
      if (path === '' || path.endsWith('/')) path += 'index.html'
      if (!extname(path)) return res.writeHead(301, { location: '/app/' + path + '/' }).end() // as GitHub Pages does
      const body = extra[path] ?? await readFile(join(ROOT, path))
      res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  return {
    url: `http://127.0.0.1:${server.address().port}/app/`,
    stop () { server.closeAllConnections(); server.close() }
  }
}

export async function launch () {
  const dir = await mkdtemp(join(tmpdir(), 'app-test-'))
  const chrome = spawn(process.env.CHROME || 'google-chrome', [
    '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run',
    '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', // a fake microphone, always allowed
    ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'
  ])
  const address = await new Promise((resolve, reject) => {
    let log = ''
    chrome.on('error', reject)
    chrome.on('exit', () => reject(new Error('Chrome stopped: ' + log)))
    chrome.stderr.on('data', data => {
      log += data
      const m = log.match(/listening on (ws:\S+)/)
      if (m) resolve(m[1])
    })
  })
  const ws = new WebSocket(address)
  await new Promise(resolve => ws.addEventListener('open', resolve))

  let id = 0
  const waiting = {} // command id -> { resolve, reject }
  const listeners = {} // tab id -> function called with each event
  ws.addEventListener('message', ({ data }) => {
    const m = JSON.parse(data)
    if (!m.id) return listeners[m.sessionId]?.(m.method, m.params)
    if (m.error) waiting[m.id].reject(new Error(m.error.message))
    else waiting[m.id].resolve(m.result)
    delete waiting[m.id]
  })
  function send (method, params = {}, sessionId) {
    return new Promise((resolve, reject) => {
      waiting[++id] = { resolve, reject }
      ws.send(JSON.stringify({ id, method, params, sessionId }))
    })
  }

  return {
    // A tab with its own empty storage, like a new visitor. `problems` collects everything that goes wrong.
    async visitor (appUrl) {
      const { browserContextId } = await send('Target.createBrowserContext')
      const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId })
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
      const problems = []
      const dialogs = [] // texts of alert() and confirm(), always accepted
      let loaded
      listeners[sessionId] = (method, p) => {
        if (method === 'Page.loadEventFired') loaded?.()
        if (method === 'Runtime.exceptionThrown') problems.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text)
        if (method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.type)) problems.push(p.args.map(a => a.value ?? a.description).join(' '))
        if (method === 'Log.entryAdded' && p.entry.level === 'error') problems.push(p.entry.text + ' ' + (p.entry.url || ''))
        if (method === 'Page.javascriptDialogOpening') {
          dialogs.push(p.message)
          send('Page.handleJavaScriptDialog', { accept: true }, sessionId)
        }
        if (method === 'Network.requestWillBeSent' && /^http/.test(p.request.url) && !p.request.url.startsWith(appUrl)) problems.push('external request: ' + p.request.url)
        if (method === 'Network.loadingFailed' && !p.canceled) problems.push('failed request: ' + p.type + ' ' + p.errorText)
        if (method === 'Network.responseReceived' && p.response.status >= 400) problems.push(p.response.status + ' ' + p.response.url)
      }
      for (const domain of ['Page', 'Runtime', 'Network', 'Log']) await send(domain + '.enable', {}, sessionId)

      return {
        problems,
        dialogs,
        async open (path) {
          const load = new Promise(resolve => { loaded = resolve })
          const { errorText } = await send('Page.navigate', { url: appUrl + path }, sessionId)
          if (errorText) throw new Error(path + ': ' + errorText)
          await load
        },
        // Runs code in the page, as if typed in the console by the user.
        async run (code) {
          const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true, userGesture: true }, sessionId)
          if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text)
          return result.value
        },
        // Waits until the code gives a true value.
        async until (code, seconds = 15) {
          const end = Date.now() + seconds * 1000
          while (Date.now() < end) {
            if (await this.run(code).catch(() => false)) return
            await new Promise(resolve => setTimeout(resolve, 100))
          }
          throw new Error('still false after ' + seconds + ' s: ' + code + '\n' + problems.join('\n'))
        }
      }
    },
    async stop () {
      const closed = new Promise(resolve => chrome.once('close', resolve))
      chrome.kill()
      await closed
      await rm(dir, { recursive: true, force: true, maxRetries: 5 })
    }
  }
}
