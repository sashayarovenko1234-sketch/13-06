const CACHE_PREFIX = 'liqueur-atlas:' + self.registration.scope + ':';
const CACHE_NAME = CACHE_PREFIX + 'v27';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './data/catalog.json',
  './data/expansion.json',
  './js/app.js',
  './js/bar-tools.js',
  './js/vendor/chart-4.4.1.min.js',
  './js/vendor/atlas-icons.min.js',
  './assets/fonts/inter-cyrillic.woff2',
  './assets/fonts/inter-latin.woff2',
  './assets/fonts/cormorant-garamond-cyrillic.woff2',
  './assets/fonts/cormorant-garamond-latin.woff2',
  './assets/liqueur-atlas-hero-v2.webp',
  './assets/liqueur-atlas-hero-v2-mobile.webp',
  './assets/drink-editorial-bottle.webp',
  './assets/recipe-editorial-highball.webp',
  './assets/recipe-editorial-coupe.webp',
  './assets/recipe-editorial-rocks.webp',
  './assets/recipe-editorial-hot.webp',
  './assets/apple-touch-icon.png',
  './assets/icon-512.png',
  './assets/jagermeister_front.webp',
  './assets/jagermeister_back.webp'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // Only serve this app's paths (plus its explicitly versioned CDN assets).
  const isScoped = url.origin === self.location.origin && url.href.startsWith(self.registration.scope);
  const isAllowedCdn = ['cdn.jsdelivr.net', 'unpkg.com', 'fonts.gstatic.com'].includes(url.hostname);
  if (!isScoped && !isAllowedCdn) return;
  const isImmutable = url.pathname.endsWith('.webp') ||
    isAllowedCdn;

  if (isImmutable) {
    // Cache-first for WebP images, fonts, and versioned CDN libraries
    event.respondWith(
      caches.match(event.request, { cacheName: CACHE_NAME }).then(cached => cached || fetch(event.request).then(resp => {
        if (resp && (resp.status === 200 || resp.type === 'opaque')) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(event.request, copy)).catch(() => {});
        }
        return resp;
      }))
    );
    return;
  }

  // Stale-while-revalidate for app shell & catalog.json
  event.respondWith(
    caches.match(event.request, { cacheName: CACHE_NAME }).then(cached => {
      const network = fetch(event.request).then(resp => {
        if (resp && resp.status === 200 && resp.type !== 'opaque') {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(event.request, copy)).catch(() => {});
        }
        return resp;
      }).catch(() => cached || Response.error());
      return event.request.mode === 'navigate' ? network : (cached || network);
    })
  );
});
