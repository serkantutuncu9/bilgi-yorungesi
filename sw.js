// sw.js — ilk açılışta her şeyi cihaza indirir, sonra oyun internetsiz açılır.
// Dosyalardan biri değişince SURUM da değişmeli, yoksa telefonlar eski sürümü göstermeye devam eder.
const SURUM = '32';
const DOSYALAR = ['./', './index.html', './stil.css', './ses.js', './logo.js', './para.js', './yazim.js', './oyun.js', './resim.js', './avatar.js', './oda.js', './oda-ayar.js', './firebase.js', './hesap-ayar.js', './hesap.js', './gizlilik.html', './manifest.webmanifest',
  ...['cografya', 'tarih', 'bilim', 'dil', 'sanat', 'spor', 'teknoloji', 'yasam', 'fenerbahce', 'galatasaray', 'besiktas', 'trabzonspor'].map((k) => `./sorular/${k}.js`),
  ...['latin-600', 'latin-ext-600', 'latin-800', 'latin-ext-800'].map((y) => `./yazi/baloo-2-${y}-normal.woff2`),
  './simge/simge-180.png', './simge/simge-192.png', './simge/coin.png', './efekt/kazanma.mp3', './simge/para-on.webp', './simge/para-arka.webp'];
const DEPO = `yorunge-${SURUM}`;
self.addEventListener('install', (e) => e.waitUntil(caches.open(DEPO).then((d) => d.addAll(DOSYALAR.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('yorunge-') && k !== DEPO).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(DEPO).then((d) => d.match(e.request, { ignoreSearch: true })).then((y) => y || fetch(e.request)));
});
