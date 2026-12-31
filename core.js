// Shared core, included by every page.

if ('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('sw.js', document.currentScript.src))

// Keep files on the device, so that the page opens again without network.
// The files written in the HTML are kept automatically. A page calls this for the ones it loads later.
let saving = 0
async function offline (...files) {
  if (!('serviceWorker' in navigator)) return
  saving++
  const { active } = await navigator.serviceWorker.ready
  const { port1, port2 } = new MessageChannel()
  port1.onmessage = () => saving--
  active.postMessage(files.map(f => new URL(f, location.href).href), [port2])
}
window.addEventListener('load', () => {
  offline(location.pathname, ...[...document.querySelectorAll('script[src], link[href]')].map(e => e.src || e.href))
})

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
    let data
    try { data = JSON.parse(await file.text()) } catch { /* not JSON: refused below */ }
    const isObject = v => v?.constructor === Object
    if (!isObject(data) || !isObject(data.profile)) return alert('Ce fichier n’est pas une sauvegarde de cette appli.') // every backup has a profile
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
