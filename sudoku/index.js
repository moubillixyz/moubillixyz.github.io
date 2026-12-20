const QQWING = 'https://cdn.jsdelivr.net/npm/qqwing@1.3.4/+esm'
// id: key of saved games and stats. qqwing: QQWing difficulty code. givens: clues added to reach this count.
const LEVELS = [
  { id: 1, name: 'Très facile', qqwing: 1, givens: 38 },
  { id: 5, name: 'Facile', qqwing: 1 },
  { id: 2, name: 'Assez facile', qqwing: 2 },
  { id: 3, name: 'Moyen', qqwing: 3 },
  { id: 4, name: 'Difficile', qqwing: 4 }
]

// For each cell 0..80, the 20 cells in the same row, column or box.
const PEERS = [...Array(81).keys()].map(i => [...Array(81).keys()].filter(j => j !== i && (
  Math.floor(j / 9) === Math.floor(i / 9) ||
  j % 9 === i % 9 ||
  (Math.floor(j / 27) === Math.floor(i / 27) && Math.floor(j % 9 / 3) === Math.floor(i % 9 / 3))
)))

// The row, column and box of cell i, as 3 lists of 9 cells.
function units (i) {
  const r = Math.floor(i / 9), c = i % 9, box = Math.floor(r / 3) * 27 + Math.floor(c / 3) * 3
  return [0, 1, 2].map(u => [...Array(9).keys()].map(k => [r * 9 + k, k * 9 + c, box + Math.floor(k / 3) * 9 + k % 3][u]))
}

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
    flash: [], // cells of a just completed row, column or box

    init () {
      Alpine.effect(() => store.set('sudoku', this.data))
      setInterval(() => {
        const g = this.data.game
        if (g && !g.solved && !document.hidden) g.seconds++
      }, 1000)
    },

    get game () { return this.data.game },

    levelName (id) { return LEVELS.find(l => l.id === id).name },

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
      } while (q.getDifficulty() !== LEVELS.find(l => l.id === level).qqwing)
      q.setPrintStyle(QQWing.PrintStyle.ONE_LINE)
      const puzzle = [...q.getPuzzleString().trim()], solution = q.getSolutionString().trim()
      // QQWing puzzles are minimal (about 25 givens): the easiest level gets more.
      const givens = LEVELS.find(l => l.id === level).givens || 0
      while (puzzle.filter(c => c !== '.').length < givens) {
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
        flash: this.flash.includes(i),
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
      const done = units(i).filter(u => u.every(j => String(g.values[j]) === g.solution[j])).flat()
      if (done.length) {
        this.flash = done
        setTimeout(() => { this.flash = [] }, 800)
      }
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
