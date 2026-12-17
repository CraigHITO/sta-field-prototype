// Caches the app shell so it opens without a connection. No learner data is cached (there is none).
const CACHE = "sta-proto-v8";
const FILES = ["./", "index.html", "styles.css", "app.js", "agent.js", "agent-parse.js", "data.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/logo-white.png", "fonts/nunito-sans-latin.woff2", "fonts/nunito-sans-latin-ext.woff2"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", (e) => {
  // Same-origin app files only. Sign-in and agent calls go straight to the network and are never cached.
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
