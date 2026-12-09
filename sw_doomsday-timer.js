/* Doomsday Timer service worker: app-shell cache + offline fallback.
   All URLs are resolved against the worker's own scope, so it works at the
   domain root (https://site/) and in a subfolder (https://site/app/). */
const CACHE = "doomsday-timer-v2";
const BASE = self.registration.scope;                 // e.g. https://site/  or  https://site/app/
const u = (p) => new URL(p, BASE).toString();
const SHELL = [
  "", "index.html", "manifest.json", "apple-touch-icon.png", "favicon-32.png",
  "icons/icon-192.png", "icons/icon-512.png",
  "icons/icon-maskable-192.png", "icons/icon-maskable-512.png"
].map(u);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // add files one by one: a single missing file must NOT break the whole install
      .then((cache) => Promise.all(SHELL.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (new URL(req.url).origin !== self.location.origin) return;

  // Pages: network first, fall back to the cached app shell when offline
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(u("index.html"), copy));
          return res;
        })
        .catch(() => caches.match(u("index.html")).then((r) => r || caches.match(u(""))))
    );
    return;
  }

  // Everything else: cached copy first, refreshed in the background
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
