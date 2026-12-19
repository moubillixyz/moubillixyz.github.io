// Comprendre: plain words for each move of a puzzle solution.
// Rules on the board find the tactic (fork, pin...), Stockfish finds threats and defences.
const THE = { p: 'le pion', n: 'le cavalier', b: 'le fou', r: 'la tour', q: 'la dame', k: 'le roi' }
const RAYS = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] }
RAYS.q = [...RAYS.b, ...RAYS.r]

const GLOSSARY = {
  fork: 'Une pièce attaque deux pièces à la fois : l\'adversaire ne peut en sauver qu\'une.',
  pin: 'Une pièce ne peut pas bouger sans exposer une pièce plus importante derrière elle.',
  skewer: 'Une pièce importante est attaquée et doit s\'écarter : celle qui est derrière tombe.',
  discoveredAttack: 'Une pièce bouge et démasque l\'attaque d\'une autre pièce derrière elle.',
  hangingPiece: 'Une pièce n\'est pas défendue : on la prend gratuitement.',
  sacrifice: 'On donne du matériel pour gagner plus ensuite, ou pour mater.',
  deflection: 'On force une pièce adverse à quitter une case ou une ligne qu\'elle défend.',
  attraction: 'On force une pièce adverse, souvent le roi, à venir sur une case où elle sera attaquée.',
  backRankMate: 'Mat par une tour ou la dame sur la dernière rangée, le roi enfermé par ses propres pions.',
  promotion: 'Un pion arrive sur la dernière rangée et devient une dame (ou une autre pièce).',
  mateIn1: 'Un coup suffit pour mater.',
  mateIn2: 'Mat en deux coups, quoi que fasse l\'adversaire.',
  mateIn3: 'Mat en trois coups, quoi que fasse l\'adversaire.'
}

const worth = type => type === 'k' ? 100 : VALUE[type] // the king is worth everything
const other = color => color === 'w' ? 'b' : 'w'
const PLURAL = { p: 'pions', n: 'cavaliers', b: 'fous', r: 'tours', q: 'dames' }
const feminine = type => 'rq'.includes(type)
const e = type => feminine(type) ? 'e' : '' // "prise", "défendue"
// 'le roi et la tour', or 'les deux tours'
const list = pieces => pieces.length === 2 && pieces[0].type === pieces[1].type ? 'les deux ' + PLURAL[pieces[0].type] : pieces.map(p => THE[p.type]).join(' et ')

// A position in words, for the side `color`, from its winning chances in %.
function level (w) {
  return w >= 90 ? 'gagnante' : w >= 70 ? 'nettement meilleure' : w >= 58 ? 'un peu meilleure' : w > 42 ? 'équilibrée' : w >= 30 ? 'un peu moins bonne' : 'mauvaise'
}

// Enemy pieces worth attacking from `from`: the king, a bigger piece, or one left undefended.
function targets (g, from, color) {
  const attacker = g.get(from)
  return g.board().flat().filter(p => p && p.color !== color &&
    g.attackers(p.square, color).includes(from) &&
    (p.type === 'k' || VALUE[p.type] > VALUE[attacker.type] || !g.attackers(p.square, other(color)).length))
}

// Pin or skewer by the sliding piece on `sq`: two enemy pieces in a row on one of its lines.
function line (g, sq) {
  const me = g.get(sq)
  for (const [df, dr] of RAYS[me.type] || []) {
    const found = []
    let f = FILES.indexOf(sq[0]) + df
    let r = +sq[1] + dr
    while (f >= 0 && f < 8 && r >= 1 && r <= 8 && found.length < 2) {
      const p = g.get(FILES[f] + r)
      if (p) found.push(p)
      f += df
      r += dr
    }
    const [a, b] = found
    if (!b || a.color === me.color || b.color === me.color) continue
    if (worth(a.type) > worth(b.type)) {
      if (b.type !== 'p') return `Enfilade : ${THE[me.type]} attaque ${THE[a.type]}, ${THE[b.type]} est derrière.`
    } else if (a.type !== 'p' && worth(b.type) > worth(a.type)) return `Clouage : ${THE[me.type]} cloue ${THE[a.type]} contre ${THE[b.type]}.`
  }
}

// Explain move number i of the solution (moves in uci, the first one is the opponent's).
// Returns { title, text, marks }: marks are squares to frame on the board.
async function understand (Chess, fen, solution, i) {
  const g = new Chess(fen)
  solution.slice(0, i).forEach(m => g.move(uci(m)))
  const before = g.fen()
  const move = g.move(uci(solution[i]))
  const mine = i % 2 === 1
  const title = (mine ? 'Vous : ' : 'Adversaire : ') + (g.isCheckmate() ? describe(move) + ', mat' : describe(move, g.inCheck()))
  const text = []
  let marks = []

  if (i === 0) { // the opponent's mistake that makes the puzzle
    const [was] = await analyse(before, 12)
    const [now] = await analyse(g.fen(), 12)
    const [a, b] = [level(100 - win(was)), level(win(now))]
    text.push(a === b ? `L'erreur adverse. Votre position, déjà ${a}, s'améliore encore.` : `L'erreur adverse. Votre position était ${a}, elle devient ${b}.`)
  } else if (!mine) { // the opponent's answer: forced, or the best defence
    const legal = new Chess(before).moves().length
    if (legal === 1) text.push(new Chess(before).inCheck() ? 'Seul coup pour sortir de l\'échec.' : 'Seul coup légal.')
    else {
      const lines = await analyse(before, 12, 3)
      const played = lines.find(l => l.pv[0] === solution[i])
      const alt = lines.find(l => l.pv[0] !== solution[i])
      if (alt && (!played || win(played) - win(alt) > 10)) {
        const t = new Chess(before)
        const a = t.move(uci(alt.pv[0]))
        let s = 'Meilleure défense. Si ' + describe(a, t.inCheck())
        if (alt.pv[1]) {
          const b = t.move(uci(alt.pv[1]))
          s += ', alors ' + describe(b, t.inCheck())
        }
        text.push(s + (alt.mate < 0 ? `, et mat en ${-alt.mate}.` : '.'))
      } else text.push('Meilleure défense : les autres ne valent pas mieux.')
    }
  } else { // your move: what it does
    const b = new Chess(before)
    const me = move.color
    if (move.captured) text.push('Prend ' + NAMES[move.captured] + (g.isCheckmate() || b.attackers(move.to, other(me)).length ? '.' : `, qui n'était pas défendu${e(move.captured)}.`))
    if (g.isCheckmate()) text.push('Échec et mat : le roi ne peut ni fuir, ni prendre, ni être protégé.')
    if (move.promotion) text.push('Promotion en ' + PIECE_NAMES[move.promotion] + '.')
    if (!g.isCheckmate()) {
      const hit = targets(g, move.to, me)
      if (hit.length >= 2) {
        text.push(`Fourchette : ${THE[move.piece]} attaque ${list(hit)}.`)
        marks = hit.map(p => p.square)
      }
      // Other pieces that attack something new: the moved piece unmasked them.
      for (const p of g.board().flat().filter(p => p && p.color === me && p.square !== move.to)) {
        const now = targets(g, p.square, me).filter(t => !b.attackers(t.square, me).includes(p.square))
        if (now.length) {
          text.push(`Attaque à la découverte : ${THE[p.type]} attaque ${list(now)}.`)
          marks.push(...now.map(t => t.square))
        }
      }
      const pin = line(g, move.to)
      if (pin) text.push(pin)
      // Left where it can be taken: a sacrifice.
      const takers = g.attackers(move.to, other(me)).map(sq => VALUE[g.get(sq).type])
      if (takers.length && (Math.min(...takers) < VALUE[move.piece] || !g.attackers(move.to, me).length) && VALUE[move.piece] >= 3 && VALUE[move.piece] > (move.captured ? VALUE[move.captured] : 0)) {
        text.push(`Sacrifice : ${THE[move.piece]} peut être pris${e(move.piece)}, mais la suite le justifie.`)
      }
      if (g.inCheck()) text.push('Échec : l\'adversaire doit d\'abord parer.')
      else if (i < solution.length - 1) {
        // Let the opponent pass: what would you play next? That's the threat.
        const parts = g.fen().split(' ')
        parts[1] = me
        parts[3] = '-'
        try {
          const t = new Chess(parts.join(' '))
          const [threat] = await analyse(t.fen(), 12)
          const m = t.move(uci(threat.pv[0]))
          if (threat.mate > 0) text.push(`Menace : ${describe(m, t.inCheck())}, mat en ${threat.mate}.`)
          else if (m.captured || m.promotion) text.push(`Menace : ${describe(m, t.inCheck())}${m.promotion ? ', promotion' : ''}.`)
          if (threat.mate > 0 || m.captured || m.promotion) marks = [m.from, m.to]
        } catch (e) {}
      }
    }
  }

  if (i === solution.length - 1) text.push(await balance(Chess, fen, solution, g))
  return { title, text: text.join(' '), marks }
}

// End of the solution: what you won, and the position.
async function balance (Chess, fen, solution, g) {
  if (g.isCheckmate()) return 'Bilan : mat.'
  const t = new Chess(fen)
  t.move(uci(solution[0]))
  const me = t.turn()
  const won = []
  const lost = []
  for (const m of solution.slice(1)) {
    const move = t.move(uci(m))
    if (move.captured) (move.color === me ? won : lost).push(move.captured)
    if (move.promotion) (move.color === me ? won : lost).push(move.promotion)
  }
  const sum = l => l.reduce((s, p) => s + VALUE[p], 0)
  const [end] = await analyse(g.fen(), 12)
  const position = 'position ' + level(100 - win(end)) // the opponent is to move
  if (sum(won) <= sum(lost)) return `Bilan : pas de matériel gagné, mais ${position}.`
  const named = l => l.sort((a, b) => VALUE[b] - VALUE[a]).map(p => NAMES[p]).join(' et ')
  return 'Bilan : vous gagnez ' + named(won) + (lost.length ? ' contre ' + named(lost) : '') + `, ${position}.`
}
