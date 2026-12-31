// Puzzles from the lichess database (CC0): [id, fen, moves, rating, themes].
offline('puzzles.json')
// The first move is the opponent's, then the player and the opponent alternate.
const THEMES = {
  mateIn1: 'Mat en 1', mateIn2: 'Mat en 2', mateIn3: 'Mat en 3', backRankMate: 'Mat du couloir',
  fork: 'Fourchette', pin: 'Clouage', skewer: 'Enfilade', discoveredAttack: 'Attaque à la découverte',
  hangingPiece: 'Pièce en prise', sacrifice: 'Sacrifice', deflection: 'Déviation', attraction: 'Attraction',
  promotion: 'Promotion', opening: 'Ouverture', middlegame: 'Milieu de partie', endgame: 'Finale'
}
let PUZZLES = []
let Chess

function puzzles () {
  return {
    ...board(),
    THEMES,
    GLOSSARY,
    data: { rating: 800, best: 800, solved: 0, hinted: 0, failed: 0, done: [], only: '', ...store.get('chess-puzzles', {}) },
    p: null, // current puzzle
    step: 0, // index of the next move in the solution
    state: 'wait', // 'wait' | 'play' | 'thinking' | 'coach' | 'wrong' | 'solved'
    coach: null, // the coach's judgement of a wrong move: { verdict, text, ... }
    reveal: false, // the coach's explanation is shown while its button is held
    clean: true, // no result counted yet for this puzzle
    max: 1, // best result still possible: 1, 0.5 after an indice
    start: 0, // time the player got the move
    delta: null, // rating change from this puzzle
    hint: [], // squares of the solution move, shown while the button is held
    seen: 0, // Comprendre: moves of the solution shown on the board
    told: null, // Comprendre: { title, text, marks } for the last move shown
    explained: [], // Comprendre: cache by move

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
      const pool = PUZZLES.filter(p => !done.has(p[0]) && (!this.data.only || p[4].split(' ').includes(this.data.only)))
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
      this.coach = null
      this.explained = []
      this.told = null
      this.hint = []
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
        this.ask(played)
      }
    },

    // The coach judges a move that isn't the expected one.
    async ask (played) {
      const p = this.p
      this.state = 'thinking'
      let c
      try {
        c = await Promise.race([judge(Chess, played.before, game), new Promise((resolve, reject) => setTimeout(reject, 20000))])
      } catch (e) { // no engine: plain "wrong"
        this.score(0)
        this.state = 'wrong'
        return this.later(() => this.retry(), 900)
      }
      if (this.p !== p) return
      this.coach = c
      if (c.drop < 5) { // another winning move: it counts
        const expected = new Chess(played.before).move(uci(this.solution[this.step]))
        c.text = 'Le problème attendait : ' + describe(expected) + '.'
        this.score(null, 'solved')
        this.state = 'solved'
        return
      }
      this.score(c.drop < 20 ? 0.5 : 0, 'failed')
      this.state = 'coach'
    },

    // Held button: frame the opponent's best answer and explain it.
    showReply (on) {
      this.reveal = on
      this.hint = on ? [this.coach.reply.slice(0, 2), this.coach.reply.slice(2, 4)] : []
    },

    retry () {
      game.undo()
      this.coach = null
      this.reveal = false
      this.hint = []
      this.syncBoard()
      this.state = 'play'
    },

    // Held buttons: the indice shows the piece to move, the solution also shows where.
    peek (full) {
      if (this.state !== 'play') return
      const m = this.solution[this.step]
      if (full) this.score(0)
      else this.max = Math.min(this.max, 0.5)
      this.hint = full ? [m.slice(0, 2), m.slice(2, 4)] : [m.slice(0, 2)]
    },

    // Comprendre: replay the solution up to move n and explain the last move.
    async review (n) {
      this.state = 'review'
      this.seen = n
      game = new Chess(this.p[1])
      this.solution.slice(0, n).forEach(m => game.move(uci(m)))
      this.syncBoard()
      this.hint = []
      this.told = null
      const p = this.p
      this.explained[n] ||= understand(Chess, this.p[1], this.solution, n - 1).catch(() => ({ title: '', text: 'Analyse impossible.', marks: [] }))
      const told = await this.explained[n]
      if (this.p !== p || this.seen !== n) return
      this.told = told
      this.hint = told.marks
    },

    win () {
      this.score(this.max)
      this.state = 'solved'
    },

    // Elo update, only for the first result of a puzzle.
    // Big steps for the first 20 puzzles so the level finds its place fast, and a bonus for quick clean solves.
    // result: 1, 0.5, 0, or null for no rating change.
    score (result, count = { 1: 'solved', 0.5: 'hinted', 0: 'failed' }[result]) {
      if (!this.clean) return
      this.clean = false
      const played = this.data.solved + this.data.hinted + this.data.failed
      const k = Math.max(30, 80 - 2.5 * played)
      const moves = this.solution.length / 2 // player moves in this puzzle
      const fast = result === 1 && (Date.now() - this.start) / moves < 10000 ? 1.5 : 1
      const expected = 1 / (1 + 10 ** ((this.p[3] - this.data.rating) / 400))
      this.delta = result === null ? 0 : Math.round(k * fast * (result - expected))
      this.data.rating += this.delta
      this.data.best = Math.max(this.data.best, this.data.rating)
      this.data[count]++
      this.data.done.push(this.p[0])
    }
  }
}
