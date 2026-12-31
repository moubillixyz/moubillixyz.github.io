// Service worker: makes the app usable offline.
// Strategy: network-first, falling back to the cache. Every successful GET
// refreshes the cache, so the app updates implicitly whenever the network is
// available and keeps working with the last known version when it is not.
// Only the home page is fetched at install time: the other pages are kept when first opened.

const CACHE = 'mbx ' + self.registration.scope // one cache per app, as several may share a domain

const PRECACHE = [
  './',
  './manifest.json',
  './favicon.ico',
  './icon-192x192.png',
  './core.css',
  './core.js',
  './vendor/alpine.js',
  './vendor/tailwind.js'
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
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('moubillixyz-v')).map((key) => caches.delete(key)))) // caches of the first versions
      .then(() => self.clients.claim())
  )
})

// offline() in core.js sends the files a page needs: fetch the missing ones, then answer.
self.addEventListener('message', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(event.data.map(async (file) => await cache.match(file) || cache.add(file))))
      .then(() => event.ports[0].postMessage('done'))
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
