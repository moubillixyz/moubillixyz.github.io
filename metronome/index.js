// Metronome: a wooden click, or rhythm loops played with percussion samples (VSCO 2 CE, CC0; kick and charley synthesized).
// Sounds are scheduled a little ahead on the audio clock, so the beat stays steady.
const SOUNDS = {
  // name: [number of variants, volume]
  'bois-haut': [1, 0.8], 'bois-bas': [1, 0.6],
  grave: [2, 0.9], conga: [2, 0.6], tape: [2, 0.85],
  'bongo-haut': [2, 0.5], 'bongo-bas': [2, 0.7],
  shaker: [3, 0.3], maracas: [2, 0.35], cabasa: [2, 0.16], guiro: [2, 0.3],
  tambourin: [2, 0.3], claves: [2, 0.35], triangle: [2, 0.18],
  balai: [2, 0.6], caisse: [1, 0.8],
  tambour: [2, 1], agogo: [2, 0.33], 'fente-haut': [2, 0.6], 'fente-bas': [2, 0.55], baton: [2, 0.5],
  kick: [2, 1], 'caisse-claire': [2, 0.55], charley: [2, 0.24]
}
const HIT = { X: 1, x: 0.65, o: 0.35 } // loudness of each character in a track
const AHEAD = 0.15 // seconds scheduled in advance

// Audio state stays outside Alpine: native objects don't work through its reactive proxy.
let ctx, out, timer, lock
let next = 0 // time of the next step
let step = 0 // steps played since the start
let heard = [] // [time, beat] scheduled, to light the dots on time
const buffers = {} // 'grave1' -> AudioBuffer

// The click: wood block, higher on the first beat of the bar.
function clickLoop (beats) {
  let high = ''
  let low = ''
  for (let i = 0; i < beats; i++) {
    const first = i === 0 && beats > 1
    high += first ? 'X' : '.'
    low += first ? '.' : 'x'
  }
  return { beats, steps: 1, tracks: { 'bois-haut': high, 'bois-bas': low } }
}

function metronome () {
  return {
    LOOPS,
    data: { bpm: 90, loop: null, beats: 4, click: false, volume: 0.8, ...store.get('metronome', {}) },
    playing: false,
    loading: false,
    beat: -1, // beat of the bar being heard, for the dots
    taps: [],

    init () {
      Alpine.effect(() => store.set('metronome', this.data))
      Alpine.effect(() => { if (out) out.gain.value = this.data.volume })
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop() })
    },

    get loop () { return LOOPS.find(l => l.name === this.data.loop) },
    get min () { return this.loop ? this.loop.min : 30 },
    get max () { return this.loop ? this.loop.max : 240 },
    get beats () { return this.loop ? this.loop.beats : this.data.beats },

    setBpm (bpm) { this.data.bpm = Math.round(Math.min(this.max, Math.max(this.min, bpm))) },

    // Choose a loop (or null for the click alone); the tempo moves into its range.
    choose (name) {
      this.data.loop = this.data.loop === name ? null : name
      this.setBpm(this.data.bpm)
      this.restart()
    },

    fits (loop) { return this.data.bpm >= loop.min && this.data.bpm <= loop.max },

    // Tap tempo: the mean interval of the last taps.
    tap () {
      const now = performance.now()
      this.taps = this.taps.filter(t => now - t < 2500).concat(now).slice(-5)
      if (this.taps.length < 2) return
      const gap = (this.taps.at(-1) - this.taps[0]) / (this.taps.length - 1)
      this.setBpm(60000 / gap)
    },

    async load () {
      if (navigator.audioSession) navigator.audioSession.type = 'playback' // iPhone: play even with the silent switch on
      ctx ||= new AudioContext()
      if (!out) {
        out = ctx.createGain()
        out.gain.value = this.data.volume
        const limiter = ctx.createDynamicsCompressor() // hits landing together never distort
        limiter.threshold.value = -10
        limiter.ratio.value = 8
        out.connect(limiter).connect(ctx.destination)
      }
      const names = Object.entries(SOUNDS).flatMap(([name, [n]]) => Array.from({ length: n }, (_, i) => name + (i + 1)))
      await Promise.all(names.filter(n => !buffers[n]).map(async n => {
        buffers[n] = await ctx.decodeAudioData(await (await fetch('sounds/' + n + '.flac')).arrayBuffer())
      }))
    },

    async toggle () {
      if (this.playing) return this.stop()
      this.loading = true
      await this.load()
      await ctx.resume()
      this.loading = false
      this.start()
    },

    start () {
      this.playing = true
      navigator.wakeLock?.request('screen').then(l => { lock = l }).catch(() => {}) // keep the screen on
      step = 0
      next = ctx.currentTime + 0.05
      heard = []
      timer = setInterval(() => this.schedule(), 25)
      this.schedule()
      const draw = () => {
        if (!this.playing) return
        while (heard.length && heard[0][0] <= ctx.currentTime) this.beat = heard.shift()[1]
        requestAnimationFrame(draw)
      }
      draw()
    },

    stop () {
      this.playing = false
      clearInterval(timer)
      lock?.release()
      lock = null
      this.beat = -1
    },

    // After a change of loop or bar: start again on the first beat.
    restart () {
      if (!this.playing) return
      this.stop()
      this.start()
    },

    // The tracks to play: the loop, with the click on top if asked.
    get pattern () {
      const click = clickLoop(this.beats)
      if (!this.loop) return click
      if (!this.data.click) return this.loop
      const tracks = { ...this.loop.tracks }
      const pad = '.'.repeat(this.loop.steps - 1)
      for (const [name, line] of Object.entries(click.tracks)) tracks[name] = [...line].map(c => c + pad).join('')
      return { ...this.loop, tracks }
    },

    // Schedule every step that starts within the next AHEAD seconds.
    // Each track loops over its own length: a one-bar track repeats under a four-bar one.
    schedule () {
      const p = this.pattern
      const tracks = Object.entries(p.tracks).map(([name, line]) => [name, line.replace(/[| ]/g, '')])
      while (next < ctx.currentTime + AHEAD) {
        const length = 60 / this.data.bpm / p.steps
        const inBeat = step % p.steps
        const swing = p.swing && inBeat % 2 === 1 ? p.swing * length : 0
        if (inBeat === 0) heard.push([next, Math.floor(step / p.steps) % p.beats])
        for (const [name, line] of tracks) {
          const c = line[step % line.length]
          if (c === 'o' && Math.random() < 0.15) continue // soft notes are sometimes left out, like a person playing
          if (HIT[c]) this.play(name, next + swing, HIT[c] * (name.startsWith('bois') ? 1 : p.volume || 1))
        }
        next += length
        step++
      }
    },

    // One hit, a little varied in time and loudness, like a person playing.
    play (name, time, hit) {
      const [n, volume] = SOUNDS[name]
      const source = ctx.createBufferSource()
      source.buffer = buffers[name + (1 + Math.floor(Math.random() * n))]
      const gain = ctx.createGain()
      const human = name.startsWith('bois') ? 1 : 0.88 + Math.random() * 0.24
      gain.gain.value = volume * hit * human
      source.connect(gain).connect(out)
      const late = name.startsWith('bois') ? 0 : Math.random() * 0.006
      source.start(time + late)
    }
  }
}
