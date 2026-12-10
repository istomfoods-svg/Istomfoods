// Tiny service worker so browsers treat the site as installable. It never caches pages,
// so visitors always get the newest version of the site.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request))
})
