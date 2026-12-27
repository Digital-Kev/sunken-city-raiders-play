// Keeps a copy of the game on the device, so solo play works with no connection.
// `vite.config.ts` fills in the file list for each build and writes this out as `sw.js` in the web build.
const MAIN = 'assets/index-OprU_oCK.js', FILES = ["assets/index-OprU_oCK.js","assets/bundler-Qguilg1P.js","assets/clock-GjfiQdwM.js","assets/index-BpD2JzE0.css","icon-180.png","icon-192.png","icon-512.png","icon-round.png","icon-tab.png","manifest.webmanifest","title.png"], NAME = `scr-play-${MAIN}`, PATIENCE = 4000;

self.addEventListener('install', (e) => e.waitUntil((async () => {
  // Just after publishing, a stale page can still be served. Storing it would mix two versions, so fail and let the next visit try again.
  const page = await fetch('./', { cache: 'reload' });
  if (!page.ok || !(await page.clone().text()).includes(MAIN)) throw new Error('The page is not the version this belongs to yet');
  const box = await caches.open(NAME);
  await box.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
  await box.put('./', page);
})()));

// A new version waits until every open copy of the old one is closed, so a game in progress never loses its files.
// Other games can share this address, so only this one's copies are cleared.
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('scr-play-') && k !== NAME) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const q = e.request, url = new URL(q.url);
  if (q.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    // Links can carry `?room=` or `?unlock`, which all open the same page.
    const kept = await (await caches.open(NAME)).match(q.mode === 'navigate' ? './' : q, { ignoreSearch: true });
    if (!kept) return fetch(q);
    if (q.mode !== 'navigate') return kept;
    // The page decides the version and prefers the newest: friends can only join a crew on the same one.
    let timer; const late = new Promise((r) => { timer = setTimeout(() => r(kept), PATIENCE); });
    try { const r = await Promise.race([fetch(q), late]); return r.status >= 400 ? kept : r; } catch { return kept; } finally { clearTimeout(timer); }
  })());
});
