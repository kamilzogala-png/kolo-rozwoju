// Generuje public/sw.js: lista plików do pamięci offline + wersja (skrót treści).
// Uruchom po każdej zmianie w public/:  node scripts/build-sw.mjs
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

const root = new URL('../public/', import.meta.url).pathname;
const skip = new Set(['sw.js']);
const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir).sort()) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (!skip.has(relative(root, p)) && !f.endsWith('.txt') && !f.endsWith('.ics')) files.push(relative(root, p));
  }
})(root);
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(root, f)));
const version = hash.digest('hex').slice(0, 10);

export const swSource = `// WYGENEROWANE przez scripts/build-sw.mjs. Nie edytuj ręcznie.
const VERSION = '${version}';
const CACHE = 'kolo-' + VERSION;
// Ścieżki względne wobec sw.js: działa w katalogu głównym (Vercel) i w podkatalogu (GitHub Pages).
const FILES = ${JSON.stringify(['./', ...files], null, 2)};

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
`;

if (process.argv[1] && process.argv[1].endsWith('build-sw.mjs')) {
  writeFileSync(join(root, 'sw.js'), swSource);
  console.log('sw.js: ' + files.length + ' plików, wersja ' + version);
}
