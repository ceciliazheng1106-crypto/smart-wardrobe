const CACHE_NAME = 'atelier-wardrobe-v3';
const SHELL_ASSETS = [
  './',
  './css/styles.css',
  './js/app.js',
  './js/api.js',
  './js/canvas.js',
  './js/categories.js',
  './js/demoData.js',
  './js/i18n.js',
  './js/mannequins.js',
  './js/matting.js',
  './js/scenes.js',
  './js/weather.js',
  './manifest.json',
  './icons/icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.pathname.includes('/api/') || url.pathname.includes('/uploads/')) {
    return;
  }
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
