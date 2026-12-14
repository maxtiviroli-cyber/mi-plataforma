// MI-PLATAFORMA · permite abrir las apps sin conexión.
// Primero internet (para recibir siempre la última versión); si no hay, la copia guardada.
var CACHE = 'mi-plataforma-v2';
var ARCHIVOS = ['./', 'index.html', 'fichaje.html', 'comun.js', 'estilo.css', 'plataforma.webmanifest', 'fichaje.webmanifest',
  'icon-plataforma-192.png', 'icon-plataforma-512.png', 'icon-fichaje-192.png', 'icon-fichaje-512.png',
  'gastos.html', 'gastos.webmanifest', 'icon-gastos-192.png', 'icon-gastos-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARCHIVOS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('mi-plataforma-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req).then(function (res) {
      if (res && res.ok) { var copia = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copia); }); }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('index.html'); });
    }));
    return;
  }
  // Fuentes de Google: la copia guardada primero
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(req).then(function (r) {
      return r || fetch(req).then(function (res) { var copia = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copia); }); return res; });
    }));
  }
});
