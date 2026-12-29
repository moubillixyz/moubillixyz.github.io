// Metronome: a wooden click, or rhythm loops. The sound is in player.js.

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
      Alpine.effect(() => player.setVolume(this.data.volume))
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

    async toggle () {
      if (this.playing) return this.stop()
      this.loading = true
      await player.load(this.data.volume)
      this.loading = false
      this.start()
    },

    start () {
      this.playing = true
      player.keepAwake(true)
      player.start({
        pattern: () => this.pattern,
        bpm: () => this.data.bpm,
        onFrame: position => { this.beat = Math.floor(position) % this.beats }
      })
    },

    stop () {
      this.playing = false
      player.stop()
      player.keepAwake(false)
      this.beat = -1
    },

    // After a change of loop or bar: start again on the first beat.
    restart () {
      if (this.playing) this.start()
    },

    // What to play: the loop, with the click on top if asked.
    get pattern () {
      if (!this.loop) return clickLoop(this.beats)
      return this.data.click ? withClick(this.loop) : this.loop
    }
  }
}
