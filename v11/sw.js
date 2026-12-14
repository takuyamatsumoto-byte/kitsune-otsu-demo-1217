/* きつね大津新聞（収録用）サービスワーカー。配信用フォルダを作るときに 20261214-1955 と ["./", "index.html", "source.html", "memo.html", "setup.html", "notify.html", "data.js", "common.js", "common.css", "pwa.js", "fig.js", "manifest.webmanifest", "icon.png", "pwa/apple-touch-icon.png", "pwa/favicon-32.png", "pwa/icon-192.png", "pwa/icon-512.png", "pwa/icon-maskable-512.png", "pwa/logo-mark.png", "photos/a4_advantest-1200.webp", "photos/a4_advantest-320.webp", "photos/a4_advantest-640.jpg", "photos/a4_advantest-640.webp", "photos/c3_izumi-1200.webp", "photos/c3_izumi-320.webp", "photos/c3_izumi-640.jpg", "photos/c3_izumi-640.webp", "photos/f3_fujikura-1200.webp", "photos/f3_fujikura-320.webp", "photos/f3_fujikura-640.jpg", "photos/f3_fujikura-640.webp", "photos/m4_murata-320.webp", "photos/m4_murata-640.jpg", "photos/m4_murata-640.webp", "photos/s1_gusto-320.webp", "photos/s1_gusto-640.jpg", "photos/s1_gusto-640.webp"] を書き換えます。
   方針：同じサイト内のファイルだけを扱う。つながるときは毎回サーバーに確認して新しい版を表示（ネット優先）、
   つながらないときだけ保存しておいた版を出す。版が変わると古い保存分は消す。外部の公式資料（PDFなど）は保存しない。 */
var VERSION = "20261214-1955";
/* 同じ github.io のドメインに別の版（/app/ や確認用の階層）が並ぶので、保存名に設置場所を入れ、自分の場所の古い版だけを消す */
var PREFIX = "kitsune-otsu:" + new URL(self.registration.scope).pathname + ":";
var CACHE = PREFIX + VERSION;
var FILES = ["./", "index.html", "source.html", "memo.html", "setup.html", "notify.html", "data.js", "common.js", "common.css", "pwa.js", "fig.js", "manifest.webmanifest", "icon.png", "pwa/apple-touch-icon.png", "pwa/favicon-32.png", "pwa/icon-192.png", "pwa/icon-512.png", "pwa/icon-maskable-512.png", "pwa/logo-mark.png", "photos/a4_advantest-1200.webp", "photos/a4_advantest-320.webp", "photos/a4_advantest-640.jpg", "photos/a4_advantest-640.webp", "photos/c3_izumi-1200.webp", "photos/c3_izumi-320.webp", "photos/c3_izumi-640.jpg", "photos/c3_izumi-640.webp", "photos/f3_fujikura-1200.webp", "photos/f3_fujikura-320.webp", "photos/f3_fujikura-640.jpg", "photos/f3_fujikura-640.webp", "photos/m4_murata-320.webp", "photos/m4_murata-640.jpg", "photos/m4_murata-640.webp", "photos/s1_gusto-320.webp", "photos/s1_gusto-640.jpg", "photos/s1_gusto-640.webp"];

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
  if (req.method !== "GET" || url.origin !== self.location.origin) return;   // 外部サイトには手を出さない
  var key = url.origin + url.pathname;                                       // ?wl=…&p=… は同じファイル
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
