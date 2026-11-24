const CACHE_VERSION = "snowball-pro-v6.24.0"
const PRECACHE_URLS = ["/", "/manifest.json", "/icon-192.png", "/icon-512.png"]

self.addEventListener("install", event => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener("activate", event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys.filter(key => key.startsWith("snowball-pro-") && key !== CACHE_VERSION).map(key => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", event => {
  const { request } = event
  if (request.method !== "GET") return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone()
            caches
              .open(CACHE_VERSION)
              .then(cache => cache.put("/", copy))
              .catch(() => {
                /* quota plein ou réponse non cacheable : on garde la réponse réseau */
              })
          }
          return response
        })
        .catch(() => caches.match("/")),
    )
    return
  }

  event.respondWith(
    caches.match(request).then(cached => {
      const network = fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone()
            caches
              .open(CACHE_VERSION)
              .then(cache => cache.put(request, copy))
              .catch(() => {
                /* même tolérance */
              })
          }
          return response
        })
        .catch(() => cached)
      return cached || network
    }),
  )
})
