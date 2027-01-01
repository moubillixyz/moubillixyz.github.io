// Rubik's Cube timer inspired by Twisty Timer: hold to start, tap to stop, one solve per scramble.

const HOLD = 300 // ms to hold before the timer is ready

const SIZES = [2, 3, 4, 5, 6, 7]
const FACES = ['U', 'D', 'L', 'R', 'F', 'B']
const AXIS = { U: 'ud', D: 'ud', L: 'lr', R: 'lr', F: 'fb', B: 'fb' }
const SUFFIX = ['', "'", '2']

// Moves adapted to the cube size: 2x2 uses only U, R, F; bigger cubes add wide moves.
// Lengths: 11 for 2x2, then 20, 40, 60, 80, 100 moves.
function makeScramble (size) {
  const faces = size === 2 ? ['U', 'R', 'F'] : FACES
  const length = size === 2 ? 11 : (size - 2) * 20
  const maxDepth = size <= 3 ? 1 : Math.floor(size / 2)
  const moves = []
  let axis = ''
  while (moves.length < length) {
    const face = faces[Math.floor(Math.random() * faces.length)]
    if (AXIS[face] === axis) continue
    axis = AXIS[face]
    const depth = 1 + Math.floor(Math.random() * maxDepth)
    const name = depth === 1 ? face : (depth > 2 ? depth : '') + face + 'w'
    moves.push(name + SUFFIX[Math.floor(Math.random() * 3)])
  }
  return moves.join(' ')
}

// Centiseconds, like a real speedcubing timer: 12.34 or 1:02.34.
function fmt (ms) {
  const cs = Math.floor(ms / 10)
  const min = Math.floor(cs / 6000)
  const sec = Math.floor(cs / 100) % 60
  const cent = cs % 100
  return (min ? min + ':' + String(sec).padStart(2, '0') : sec) + '.' + String(cent).padStart(2, '0')
}

function timer3x3 () {
  const data = store.get('timer3x3', { solves: [] })
  if (!SIZES.includes(data.size)) data.size = 3
  return {
    data,
    SIZES,
    state: 'idle', // idle | holding | ready | running
    scramble: '',
    groupName: '',
    elapsed: 0,
    startTime: 0,
    holdTimer: null,
    raf: null,
    pointers: new Set(),
    needed: 1,
    selected: null, // id of the solve showing its actions

    init () {
      this.data.groups ||= []
      this.data.current ||= {} // selected group id for each cube size
      this.data.solves ||= []
      // Solves from before groups existed go to a default group for their size.
      for (const s of this.data.solves) {
        if (s.groupId) continue
        const size = s.size || 3
        const g = this.data.groups.find(g => g.size === size) || this.createGroup(size, 'Groupe 1')
        s.groupId = g.id
        delete s.size
      }
      this.ensure(this.data.size)
      this.scramble = makeScramble(this.data.size)
      Alpine.effect(() => store.set('timer3x3', this.data))
      window.addEventListener('keydown', (e) => this.keyDown(e))
      window.addEventListener('keyup', (e) => this.keyUp(e))
    },

    get groupId () { return this.data.current[this.data.size] },
    get groups () { return this.groupsOf(this.data.size) },
    get solves () { return this.data.solves.filter(s => s.groupId === this.groupId) },

    get display () {
      if (this.state === 'running') return fmt(this.elapsed)
      const last = this.solves.at(-1)
      return last ? this.time(last) : '0.00'
    },

    get hint () {
      if (this.state === 'holding') return 'Maintenir…'
      if (this.state === 'ready') return 'Prêt'
      return 'Maintenir 2 doigts ou Espace'
    },

    get best () {
      const times = this.times()
      return times.length ? fmt(Math.min(...times)) : '—'
    },

    get mean () {
      const times = this.times()
      return times.length ? fmt(times.reduce((a, b) => a + b, 0) / times.length) : '—'
    },

    times () {
      return this.solves.map(s => this.ms(s)).filter(t => t < Infinity)
    },

    average (n) {
      const recent = this.solves.slice(-n)
      if (recent.length < n) return '—'
      const times = recent.map(s => this.ms(s)).sort((a, b) => a - b)
      if (times[n - 2] === Infinity) return 'DNF' // two DNFs or more
      const kept = times.slice(1, -1) // removes the best and the worst
      return fmt(kept.reduce((a, b) => a + b, 0) / kept.length)
    },

    ms (solve) {
      if (solve.penalty === 'dnf') return Infinity
      return solve.ms + (solve.penalty === 2 ? 2000 : 0)
    },

    time (solve) {
      return solve.penalty === 'dnf' ? 'DNF' : fmt(this.ms(solve))
    },

    get list () { return this.solves.slice().reverse() },

    // --- Groupes de résolutions, un par taille de cube ---

    groupsOf (size) { return this.data.groups.filter(g => g.size === size) },

    newGroupId () { return Math.max(Date.now(), ...this.data.groups.map(g => g.id + 1)) },

    createGroup (size, name) {
      const g = { id: this.newGroupId(), size, name }
      this.data.groups.push(g)
      this.data.current[size] = g.id
      return g
    },

    // Every cube size needs at least one group, and the current one must exist.
    ensure (size) {
      if (!this.groupsOf(size).length) this.createGroup(size, 'Groupe 1')
      if (!this.groupsOf(size).some(g => g.id === this.data.current[size])) {
        this.data.current[size] = this.groupsOf(size)[0].id
      }
    },

    setGroup (id) {
      if (this.state === 'running') return
      this.data.current[this.data.size] = id
      this.selected = null
    },

    addGroup () {
      const name = this.groupName.trim()
      if (!name || this.state === 'running') return
      this.createGroup(this.data.size, name)
      this.groupName = ''
      this.selected = null
      document.activeElement.blur()
    },

    removeGroup () {
      if (this.groups.length < 2 || this.state === 'running') return
      const g = this.groups.find(g => g.id === this.groupId)
      const n = this.data.solves.filter(s => s.groupId === g.id).length
      const suffix = n ? ' et ses ' + n + ' temps' : ''
      if (!confirm('Supprimer le groupe « ' + g.name + ' »' + suffix + ' ?')) return
      this.data.groups = this.data.groups.filter(x => x.id !== g.id)
      this.data.solves = this.data.solves.filter(s => s.groupId !== g.id)
      delete this.data.current[g.size]
      this.ensure(g.size)
      this.selected = null
    },

    setSize (size) {
      if (this.state === 'running') return
      this.data.size = size
      this.ensure(size)
      this.selected = null
      this.scramble = makeScramble(size)
    },

    newScramble () {
      if (this.state === 'running') return
      this.scramble = makeScramble(this.data.size)
    },

    // --- Timer ---

    down (e) {
      if (this.state === 'running') { this.stop(); return }
      e.preventDefault()
      e.currentTarget.setPointerCapture?.(e.pointerId)
      this.pointers.add(e.pointerId)
      this.needed = e.pointerType === 'touch' ? 2 : 1
      if (this.pointers.size >= this.needed && this.state === 'idle') this.hold()
    },

    up (e) {
      this.pointers.delete(e.pointerId)
      if ((this.state === 'holding' || this.state === 'ready') && this.pointers.size < this.needed) this.release()
    },

    hold () {
      this.state = 'holding'
      this.holdTimer = setTimeout(() => {
        if (this.state === 'holding') this.state = 'ready'
      }, HOLD)
    },

    release () {
      clearTimeout(this.holdTimer)
      if (this.state === 'ready') this.start()
      else this.state = 'idle'
    },

    start () {
      this.pointers.clear()
      this.state = 'running'
      this.elapsed = 0
      this.startTime = performance.now()
      const tick = () => {
        if (this.state !== 'running') return
        this.elapsed = performance.now() - this.startTime
        this.raf = requestAnimationFrame(tick)
      }
      this.raf = requestAnimationFrame(tick)
    },

    stop () {
      cancelAnimationFrame(this.raf)
      const ms = performance.now() - this.startTime
      this.elapsed = ms
      this.state = 'idle'
      this.data.solves.push({ id: Date.now(), groupId: this.groupId, ms, penalty: 0, scramble: this.scramble })
      this.scramble = makeScramble(this.data.size)
      this.selected = null
    },

    keyDown (e) {
      if (e.code !== 'Space' || e.repeat) return
      if (e.target.closest('input, select, textarea')) return
      e.preventDefault()
      if (this.state === 'running') { this.stop(); return }
      if (this.state === 'idle') {
        this.needed = 1
        this.pointers.add('key')
        this.hold()
      }
    },

    keyUp (e) {
      if (e.code !== 'Space' || !this.pointers.has('key')) return
      this.pointers.delete('key')
      if (this.state === 'holding' || this.state === 'ready') this.release()
    },

    // --- Solves ---

    penalty (solve, p) {
      solve.penalty = solve.penalty === p ? 0 : p
    },

    remove (solve) {
      if (!confirm('Supprimer ce temps ?')) return
      this.data.solves = this.data.solves.filter(s => s.id !== solve.id)
      this.selected = null
    }
  }
}
