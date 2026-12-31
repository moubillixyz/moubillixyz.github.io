const DAY = 864e5

// Flashcards with spaced repetition, inspired by AnkiDroid.
// Decks: { id, name }. Cards: { id, deckId, front, back, due, interval, ease, reps }.
function flashcards () {
  return {
    data: store.get('flashcards', { decks: [], cards: [] }),
    mode: 'decks', // decks | deck | review
    deckName: '',
    currentDeckId: null,
    form: { id: null, front: '', back: '' },
    queue: [], // ids of the cards left to review
    revealed: false,
    reverse: false, // false: recto → verso, true: verso → recto

    init () {
      if (!this.data.decks) this.data.decks = []
      // Cards from before decks existed go to a default deck.
      const orphans = this.data.cards.filter(c => c.deckId == null)
      if (orphans.length) {
        const deck = { id: Date.now(), name: 'Général' }
        this.data.decks.unshift(deck)
        orphans.forEach(c => { c.deckId = deck.id })
      }
      Alpine.effect(() => store.set('flashcards', this.data))
    },

    get currentDeck () { return this.data.decks.find(d => d.id === this.currentDeckId) },
    get deckCards () { return this.currentDeck ? this.cardsOf(this.currentDeck) : [] },
    get dueCount () { return this.deckCards.filter(c => c.due <= Date.now()).length },
    get current () { return this.data.cards.find(c => c.id === this.queue[0]) },
    get question () { return !this.current ? '' : this.reverse ? this.current.back : this.current.front },
    get answer () { return !this.current ? '' : this.reverse ? this.current.front : this.current.back },

    cardsOf (deck) { return this.data.cards.filter(c => c.deckId === deck.id) },

    deckSummary (deck) {
      const cards = this.cardsOf(deck)
      if (!cards.length) return 'aucune carte'
      const due = cards.filter(c => c.due <= Date.now()).length
      return cards.length + ' carte' + (cards.length > 1 ? 's' : '') + ' · ' + (due ? due + ' à réviser' : 'rien à réviser')
    },

    // --- Decks ---

    addDeck () {
      const name = this.deckName.trim()
      if (!name) return
      const deck = { id: Date.now(), name }
      this.data.decks.push(deck)
      this.deckName = ''
      document.activeElement.blur() // closes the phone keyboard
      this.open(deck)
    },

    open (deck) {
      this.currentDeckId = deck.id
      this.reset()
      this.mode = 'deck'
    },

    removeDeck (deck) {
      const n = this.cardsOf(deck).length
      const cards = n ? ' et ses ' + n + ' carte' + (n > 1 ? 's' : '') : ''
      if (!confirm('Supprimer le deck « ' + deck.name + ' »' + cards + ' ?')) return
      this.data.decks = this.data.decks.filter(d => d.id !== deck.id)
      this.data.cards = this.data.cards.filter(c => c.deckId !== deck.id)
      if (this.currentDeckId === deck.id) this.currentDeckId = null
    },

    // --- Cards ---

    status (card) {
      if (!card.reps) return 'nouvelle'
      if (card.due <= Date.now()) return 'à réviser'
      return 'dans ' + Math.ceil((card.due - Date.now()) / DAY) + ' j'
    },

    edit (card) {
      this.form = { id: card.id, front: card.front, back: card.back }
      window.scrollTo(0, 0)
      this.$nextTick(() => this.$refs.front.focus())
    },

    reset () {
      this.form = { id: null, front: '', back: '' }
    },

    save () {
      const front = this.form.front.trim()
      const back = this.form.back.trim()
      if (!front || !back) return
      if (this.form.id !== null) {
        const card = this.data.cards.find(c => c.id === this.form.id)
        if (card) { card.front = front; card.back = back }
      } else {
        this.data.cards.push({ id: Date.now(), deckId: this.currentDeckId, front, back, due: 0, interval: 0, ease: 2.5, reps: 0 })
      }
      this.reset()
      document.activeElement.blur() // closes the phone keyboard
    },

    remove (card) {
      if (!confirm('Supprimer « ' + card.front + ' » ?')) return
      this.data.cards = this.data.cards.filter(c => c.id !== card.id)
      if (this.form.id === card.id) this.reset()
    },

    // --- Review ---

    start () {
      const now = Date.now()
      this.queue = this.deckCards.filter(c => c.due <= now).sort((a, b) => a.due - b.due).map(c => c.id)
      this.revealed = false
      this.mode = 'review'
    },

    // SM-2 inspired: interval in days, ease factor (2.5 at first).
    schedule (card, rating) {
      const ease = card.ease || 2.5
      const interval = card.interval || 0
      if (rating === 'again') return { interval: 0, ease: Math.max(1.3, ease - 0.2) }
      if (rating === 'hard') return { interval: Math.max(interval + 1, Math.round(interval * 1.2)), ease: Math.max(1.3, ease - 0.15) }
      if (rating === 'easy') return { interval: interval ? Math.max(interval + 1, Math.round(interval * ease * 1.3)) : 4, ease: ease + 0.15 }
      return { interval: interval ? Math.max(interval + 1, Math.round(interval * ease)) : 1, ease }
    },

    // Text shown under each rating button.
    next (rating) {
      if (!this.current) return ''
      const days = this.schedule(this.current, rating).interval
      return days ? days + ' j' : '<1 min'
    },

    grade (rating) {
      const card = this.current
      if (!card) return
      const s = this.schedule(card, rating)
      card.interval = s.interval
      card.ease = s.ease
      card.reps = (card.reps || 0) + 1
      card.due = Date.now() + s.interval * DAY
      if (rating === 'again') this.queue.push(this.queue.shift()) // comes back at the end of this session
      else this.queue.shift()
      this.revealed = false
    }
  }
}
