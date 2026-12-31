// Offline support: app files and fonts are cached on install.
const VERSION = "bebetter-v13";
const APP = ["./", "index.html", "styles.css", "app.js", "data/verses.js", "data/duas.js", "data/cities.js", "backup.js", "year.js", "prayer-times.js", "fonts/readex-pro-latin.woff2", "fonts/readex-pro-latin-ext.woff2", "fonts/reem-kufi-latin.woff2", "fonts/reem-kufi-latin-ext.woff2", "fonts/amiri-quran-arabic.woff2", "fonts/amiri-quran-latin.woff2", "manifest.webmanifest", "icons/icon.svg", "icons/logo.svg", "icons/icon-192.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(APP.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.origin === location.origin) {
    // Network first for the app itself so updates show up, cache when offline. "no-cache" makes the browser check
    // each file with the server: otherwise it reuses copies for 10 minutes and can mix two versions of the app.
    e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
  }
});
