'use strict';

const CACHE_NAME = 'earflow-pwa-v4';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './data/vocab-pack.js',
  './data/vocab-pack.json',
  './translator-engine.js',
  './app.js',
  './manifest.webmanifest',
  './icons/icon.svg'
];

const EXTRA_MOBILE_ASSETS = [
  './download.html',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

const BYPASS_API_HOSTS = new Set([
  'generativelanguage.googleapis.com',
  'api.groq.com',
  'api.openai.com'
]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      for (const asset of [...PRECACHE_ASSETS, ...EXTRA_MOBILE_ASSETS]) {
        try {
          const response = await fetch(asset, { cache: 'reload' });
          if (response && response.ok) {
            await cache.put(asset, response);
          } else {
            console.warn('[EarFlow SW] Precache non-OK:', asset, response && response.status);
          }
        } catch (err) {
          console.warn('[EarFlow SW] Precache skipped:', asset, err && err.message ? err.message : err);
        }
      }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event && event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

async function refreshCache(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic') {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
  } catch (_) {
    // Offline or transient network failure; keep cached response intact.
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Ignore non-GET requests (POST/PUT/DELETE, API calls, etc.).
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch (_) {
    return;
  }

  // Only handle HTTP(S) requests.
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Never intercept known AI provider APIs or any cross-origin request (including custom APIs).
  if (BYPASS_API_HOSTS.has(url.hostname)) return;
  if (url.origin !== self.location.origin) return;

  // Always let the browser check the Service Worker script & version manifest directly for updates.
  if (url.pathname.endsWith('/sw.js') || url.pathname.endsWith('/version.json')) return;

  // Never intercept serverless packager APIs or mobile download binaries (.apk / .mobileconfig).
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/downloads/')) return;

  const isNavigate = request.mode === 'navigate';

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, isNavigate ? { ignoreSearch: true } : undefined);

      if (cached) {
        event.waitUntil(refreshCache(request));
        return cached;
      }

      try {
        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
          await cache.put(request, networkResponse.clone());
        }
        return networkResponse;
      } catch (_) {
        if (isNavigate) {
          const fallback =
            (await cache.match('./index.html', { ignoreSearch: true })) ||
            (await cache.match('./', { ignoreSearch: true }));
          if (fallback) return fallback;
        }
        return new Response('Offline', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })()
  );
});
