// Puzzles from the lichess database (CC0): [id, fen, moves, rating, themes].
// The first move is the opponent's, then the player and the opponent alternate.
const THEMES = {
  mateIn1: 'Mat en 1', mateIn2: 'Mat en 2', mateIn3: 'Mat en 3', backRankMate: 'Mat du couloir',
  fork: 'Fourchette', pin: 'Clouage', skewer: 'Enfilade', discoveredAttack: 'Attaque à la découverte',
  hangingPiece: 'Pièce en prise', sacrifice: 'Sacrifice', deflection: 'Déviation', attraction: 'Attraction',
  promotion: 'Promotion', opening: 'Ouverture', middlegame: 'Milieu de partie', endgame: 'Finale'
}
let PUZZLES = []
let Chess

const uci = m => ({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })

function puzzles () {
  return {
    ...board(),
    THEMES,
    data: { rating: 800, best: 800, solved: 0, hinted: 0, failed: 0, done: [], ...store.get('chess-puzzles', {}) },
    p: null, // current puzzle
    step: 0, // index of the next move in the solution
    state: 'wait', // 'wait' | 'play' | 'wrong' | 'solved'
    clean: true, // no result counted yet for this puzzle
    max: 1, // best result still possible: 1, 0.5 after an indice
    start: 0, // time the player got the move
    delta: null, // rating change from this puzzle
    hint: [], // squares of the solution move, shown while the button is held

    async init () {
      Alpine.effect(() => store.set('chess-puzzles', this.data))
      ;[Chess, PUZZLES] = await Promise.all([loadChess(), fetch('puzzles.json').then(r => r.json())])
      this.next()
    },

    get solution () { return this.p ? this.p[2].split(' ') : [] },

    get you () { return this.flip ? 'Noirs' : 'Blancs' },

    // A random puzzle among the 20 closest to the player's rating, not seen yet.
    next () {
      if (this.p && this.clean) this.data.done.push(this.p[0]) // skipped: don't show it again
      const done = new Set(this.data.done)
      const pool = PUZZLES.filter(p => !done.has(p[0]))
      if (!pool.length) {
        this.data.done = []
        return this.next()
      }
      const near = pool.sort((a, b) => Math.abs(a[3] - this.data.rating) - Math.abs(b[3] - this.data.rating)).slice(0, 20)
      this.p = near[Math.floor(Math.random() * near.length)]
      game = new Chess(this.p[1])
      this.flip = game.turn() === 'w' // the opponent moves first, the player has the other colour
      this.step = 0
      this.clean = true
      this.max = 1
      this.delta = null
      this.state = 'wait'
      this.syncBoard()
      this.later(() => this.reply(), 700)
    },

    reply () {
      game.move(uci(this.solution[this.step++]))
      this.syncBoard()
      this.state = 'play'
      if (this.step === 1) this.start = Date.now()
    },

    // Run fn after a delay, unless another puzzle was opened in the meantime.
    later (fn, ms) {
      const p = this.p
      setTimeout(() => { if (this.p === p) fn() }, ms)
    },

    canMove () { return this.state === 'play' },

    move (m) {
      const played = game.move(m)
      this.syncBoard()
      // Any checkmate is a valid answer, as on lichess.
      if (played.from + played.to + (played.promotion || '') === this.solution[this.step] || game.isCheckmate()) {
        this.step++
        if (this.step >= this.solution.length) return this.win()
        this.state = 'wait'
        this.later(() => this.reply(), 500)
      } else {
        this.score(0)
        this.state = 'wrong'
        this.later(() => {
          game.undo()
          this.syncBoard()
          this.state = 'play'
        }, 900)
      }
    },

    // Held buttons: the indice shows the piece to move, the solution also shows where.
    peek (full) {
      if (this.state !== 'play') return
      const m = this.solution[this.step]
      if (full) this.score(0)
      else this.max = Math.min(this.max, 0.5)
      this.hint = full ? [m.slice(0, 2), m.slice(2, 4)] : [m.slice(0, 2)]
    },

    win () {
      this.score(this.max)
      this.state = 'solved'
    },

    // Elo update, only for the first result of a puzzle.
    // Big steps for the first 20 puzzles so the level finds its place fast, and a bonus for quick clean solves.
    score (result) {
      if (!this.clean) return
      this.clean = false
      const played = this.data.solved + this.data.hinted + this.data.failed
      const k = Math.max(30, 80 - 2.5 * played)
      const moves = this.solution.length / 2 // player moves in this puzzle
      const fast = result === 1 && (Date.now() - this.start) / moves < 10000 ? 1.5 : 1
      const expected = 1 / (1 + 10 ** ((this.p[3] - this.data.rating) / 400))
      this.delta = Math.round(k * fast * (result - expected))
      this.data.rating += this.delta
      this.data.best = Math.max(this.data.best, this.data.rating)
      this.data[{ 1: 'solved', 0.5: 'hinted', 0: 'failed' }[result]]++
      this.data.done.push(this.p[0])
    }
  }
}
