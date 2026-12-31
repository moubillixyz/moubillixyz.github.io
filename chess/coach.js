// Coach: Stockfish judges a move and explains what goes wrong.
// Engine: Stockfish.js lite single-threaded (GPL-3, see engine/Copying.txt), run in a web worker.
const ENGINE = new URL('engine/stockfish-19-lite-single.js', document.currentScript.src)
offline(ENGINE, ENGINE.href.replace('.js', '.wasm'))
const NAMES = { p: 'un pion', n: 'un cavalier', b: 'un fou', r: 'une tour', q: 'la dame', k: 'le roi' }
const PIECE_NAMES = { p: 'pion', n: 'cavalier', b: 'fou', r: 'tour', q: 'dame', k: 'roi' }
let worker
let queue = Promise.resolve()

// Best lines for the side to move: [{ cp, mate, pv: ['e2e4', ...] }]. Scores are from the side to move.
function analyse (fen, depth = 14, multipv = 1) {
  queue = queue.then(() => new Promise(resolve => {
    worker ||= new Worker(ENGINE)
    const lines = []
    worker.onmessage = ({ data }) => {
      const m = data.match(/ multipv (\d+) .*score (cp|mate) (-?\d+).* pv (.+)/)
      if (m) lines[m[1] - 1] = { [m[2]]: +m[3], pv: m[4].split(' ') }
      if (data.startsWith('bestmove')) resolve(lines)
    }
    worker.postMessage('setoption name MultiPV value ' + multipv)
    worker.postMessage('position fen ' + fen)
    worker.postMessage('go depth ' + depth)
  }))
  return queue
}

// Winning chances in % for the side to move (the formula lichess uses).
function win (line) {
  if (line.mate !== undefined) return line.mate > 0 ? 100 : 0
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * line.cp)) - 1)
}

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

// Judge the move just played in `game` (chess.js), from the position `before` (FEN).
// Returns { verdict, drop, reply, text }: reply is the opponent's best answer (uci) when the move is bad.
async function judge (Chess, before, game) {
  const [best] = await analyse(before)
  const [answer] = await analyse(game.fen())
  const mine = 100 - win(answer) // the engine answers for the opponent
  const drop = win(best) - mine
  const verdict = drop < 5 ? 'Aussi juste ✓' : drop < 20 ? 'Pas le meilleur' : drop < 35 ? 'Erreur' : 'Gaffe'
  if (drop < 5) return { verdict, drop, reply: null, text: '' }
  return { verdict, drop, reply: answer.pv[0], text: explain(Chess, game, answer, best, drop) }
}

// A move in words: "cavalier prend en f7, échec".
function describe (move, check) {
  return PIECE_NAMES[move.piece] + (move.captured ? ' prend en ' : ' en ') + move.to + (check ? ', échec' : '')
}

// Plain words from the engine's line: the reply, then mate, the biggest loss, or what was missed.
function explain (Chess, game, answer, best, drop) {
  const g = new Chess(game.fen())
  const me = g.turn() === 'w' ? 'b' : 'w'
  const reply = g.move(uci(answer.pv[0]))
  const text = 'Réponse : ' + describe(reply, g.inCheck()) + '. '
  if (answer.mate > 0) return text + `Permet un mat en ${answer.mate}.`
  // Follow the line a few moves and count what each side loses.
  const lost = reply.captured ? [reply.captured] : []
  const won = []
  for (const m of answer.pv.slice(1, 6)) {
    const move = g.move(uci(m))
    if (move.captured) (move.color === me ? won : lost).push(move.captured)
  }
  const balance = lost.reduce((s, p) => s + VALUE[p], 0) - won.reduce((s, p) => s + VALUE[p], 0)
  lost.sort((a, b) => VALUE[b] - VALUE[a]) // biggest loss first
  if (balance > 0) return text + 'Vous perdez ' + NAMES[lost[0]] + (balance > VALUE[lost[0]] ? ' et plus' : '') + '.'
  if (best.mate > 0) return text + `Il y avait un mat en ${best.mate}.`
  return text + (drop < 20 ? "Vous gardez l'avantage, mais il y avait plus fort." : 'Votre position devient nettement moins bonne.')
}
