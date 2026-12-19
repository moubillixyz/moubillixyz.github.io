// Shared core, included by every page.

if ('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('sw.js', document.currentScript.src))

// Data of all pages: JSON in localStorage, keys prefixed with "mbx:".
const store = {
  prefix: 'mbx:',

  get (key, fallback) {
    const value = localStorage.getItem(this.prefix + key)
    return value === null ? fallback : JSON.parse(value)
  },

  set (key, value) {
    localStorage.setItem(this.prefix + key, JSON.stringify(value))
  },

  keys () {
    return Object.keys(localStorage).filter(k => k.startsWith(this.prefix)).map(k => k.slice(this.prefix.length))
  },

  download () {
    const data = Object.fromEntries(this.keys().map(k => [k, this.get(k)]))
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    a.download = `moubillixyz-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  },

  async restore (file) {
    const data = JSON.parse(await file.text())
    if (!confirm('Remplacer toutes les données de cet appareil ?')) return
    this.keys().forEach(k => localStorage.removeItem(this.prefix + k))
    Object.entries(data).forEach(([k, v]) => this.set(k, v))
    location.reload()
  }
}

// Pages using Alpine get $store.profile, saved on every change.
document.addEventListener('alpine:init', () => {
  Alpine.store('profile', { name: '', sex: '', ...store.get('profile', {}) })
  Alpine.effect(() => store.set('profile', Alpine.store('profile')))
})
