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
  { chords: 'C D', hint: 'Deux accords voisins : on monte d’un ton.' },
  { chords: 'Am G', hint: 'Deux accords voisins : on descend d’un ton.' },
  { chords: 'Am D', hint: 'Deux accords qui tournent en boucle, couleur latine et funk.' },
  { chords: 'A7 Dm', hint: 'Tension puis repos, en mineur.' },
  { chords: 'E7 Am', hint: 'Tension puis repos, en mineur. Très courant.' },

  { chords: 'G D Em C', hint: 'La suite la plus connue de la pop. Sans barré.' },
  { chords: 'C G Am F', hint: 'La même suite pop, en Do · C. Le barré arrive à la fin.' },
  { chords: 'D A Bm G', hint: 'La même suite pop, en Ré · D, avec un barré au milieu.' },
  { chords: 'Em C G D', hint: 'Les mêmes accords pop, en partant du mineur : plus sombre.' },
  { chords: 'Am F C G', hint: 'Départ mineur aussi, avec un barré à placer vite.' },
  { chords: 'G Em C D', hint: 'La suite des slows des années 50. Sans barré.' },
  { chords: 'C Am F G', hint: 'La suite des slows des années 50, en Do · C.' },
  { chords: 'Am G F E', hint: 'La descente du flamenco, dite cadence andalouse.' },
  { chords: 'Em C Am B7', hint: 'Suite mineure : le dernier accord crée la tension qui ramène au début.' },
  { chords: 'A D E D', hint: 'Le moteur du rock des années 60. Sans barré.' },
  { chords: 'G D Am C', hint: 'Folk-rock tranquille. Sans barré.' },
  { chords: 'Am Dm E7 Am', hint: 'Suite mineure : départ, détour, tension, repos.' },
  { chords: 'Am C D F', hint: 'Montée depuis un accord mineur, façon vieille ballade folk.' },
  { chords: 'D Bm G A', hint: 'La suite des slows des années 50, en Ré · D.' },
  { chords: 'Bm G D A', hint: 'La suite pop en partant du mineur, avec le barré au début.' }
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
  { name: 'Contretemps', hint: 'Seulement entre les temps, vers le haut, façon ska et reggae.', strokes: '.H.H.H.H' },
  { name: 'Deux croches, une noire', hint: 'Court-court, long.', strokes: 'BHB.BHB.' },
  { name: 'Noires avec élan', hint: 'Des noires, et un petit coup vers le haut pour relancer.', strokes: 'B.B.B.BH' },
  { name: 'Pop rock', hint: 'Rien sur le 3, la main relance juste après.', strokes: 'B.B..HBH' },
  { name: 'Trois-trois-deux', hint: 'Rythme latin, repris dans beaucoup de tubes. Compte 3, 3, 2.', strokes: 'B..H..B.' },
  { name: 'Temps 2 et 4 muets', hint: 'Sur le 2 et le 4, la main descend sans toucher les cordes.', strokes: 'BH.HBH.H' }
]

// The same frets on several strings, one string after the other.
const across = (strings, frets) => strings.flatMap(s => frets.map(f => `${s}:${f}`)).join(' ')

// Notes as string:fret, two per beat. String 6 is the low E.
const FINGERS = [
  { name: 'Chromatique', hint: 'Cases 5 6 7 8, un doigt par case. Médiator : bas, haut, bas, haut.', notes: across([6, 5, 4, 3, 2, 1], [5, 6, 7, 8]) },
  { name: 'Chromatique retour', hint: 'Cases 8 7 6 5 : pose les quatre doigts, puis lève-les un par un.', notes: across([1, 2, 3, 4, 5, 6], [8, 7, 6, 5]) },
  { name: 'Araignée', hint: 'Cases 5 7 6 8 : index, annulaire, majeur, auriculaire.', notes: across([6, 5, 4, 3, 2, 1], [5, 7, 6, 8]) },
  { name: 'Araignée sur deux cordes', hint: 'Cases 5 6 7 8 et retour, un doigt par case, en changeant de corde à chaque note.', notes: '6:5 5:6 6:7 5:8 6:8 5:7 6:6 5:5 4:5 3:6 4:7 3:8 4:8 3:7 4:6 3:5 2:5 1:6 2:7 1:8 2:8 1:7 2:6 1:5' },
  { name: 'Petits doigts', hint: 'Cases 7 8 : annulaire et auriculaire, les deux plus faibles.', notes: across([6, 5, 4, 3, 2, 1], [7, 8, 7, 8]) },
  { name: 'Notes frappées (hammer-on)', hint: 'Cases 5 7 : médiator sur la 5, puis l’annulaire frappe la 7 sans médiator.', notes: across([6, 5, 4, 3, 2, 1], [5, 7, 5, 7]) },
  { name: 'Notes tirées (pull-off)', hint: 'Cases 7 5 : médiator sur la 7, puis l’annulaire tire la corde. L’index reste posé sur la 5.', notes: across([6, 5, 4, 3, 2, 1], [7, 5, 7, 5]) },
  { name: 'Médiator', hint: 'Main droite seule : bas, haut, bas, haut.', notes: across([6, 5, 4, 3, 2, 1], [0, 0, 0, 0]) },
  { name: 'Saut de cordes', hint: 'Main droite seule, sans regarder.', notes: '6:0 4:0 5:0 3:0 4:0 2:0 3:0 1:0' },
  { name: 'Pentatonique de La m · Am', hint: 'La gamme des solos de blues et de rock.', notes: '6:5 6:8 5:5 5:7 4:5 4:7 3:5 3:7 2:5 2:8 1:5 1:8 1:8 1:5 2:8 2:5 3:7 3:5 4:7 4:5 5:7 5:5 6:8 6:5' },
  { name: 'Pentatonique de Mi m · Em', hint: 'La même gamme en bas du manche, avec les cordes à vide.', notes: '6:0 6:3 5:0 5:2 4:0 4:2 3:0 3:2 2:0 2:3 1:0 1:3 1:3 1:0 2:3 2:0 3:2 3:0 4:2 4:0 5:2 5:0 6:3 6:0' },
  { name: 'Gamme blues de La m · Am', hint: 'La pentatonique avec une note en plus, celle qui sonne blues.', notes: '6:5 6:8 5:5 5:6 5:7 4:5 4:7 3:5 3:7 3:8 2:5 2:8 2:8 2:5 3:8 3:7 3:5 4:7 4:5 5:7 5:6 5:5 6:8 6:5' },
  { name: 'Gamme de Do · C', hint: 'Do ré mi fa sol la si do, et retour.', notes: '5:3 4:0 4:2 4:3 3:0 3:2 2:0 2:1 2:1 2:0 3:2 3:0 4:3 4:2 4:0 5:3' },
  { name: 'Gamme de Do · C par tierces', hint: 'Do mi, ré fa, mi sol… : on saute une note à chaque fois.', notes: '5:3 4:2 4:0 4:3 4:2 3:0 4:3 3:2 3:0 2:0 3:2 2:1 2:0 2:3 2:1 1:0' },
  { name: 'Gamme de Sol · G', hint: 'Sol la si do ré mi fa♯ sol, et retour.', notes: '6:3 5:0 5:2 5:3 4:0 4:2 4:4 3:0 3:0 4:4 4:2 4:0 5:3 5:2 5:0 6:3' },
  { name: 'Basse boogie en La · A', hint: 'La ligne de basse du blues et du rock’n’roll.', notes: '5:0 5:4 4:2 4:4 4:5 4:4 4:2 5:4' }
]

// One bar of fingerpicking on a chord (null: open strings). Fingers: p thumb (pouce), i index, m middle (majeur), a ring (annulaire).
// Each finger has its string: the bass of the chord for p, 3 for i, 2 for m, 1 for a. Another string is written after the finger: p4.
const pluck = (chord, fingers) => fingers.split(' ').map(([finger, string]) => {
  const frets = chord ? CHORDS[chord].frets : '000000'
  string ||= { p: 6 - frets.search(/[^x]/), i: 3, m: 2, a: 1 }[finger]
  return `${string}:${frets[6 - string]}:${finger}`
}).join(' ')

// The same bar on several chords.
const pluckAll = (chords, fingers) => chords.split(' ').map(c => pluck(c, fingers)).join(' ')

// Notes as string:fret:finger, two per beat. From the easiest to the hardest.
const PICKING = [
  { name: 'Un doigt par corde', hint: 'Cordes à vide, pour poser la main droite.', chords: '', notes: pluck(null, 'p i m a p i m a') },
  { name: 'Alterner index et majeur', hint: 'Cordes à vide. Jamais deux fois le même doigt de suite.', chords: '', notes: pluck(null, 'i1 m1 i1 m1 i1 m1 i1 m1 i2 m2 i2 m2 i2 m2 i2 m2 i3 m3 i3 m3 i3 m3 i3 m3') },
  { name: 'Ballade', hint: 'Doux et régulier, sans l’annulaire.', chords: 'Em C', notes: pluckAll('Em C', 'p i m i p i m i') },
  { name: 'Aller-retour', hint: 'On monte jusqu’à la corde aiguë, puis on redescend.', chords: 'Em Am', notes: pluckAll('Em Am', 'p i m a m i m i') },
  { name: 'Descendant', hint: 'La basse, puis de la corde aiguë vers la grave.', chords: 'Am Em', notes: pluckAll('Am Em', 'p a m i p a m i') },
  { name: 'Trois-trois-deux', hint: 'Le pouce marque le rythme : compte 3, 3, 2.', chords: 'C Am', notes: pluckAll('C Am', 'p i m p i m p i') },
  { name: 'Arpège La m · Am, Do · C', hint: 'Le pouce joue deux cordes. Laisse sonner.', chords: 'Am C', notes: pluckAll('Am C', 'p p4 i m a m i p4') },
  { name: 'Arpège Sol · G, Ré · D', hint: 'Le motif change avec l’accord. Laisse sonner.', chords: 'G D', notes: pluck('G', 'p p4 i m a m i p4') + ' ' + pluck('D', 'p i m a m a m i') },
  { name: 'Basse alternée en Do · C', hint: 'Le pouce alterne entre les cordes 5 et 4, sur les temps.', chords: 'C', notes: pluck('C', 'p i p4 m p i p4 a') },
  { name: 'Basse alternée en Sol · G', hint: 'Le pouce alterne entre les cordes 6 et 4, sur les temps.', chords: 'G', notes: pluck('G', 'p i p4 m p i p4 a') },
  { name: 'Suite de quatre accords', hint: 'L’aller-retour sur la suite des slows. Sans barré.', chords: 'G Em C D', notes: pluckAll('G Em C D', 'p i m a m i m i') },
  { name: 'Suite avec barré', hint: 'L’aller-retour sur une suite pop en mineur.', chords: 'Am F C G', notes: pluckAll('Am F C G', 'p i m a m i m i') }
]

// Trying a guitar in a shop: steps to play in this order. listen: what to check.
// type: which kind of exercise it looks like ('look': nothing to play).
const TEST = [
  {
    name: 'Regarder et accorder', type: 'look', hint: 'Accorde-la toujours avant de juger, ou demande au vendeur.',
    listen: ['Les mécaniques tournent sans à-coups et l’accord tient.', 'Le manche est droit, vu depuis la tête.', 'Glisse la main le long du manche : les frettes n’accrochent pas.', 'Assis, elle est confortable et ne pique pas du nez.']
  },
  {
    name: 'Cordes à vide', type: 'fingers', hint: 'Une corde à la fois, en laissant sonner. À la fin, compare la plus grave et la plus aiguë.',
    notes: '6:0 5:0 4:0 3:0 2:0 1:0 6:0 1:0',
    listen: ['Graves : ronds et nets, pas brouillons.', 'Médiums : présents, pas étouffés.', 'Aigus : clairs, pas criards.', 'Aucune corde ne sonne plus fort que les autres.', 'La note dure longtemps.']
  },
  {
    name: 'Bas du manche', type: 'fingers', hint: 'Cases 1 2 3 4, un doigt par case, lentement.',
    notes: across([6, 5, 4, 3, 2, 1], [1, 2, 3, 4]),
    listen: ['Aucune note ne frise (bruit de métal).', 'La case 1 ne demande pas trop de force.', 'La largeur du manche convient à ta main.']
  },
  {
    name: 'Haut du manche', type: 'fingers', hint: 'Cases 9 10 11 12, un doigt par case, lentement.',
    notes: across([6, 5, 4, 3, 2, 1], [9, 10, 11, 12]),
    listen: ['Les cordes ne sont pas trop hautes : appuyer reste facile.', 'Aucune note ne frise ni ne s’éteint.', 'Les aigus gardent du corps.']
  },
  {
    name: 'Justesse', type: 'fingers', hint: 'Chaque corde à vide, puis case 12 : la même note, plus aiguë.',
    notes: '6:0 6:12 5:0 5:12 4:0 4:12 3:0 3:12 2:0 2:12 1:0 1:12 6:0 6:12 1:0 1:12',
    listen: ['Les deux notes sont d’accord. En cas de doute, vérifie avec l’accordeur.', 'Si c’est faux partout, demande un réglage ou des cordes neuves avant de juger.']
  },
  {
    name: 'Accords ouverts', type: 'chords', hint: 'Un seul coup lent par accord, et écoute jusqu’au silence.', chords: 'Em C G D',
    listen: ['On distingue chaque note dans l’accord.', 'Les notes se mélangent bien, sans qu’une corde domine.', 'Mi m · Em et Sol · G : les graves ont de la profondeur.', 'Ré · D : les aigus brillent.', 'Tu sens la caisse vibrer contre toi.']
  },
  {
    name: 'Barré', type: 'chords', hint: 'Ne juge pas ton niveau : compare l’effort avec ta guitare.', chords: 'F C',
    listen: ['Le barré sonne sans forcer plus que d’habitude.', 'La forme du manche convient à ton pouce.']
  },
  {
    name: 'Doux puis fort', type: 'strum', hint: 'Ce rythme très doucement, puis de plus en plus fort.', strokes: 'B.BH.HBH', chords: 'G',
    listen: ['Jouée doucement, elle a déjà un beau son.', 'Jouée fort, elle reste nette et ne sature pas.', 'La différence entre les deux est grande.']
  },
  {
    name: 'Arpège aux doigts', type: 'picking', hint: 'Sans médiator, en laissant sonner.', chords: 'Am C',
    notes: pluckAll('Am C', 'p i m a m i m i'),
    listen: ['Elle répond même quand tu joues doucement.', 'Tes doigts ont assez de place entre les cordes.', 'La basse ne couvre pas les aigus.']
  },
  {
    name: 'Mélodie', type: 'fingers', hint: 'La pentatonique de La m · Am. Fais durer certaines notes et vibrer la corde.',
    notes: FINGERS.find(f => f.name === 'Pentatonique de La m · Am').notes,
    listen: ['La main glisse bien le long du manche.', 'Les notes seules chantent, même sur la corde aiguë.', 'Tirer un peu sur la corde reste facile.']
  },
  {
    name: 'Ton morceau', type: 'look', hint: 'Celui que tu connais le mieux, sans réfléchir.',
    listen: ['Tu oublies la guitare et tu as envie de continuer.', 'Rejoue-le sur une ou deux autres guitares, dont une plus chère et une moins chère.', 'Fais jouer le vendeur et écoute de face : le son est différent.', 'Demande si le réglage est compris dans le prix.']
  }
]
