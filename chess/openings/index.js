// Opening trainer with spaced repetition: each position where it's your move is a card.
// A right answer sends it further away (box 1..5), a miss brings it back to box 0.
const DAYS = [0, 1, 3, 7, 14, 30] // wait before a card comes back, by box
const DAY = 864e5
let Chess

// 'e4 {comment} e5 ...' -> [{ san: 'e4', comment: '...' }, { san: 'e5' }, ...]
function parse (text) {
  const moves = []
  for (const tok of text.match(/\{[^}]*\}|\S+/g)) {
    if (tok[0] === '{') moves.at(-1).comment = tok.slice(1, -1)
    else moves.push({ san: tok })
  }
  return moves
}

// A position without the move counters, so transpositions share a card.
const key = fen => fen.split(' ').slice(0, 4).join(' ')

// Keys of the positions before your moves in a line.
function myPositions (rep, moves) {
  const g = new Chess()
  const keys = []
  for (const m of moves) {
    if (g.turn() === rep.side) keys.push(key(g.fen()))
    g.move(m.san)
  }
  return keys
}

function openings () {
  return {
    ...board(),
    REPERTOIRES,
    data: { rep: 'e4', cards: {}, ...store.get('chess-openings', {}) }, // cards: { 'rep|position': { box, due } }
    line: null, // { name, moves }
    step: 0, // index of the next move in the line
    state: 'wait', // 'wait' | 'play' | 'thinking' | 'coach' | 'done'
    comment: '',
    graded: false, // the current position already has its result
    misses: 0, // in the current line
    coach: null,
    reveal: false,
    hint: [],
    moves: [], // played moves, for the list: { img, text }
    positions: {}, // repertoire id -> keys of the positions to learn

    async init () {
      Alpine.effect(() => store.set('chess-openings', this.data))
      Chess = await loadChess()
      for (const rep of REPERTOIRES) this.positions[rep.id] = [...new Set(Object.values(rep.lines).flatMap(t => myPositions(rep, parse(t))))]
      this.start()
    },

    get rep () { return REPERTOIRES.find(r => r.id === this.data.rep) },

    card (k, rep = this.data.rep) { return this.data.cards[rep + '|' + k] },

    due (k, rep) {
      const c = this.card(k, rep)
      return !c || c.due <= Date.now()
    },

    // Counts for the repertoire list.
    stats (rep) {
      const keys = this.positions[rep] || []
      return {
        total: keys.length,
        learned: keys.filter(k => (this.card(k, rep)?.box || 0) >= 3).length,
        due: keys.filter(k => this.due(k, rep)).length
      }
    },

    // Start a line: the one with the most positions due, at random among the best.
    start (rep) {
      if (rep) this.data.rep = rep
      const lines = Object.entries(this.rep.lines).map(([name, text]) => {
        const moves = parse(text)
        return { name, moves, due: myPositions(this.rep, moves).filter(k => this.due(k)).length }
      })
      const most = Math.max(...lines.map(l => l.due))
      const best = lines.filter(l => l.due === most)
      this.line = best[Math.floor(Math.random() * best.length)]
      game = new Chess()
      this.flip = this.rep.side === 'b'
      this.step = 0
      this.misses = 0
      this.comment = ''
      this.coach = null
      this.sync()
      this.advance()
    },

    sync () {
      this.syncBoard()
      this.moves = game.history({ verbose: true }).map(m => /^[KQRBN]/.test(m.san) ? { img: piece(m.color, m.piece), text: m.san.slice(1) } : { img: null, text: m.san })
    },

    // Play the opponent's moves until it's your turn or the line ends.
    advance () {
      if (this.step >= this.line.moves.length) {
        this.state = 'done'
        return
      }
      if (game.turn() === this.rep.side) {
        this.state = 'play'
        this.graded = false
        return
      }
      this.state = 'wait'
      const line = this.line
      setTimeout(() => {
        if (this.line !== line) return
        game.move(this.line.moves[this.step++].san)
        this.sync()
        this.advance()
      }, 600)
    },

    canMove () { return this.state === 'play' },

    move (m) {
      const expected = this.line.moves[this.step]
      const before = game.fen()
      const right = new Chess(before).move(expected.san)
      const played = game.move(m)
      this.sync()
      if (played.from === right.from && played.to === right.to && played.promotion === right.promotion) {
        this.grade(before, true)
        this.comment = '✓ ' + (expected.comment || '')
        this.step++
        this.advance()
      } else {
        this.ask(before)
      }
    },

    // First result for a position: right moves it to the next box, a miss back to box 0.
    grade (fen, right) {
      if (this.graded) return
      this.graded = true
      const k = this.data.rep + '|' + key(fen)
      const c = this.data.cards[k]
      if (!right) {
        this.misses++
        this.data.cards[k] = { box: 0, due: Date.now() }
      } else if (!c || c.due <= Date.now()) {
        const box = Math.min((c?.box || 0) + 1, DAYS.length - 1)
        this.data.cards[k] = { box, due: Date.now() + DAYS[box] * DAY }
      }
    },

    // The coach judges a move that isn't the repertoire's.
    async ask (before) {
      const line = this.line
      const expected = new Chess(before).move(this.line.moves[this.step].san)
      this.state = 'thinking'
      this.comment = ''
      let c
      try {
        c = await Promise.race([judge(Chess, before, game), new Promise((resolve, reject) => setTimeout(reject, 20000))])
      } catch (e) {
        c = { verdict: 'Pas le coup du répertoire', drop: 100, reply: null, text: '' }
      }
      if (this.line !== line) return
      // Stricter than in puzzles: in the opening, small losses matter.
      if (c.drop < 2.5) { // as good: no penalty, but no progress
        this.graded = true
        c.verdict = 'Aussi jouable'
        c.text = 'Le répertoire joue : ' + describe(expected) + '.'
      } else {
        this.grade(before, false)
        if (c.drop < 5) {
          c.verdict = 'Moins précis'
          c.text = 'Le répertoire joue : ' + describe(expected) + '.'
        }
      }
      this.coach = c
      this.state = 'coach'
    },

    showReply (on) {
      this.reveal = on
      this.hint = on && this.coach.reply ? [this.coach.reply.slice(0, 2), this.coach.reply.slice(2, 4)] : []
    },

    // Held button: show the repertoire move, which counts as a miss.
    peek (on) {
      if (this.state !== 'play') return
      if (on) this.grade(game.fen(), false)
      const m = new Chess(game.fen()).move(this.line.moves[this.step].san)
      this.hint = on ? [m.from, m.to] : []
    },

    retry () {
      game.undo()
      this.coach = null
      this.reveal = false
      this.hint = []
      this.sync()
      this.state = 'play'
    }
  }
}
