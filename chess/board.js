// Shared by the chess pages: chess.js, the board state and moving pieces by tapping.
const CHESS = new URL('../vendor/chess.js', document.currentScript.src)
const PIECES = new URL('pieces/', document.currentScript.src) // RhosGFX (CC0), turned to greys
const FILES = 'abcdefgh'
offline(CHESS, ...['w', 'b'].flatMap(c => [...'kqrbnp'].map(p => piece(c, p))))

// The chess.js game lives outside Alpine: its private fields don't work through Alpine's reactive proxy.
let game

// 'e7e8q' -> { from: 'e7', to: 'e8', promotion: 'q' }
function uci (m) { return { from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] } }

async function loadChess () { return (await import(CHESS)).Chess }

// Image of a piece, e.g. piece('w', 'n') -> .../pieces/wN.svg
function piece (color, type) { return PIECES + color + type.toUpperCase() + '.svg' }

// Board state and tapping. The page adds canMove() and move({ from, to, promotion }).
function board () {
  return {
    board: {}, // square name -> { type, color }
    sel: null,
    targets: [],
    last: [],
    check: null,
    turn: 'w',
    promo: null, // pending promotion { from, to }
    flip: false,
    piece,

    // Copy the game position into reactive fields after every change.
    syncBoard () {
      this.board = Object.fromEntries(game.board().flat().filter(Boolean).map(p => [p.square, p]))
      this.turn = game.turn()
      const last = game.history({ verbose: true }).at(-1)
      this.last = last ? [last.from, last.to] : []
      this.check = game.inCheck() ? Object.keys(this.board).find(sq => this.board[sq].type === 'k' && this.board[sq].color === game.turn()) : null
      this.sel = null
      this.targets = []
    },

    // The 64 squares in display order, from the top left.
    squares () {
      const sq = []
      for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) sq.push(FILES[f] + (r + 1))
      return this.flip ? sq.reverse() : sq
    },

    tap (sq) {
      if (this.promo || !this.canMove()) return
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
      if (game.moves({ square: from, verbose: true }).some(m => m.to === to && m.promotion)) this.promo = { from, to }
      else this.move({ from, to })
    },

    promote (type) {
      const m = { ...this.promo, promotion: type }
      this.promo = null
      this.move(m)
    }
  }
}
