// Офлайн: сохраняем файлы страницы, чтобы расписание открывалось без интернета.
const V = "ss-web-24";
const FILES = ["./", "index.html", "style.css", "app.js", "i18n.js", "motion.js", "manifest.webmanifest", "icon.svg", "icon-180.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  // сначала сеть (чтобы обновления приходили), если её нет — из кэша
  e.respondWith(
    fetch(e.request, { cache: "no-cache" }).then((r) => { const copy = r.clone(); caches.open(V).then((c) => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("index.html"))),
  );
});
