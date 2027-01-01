const DAY = 864e5

// Dates are "YYYY-MM-DD" keys; Date.parse reads them as UTC midnight.
const iso = t => new Date(t).toISOString().slice(0, 10)
const today = () => iso(Date.now() - new Date().getTimezoneOffset() * 6e4)
const fmtDate = key => new Date(key).toLocaleDateString('fr', { weekday: 'short', day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' })
const sum = numbers => numbers.reduce((a, b) => a + b, 0)

// `param`: label of an optional second number, its unit in parentheses.
const EXERCISES = [
  { name: 'Pompes' },
  { name: 'Tractions' },
  { name: 'Tractions lestées', param: 'Lest (kg)' },
  { name: 'Dips' },
  { name: 'Squats' },
  { name: 'Squats lestés', param: 'Lest (kg)' },
  { name: 'Abdos' },
  { name: 'Gainage', seconds: true }
]

// Sets: { id, date, exercise, reps, param }, in the order they were added.
function sport () {
  return {
    data: store.get('sport', { exercises: [], sets: [] }), // exercises: only the ones added by the user
    form: {},
    saved: false,
    today,
    fmtDate,

    init () {
      Alpine.effect(() => store.set('sport', this.data))
      this.reset()
    },

    get exercises () { return [...EXERCISES, ...this.data.exercises] },
    get exercise () { return this.find(this.form.exercise) }, // undefined while adding a new one

    find (name) { return this.exercises.find(e => e.name.toLowerCase() === name?.toLowerCase()) },

    // --- Form ---

    // Ready for a new set, like the last one.
    reset () {
      this.form = { id: null, date: today(), exercise: '', reps: '', param: '', newName: '', newParam: '' }
      this.choose(this.data.sets.at(-1)?.exercise || EXERCISES[0].name)
    },

    choose (name) {
      this.form.exercise = name
      if (this.form.id) return // editing a set: keep its numbers
      const last = this.data.sets.findLast(s => s.exercise === name)
      this.form.reps = last?.reps ?? ''
      this.form.param = last?.param ?? ''
    },

    edit (set) {
      this.form = { ...set, param: set.param ?? '', newName: '', newParam: '' }
      window.scrollTo(0, 0)
    },

    save () {
      const exercise = this.exercise || this.addExercise()
      if (!exercise) return
      const { id, date, reps, param } = this.form
      const set = { id: id || Date.now(), date, exercise: exercise.name, reps: +reps, param: exercise.param && param !== '' ? +param : null }
      if (id) {
        this.data.sets = this.data.sets.map(s => s.id === id ? set : s)
        this.clean()
        this.reset()
      } else {
        this.data.sets.push(set)
        this.choose(exercise.name)
      }
      document.activeElement.blur() // closes the phone keyboard
      this.saved = true
      setTimeout(() => { this.saved = false }, 1500)
    },

    remove () {
      if (!confirm('Supprimer cette série ?')) return
      this.data.sets = this.data.sets.filter(s => s.id !== this.form.id)
      this.clean()
      this.reset()
    },

    addExercise () {
      const name = this.form.newName.trim()
      if (!name) return
      if (!this.find(name)) this.data.exercises.push({ name, param: this.form.newParam.trim() })
      this.form.newName = this.form.newParam = ''
      return this.find(name)
    },

    // Forget the added exercises that have no set left.
    clean () {
      this.data.exercises = this.data.exercises.filter(e => this.data.sets.some(s => s.exercise === e.name))
    },

    // --- Results ---

    // "20", "45 s" or "8 × 10 kg"
    fmt (set) {
      const { param, seconds } = this.find(set.exercise)
      const reps = set.reps + (seconds ? ' s' : '')
      if (set.param === null) return reps
      const unit = param.match(/\((.+)\)/)?.[1] || param
      return reps + ' × ' + set.param.toLocaleString('fr') + ' ' + unit
    },

    // Newest day first: [{ date, exercises: [{ name, sets }] }]
    get days () {
      const days = Object.groupBy(this.data.sets, s => s.date)
      return Object.keys(days).sort().reverse().map(date => ({
        date,
        exercises: Object.entries(Object.groupBy(days[date], s => s.exercise)).map(([name, sets]) => ({ name, sets }))
      }))
    },

    get exerciseSets () { return this.data.sets.filter(s => s.exercise === this.exercise?.name) },

    // Best set: the highest parameter, then the most repetitions.
    get record () { return this.exerciseSets.toSorted((a, b) => b.param - a.param || b.reps - a.reps)[0] },

    // Last 12 weeks: one bar per day, as high as the total of its sets.
    get chart () {
      const to = Date.parse(today()), from = to - 83 * DAY
      const days = Object.entries(Object.groupBy(this.exerciseSets, s => s.date))
        .filter(([date]) => Date.parse(date) >= from)
        .map(([date, sets]) => ({ x: (Date.parse(date) - from) / DAY * 3.5 + 2, total: sum(sets.map(s => s.reps)) }))
      if (!days.length) return null
      const max = Math.max(...days.map(d => d.total))
      return {
        max,
        bars: days.map(d => `M${d.x} 100V${100 - d.total / max * 100}`).join(''),
        from: fmtDate(iso(from)),
        to: fmtDate(iso(to))
      }
    }
  }
}
