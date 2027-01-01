// Opens every page and uses its main feature: online as a new visitor, then again without network.
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { globSync } from 'node:fs'
import { join } from 'node:path'
import { launch, serve } from './browser.js'

const data = 'Alpine.$data(document.querySelector("[x-data]"))'

// What proves that a page works: code to run once it is open, then a condition to wait for.
const USES = {
  'calculator/': { run: `for (const k of ['1', '2', '*', '3', '=']) dispatchEvent(new KeyboardEvent('keydown', { key: k }))`, until: `${data}.display === '36'` },
  'chess/': { until: `document.querySelectorAll('.board img').length === 32` },
  'chess/openings/': { until: `${data}.line && ${data}.positions.e4.length > 0` },
  'chess/puzzles/': { until: `document.querySelectorAll('.board img').length > 2 && analyse('8/8/8/8/8/4k3/4p3/4K3 w - - 0 1', 1).then(() => true)` },
  'flashcards/': {
    run: `(d => { d.deckName = 'Test'; d.addDeck(); d.form.front = 'chat'; d.form.back = 'cat'; d.save(); d.start() })(${data})`,
    until: `${data}.question === 'chat'`
  },
  'guitar/': { run: 'player.load(0)', until: `player.buffers.kick1` },
  'metronome/': { run: 'player.load(0)', until: `player.buffers.kick1` },
  'sport/': {
    run: `(d => { d.choose('Tractions lestées'); d.form.reps = '8'; d.form.param = '10'; d.save() })(${data})`,
    until: `document.querySelector('main').innerText.includes('8 × 10 kg')`
  },
  'sudoku/': { run: `${data}.data.game = null; void ${data}.newGame(1)`, until: `!${data}.busy && ${data}.game?.values.length === 81` },
  'timer3x3/': { run: `(d => { d.start(); d.stop() })(${data})`, until: `${data}.solves.length > 0 && ${data}.scramble` },
  'tuner/': { run: `${data}.start()`, until: `${data}.on` },
  'words/': { until: `${data}.ready` }
}

const pages = globSync('**/index.html', { cwd: join(import.meta.dirname, '..') }).map(f => f.replace('index.html', '')).sort()

let chrome
before(async () => { chrome = await launch() })
after(() => chrome.stop())

async function use (tab, page) {
  await tab.open(page)
  await tab.until(`window.Alpine && getComputedStyle(document.querySelector('main')).maxWidth !== 'none'`)
  const { run, until } = USES[page] || {}
  if (run) await tab.run(run)
  if (until) await tab.until(until)
}

for (const page of pages) {
  test('/' + page, async () => {
    const server = await serve()
    try {
      const tab = await chrome.visitor(server.url)
      await use(tab, page)
      await tab.until('navigator.serviceWorker.controller && saving === 0') // all the files of the page are kept for offline use
      server.stop()
      await use(tab, page)
      assert.deepEqual(tab.problems, [])
    } finally {
      server.stop()
    }
  })
}

test('an address without the final slash', async () => {
  const server = await serve()
  try {
    const tab = await chrome.visitor(server.url)
    await use(tab, 'weight/')
    await tab.until('navigator.serviceWorker.controller && saving === 0')
    await use(tab, 'weight')
    assert.equal(await tab.run('location.pathname'), '/app/weight/')
    assert.deepEqual(tab.problems, [])
  } finally {
    server.stop()
  }
})
