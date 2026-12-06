// The app's own files are kept on the phone so it opens with no signal. Recipes are kept by the page itself (localStorage).
// The page is fetched fresh when there is signal (so updates show at once); the phone's copy is used when there is none.
const CACHE = 'recipe-app-v12';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // the sheet itself is never cached here
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    // the page itself: newest version when there is signal (wait up to 3 s), the phone's copy when not
    if (e.request.mode === 'navigate' && hit) return Promise.race([net, new Promise(ok => setTimeout(() => ok(hit), 3000))]).catch(() => hit);
    return hit || net.catch(() => hit);
  })));
});
