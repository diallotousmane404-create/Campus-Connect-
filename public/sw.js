const CACHE = 'campus-connect-v4';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/manifest.webmanifest', '/icons/icon-192.png'])));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

const garder = (requete, reponse) => {
  if (reponse.ok) {
    const copie = reponse.clone();
    caches.open(CACHE).then((c) => c.put(requete, copie));
  }
  return reponse;
};

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  // Les appels Supabase et les fichiers distants ne sont jamais mis en cache.
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  if (request.mode === 'navigate') {
    e.respondWith(
      fetch(request)
        .then((r) => garder('/', r))
        .catch(() => caches.match('/')),
    );
  } else if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {
    e.respondWith(caches.match(request).then((c) => c || fetch(request).then((r) => garder(request, r))));
  }
});
