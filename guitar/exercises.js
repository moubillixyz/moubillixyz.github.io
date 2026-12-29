// The exercises. Add yours: each list below is free to extend.

// frets: one character per string, low E first. x = not played, 0 = open.
// fingers: 1 index, 2 middle, 3 ring, 4 little finger. The same finger twice is a barre.
const CHORDS = {
  C: { fr: 'Do', frets: 'x32010', fingers: '032010' },
  D: { fr: 'Ré', frets: 'xx0232', fingers: '000132' },
  E: { fr: 'Mi', frets: '022100', fingers: '023100' },
  G: { fr: 'Sol', frets: '320003', fingers: '210003' },
  A: { fr: 'La', frets: 'x02220', fingers: '001230' },
  Em: { fr: 'Mi m', frets: '022000', fingers: '023000' },
  Am: { fr: 'La m', frets: 'x02210', fingers: '002310' },
  Dm: { fr: 'Ré m', frets: 'xx0231', fingers: '000231' },
  E7: { fr: 'Mi 7', frets: '020100', fingers: '020100' },
  A7: { fr: 'La 7', frets: 'x02020', fingers: '002030' },
  D7: { fr: 'Ré 7', frets: 'xx0212', fingers: '000213' },
  B7: { fr: 'Si 7', frets: 'x21202', fingers: '021304' },
  F: { fr: 'Fa', frets: '133211', fingers: '134211' },
  Bm: { fr: 'Si m', frets: 'x24432', fingers: '013421' }
}

// Chord changes found in many songs, one chord per bar: first back and forth between two chords, then series of four.
const CHANGES = [
  { chords: 'Em G', hint: 'Deux accords cousins, avec deux notes en commun.' },
  { chords: 'G C', hint: 'Le va-et-vient de base du folk. Tous les doigts bougent.' },
  { chords: 'C Am', hint: 'Seul l’annulaire se déplace : garde l’index et le majeur posés.' },
  { chords: 'Am Em', hint: 'Lève l’index, puis décale les deux autres doigts d’une corde.' },
  { chords: 'Em C', hint: 'Du sombre au clair, avec deux notes en commun.' },
  { chords: 'G D', hint: 'Un grand classique du folk et du rock. Vise les cordes aiguës.' },
  { chords: 'D A', hint: 'Le même classique, un peu plus lumineux. Petits mouvements de doigts.' },
  { chords: 'A E', hint: 'Les deux accords de base du rock et du blues en La · A.' },
  { chords: 'D Em', hint: 'Deux accords voisins, sans aucune note en commun : tout change.' },
  { chords: 'E Am', hint: 'La même forme de main, décalée d’une corde. Tension puis repos.' },
  { chords: 'Am Dm', hint: 'Deux accords mineurs, ambiance mélancolique.' },
  { chords: 'Dm C', hint: 'Deux accords voisins : on descend d’un ton.' },
  { chords: 'E7 A', hint: 'Tension puis repos : le premier accord appelle le second.' },
  { chords: 'A7 D', hint: 'Tension puis repos, très courant en folk et en country.' },
  { chords: 'D7 G', hint: 'Tension puis repos : la fin de beaucoup de chansons.' },
  { chords: 'B7 E', hint: 'Tension puis repos, typique du blues. Le majeur ne bouge pas.' },
  { chords: 'B7 Em', hint: 'Tension puis repos, en mineur. Le majeur ne bouge pas.' },
  { chords: 'F C', hint: 'L’entraînement au barré : pose-le, puis relâche la main.' },
  { chords: 'F Am', hint: 'Barré puis accord ouvert, avec deux notes en commun.' },
  { chords: 'F G', hint: 'Deux accords voisins : on monte d’un ton en quittant le barré.' },
  { chords: 'Dm F', hint: 'Deux accords cousins, avec deux notes en commun. Prépare le barré.' },
  { chords: 'Bm G', hint: 'Barré puis accord ouvert, avec deux notes en commun.' },
  { chords: 'Bm D', hint: 'Deux accords cousins : le mineur barré et son majeur.' },
  { chords: 'Bm A', hint: 'Deux accords voisins : on descend d’un ton en quittant le barré.' },

  { chords: 'G D Em C', hint: 'La suite la plus connue de la pop. Sans barré.' },
  { chords: 'C G Am F', hint: 'La même suite pop, en Do · C. Le barré arrive à la fin.' },
  { chords: 'D A Bm G', hint: 'La même suite pop, en Ré · D, avec un barré au milieu.' },
  { chords: 'Em C G D', hint: 'Les mêmes accords pop, en partant du mineur : plus sombre.' },
  { chords: 'Am F C G', hint: 'Départ mineur aussi, avec un barré à placer vite.' },
  { chords: 'G Em C D', hint: 'La suite des slows des années 50. Sans barré.' },
  { chords: 'C Am F G', hint: 'La suite des slows des années 50, en Do · C.' },
  { chords: 'Am G F E', hint: 'La descente du flamenco, dite cadence andalouse.' },
  { chords: 'Em C Am B7', hint: 'Suite mineure : le dernier accord crée la tension qui ramène au début.' }
]

// One bar of strumming, two strokes per beat: B = down (bas), H = up (haut), . = the hand moves without playing.
const STRUMS = [
  { name: 'Noires', hint: 'Un coup vers le bas par temps, pour se caler.', strokes: 'B.B.B.B.' },
  { name: 'Croches', hint: 'Bas sur le temps, haut entre les temps.', strokes: 'BHBHBHBH' },
  { name: 'Une noire, deux croches', hint: 'Long, court-court : le rythme folk de base.', strokes: 'B.BHB.BH' },
  { name: 'Feu de camp', hint: 'Il accompagne des centaines de chansons. Rien sur le 3.', strokes: 'B.BH.HBH' },
  { name: 'Feu de camp court', hint: 'Le même sans le dernier coup : le temps de changer d’accord.', strokes: 'B.BH.HB.' },
  { name: 'Ballade', hint: 'Peu de coups : laisse sonner le premier.', strokes: 'B...B.BH' },
  { name: 'Syncope', hint: 'Rien sur le 2, le coup arrive juste après.', strokes: 'B..HBHB.' },
  { name: 'Temps 2 et 4', hint: 'Comme la caisse claire d’une batterie.', strokes: '..B...B.' },
  { name: 'Contretemps', hint: 'Seulement entre les temps, vers le haut, façon ska et reggae.', strokes: '.H.H.H.H' }
]

// The same frets on several strings, one string after the other.
const across = (strings, frets) => strings.flatMap(s => frets.map(f => `${s}:${f}`)).join(' ')

// Notes as string:fret, two per beat. String 6 is the low E.
const FINGERS = [
  { name: 'Chromatique', hint: 'Cases 5 6 7 8, un doigt par case. Médiator : bas, haut, bas, haut.', notes: across([6, 5, 4, 3, 2, 1], [5, 6, 7, 8]) },
  { name: 'Chromatique retour', hint: 'Cases 8 7 6 5 : pose les quatre doigts, puis lève-les un par un.', notes: across([1, 2, 3, 4, 5, 6], [8, 7, 6, 5]) },
  { name: 'Araignée', hint: 'Cases 5 7 6 8 : index, annulaire, majeur, auriculaire.', notes: across([6, 5, 4, 3, 2, 1], [5, 7, 6, 8]) },
  { name: 'Médiator', hint: 'Main droite seule : bas, haut, bas, haut.', notes: across([6, 5, 4, 3, 2, 1], [0, 0, 0, 0]) },
  { name: 'Saut de cordes', hint: 'Main droite seule, sans regarder.', notes: '6:0 4:0 5:0 3:0 4:0 2:0 3:0 1:0' },
  { name: 'Pentatonique de La m · Am', hint: 'La gamme des solos de blues et de rock.', notes: '6:5 6:8 5:5 5:7 4:5 4:7 3:5 3:7 2:5 2:8 1:5 1:8 1:8 1:5 2:8 2:5 3:7 3:5 4:7 4:5 5:7 5:5 6:8 6:5' },
  { name: 'Gamme de Do · C', hint: 'Do ré mi fa sol la si do, et retour.', notes: '5:3 4:0 4:2 4:3 3:0 3:2 2:0 2:1 2:1 2:0 3:2 3:0 4:3 4:2 4:0 5:3' },
  { name: 'Arpège La m · Am, Do · C', hint: 'Garde l’accord posé, laisse sonner.', notes: '5:0 4:2 3:2 2:1 1:0 2:1 3:2 4:2 5:3 4:2 3:0 2:1 1:0 2:1 3:0 4:2' }
]
