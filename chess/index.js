const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

function chess () {
  return {
    ...board(),
    data: store.get('chess', { pgn: '', flip: false }),
    ready: false,
    status: '',
    moves: [],
    material: 0, // white minus black

    async init () {
      Alpine.effect(() => store.set('chess', this.data))
      const Chess = await loadChess()
      game = new Chess()
      if (this.data.pgn) game.loadPgn(this.data.pgn)
      this.flip = this.data.flip
      this.sync()
      this.ready = true
    },

    sync () {
      this.syncBoard()
      // Moves with the piece drawn as an image: { img, text }
      this.moves = game.history({ verbose: true }).map(m => /^[KQRBN]/.test(m.san) ? { img: piece(m.color, m.piece), text: m.san.slice(1) } : { img: null, text: m.san })
      this.material = Object.values(this.board).reduce((s, p) => s + (p.color === 'w' ? 1 : -1) * VALUES[p.type], 0)
      const side = game.turn() === 'w' ? 'Blancs' : 'Noirs'
      this.status = game.isCheckmate() ? `Échec et mat : les ${side === 'Blancs' ? 'Noirs' : 'Blancs'} gagnent`
        : game.isStalemate() ? 'Pat : partie nulle'
          : game.isDraw() ? 'Partie nulle'
            : (game.inCheck() ? 'Échec ! ' : '') + `Trait aux ${side}`
      this.data.pgn = game.pgn()
    },

    canMove () { return this.ready && !game.isGameOver() },

    move (m) {
      game.move(m)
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
