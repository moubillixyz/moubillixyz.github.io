// Plays rhythms with percussion samples (VSCO 2 CE, CC0; kick and charley synthesized). Used by the metronome and guitar pages.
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
const SOUNDS_URL = new URL('sounds/', document.currentScript.src)
const FILES = Object.entries(SOUNDS).flatMap(([name, [n]]) => Array.from({ length: n }, (_, i) => name + (i + 1))) // 'grave1', 'grave2'...
offline(...FILES.map(soundUrl))

function soundUrl (file) { return new URL(file + '.flac', SOUNDS_URL) }

const HIT = { X: 1, x: 0.65, o: 0.35 } // loudness of each character in a track
const AHEAD = 0.15 // seconds scheduled in advance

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

// A loop with the click on top.
function withClick (loop) {
  const tracks = { ...loop.tracks }
  const pad = '.'.repeat(loop.steps - 1)
  for (const [name, line] of Object.entries(clickLoop(loop.beats).tracks)) tracks[name] = [...line].map(c => c + pad).join('')
  return { ...loop, tracks }
}

const player = {
  buffers: {}, // 'grave1' -> AudioBuffer

  // To call from a tap: browsers refuse to play sound otherwise.
  async load (volume) {
    if (navigator.audioSession) navigator.audioSession.type = 'playback' // iPhone: play even with the silent switch on
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.out = this.ctx.createGain()
      const limiter = this.ctx.createDynamicsCompressor() // hits landing together never distort
      limiter.threshold.value = -10
      limiter.ratio.value = 8
      this.out.connect(limiter).connect(this.ctx.destination)
    }
    this.setVolume(volume)
    await Promise.all(FILES.filter(n => !this.buffers[n]).map(async n => {
      this.buffers[n] = await this.ctx.decodeAudioData(await (await fetch(soundUrl(n))).arrayBuffer())
    }))
    await this.ctx.resume()
  },

  setVolume (volume) { if (this.out) this.out.gain.value = volume },

  // pattern(bar): what to play in this bar. bpm(): the tempo. onFrame(position): called on every frame, position in beats.
  // firstBar: negative to count some bars before the start.
  start ({ pattern, bpm, onFrame, firstBar = 0 }) {
    this.stop()
    Object.assign(this, { playing: true, pattern, bpm, bar: firstBar, step: 0, next: this.ctx.currentTime + 0.05, heard: [] })
    this.timer = setInterval(() => this.schedule(), 25)
    this.schedule()
    const timer = this.timer
    let last // the beat being heard: [time, number]
    const draw = () => {
      if (this.timer !== timer) return // stopped or restarted
      while (this.heard.length && this.heard[0][0] <= this.ctx.currentTime) last = this.heard.shift()
      if (last) onFrame(last[1] + Math.min(0.999, (this.ctx.currentTime - last[0]) * bpm() / 60))
      requestAnimationFrame(draw)
    }
    draw()
  },

  stop () {
    this.playing = false
    clearInterval(this.timer)
    this.timer = null
  },

  // Keep the screen on, or let it sleep again. The browser drops the lock when the page is hidden: ask again after that.
  async keepAwake (on) {
    this.awake = on
    if (on && (!this.lock || this.lock.released)) {
      const lock = await navigator.wakeLock?.request('screen').catch(() => {}) // refused when the battery is low
      if (this.lock && !this.lock.released) lock?.release() // asked twice
      else this.lock = lock
    }
    if (!this.awake) this.lock?.release()
  },

  // Schedule every step that starts within the next AHEAD seconds.
  // Each track loops over its own length: a one-bar track repeats under a four-bar one.
  schedule () {
    while (this.next < this.ctx.currentTime + AHEAD) {
      const p = this.pattern(this.bar)
      const length = 60 / this.bpm() / p.steps
      const inBeat = this.step % p.steps
      const swing = p.swing && inBeat % 2 === 1 ? p.swing * length : 0
      if (inBeat === 0) this.heard.push([this.next, this.bar * p.beats + this.step / p.steps])
      for (const [name, track] of Object.entries(p.tracks)) {
        const line = track.replace(/[| ]/g, '')
        const c = line.at((this.bar * p.beats * p.steps + this.step) % line.length)
        if (c === 'o' && Math.random() < 0.15) continue // soft notes are sometimes left out, like a person playing
        if (HIT[c]) this.play(name, this.next + swing, HIT[c] * (name.startsWith('bois') ? 1 : p.volume || 1))
      }
      this.next += length
      this.step++
      if (this.step === p.beats * p.steps) {
        this.step = 0
        this.bar++
      }
    }
  },

  // One hit, a little varied in time and loudness, like a person playing.
  play (name, time, hit) {
    const [n, volume] = SOUNDS[name]
    const source = this.ctx.createBufferSource()
    source.buffer = this.buffers[name + (1 + Math.floor(Math.random() * n))]
    const gain = this.ctx.createGain()
    const human = name.startsWith('bois') ? 1 : 0.88 + Math.random() * 0.24
    gain.gain.value = volume * hit * human
    source.connect(gain).connect(this.out)
    const late = name.startsWith('bois') ? 0 : Math.random() * 0.006
    source.start(time + late)
  }
}
