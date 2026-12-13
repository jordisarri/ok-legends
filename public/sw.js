// Service worker d'OK Legends: deixa el joc instal·lat i amb càrrega ràpida/sense connexió.
// Pàgina: xarxa primer (així les versions noves arriben soles); resta de fitxers: memòria cau primer.
// Per forçar una neteja de la memòria cau, canvia VERSIO.
const VERSIO = 'ok-legends-v1';

self.addEventListener('install', (e) => { self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((claus) => Promise.all(claus.filter((c) => c !== VERSIO).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // L'estudi de sprites (spritesheet-studio/) es publica al mateix lloc i té el seu propi service worker.
  if (new URL(req.url).pathname.startsWith(new URL('spritesheet-studio/', self.registration.scope).pathname)) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((r) => { const c = r.clone(); caches.open(VERSIO).then((m) => m.put('./', c)); return r; })
        .catch(() => caches.match('./').then((r) => r || caches.match(req))),
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((r) => {
      if (r.ok) { const c = r.clone(); caches.open(VERSIO).then((m) => m.put(req, c)); }
      return r;
    })),
  );
});
