// Simple calculator: a display, one pending operation, nothing else.
function calculator () {
  const MAX = 12 // digits typed, to keep the display on one line

  // Display uses the French decimal comma, numbers use a dot.
  const val = s => parseFloat(s.replace(',', '.'))
  const fmt = n => !Number.isFinite(n) ? 'Erreur' : String(parseFloat(n.toPrecision(12))).replace('.', ',')

  return {
    display: '0',
    acc: null, // number kept while the next one is typed
    op: null, // pending operation: + − × ÷
    fresh: true, // next digit starts a new number

    get pending () { return this.op ? fmt(this.acc) + ' ' + this.op : '' },

    digit (d) {
      if (this.display === 'Erreur' || this.fresh) {
        this.display = d
        this.fresh = false
      } else if (this.display.replace('-', '').replace(',', '').length < MAX) {
        this.display = this.display === '0' ? d : this.display + d
      }
    },

    point () {
      if (this.display === 'Erreur' || this.fresh) {
        this.display = '0,'
        this.fresh = false
      } else if (!this.display.includes(',')) {
        this.display += ','
      }
    },

    sign () {
      if (this.display === 'Erreur' || this.display === '0') return
      this.display = this.display.startsWith('-') ? this.display.slice(1) : '-' + this.display
    },

    percent () {
      if (this.display === 'Erreur') return
      this.display = fmt(val(this.display) / 100)
      this.fresh = false // can be used right away, e.g. 200 × 10 % =
    },

    back () {
      if (this.display === 'Erreur' || this.fresh) {
        this.display = '0'
        this.fresh = true
        return
      }
      this.display = this.display.slice(0, -1)
      if (this.display === '' || this.display === '-') this.display = '0'
      if (this.display === '0') this.fresh = true
    },

    clear () {
      this.display = '0'
      this.acc = null
      this.op = null
      this.fresh = true
    },

    error () {
      this.clear()
      this.display = 'Erreur'
    },

    // + − × ÷
    calc (a, op, b) {
      if (op === '+') return a + b
      if (op === '−') return a - b
      if (op === '×') return a * b
      return a / b
    },

    operator (next) {
      if (this.display === 'Erreur') return
      if (this.op && this.fresh) { this.op = next; return } // replaces the operator
      const n = val(this.display)
      if (this.acc === null) {
        this.acc = n
      } else if (this.op) {
        this.acc = this.calc(this.acc, this.op, n)
        if (!Number.isFinite(this.acc)) return this.error()
      }
      this.display = fmt(this.acc)
      this.op = next
      this.fresh = true
    },

    equals () {
      if (this.display === 'Erreur') return
      if (!this.op) { this.fresh = true; return }
      if (this.fresh) return // nothing typed after the operator
      const result = this.calc(this.acc, this.op, val(this.display))
      if (!Number.isFinite(result)) return this.error()
      this.display = fmt(result)
      this.acc = null
      this.op = null
      this.fresh = true
    },

    // Keyboard support, for a computer.
    init () {
      window.addEventListener('keydown', (e) => {
        // Let a focused link or button handle Enter and Space natively.
        if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('a, button')) return
        const k = e.key
        if (/^[0-9]$/.test(k)) this.digit(k)
        else if (k === '.' || k === ',') this.point()
        else if (k === '+') this.operator('+')
        else if (k === '-') this.operator('−')
        else if (k === '*' || k === 'x') this.operator('×')
        else if (k === '/') this.operator('÷')
        else if (k === 'Enter' || k === '=') this.equals()
        else if (k === 'Backspace') this.back()
        else if (k === 'Escape' || k === 'c') this.clear()
        else if (k === '%') this.percent()
        else return
        e.preventDefault()
      })
    }
  }
}
