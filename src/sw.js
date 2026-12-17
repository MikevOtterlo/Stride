const RELEASE = '2.3.1';
const CACHE = 'stride-two-' + RELEASE;
const SCOPE = self.registration.scope;
const SHELL = new URL('./index.html', SCOPE).href;
const ASSETS = new Set([
  './app.js','./insights.js','./design.css','./track.jpg','./contour.svg','./index.html', './account.js', './usage.js', './team.js', './core.js', './stride-team.css',
  './manifest.json', './manifest-trainer.json', './icon.svg',
  './icon-180.png', './icon-192.png', './icon-512.png',
].map(path => new URL(path, SCOPE).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...ASSETS].map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name =>
      name.startsWith('stride-two-') && name !== CACHE
    ).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;
  const url = new URL(request.url);
  const asset = url.origin + url.pathname;
  const appNavigation = request.mode === 'navigate' && (asset === SCOPE || asset === SHELL);
  if (!appNavigation && !ASSETS.has(asset)) return;

  event.respondWith((async () => {
    try {
      return await fetch(request, {cache: 'no-cache'});
    } catch {
      const cache = await caches.open(CACHE);
      return await cache.match(appNavigation ? SHELL : asset) || Response.error();
    }
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL('./', SCOPE);
  url.searchParams.set('log', event.notification.data?.id || '');
  event.waitUntil(self.clients.openWindow(url.href));
});
