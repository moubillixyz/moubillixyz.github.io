// Mot mystère: find a word in 6 tries, its first letter is given.
// Words: Lexique 3.83 (CC BY-SA 4.0) for French, SCOWL (see data/scowl-copyright.txt) for English.
const TRIES = 6
const KEYS = {
  fr: ['AZERTYUIOP', 'QSDFGHJKLM', '⏎WXCVBN⌫'],
  en: ['QWERTYUIOP', 'ASDFGHJKL', '⏎ZXCVBNM⌫']
}
const LISTS = {} // lang -> { answers: [...], words: Set }

// 'humidité' -> 'HUMIDITE'
function plain (w) { return w.normalize('NFD').replace(/[^a-zA-Z]/g, '').toUpperCase() }

// For each letter of the guess: 'right' place, 'near' (in the word, elsewhere) or 'absent'.
function score (guess, answer) {
  const marks = [...guess].map(() => 'absent')
  const left = {} // letters of the answer not matched yet
  for (let i = 0; i < guess.length; i++) {
    if (guess[i] === answer[i]) marks[i] = 'right'
    else left[answer[i]] = (left[answer[i]] || 0) + 1
  }
  for (let i = 0; i < guess.length; i++) {
    if (marks[i] !== 'right' && left[guess[i]] > 0) {
      marks[i] = 'near'
      left[guess[i]]--
    }
  }
  return marks
}

function words () {
  return {
    TRIES,
    KEYS,
    data: {
      lang: 'fr',
      games: {}, // lang -> { answer, guesses: [] }
      stats: {}, // lang -> { played, won, tries: [count found in 1, 2... 6] }
      ...store.get('words', {})
    },
    typed: '', // letters of the current try
    message: '',
    ready: false,

    async init () {
      Alpine.effect(() => store.set('words', this.data))
      window.addEventListener('keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return
        const k = e.key === 'Enter' ? '⏎' : e.key === 'Backspace' ? '⌫' : /^[a-z]$/i.test(e.key) ? e.key.toUpperCase() : null
        if (!k) return
        e.preventDefault() // Enter would also click the focused button
        this.key(k)
      })
      await this.load()
    },

    // Load the word lists of the language, then resume or start a game.
    async load () {
      this.ready = false
      const lang = this.data.lang
      if (!LISTS[lang]) {
        const file = 'data/' + lang + '.json'
        offline(file)
        const json = await (await fetch(file)).json()
        LISTS[lang] = { answers: json.answers.split(' '), words: new Set(json.words.split(' ')) }
      }
      if (!this.data.games[lang]) this.start()
      this.typed = this.answer[0]
      this.message = ''
      this.ready = true
    },

    lang (lang) {
      this.data.lang = lang
      this.load()
    },

    get game () { return this.data.games[this.data.lang] },
    get answer () { return plain(this.game.answer) },
    get stats () { return this.data.stats[this.data.lang] ||= { played: 0, won: 0, tries: Array(TRIES).fill(0) } },
    get won () { return this.game.guesses.at(-1) === this.answer },
    get over () { return this.won || this.game.guesses.length >= TRIES },

    // A new word. Leaving a game already started counts as lost.
    start () {
      if (this.game && this.game.guesses.length && !this.over) this.stats.played++
      const answers = LISTS[this.data.lang].answers
      this.data.games[this.data.lang] = { answer: answers[Math.floor(Math.random() * answers.length)], guesses: [] }
      this.typed = this.answer[0]
      this.message = ''
    },

    // Letters already found at their place: shown in the current row.
    get found () {
      return [...this.answer].map((letter, i) => i === 0 || this.game.guesses.some(g => g[i] === letter) ? letter : '.')
    },

    // The 6 rows: letters and marks.
    rows () {
      const rows = this.game.guesses.map(g => ({ letters: [...g], marks: score(g, this.answer) }))
      if (!this.over) rows.push({ letters: this.found.map((l, i) => this.typed[i] || l), marks: this.found.map((l, i) => this.typed[i] ? 'typed' : 'empty') })
      while (rows.length < TRIES) rows.push({ letters: [...this.answer].map(() => ''), marks: [] })
      return rows
    },

    // Best mark of each letter on the keyboard.
    keyMark (letter) {
      let best = ''
      for (const g of this.game.guesses) {
        score(g, this.answer).forEach((m, i) => {
          if (g[i] !== letter) return
          if (m === 'right' || (m === 'near' && best !== 'right') || (m === 'absent' && !best)) best = m
        })
      }
      return best
    },

    key (k) {
      if (!this.ready || this.over) return
      this.message = ''
      if (k === '⌫') this.typed = this.typed.slice(0, Math.max(1, this.typed.length - 1))
      else if (k === '⏎') this.submit()
      else if (this.typed.length < this.answer.length) this.typed += k
    },

    submit () {
      const fr = this.data.lang === 'fr'
      if (this.typed.length < this.answer.length) return (this.message = fr ? 'Mot trop court' : 'Too short')
      if (!LISTS[this.data.lang].words.has(this.typed)) return (this.message = fr ? 'Mot inconnu' : 'Not in the word list')
      this.game.guesses.push(this.typed)
      this.typed = this.answer[0]
      if (this.over) {
        this.stats.played++
        if (this.won) {
          this.stats.won++
          this.stats.tries[this.game.guesses.length - 1]++
        }
      }
    }
  }
}
