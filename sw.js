const C = "quran-ustad-v9", F = ["./", "index.html", "style.css", "app-practice.js", "app-core.js", "app-views.js", "app-verify.js", "manifest.json", "icon-192.png", "icon-512.png", "logo.webp"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(C).then(c => Promise.allSettled(F.map(u => c.add(u)))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r && r.ok) {
        const c = r.clone();
        caches.open(C).then(x => x.put(e.request, c));
      }
      return r;
    }).catch(() => caches.match(e.request))
  );
});
