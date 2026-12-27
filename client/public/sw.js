// Service worker: keeps a copy of the website and the latest score for offline use
const CACHE = 'krikbuzz-v1';
const SCORE_DATA = /\/api\/matches\/demo\/(state|scorecard|summary)$/;

// Only the website's own files and public score data are stored. Never private data.
function shouldSave(url) {
  if (SCORE_DATA.test(url.pathname)) return true;
  return url.origin === self.location.origin && !url.pathname.startsWith('/api');
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add('/')));
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

// The page sends the files it loaded before this worker was ready
self.addEventListener('message', (event) => {
  const wanted = event.data.filter((address) => shouldSave(new URL(address)));
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.allSettled(wanted.map((address) => cache.add(address)))),
  );
});

// Network first, so online fans always get fresh data; the saved copy is the backup
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const saved = (await cache.match(request, { ignoreVary: true }))
      ?? (request.mode === 'navigate' ? await cache.match('/') : undefined);
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method === 'GET' && shouldSave(new URL(request.url))) {
    event.respondWith(networkFirst(request));
  }
});

// Wicket alerts: shown even when the website is closed
self.addEventListener('push', (event) => {
  const { title, body } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, { body, icon: '/icon-192.png', tag: 'wicket', renotify: true }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/match'));
});