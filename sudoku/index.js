const QQWING = 'https://cdn.jsdelivr.net/npm/qqwing@1.3.4/+esm'
const LEVELS = { 1: 'Très facile', 2: 'Facile', 3: 'Moyen', 4: 'Difficile' } // QQWing difficulty codes

// For each cell 0..80, the 20 cells in the same row, column or box.
const PEERS = [...Array(81).keys()].map(i => [...Array(81).keys()].filter(j => j !== i && (
  Math.floor(j / 9) === Math.floor(i / 9) ||
  j % 9 === i % 9 ||
  (Math.floor(j / 27) === Math.floor(i / 27) && Math.floor(j % 9 / 3) === Math.floor(i % 9 / 3))
)))

function time (s) {
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}

function sudoku () {
  return {
    LEVELS,
    data: store.get('sudoku', { game: null, stats: {} }),
    sel: null,
    pencil: false,
    busy: false,
    history: [], // snapshots for undo, not saved

    init () {
      Alpine.effect(() => store.set('sudoku', this.data))
      setInterval(() => {
        const g = this.data.game
        if (g && !g.solved && !document.hidden) g.seconds++
      }, 1000)
    },

    get game () { return this.data.game },

    async newGame (level) {
      const g = this.game
      if (g && !g.solved && g.values.some((v, i) => v && !this.given(i)) && !confirm('Abandonner la partie en cours ?')) return
      this.busy = true
      const { default: QQWing } = await import(QQWING)
      let q
      do {
        q = new QQWing()
        q.setRecordHistory(true)
        q.generatePuzzle()
        q.solve()
      } while (q.getDifficulty() !== level)
      q.setPrintStyle(QQWing.PrintStyle.ONE_LINE)
      const puzzle = [...q.getPuzzleString().trim()], solution = q.getSolutionString().trim()
      // QQWing puzzles are minimal (about 25 givens): give more for the easiest level.
      while (level === 1 && puzzle.filter(c => c !== '.').length < 38) {
        const i = Math.floor(Math.random() * 81)
        puzzle[i] = solution[i]
      }
      this.data.game = {
        level,
        puzzle: puzzle.join(''),
        solution,
        values: puzzle.map(c => c === '.' ? 0 : +c),
        notes: Array(81).fill(''),
        seconds: 0,
        solved: false
      }
      this.sel = null
      this.history = []
      this.busy = false
    },

    given (i) { return this.game.puzzle[i] !== '.' },

    conflict (i) {
      const v = this.game.values[i]
      return v && PEERS[i].some(j => this.game.values[j] === v)
    },

    cellClass (i) {
      const v = this.game.values
      return {
        given: this.given(i),
        conflict: this.conflict(i),
        sel: i === this.sel,
        same: this.sel !== null && v[i] && v[i] === v[this.sel] && i !== this.sel,
        peer: this.sel !== null && PEERS[this.sel].includes(i),
        'box-r': i % 9 === 2 || i % 9 === 5,
        'box-b': Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5
      }
    },

    // d: 1..9, or 0 to erase.
    input (d) {
      const g = this.game, i = this.sel
      if (!g || g.solved || i === null || this.given(i)) return
      this.history.push(JSON.stringify([g.values, g.notes]))
      if (this.pencil && d) {
        g.values[i] = 0
        g.notes[i] = g.notes[i].includes(d) ? g.notes[i].replace(d, '') : [...g.notes[i] + d].sort().join('')
        return
      }
      g.values[i] = g.values[i] === d ? 0 : d
      g.notes[i] = ''
      if (d) PEERS[i].forEach(j => { g.notes[j] = g.notes[j].replace(d, '') })
      if (g.values.join('') === g.solution) this.solved()
    },

    undo () {
      if (this.game.solved || !this.history.length) return
      [this.game.values, this.game.notes] = JSON.parse(this.history.pop())
    },

    solved () {
      const g = this.game, s = this.data.stats[g.level] || { solved: 0, best: null }
      g.solved = true
      g.record = s.best === null || g.seconds < s.best
      this.sel = null
      this.data.stats[g.level] = { solved: s.solved + 1, best: Math.min(s.best ?? Infinity, g.seconds) }
    },

    key (e) {
      if (e.key >= '1' && e.key <= '9') this.input(+e.key)
      else if (e.key === 'Backspace' || e.key === 'Delete') this.input(0)
      else if (e.key === 'z' && e.ctrlKey) this.undo()
      else if (e.key === 'p') this.pencil = !this.pencil
    },

    done (d) { return this.game.values.filter(v => v === d).length >= 9 },

    time
  }
}
