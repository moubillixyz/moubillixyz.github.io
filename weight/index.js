const DAY = 864e5

// Dates are "YYYY-MM-DD" keys; Date.parse reads them as UTC midnight.
const iso = t => new Date(t).toISOString().slice(0, 10)
const today = () => iso(Date.now() - new Date().getTimezoneOffset() * 6e4)
const monday = key => iso(Date.parse(key) - (new Date(key).getUTCDay() + 6) % 7 * DAY)
const fmtDate = key => new Date(key).toLocaleDateString('fr', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' })
function fmt (x, sign) {
  const r = Math.round(x * 10) / 10 || 0 // avoids "-0,0"
  return (sign && r > 0 ? '+' : '') + r.toLocaleString('fr', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

// Body fat %, US Army one-site tape test (2023): belly at the navel + body weight.
function bodyFat (sex, kg, bellyCm) {
  const lb = kg * 2.20462, inch = bellyCm / 2.54
  return sex === 'f' ? -9.15 - 0.015 * lb + 1.27 * inch : -26.97 - 0.12 * lb + 1.99 * inch
}

function weight () {
  return {
    data: store.get('weight', { entries: {} }),
    form: {},
    saved: false,
    today,
    fmtDate,
    fmt,

    init () {
      Alpine.effect(() => store.set('weight', this.data))
      this.edit(today())
    },

    // Show the entry of a date in the form; focus the weight to type it right away.
    edit (date, focus) {
      const e = this.data.entries[date] || {}
      this.form = { date, kg: e.kg ?? '', belly: e.belly ?? '' }
      if (e.belly) this.$refs.more.open = true
      if (focus) this.$nextTick(() => this.$refs.kg.focus())
    },

    save () {
      const { date, kg, belly } = this.form
      const e = { ...this.data.entries[date] } // keeps fields no longer in the form (old waist values)
      for (const [k, v] of Object.entries({ kg, belly })) {
        if (v === '') delete e[k]
        else e[k] = +v
      }
      if (e.kg || e.belly) this.data.entries[date] = e
      else delete this.data.entries[date]
      document.activeElement.blur() // closes the phone keyboard
      this.saved = true
      setTimeout(() => { this.saved = false }, 1500)
    },

    remove () {
      if (!confirm('Supprimer la mesure du ' + fmtDate(this.form.date) + ' ?')) return
      delete this.data.entries[this.form.date]
      this.edit(this.form.date)
    },

    get dates () { return Object.keys(this.data.entries).filter(d => this.data.entries[d].kg || this.data.entries[d].belly).sort().reverse() },

    get weights () { return this.dates.filter(d => this.data.entries[d].kg).reverse().map(d => [d, this.data.entries[d].kg]) },

    // Weekly means (Monday to Sunday), newest first, with change from the previous week.
    get weeks () {
      const groups = {}
      this.weights.forEach(([d, kg]) => (groups[monday(d)] ||= []).push(kg))
      const weeks = Object.entries(groups).map(([monday, kgs]) => ({ monday, n: kgs.length, mean: kgs.reduce((a, b) => a + b) / kgs.length }))
      weeks.forEach((w, i) => { w.delta = i ? w.mean - weeks[i - 1].mean : null })
      return weeks.reverse()
    },

    // Trend (Hacker's Diet): each day moves it 10% of the way toward the day's weight.
    get trend () {
      let prev
      return this.weights.map(([d, kg]) => {
        const t = Date.parse(d)
        const v = prev ? prev.v + (1 - 0.9 ** ((t - prev.t) / DAY)) * (kg - prev.v) : kg
        prev = { t, v }
        return [d, v]
      })
    },

    fat (date) {
      const e = this.data.entries[date]
      const kg = e.kg ?? this.weights.filter(([d]) => d < date).pop()?.[1]
      const sex = this.$store.profile.sex
      return e.belly && kg && sex ? bodyFat(sex, kg, e.belly) : null
    },

    // Last 12 weeks: daily weights as dots, trend as a line, weekly means as a dashed line.
    get chart () {
      const to = Date.parse(today()), from = to - 84 * DAY
      const pts = this.weights.filter(([d]) => Date.parse(d) >= from)
      if (pts.length < 2) return null
      const start = Math.min(to - DAY, Date.parse(pts[0][0]))
      const trend = this.trend.filter(([d]) => Date.parse(d) >= from)
      const kgs = [...pts, ...trend].map(p => p[1]), min = Math.min(...kgs) - 0.5, max = Math.max(...kgs) + 0.5
      const x = t => (t - start) / (to - start) * 300
      const y = kg => 120 - (kg - min) / (max - min) * 120
      const weeks = this.weeks.slice().reverse().map(w => [Math.min(to, Math.max(start, Date.parse(w.monday) + 3.5 * DAY)), w.mean]).filter(([t]) => t >= start)
      return {
        dots: pts.map(([d, kg]) => `M${x(Date.parse(d))} ${y(kg)}h0`).join(''),
        trend: trend.map(([d, kg], i) => (i ? 'L' : 'M') + x(Date.parse(d)) + ' ' + y(kg)).join(''),
        line: weeks.map(([t, kg], i) => (i ? 'L' : 'M') + x(t) + ' ' + y(kg)).join(''),
        min: fmt(min + 0.5),
        max: fmt(max - 0.5),
        from: fmtDate(iso(start)),
        to: fmtDate(iso(to))
      }
    }
  }
}
