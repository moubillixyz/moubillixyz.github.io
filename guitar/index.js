// Guitar session: one-minute exercises, one after the other. The answer after each one sets its next tempo.
const ORDER = ['strum', 'chords', 'strum', 'fingers'] // repeated over the session: mostly rhythm
const TITLES = { strum: 'Rythme', chords: 'Accords', fingers: 'Doigts', picking: 'Arpèges' }
const FIRST_BPM = { strum: 70, chords: 60, fingers: 60, picking: 60 }
const EASY = ['Em', 'Am', 'G', 'D', 'A', 'E', 'C'] // chords for the strumming exercises
const ADVICE = { strum: ' La main droite ne s’arrête jamais.', chords: ' Un coup par temps, un accord par mesure.', fingers: '', picking: ' p pouce, i index, m majeur, a annulaire.' }
const INTRO = -2 // two bars to listen before the start
const SILENCE = { beats: 4, steps: 1, tracks: {} }

const day = date => date.toLocaleDateString('sv') // 2026-12-31

// Pick an item at random, the heavy ones more often.
function pick (items, weight) {
  let r = Math.random() * items.reduce((sum, item) => sum + weight(item), 0)
  return items.find(item => (r -= weight(item)) < 0) || items.at(-1)
}

// Both notations: Do · C, never cut at the end of a line
const chordName = name => (CHORDS[name].fr + ' · ' + name).replaceAll(' ', '\u00a0')

// Chord diagram, low E on the left.
function diagram (name) {
  const { frets, fingers } = CHORDS[name]
  const x = i => 15 + i * 14
  const y = fret => 22 + fret * 20
  let svg = ''
  for (let i = 0; i < 6; i++) svg += `<path d="M${x(i)} ${y(0)}V${y(4)}"/>`
  for (let f = 0; f <= 4; f++) svg += `<path d="M${x(0)} ${y(f)}H${x(5)}" stroke-width="${f ? 1 : 4}"/>`
  for (const n of '1234') {
    const [a, b] = [fingers.indexOf(n), fingers.lastIndexOf(n)]
    if (a < b) svg += `<path d="M${x(a)} ${y(frets[a] - 0.5)}H${x(b)}" stroke-width="12" stroke-linecap="round"/>`
  }
  for (let i = 0; i < 6; i++) {
    if (frets[i] === 'x' || frets[i] === '0') svg += `<text x="${x(i)}" y="15">${frets[i] === 'x' ? '×' : '○'}</text>`
    else svg += `<circle cx="${x(i)}" cy="${y(frets[i] - 0.5)}" r="6.5"/><text class="finger" x="${x(i)}" y="${y(frets[i] - 0.5) + 3.5}">${fingers[i]}</text>`
  }
  return `<svg viewBox="0 0 100 106" class="diagram">${svg}</svg>`
}

function guitar () {
  return {
    CHORDS,
    TITLES,
    data: {
      minutes: 5,
      chords: { F: 'hard', Bm: 'hard' }, // 'hard': comes back more often, 'off': not learnt yet
      bpm: {}, // tempo of each exercise
      log: {}, // minutes played per day
      ...store.get('guitar', {})
    },
    state: 'home', // home, ready (chosen in the lists), play, rate (the minute is over), pause, end
    single: false, // chosen in the lists or a guitar test, not a random session
    scroll: 0, // place in the lists, to come back to it
    loading: false,
    session: [],
    index: 0,
    bars: 0, // length of the exercise
    tick: 0, // half-beats heard since the start, negative during the intro

    init () {
      Alpine.effect(() => store.set('guitar', this.data))
      history.scrollRestoration = 'manual' // leave() does it
      window.addEventListener('popstate', () => this.leave())
      Alpine.effect(() => player.keepAwake(this.onExercise)) // also while reading, in pause or between two exercises
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) player.keepAwake(this.onExercise)
        else if (this.state === 'play') this.pause()
      })
    },

    // Minutes played since Monday.
    get week () {
      let sum = 0
      const date = new Date()
      for (let left = (date.getDay() + 6) % 7; left >= 0; left--) {
        sum += this.data.log[day(date)] || 0
        date.setDate(date.getDate() - 1)
      }
      return sum
    },

    // A chord goes from known to hard, then not learnt yet, then known.
    toggleChord (name) {
      this.data.chords[name] = { '': 'hard', hard: 'off', off: '' }[this.data.chords[name] || '']
    },

    // '5:3:p' -> [5, 3, 'p']
    parse (notes) {
      return notes.split(' ').map(n => {
        const [string, fret, finger] = n.split(':')
        return [+string, +fret, finger]
      })
    },

    // Every exercise of a type, with a key to remember its tempo.
    all (type) {
      if (type === 'strum') return STRUMS.map(s => ({ type, key: 'strum ' + s.name, ...s }))
      if (type === 'fingers') return FINGERS.map(f => ({ type, key: 'fingers ' + f.name, ...f, notes: this.parse(f.notes) }))
      if (type === 'picking') return PICKING.map(p => ({ type, key: 'fingers ' + p.name, ...p, notes: this.parse(p.notes), chords: p.chords.split(' ').filter(c => c) }))
      if (type === 'test') return TEST.map(t => ({ ...t, key: 'test ' + t.name, notes: t.notes && this.parse(t.notes), chords: t.chords?.split(' ') }))
      return CHANGES.map(c => ({ type, key: 'chords ' + c.chords, hint: c.hint, chords: c.chords.split(' ') }))
    },

    // The lists to explore.
    get groups () {
      const chords = this.all('chords')
      return [
        { name: 'Rythmes', items: this.all('strum') },
        { name: 'Deux accords', items: chords.filter(e => e.chords.length === 2) },
        { name: 'Quatre accords', items: chords.filter(e => e.chords.length === 4) },
        { name: 'Doigts', items: this.all('fingers') },
        { name: 'Arpèges', items: this.all('picking') }
      ]
    },

    // Strumming needs a chord: an easy one.
    addChord (exercise) {
      const easy = EASY.filter(c => !this.data.chords[c])
      if (exercise.type === 'strum') exercise.chords = [pick(easy.length ? easy : ['Em'], () => 1)]
      return exercise
    },

    makeSession () {
      const learnt = type => this.all(type).filter(e => !e.chords?.some(c => this.data.chords[c] === 'off'))
      const session = []
      for (let i = 0; i < this.data.minutes; i++) {
        let type = ORDER[i % ORDER.length]
        if (type === 'fingers' && Math.random() < 0.5) type = 'picking'
        if (!learnt(type).length) type = 'strum'
        const fresh = learnt(type).filter(e => !session.some(s => s.key === e.key))
        const isHard = e => e.type === 'chords' && e.chords.some(c => this.data.chords[c] === 'hard')
        const exercise = pick(fresh.length ? fresh : learnt(type), e => isHard(e) ? 3 : 1)
        session.push(this.addChord(exercise))
      }
      return session
    },

    get onExercise () { return !['home', 'end'].includes(this.state) },
    get exercise () { return this.session[this.index] },
    title (exercise) { return exercise.name || exercise.chords.map(chordName).join(exercise.chords.length === 2 ? ' ↔ ' : ' → ') },
    get bpm () { return this.data.bpm[this.exercise.key] || FIRST_BPM[this.exercise.type] },
    addBpm (n) { this.data.bpm[this.exercise.key] = Math.min(160, Math.max(40, this.bpm + n)) },

    begin () {
      this.session = this.makeSession()
      this.index = 0
      this.single = false
      this.start()
    },

    // Show an exercise chosen in the lists, without playing it yet.
    open (exercise) { this.show([this.addChord(exercise)]) },

    show (exercises) {
      this.scroll = scrollY
      this.session = exercises
      this.index = 0
      this.single = true
      this.state = 'ready'
      history.pushState(null, '')
      this.$nextTick(() => scrollTo(0, 0))
    },

    // An exercise is a step in the browser history, so the back button of the phone leaves it like the link at the top.
    quit () { history.back() },

    // Next or previous step of the guitar test.
    move (n) {
      player.stop()
      this.index += n
      this.state = 'ready'
      this.$nextTick(() => scrollTo(0, 0))
    },

    // Back to the first screen.
    leave () {
      if (this.state === 'end') return
      player.stop()
      this.state = 'home'
      this.$nextTick(() => requestAnimationFrame(() => scrollTo(0, this.single ? this.scroll : 0))) // Alpine shows the lists on the next frame
    },

    async start () {
      const state = this.state
      this.loading = true
      try {
        await player.load(store.get('metronome', {}).volume ?? 0.8)
      } finally {
        this.loading = false
      }
      if (this.state !== state) return // the user went elsewhere while loading
      if (state === 'home' || state === 'end') history.pushState(null, '')
      this.play()
    },

    // One silent bar in four, to train the inner beat. One in five for four chords, so it falls on a different chord each time.
    isSilent (bar) {
      if (this.exercise.listen) return false
      const every = this.exercise.chords?.length === 4 ? 5 : 4
      return bar >= 0 && bar % every === every - 1
    },

    play () {
      this.state = 'play'
      this.tick = INTRO * 8
      this.bars = Math.round(this.bpm / 4) // one minute of four-beat bars
      const loops = LOOPS.filter(l => l.beats === 4 && !l.swing && this.bpm >= l.min && this.bpm <= l.max)
      const loop = loops.length && !this.exercise.listen ? withClick(pick(loops, () => 1)) : clickLoop(4)
      const intro = clickLoop(4)
      if (this.exercise.type === 'strum') { // play the strokes as an example
        intro.steps = 2
        intro.tracks = { ...withClick(intro).tracks, baton: this.exercise.strokes.replaceAll('B', 'X').replaceAll('H', 'x') }
      }
      player.start({
        firstBar: INTRO,
        bpm: () => this.bpm,
        pattern: bar => bar < 0 ? intro : this.isSilent(bar) || bar >= this.bars ? SILENCE : loop,
        onFrame: position => {
          this.tick = Math.floor(position * 2)
          if (this.tick >= this.bars * 8) this.finish()
        }
      })
    },

    pause () {
      player.stop()
      this.state = 'pause'
    },

    finish () {
      player.stop()
      this.state = 'rate'
      const today = day(new Date())
      this.data.log[today] = (this.data.log[today] || 0) + 1
    },

    rate (n) {
      this.addBpm(n)
      this.skip()
    },

    skip () {
      player.stop()
      if (this.single) this.state = 'ready'
      else if (this.index === this.session.length - 1) {
        this.state = 'end'
        history.back()
      } else {
        this.index++
        this.play()
      }
    },

    // What is being heard.
    get bar () { return Math.floor(this.tick / 8) },
    get hidden () { return this.state !== 'play' || this.isSilent(this.bar) }, // no visual help during a silent bar
    get stroke () { return this.hidden ? -1 : (this.tick + 80) % 8 },
    get note () { return this.hidden || this.tick < 0 ? -1 : this.tick % this.exercise.notes.length },
    get chord () { return this.hidden ? -1 : Math.max(0, this.bar) % this.exercise.chords.length },
    get left () { return Math.min(60, Math.max(0, Math.ceil((this.bars * 8 - this.tick) / 2 * 60 / this.bpm))) },
    get message () {
      if (this.state === 'ready') return ''
      if (this.state === 'pause') return 'En pause'
      if (this.state === 'rate') return 'Alors ?'
      if (this.tick < 0) return this.exercise.type === 'strum' ? 'Écoute…' : 'Prépare-toi…'
      return this.isSilent(this.bar) ? 'Silence : continue seul !' : 'Joue'
    },
    get hint () { return this.exercise.listen ? this.exercise.hint : this.exercise.hint + ADVICE[this.exercise.type] },

    // The tab, cut into bars of 8 notes.
    get tab () {
      const notes = this.exercise.notes
      return Array.from({ length: notes.length / 8 }, (_, i) => notes.slice(i * 8, i * 8 + 8))
    }
  }
}
