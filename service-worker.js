const CACHE = "send-to-ioa-v1";
const SHELL = [
  "/send-to-ioa/",
  "/send-to-ioa/index.html",
  "/send-to-ioa/share.html",
  "/send-to-ioa/styles.css",
  "/send-to-ioa/app.js",
  "/send-to-ioa/manifest.webmanifest",
  "/send-to-ioa/icon.svg",
  "/send-to-ioa/icon-192.png",
  "/send-to-ioa/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request).then((response) => response || caches.match("/send-to-ioa/")))
  );
});
