/* FAZ 14: PWA service worker (ana ekrana kurulum + çevrimdışı açılış).
   AĞ ÖNCE: site sık güncellenir (js/css ?v=N), bu yüzden her istek önce ağdan alınır, başarılıysa önbelleğe kopyalanır;
   ağ yoksa son kopya verilir. Yalnız aynı kökenden GET istekleri işlenir: Supabase (giriş, veritabanı, depolama) ve CDN
   istekleri HİÇ önbelleğe alınmaz, olduğu gibi ağa gider. Yeni sürüm: SURUM değişince eski önbellek silinir. */
var SURUM = 'fenomenal-v10';
var KABUK = ['./', './index.html', './css/app.css', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(SURUM).then(function (c) { return c.addAll(KABUK).catch(function () {}); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== SURUM; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin) return; // Supabase, CDN, POST: dokunma
  if (/\/(test|kaydet|harici)\//.test(u.pathname)) return;             // test sayfaları önbelleğe girmez
  // FAZ 17: sürümlü dosyalar (?v=N), vendor ve ikonlar değişmez → ÖNCE ÖNBELLEK (ağ beklenmez; yeni sürüm yeni ?v= ile gelir)
  if (/[?&]v=/.test(u.search) || /\/(vendor|icons)\//.test(u.pathname)) {
    e.respondWith(caches.open(SURUM).then(function (c) { return c.match(r).then(function (m) {
      return m || fetch(r).then(function (y) { if (y && y.ok && y.type === 'basic') c.put(r, y.clone()); return y; });
    }); }));
    return;
  }
  e.respondWith(fetch(r).then(function (y) {
    if (y && y.ok && y.type === 'basic') { var k = y.clone(); caches.open(SURUM).then(function (c) { c.put(r, k); }); }
    return y;
  }).catch(function () {
    return caches.match(r).then(function (m) {
      if (m) return m;
      if (r.mode !== 'navigate') return Response.error();
      return caches.match('./index.html').then(function (x) { return x || Response.error(); });
    });
  }));
});
