// Offline copy of the app's own files. Data lives in PouchDB, not here.
const CACHE = 'dye-calculator-v2';
const FILES = ['./', 'index.html', 'css/app.css', 'js/engine.js', 'js/store.js', 'js/app.js', 'data/ref.json', 'vendor/pouchdb-9.0.0.min.js', 'manifest.webmanifest', 'icon.svg',
  'fonts/LibreCaslonText-Bold.ttf', 'fonts/LibreCaslonText-Italic.ttf', 'fonts/Kalam-Regular.ttf',
  'img/paper.svg', 'img/cloth.svg', 'img/bobbin.svg', 'img/yarn-mask.svg', 'img/yarn-shade.svg', 'img/yarn-large-mask.svg', 'img/yarn-large-shade.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// network first, so a new version shows up as soon as it is online; the cache covers offline use
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
