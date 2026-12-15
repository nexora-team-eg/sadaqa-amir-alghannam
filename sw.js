/* صدقة جارية — عامل الخدمة: يفتح الموقع بلا إنترنت بعد أول زيارة */
var CACHE = 'sadaqa-v3';
var CORE = [
  './',
  'index.html',
  'body-a.html',
  'body-b.html',
  '2-style.css',
  '3-app.js',
  '4-config.js',
  'manifest.webmanifest',
  '5-data-adhkar.json',
  '8-font-amiri-400.woff2',
  '9-font-amiri-700.woff2',
  '10-font-amiriquran-400.woff2',
  '11-font-cairo.woff2',
  '12-icon-192.png',
  '13-icon-512.png',
  '15-apple-touch-icon.png',
  '7-favicon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () {
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') { return; }
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) { return; }

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).catch(function () { return caches.match('index.html'); })
        .then(function (res) { return res || caches.match('index.html'); })
    );
    return;
  }

  e.respondWith(caches.match(req).then(function (hit) {
    if (hit) { return hit; }
    return fetch(req).then(function (res) {
      if (res && res.ok && /\.(json|woff2|png|css|js)$/.test(url.pathname)) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () { return caches.match('index.html'); });
  }));
});
