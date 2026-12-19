// Opening repertoires. Each line is a sequence of moves in English notation,
// with a short {comment} after the moves of the side you play.
const REPERTOIRES = [
  {
    id: 'e4',
    name: 'Blancs · 1.e4 (Italienne)',
    side: 'w',
    lines: {
      'Italienne, Giuoco Piano': 'e4 {Occupe le centre et libère la dame et le fou.} e5 Nf3 {Développe un cavalier en attaquant le pion e5.} Nc6 Bc4 {Le fou vise f7, le point faible des Noirs.} Bc5 c3 {Prépare d4 pour prendre le centre.} Nf6 d3 {Protège e4 : on construit calmement.} d6 O-O {Roque : le roi à l\'abri, la tour se rapproche du centre.} O-O Re1 {La tour soutient e4 et prépare d4.}',
      'Italienne, deux cavaliers': 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 {Protège e4 et évite les complications.} Be7 O-O {Roque.} O-O Re1 {La tour soutient e4.} d6 c3 {Prépare d4 et une case de repli c2 pour le fou.}',
      'Italienne, défense hongroise': 'e4 e5 Nf3 Nc6 Bc4 Be7 d3 {Protège e4 : le même plan que contre Cf6.} Nf6 O-O O-O Re1 d6 c3',
      'Défense Philidor': 'e4 e5 Nf3 d6 d4 {Attaque e5 : on prend le centre.} exd4 Nxd4 {Reprend au centre.} Nf6 Nc3 {Développe et protège e4.} Be7 Be2 {Développe le fou et prépare le roque.} O-O O-O {Roque.}',
      'Sicilienne, 2...d6': 'e4 c5 Nf3 {Développe et contrôle d4.} d6 Bb5+ {Échec : on développe avec gain de temps.} Bd7 Bxd7+ {Échange les fous : jeu simple.} Qxd7 O-O {Roque.} Nc6 c3 {Prépare d4.} Nf6 Re1 {La tour soutient e4.}',
      'Sicilienne, 2...Cc6': 'e4 c5 Nf3 Nc6 Bb5 {Cloue presque le cavalier qui défend d4 et e5.} g6 O-O {Roque.} Bg7 Re1 {La tour soutient e4.} Nf6 c3 {Prépare d4.} O-O d4 {Prend le centre.}',
      'Française, échange': 'e4 e6 d4 {Deux pions au centre.} d5 exd5 {Échange : position ouverte et simple.} exd5 Nf3 {Développe.} Nf6 Bd3 {Le fou vise le roque adverse.} Bd6 O-O {Roque.} O-O',
      'Caro-Kann, échange': 'e4 c6 d4 {Deux pions au centre.} d5 exd5 {Échange : jeu simple.} cxd5 Bd3 {Le fou contrôle f5, la bonne case du fou noir.} Nc6 c3 {Soutient d4.} Nf6 Bf4 {Développe le fou avant de jouer e3.}',
      'Scandinave': 'e4 d5 exd5 {Prend le pion.} Qxd5 Nc3 {Attaque la dame : on développe avec gain de temps.} Qa5 d4 {Pion au centre.} Nf6 Nf3 {Développe.} c6 Bc4 {Développe le fou actif.} Bf5 Bd2 {Développe et menace la dame avec Cd5.}'
    }
  },
  {
    id: 'london',
    name: 'Blancs · Système de Londres',
    side: 'w',
    lines: {
      'Londres contre 1...d5 et ...e6': 'd4 {Pion au centre, protégé par la dame.} d5 Bf4 {Le fou sort avant e3 : c\'est l\'idée du système de Londres.} Nf6 e3 {Solidifie d4 et libère le fou f1.} e6 Nf3 {Développe.} Bd6 Bg3 {Garde le fou face au fou adverse.} O-O Bd3 {Développe le fou vers le roque adverse.} c5 c3 {Triangle de pions c3-d4-e3 : très solide.} Nc6 Nbd2 {Développe en gardant la case c3 au pion.}',
      'Londres contre 1...d5 et ...c5': 'd4 d5 Bf4 c5 e3 {Soutient d4.} Nc6 c3 {Soutient d4 : le triangle de pions.} Nf6 Nd2 {Développe, prêt à défendre b3 et c4.} e6 Ngf3 {Développe.} Bd6 Bg3 {Garde le fou face au fou adverse.} O-O Bd3 {Développe et prépare le roque.}',
      'Londres contre ...Ff5': 'd4 d5 Bf4 Bf5 e3 {Solidifie d4 et libère le fou f1.} e6 Nf3 {Développe.} Nf6 Bd3 {Propose l\'échange des fous.} Bxd3 Qxd3 {Reprend : la dame se développe.} c5 c3 {Soutient d4.} Nc6 Nbd2 {Développe.}',
      'Londres contre 1...Cf6 et ...g6': 'd4 Nf6 Bf4 {Le fou sort avant e3, même contre 1...Cf6.} g6 e3 {Solidifie d4.} Bg7 Nf3 {Développe.} O-O Be2 {Développe et prépare le roque.} d6 h3 {Une case de repli h2 pour le fou.} c5 c3 {Soutient d4.}',
      'Londres contre 1...Cf6 et ...e6': 'd4 Nf6 Bf4 e6 e3 {Solidifie d4.} c5 c3 {Soutient d4 : le triangle de pions.} Nc6 Nd2 {Développe, prêt à défendre b3 et c4.} d5 Ngf3 Bd6 Bg3 O-O Bd3'
    }
  },
  {
    id: 'e5',
    name: 'Noirs · 1...e5',
    side: 'b',
    lines: {
      'Italienne': 'e4 e5 {Répond au centre par le centre.} Nf3 Nc6 {Développe et protège e5.} Bc4 Bc5 {Le fou vise f2, comme le fou blanc vise f7.} c3 Nf6 {Développe en attaquant e4.} d3 d6 {Soutient e5 et libère le fou c8.} O-O O-O {Roque.} Re1 a6 {Une case de repli a7 pour le fou.}',
      'Italienne avec d4': 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 {Prend : il faut répondre à la menace sur e5.} cxd4 Bb4+ {Échec : le fou se met à l\'abri avec gain de temps.} Bd2 Bxd2+ {Échange.} Nbxd2 d5 {Frappe au centre et libère le jeu.}',
      'Espagnole': 'e4 e5 Nf3 Nc6 Bb5 a6 {Demande au fou ce qu\'il compte faire.} Ba4 Nf6 {Développe en attaquant e4.} O-O Be7 {Prépare le roque.} Re1 b5 {Chasse le fou et gagne de l\'espace.} Bb3 d6 {Soutient e5.} c3 O-O {Roque.}',
      'Espagnole, échange': 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 {Reprend vers le centre : les lignes s\'ouvrent pour les fous.} O-O f6 {Protège e5 solidement.} d4 exd4 {Prend.} Nxd4 c5 {Chasse le cavalier.}',
      'Écossaise': 'e4 e5 Nf3 Nc6 d4 exd4 {Prend le pion central.} Nxd4 Nf6 {Développe en attaquant e4.} Nxc6 bxc6 {Reprend vers le centre.} e5 Qe7 {Cloue le pion e5 contre le roi.} Qe2 Nd5 {Le cavalier trouve une bonne case.} c4 Nb6 {Recule le cavalier attaqué.}',
      'Écossaise, quatre cavaliers': 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nc3 Bb4 {Cloue le cavalier qui défend e4.} Nxc6 bxc6 {Reprend vers le centre.} Bd3 d5 {Frappe au centre.}',
      'Viennoise': 'e4 e5 Nc3 Nf6 {Développe en attaquant e4.} f4 d5 {Frappe au centre au bon moment.} fxe5 Nxe4 {Le cavalier s\'installe au centre.} Nf3 Be7 {Prépare le roque.}',
      'Viennoise avec Fc4': 'e4 e5 Nc3 Nf6 Bc4 Bc5 {Développe le fou vers f2.} d3 d6 {Soutient e5.} f4 Nc6 {Développe et renforce e5.} Nf3 O-O {Roque.}',
      'Gambit du roi': 'e4 e5 f4 d5 {Contre-attaque au centre.} exd5 exf4 {Prend le pion offert.} Nf3 Nf6 {Développe et vise d5.} Bc4 Nxd5 {Reprend le pion.} O-O Be7 {Prépare le roque.}',
      'Partie du fou': 'e4 e5 Bc4 Nf6 {Développe en attaquant e4.} d3 c6 {Prépare d5.} Nf3 d5 {Prend le centre.} Bb3 Bd6 {Protège e5.}'
    }
  },
  {
    id: 'qgd',
    name: 'Noirs · Gambit dame refusé',
    side: 'b',
    lines: {
      'Gambit dame refusé, Fg5': 'd4 d5 {Pion au centre.} c4 e6 {Soutient d5 : on refuse le gambit.} Nc3 Nf6 {Développe.} Bg5 Be7 {Défait le clouage sur le cavalier.} e3 O-O {Roque.} Nf3 h6 {Pose la question au fou.} Bh4 b6 {Prépare Fb7 : variante Tartakower.}',
      'Gambit dame refusé, échange': 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 {Reprend : la diagonale du fou c8 s\'ouvre.} Bg5 c6 {Solidifie d5.} e3 Be7 {Défait le clouage.} Bd3 Nbd7 {Développe.} Qc2 O-O {Roque.}',
      'Gambit dame refusé, Ff4': 'd4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 {Prépare le roque.} Bf4 O-O {Roque.} e3 c5 {Attaque le centre blanc.} dxc5 Bxc5 {Reprend en développant.}',
      'Par 2.Cf3': 'd4 d5 Nf3 Nf6 {Développe.} c4 e6 {Retour au gambit dame refusé.} Nc3 Be7 Bf4 O-O e3 c5 dxc5 Bxc5',
      'Catalane': 'd4 d5 c4 e6 Nf3 Nf6 {Développe.} g3 Be7 {Prépare le roque.} Bg2 O-O {Roque.} O-O dxc4 {Prend le pion c4.} Qc2 a6 {Prépare b5 pour garder le pion.}',
      'Londres': 'd4 d5 Bf4 Nf6 {Développe.} e3 c5 {Attaque d4 tout de suite.} c3 Nc6 {Développe et vise d4.} Nd2 e6 {Libère le fou f8.} Ngf3 Bd6 {Propose l\'échange du fou f4.} Bg3 O-O {Roque.}'
    }
  }
]
