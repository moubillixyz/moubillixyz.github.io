// Service worker: makes the app usable offline.
// Strategy: network-first, falling back to the cache. Every successful GET
// refreshes the cache, so the app updates implicitly whenever the network is
// available and keeps working with the last known version when it is not.

const CACHE = 'moubillixyz-v23'

// Files fetched at install time so the app works offline right after the first visit.
const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './favicon.ico',
  './icon-192x192.png',
  './icon-512x512.png',
  './core.css',
  './core.js',
  './profile/',
  './chess/',
  './chess/index.js',
  './chess/board.js',
  './chess/board.css',
  ...['w', 'b'].flatMap(c => [...'KQRBNP'].map(p => `./chess/pieces/${c}${p}.svg`)),
  './chess/coach.js',
  './chess/understand.js',
  './chess/openings/',
  './chess/openings/index.js',
  './chess/openings/repertoire.js',
  './chess/puzzles/',
  './chess/puzzles/index.js',
  './chess/puzzles/puzzles.json',
  './sudoku/',
  './sudoku/index.js',
  './weight/',
  './weight/index.js',
  './calculator/',
  './calculator/index.js',
  './flashcards/',
  './flashcards/index.js',
  './timer3x3/',
  './timer3x3/index.js',
  './tuner/',
  './tuner/index.js',
  './metronome/',
  './metronome/index.js',
  './metronome/loops.js',
  './metronome/player.js',
  ...['bois-haut1', 'bois-bas1', 'grave1', 'grave2', 'conga1', 'conga2', 'tape1', 'tape2', 'bongo-haut1', 'bongo-haut2', 'bongo-bas1', 'bongo-bas2', 'shaker1', 'shaker2', 'shaker3', 'maracas1', 'maracas2', 'cabasa1', 'cabasa2', 'guiro1', 'guiro2', 'tambourin1', 'tambourin2', 'claves1', 'claves2', 'triangle1', 'triangle2', 'balai1', 'balai2', 'caisse1', 'tambour1', 'tambour2', 'agogo1', 'agogo2', 'fente-haut1', 'fente-haut2', 'fente-bas1', 'fente-bas2', 'baton1', 'baton2', 'kick1', 'kick2', 'caisse-claire1', 'caisse-claire2', 'charley1', 'charley2'].map(n => `./metronome/sounds/${n}.flac`),
  './guitar/',
  './guitar/index.js',
  './guitar/exercises.js',
  './words/',
  './words/index.js',
  './words/data/fr.json',
  './words/data/en.json',
  'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4',
  'https://unpkg.com/alpinejs',
  'https://cdn.jsdelivr.net/npm/qqwing@1.3.4/+esm',
  'https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm',
  'https://cdn.jsdelivr.net/npm/pitchy@4/+esm',
  'https://cdn.jsdelivr.net/npm/fft.js@4.0.4/+esm'
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok || response.type === 'opaque') {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      })
      .catch(() =>
        caches.match(request, { ignoreSearch: true })
          .then((cached) => cached || (request.mode === 'navigate' && caches.match('./')))
          .then((cached) => (cached ? cleanRedirect(cached) : Response.error()))
      )
  )
})

// Browsers refuse a redirected response as the answer to a navigation
// (e.g. /profile cached after a redirect to /profile/), so strip the flag.
function cleanRedirect (response) {
  if (!response.redirected) return response
  return response.blob().then((body) => new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers
  }))
}
