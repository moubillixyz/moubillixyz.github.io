// Checks the rules and the data of the games, without a browser.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'

const read = file => readFileSync(join(import.meta.dirname, '..', file), 'utf8')

// Runs a script of the app and gives back one of its functions or constants.
const load = (file, name) => runInNewContext(read(file) + '\n;' + name)

test('words: marks of a guess', () => {
  const score = load('words/index.js', 'score')
  const marks = (guess, answer) => score(guess, answer).join(' ')
  assert.equal(marks('CHAT', 'CHAT'), 'right right right right')
  assert.equal(marks('CTAH', 'CHAT'), 'right near right near')
  assert.equal(marks('ELLE', 'EPEE'), 'right absent absent right')
  assert.equal(marks('AAB', 'ACA'), 'right near absent') // a letter is marked only as often as it is in the word
})

test('words: every answer is an accepted word', () => {
  const plain = load('words/index.js', 'plain')
  for (const lang of ['fr', 'en']) {
    const { answers, words } = JSON.parse(read(`words/data/${lang}.json`))
    const accepted = new Set(words.split(' '))
    assert.deepEqual(answers.split(' ').filter(w => !accepted.has(plain(w))), [])
  }
})

test('chess: every opening line is legal', async () => {
  const { Chess } = await import('../vendor/chess.js')
  const parse = load('chess/openings/index.js', 'parse')
  for (const { lines } of load('chess/openings/repertoire.js', 'REPERTOIRES')) {
    for (const text of Object.values(lines)) {
      const game = new Chess()
      for (const { san } of parse(text)) game.move(san) // throws on an illegal move
    }
  }
})

test('chess: every puzzle solution is legal', async () => {
  const { Chess } = await import('../vendor/chess.js')
  for (const [, fen, moves] of JSON.parse(read('chess/puzzles/puzzles.json'))) {
    const game = new Chess(fen)
    for (const m of moves.split(' ')) game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
  }
})

test('calculator', () => {
  const { calculator } = runInNewContext(read('calculator/index.js') + '\n;({ calculator })')
  // Types keys, e.g. '1,5+2='.
  const type = keys => {
    const c = calculator()
    for (const k of keys) {
      if (/\d/.test(k)) c.digit(k)
      else if (k === ',') c.point()
      else if (k === '=') c.equals()
      else if (k === '%') c.percent()
      else c.operator(k)
    }
    return c.display
  }
  assert.equal(type('1,5+2='), '3,5')
  assert.equal(type('0,1+0,2='), '0,3')
  assert.equal(type('2+3×4='), '20') // one operation at a time, like a pocket calculator
  assert.equal(type('200×10%='), '20')
  assert.equal(type('5÷0='), 'Erreur')
})
