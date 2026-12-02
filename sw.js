// بيخلّي الموقع يشتغل متل تطبيق، ويفتح حتى لو النت ضعيف.
// دايماً منجرّب النت أول (حتى تطلع آخر نسخة)، وإذا ما في نت منفتح النسخة المحفوظة.
// أسعار ومنتجات التطبيق (firestore) ما منحفظها: لازم تكون دايماً جديدة.
var CACHE = "salah-group-v14";
var SHELL = [
  "./",
  "./assets/css/style.css",
  "./assets/js/common.js",
  "./assets/js/products.js",
  "./assets/js/cart.js",
  "./assets/js/home.js",
  "./assets/js/appdata.js",
  "./assets/js/stats.js",
  "./assets/img/logo.jpg"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).catch(function () {}));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    // بس كاش موقع الزبائن القديم: كاش المكتب (salah-office-) ما منلمسو
    return Promise.all(keys.filter(function (k) { return k.indexOf("salah-group-") === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return; // التطبيق والصور الخارجية: عادي بلا حفظ
  if (url.pathname.indexOf(new URL("./", location.href).pathname) !== 0) return; // المكتب وغيرو: مش شغلنا

  e.respondWith(
    fetch(req).then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: url.pathname.slice(-1) === "/" });
    })
  );
});
