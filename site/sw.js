// 새 화면을 먼저 받고, 연결이 끊기면 마지막으로 받은 화면을 쓴다.
const CACHE = 'ending-__VERSION__';
const SHELL = ['./', 'app.js', 'film.js', 'lib/night.js', 'style.css', 'fonts.css', 'icon.svg', 'app.webmanifest', 'fonts/title-ko.woff2', 'fonts/title-latin.woff2', 'fonts/body-ko.woff2', 'fonts/body-latin.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ending-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error()));
});
