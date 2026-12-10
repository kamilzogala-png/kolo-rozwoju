// WYGENEROWANE przez scripts/build-sw.mjs. Nie edytuj ręcznie.
const VERSION = '002ec35aa7';
const CACHE = 'kolo-' + VERSION;
// Ścieżki względne wobec sw.js: działa w katalogu głównym (Vercel) i w podkatalogu (GitHub Pages).
const FILES = [
  "./",
  "css/app.css",
  "fonts/Manrope-Bold.ttf",
  "fonts/Manrope-ExtraBold.ttf",
  "fonts/Manrope-Medium.ttf",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "index.html",
  "js/domain/dates.js",
  "js/domain/defaults.js",
  "js/domain/goals.js",
  "js/domain/levels.js",
  "js/domain/review.js",
  "js/domain/schema.js",
  "js/domain/summary.js",
  "js/domain/xp.js",
  "js/ics.js",
  "js/main.js",
  "js/pdf/pdf.js",
  "js/store.js",
  "js/ui/aktywnosci.js",
  "js/ui/cele.js",
  "js/ui/components/radar.js",
  "js/ui/historia.js",
  "js/ui/karta.js",
  "js/ui/kolo.js",
  "js/ui/lib.js",
  "js/ui/onboarding.js",
  "js/ui/przeglad.js",
  "js/ui/pytania.js",
  "js/ui/ustawienia.js",
  "js/version.js",
  "manifest.webmanifest",
  "vendor/hooks.mjs",
  "vendor/htm.mjs",
  "vendor/jspdf.umd.min.js",
  "vendor/preact.mjs"
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // strona: najpierw sieć (świeża wersja), bez sieci z pamięci
    e.respondWith(fetch(req).catch(() => caches.match('./', { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});
