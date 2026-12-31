# Credits

The app is under the GPL-3.0 licence (see `LICENSE`). It includes the work of others:

| What | Where | Licence |
|---|---|---|
| [Alpine.js](https://alpinejs.dev/) 3.17.6 | `vendor/alpine.js` | MIT |
| [Tailwind CSS](https://tailwindcss.com/) browser build 4.3.5 | `vendor/tailwind.js` | MIT |
| [chess.js](https://github.com/jhlywa/chess.js) 1.4.0 | `vendor/chess.js` | BSD-2-Clause |
| [QQWing](https://qqwing.com/) 1.3.4 | `vendor/qqwing.js` | GPL-2.0 or later |
| [pitchy](https://github.com/ianprime0509/pitchy) 4.1.0 | `vendor/pitchy.js` | MIT |
| [fft.js](https://github.com/indutny/fft.js) 4.0.4 | `vendor/fft.js` | MIT |
| [Stockfish.js](https://github.com/nmrugg/stockfish.js) 19 | `chess/engine/` | GPL-3.0 |
| [RhosGFX](https://rhosgfx.itch.io/) chess pieces, turned to greys | `chess/pieces/` | CC0 |
| [Lichess](https://database.lichess.org/#puzzles) puzzles | `chess/puzzles/puzzles.json` | CC0 |
| VSCO 2 CE percussion | `metronome/sounds/` | CC0 |
| [Lexique 3.83](http://www.lexique.org/), New and Pallier | `words/data/fr.json` | CC BY-SA 4.0 |
| SCOWL, Kevin Atkinson | `words/data/en.json` | see `words/data/scowl-copyright.txt` |

`vendor/` holds the files published on npm. Only the import and export lines of `qqwing.js`, `fft.js` and `pitchy.js` were changed, to load without a build. Licence texts: `vendor/LICENSES.txt`.
