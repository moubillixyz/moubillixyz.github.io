// Rhythm loops played with acoustic percussion samples, so they fit any tempo.
// One line per instrument, one character per step: X accent, x normal, o soft, . rest.
// "|" separates beats, a space separates bars. Each line loops over its own length,
// so a one-bar line repeats while a four-bar line brings small breaks and fills.
// beats: beats per bar (the tempo counts them). steps: steps per beat. swing: delay of the off-beat steps (1/3 = triplet feel).
// volume (optional): evens out loops that sound quieter or louder than the others.
const LOOPS = [
  {
    name: 'Folk', min: 70, max: 130, beats: 4, steps: 4,
    tracks: {
      grave: 'X...|....|x...|..o. X...|....|x...|.... X...|....|x...|..o. X...|....|x...|o.o.',
      tape: '....|x...|....|x... ....|x...|....|x... ....|x...|....|x... ....|x...|....|x.oo',
      shaker: 'o.x.|o.x.|o.x.|o.x. o.x.|o.x.|o.x.|o.x. o.x.|o.x.|o.x.|o.x. o.x.|o.x.|....|....'
    }
  },
  {
    name: 'Pop douce', min: 75, max: 125, beats: 4, steps: 2, volume: 1.6,
    tracks: {
      caisse: 'X.|..|x.|.o X.|..|x.|.o X.|..|x.|.o X.|..|x.|..',
      tambourin: '..|x.|..|x. ..|x.|..|x. ..|x.|..|x. ..|x.|..|xx',
      cabasa: 'ox|ox|ox|ox ox|ox|ox|ox ox|ox|ox|ox ox|ox|..|..',
      triangle: 'o.|..|..|.. ..|..|..|.. ..|..|..|.. ..|..|..|.. ..|..|..|.. ..|..|..|.. ..|..|..|.. ..|..|..|..'
    }
  },
  {
    name: 'Shuffle', min: 65, max: 120, beats: 4, steps: 2, swing: 1 / 3, volume: 1.8,
    tracks: {
      caisse: 'X.|..|x.|.. X.|..|x.|.. X.|..|x.|.. X.|..|x.|.o',
      balai: 'oo|xo|oo|xo oo|xo|oo|xo oo|xo|oo|xo oo|xo|..|x.'
    }
  },
  {
    name: 'Bossa', min: 100, max: 150, beats: 4, steps: 4, volume: 0.6,
    tracks: {
      grave: 'X..x|X...|X..x|X... X..x|X...|X..x|X... X..x|X...|X..x|X... X..x|X...|X..x|X.x.',
      claves: 'x..x|..x.|..x.|.x..',
      maracas: 'xooo|xooo|xooo|xooo xooo|xooo|xooo|xooo xooo|xooo|xooo|xooo xooo|xooo|x...|....'
    }
  },
  {
    name: 'Son', min: 80, max: 120, beats: 4, steps: 2,
    tracks: {
      'bongo-haut': 'xo|.o|xo|.o xo|.o|xo|.o xo|.o|xo|.o xo|.o|xo|xx',
      'bongo-bas': '..|x.|..|x. ..|x.|..|x. ..|x.|..|x. ..|x.|.x|x.',
      claves: '..|x.|x.|.. x.|.x|..|x.',
      guiro: 'x.|oo|x.|oo x.|oo|x.|oo x.|oo|x.|oo x.|oo|..|..'
    }
  },
  {
    name: 'Valse', min: 80, max: 180, beats: 3, steps: 2,
    tracks: {
      grave: 'X.|..|.. x.|..|.. X.|..|.. x.|..|.o',
      tape: '..|x.|x.',
      cabasa: '.o|.o|.o .o|.o|.o .o|.o|.o .o|..|..',
      triangle: 'o.|..|.. ..|..|.. ..|..|.. ..|..|..'
    }
  },
  {
    name: 'Ballade 6/8', min: 40, max: 75, beats: 2, steps: 3,
    tracks: {
      grave: 'X..|... X..|... X..|... X..|..o',
      conga: '...|x..',
      tape: '..o|..o ..o|..o ..o|..o ..o|.oo',
      triangle: 'o..|... ...|... ...|... ...|...',
      shaker: 'xoo|xoo xoo|xoo xoo|xoo xoo|...'
    }
  },
  {
    name: 'Baião', min: 85, max: 130, beats: 4, steps: 4, volume: 0.7,
    tracks: {
      tambour: 'X..x|..x.|X..x|..x. X..x|..x.|X..x|..x. X..x|..x.|X..x|..x. X..x|..x.|X.xx|.xx.',
      tape: '..x.|..o.|..x.|..o.',
      triangle: 'xoox|xoox|xoox|xoox xoox|xoox|xoox|xoox xoox|xoox|xoox|xoox xoox|xoox|x...|x...'
    }
  },
  {
    name: 'Afro 12/8', min: 80, max: 120, beats: 4, steps: 3, volume: 0.85,
    tracks: {
      agogo: 'x.x|.xx|.x.|x.x',
      tambour: 'X..|..x|x..|... X..|..x|x..|.x. X..|..x|x..|... X..|..x|x.x|.xx',
      conga: '...|x..|...|x..',
      shaker: 'xoo|xoo|xoo|xoo'
    }
  },
  {
    name: 'Reggae', min: 60, max: 90, beats: 4, steps: 2, swing: 0.12, volume: 1.7,
    tracks: {
      caisse: '..|..|X.|..',
      baton: '..|..|x.|.. ..|..|x.|.. ..|..|x.|.. ..|..|x.|xo',
      shaker: 'ox|ox|ox|ox ox|ox|ox|ox ox|ox|ox|ox ox|ox|..|..'
    }
  },
  {
    name: 'Lo-fi', min: 70, max: 95, beats: 4, steps: 4, swing: 0.25,
    tracks: {
      kick: 'X...|....|..x.|.... X...|..x.|..x.|.... X...|....|..x.|.... X...|..x.|....|.o..',
      'caisse-claire': '....|x...|....|x... ....|x...|....|x..o ....|x...|....|x... ....|x...|....|xo..',
      charley: 'x.o.|x.o.|x.o.|x.oo x.o.|x.o.|x.o.|x.o.'
    }
  },
  {
    name: 'Bois', min: 85, max: 125, beats: 4, steps: 4, volume: 0.7,
    tracks: {
      'fente-bas': 'X...|..x.|....|x... X...|..x.|..x.|.... X...|..x.|....|x... X...|..x.|x.x.|x...',
      'fente-haut': '..x.|x...|x.x.|..x. ..x.|x...|x...|..x.',
      tambour: 'X...|....|....|....',
      cabasa: '..o.|..o.|..o.|..o.'
    }
  }
]
