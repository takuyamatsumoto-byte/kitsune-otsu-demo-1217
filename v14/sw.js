
var VERSION = "20261216-1745";

var PREFIX = "kitsune-otsu:" + new URL(self.registration.scope).pathname + ":";
var CACHE = PREFIX + VERSION;
var FILES = ["./", "index.html", "source.html", "memo.html", "setup.html", "notify.html", "data.js", "common.js", "common.css", "pwa.js", "fig.js", "manifest.webmanifest", "icon.png", "pwa/apple-touch-icon.png", "pwa/favicon-32.png", "pwa/icon-192.png", "pwa/icon-512.png", "pwa/icon-maskable-512.png", "pwa/logo-mark.png", "photos/a4_advantest-1200.webp", "photos/a4_advantest-320.webp", "photos/a4_advantest-640.jpg", "photos/a4_advantest-640.webp", "photos/c3_izumi-1200.webp", "photos/c3_izumi-320.webp", "photos/c3_izumi-640.jpg", "photos/c3_izumi-640.webp", "photos/f3_fujikura-1200.webp", "photos/f3_fujikura-320.webp", "photos/f3_fujikura-640.jpg", "photos/f3_fujikura-640.webp", "photos/m4_murata-320.webp", "photos/m4_murata-640.jpg", "photos/m4_murata-640.webp", "photos/s1_gusto-320.webp", "photos/s1_gusto-640.jpg", "photos/s1_gusto-640.webp", "logos/crypto.svg", "logos/dine.svg", "logos/elec.svg", "logos/fiber.svg", "logos/semi.svg"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("message", function (e) {
  if (e.data === "version" && e.source) e.source.postMessage({ type: "version", version: VERSION });
});

function timeout(ms) { return new Promise(function (_, rej) { setTimeout(function () { rej(new Error("timeout")); }, ms); }); }

self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  var key = url.origin + url.pathname;
  if (key.slice(-1) === "/") key += "index.html";
  e.respondWith(
    Promise.race([fetch(req, { cache: "no-cache" }), timeout(4000)]).then(function (res) {
      if (res && res.ok && res.type === "basic") {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(key, copy); });
      }
      return res;
    }).catch(function () {
      return caches.open(CACHE).then(function (c) {
        return c.match(key).then(function (hit) {
          if (hit) return hit;
          if (req.mode === "navigate") return c.match(new URL("index.html", self.registration.scope).href);
          return Response.error();
        });
      });
    })
  );
});
