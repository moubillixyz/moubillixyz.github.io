const CHESS = 'https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm'
const GLYPHS = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const FILES = 'abcdefgh'

// The chess.js game lives outside Alpine: its private fields don't work through Alpine's reactive proxy.
let game

function glyph (type) { return GLYPHS[type] + '\uFE0E' } // \uFE0E: text style, not emoji

function chess () {
  return {
    data: store.get('chess', { pgn: '', flip: false }),
    ready: false,
    board: {}, // square name -> { type, color }
    sel: null,
    targets: [],
    last: [],
    check: null,
    status: '',
    moves: [],
    material: 0, // white minus black
    promo: null, // pending promotion move { from, to }
    glyph,

    async init () {
      Alpine.effect(() => store.set('chess', this.data))
      const { Chess } = await import(CHESS)
      game = new Chess()
      if (this.data.pgn) game.loadPgn(this.data.pgn)
      this.sync()
      this.ready = true
    },

    // Copy the game state into reactive fields after every change.
    sync () {
      this.board = Object.fromEntries(game.board().flat().filter(Boolean).map(p => [p.square, p]))
      const history = game.history({ verbose: true })
      this.last = history.length ? [history.at(-1).from, history.at(-1).to] : []
      this.moves = history.map(m => m.san.replace(/[KQRBN]/g, c => glyph(c.toLowerCase())))
      this.material = Object.values(this.board).reduce((s, p) => s + (p.color === 'w' ? 1 : -1) * VALUES[p.type], 0)
      const side = game.turn() === 'w' ? 'Blancs' : 'Noirs'
      this.check = game.inCheck() ? Object.keys(this.board).find(sq => this.board[sq].type === 'k' && this.board[sq].color === game.turn()) : null
      this.status = game.isCheckmate() ? `Échec et mat : les ${side === 'Blancs' ? 'Noirs' : 'Blancs'} gagnent`
        : game.isStalemate() ? 'Pat : partie nulle'
          : game.isDraw() ? 'Partie nulle'
            : (game.inCheck() ? 'Échec ! ' : '') + `Trait aux ${side}`
      this.data.pgn = game.pgn()
      this.sel = null
      this.targets = []
    },

    // The 64 squares in display order, from the top left.
    get squares () {
      const sq = []
      for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) sq.push(FILES[f] + (r + 1))
      return this.data.flip ? sq.reverse() : sq
    },

    tap (sq) {
      if (!this.ready || this.promo || game.isGameOver()) return
      if (this.targets.includes(sq)) return this.play(this.sel, sq)
      const p = this.board[sq]
      if (p && p.color === game.turn() && sq !== this.sel) {
        this.sel = sq
        this.targets = game.moves({ square: sq, verbose: true }).map(m => m.to)
      } else {
        this.sel = null
        this.targets = []
      }
    },

    play (from, to) {
      if (game.moves({ square: from, verbose: true }).some(m => m.to === to && m.promotion)) {
        this.promo = { from, to }
        return
      }
      game.move({ from, to })
      this.sync()
    },

    promote (type) {
      game.move({ ...this.promo, promotion: type })
      this.promo = null
      this.sync()
    },

    undo () {
      this.promo = null
      game.undo()
      this.sync()
    },

    reset () {
      if (this.moves.length && !game.isGameOver() && !confirm('Recommencer une partie ?')) return
      game.reset()
      this.sync()
    }
  }
}
