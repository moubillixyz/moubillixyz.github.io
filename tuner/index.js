const PITCHY = '../vendor/pitchy.js'
offline(PITCHY, '../vendor/fft.js')
const NOTES = ['Do', 'Do♯', 'Ré', 'Ré♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si']
const LETTERS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const STRINGS = [40, 45, 50, 55, 59, 64] // guitar strings as MIDI note numbers: E2 A2 D3 G3 B3 E4

function tuner () {
  return {
    NOTES,
    LETTERS,
    STRINGS,
    data: store.get('tuner', { mode: 'guitar' }), // 'guitar': nearest string, 'notes': nearest note
    on: false,
    error: '',
    midi: null, // smoothed pitch, in semitones (69 = A 440 Hz)
    hz: 0,
    stale: false,

    init () { Alpine.effect(() => store.set('tuner', this.data)) },

    get target () {
      if (this.data.mode === 'notes') return Math.round(this.midi)
      return STRINGS.reduce((a, s) => Math.abs(s - this.midi) < Math.abs(a - this.midi) ? s : a)
    },
    get cents () { return Math.round((this.midi - this.target) * 100) },
    get inTune () { return Math.abs(this.cents) <= 5 },

    // English octave number (A4 = 440 Hz). The French one is one less (La3).
    octave (m) { return Math.floor(m / 12) - 1 },

    async start () {
      let stream
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      } catch (e) {
        this.error = 'Micro non autorisé.'
        return
      }
      const { PitchDetector } = await import(PITCHY)
      const ctx = new AudioContext()
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 4096 // long enough for the low E (82 Hz)
      ctx.createMediaStreamSource(stream).connect(analyser)
      const detector = PitchDetector.forFloat32Array(analyser.fftSize)
      const buf = new Float32Array(analyser.fftSize)
      let last = 0
      this.on = true
      navigator.wakeLock?.request('screen').catch(() => {}) // keep the screen on, released when the page is hidden

      const loop = () => {
        if (!this.on) return
        analyser.getFloatTimeDomainData(buf)
        const volume = Math.sqrt(buf.reduce((s, x) => s + x * x, 0) / buf.length)
        const [hz, clarity] = detector.findPitch(buf, ctx.sampleRate)
        if (volume > 0.01 && clarity > 0.9 && hz > 30 && hz < 4200) {
          const midi = 69 + 12 * Math.log2(hz / 440)
          // Smooth small changes, jump on a new note.
          this.midi = this.midi !== null && Math.abs(midi - this.midi) < 0.5 ? this.midi + (midi - this.midi) * 0.3 : midi
          this.hz = hz
          last = Date.now()
        }
        this.stale = Date.now() - last > 1500
        requestAnimationFrame(loop)
      }
      loop()

      // Free the microphone when leaving the page.
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) return
        this.on = false
        stream.getTracks().forEach(t => t.stop())
        ctx.close()
      }, { once: true })
    }
  }
}
