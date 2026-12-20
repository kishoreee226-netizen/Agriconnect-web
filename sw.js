const CACHE_PREFIX = 'agriconnect-';
const CACHE_VERSION = 'v3.2.0';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
const APP_BASE = '/Agriconnect-web/';

const ASSETS_TO_CACHE = [
  // Core Shell & Firebase Config
  '/Agriconnect-web/',
  '/Agriconnect-web/index.html',
  '/Agriconnect-web/style.css',
  '/Agriconnect-web/state.js',
  '/Agriconnect-web/firebase-config.js',
  '/Agriconnect-web/firebase-db.js',
  '/Agriconnect-web/manifest.json',
  '/Agriconnect-web/logo.png',
  '/Agriconnect-web/favicon.png',
  '/Agriconnect-web/icon-192.png',
  '/Agriconnect-web/icon-512.png',
  '/Agriconnect-web/terms.html',
  '/Agriconnect-web/privacy.html',

  // App Control Module
  '/Agriconnect-web/control/app-control.js',

  // Config Module
  '/Agriconnect-web/config/config.html',
  '/Agriconnect-web/config/config.css',
  '/Agriconnect-web/config/config.js',
  '/Agriconnect-web/config/config-loader.js',

  // Auth, Menu & Role Modules
  '/Agriconnect-web/auth/auth.html',
  '/Agriconnect-web/auth/auth.css',
  '/Agriconnect-web/auth/auth.js',
  '/Agriconnect-web/auth/auth-loader.js',
  '/Agriconnect-web/menu/menu.html',
  '/Agriconnect-web/menu/menu.css',
  '/Agriconnect-web/menu/menu.js',
  '/Agriconnect-web/menu/menu-loader.js',
  '/Agriconnect-web/role/role.html',
  '/Agriconnect-web/role/role.css',
  '/Agriconnect-web/role/role.js',
  '/Agriconnect-web/role/role-loader.js',

  // Farmer Module
  '/Agriconnect-web/farmer/farmer.html',
  '/Agriconnect-web/farmer/farmer.css',
  '/Agriconnect-web/farmer/farmer.js',
  '/Agriconnect-web/farmer/farmer-loader.js',

  // Provider Module
  '/Agriconnect-web/provider/provider.html',
  '/Agriconnect-web/provider/provider.css',
  '/Agriconnect-web/provider/provider.js',
  '/Agriconnect-web/provider/provider-loader.js',

  // Labour Module
  '/Agriconnect-web/labour/labour.html',
  '/Agriconnect-web/labour/labour.css',
  '/Agriconnect-web/labour/labour.js',
  '/Agriconnect-web/labour/labour-loader.js',

  // Mandi, Weather & Wallet Modules
  '/Agriconnect-web/mandi/mandi.html',
  '/Agriconnect-web/mandi/mandi.css',
  '/Agriconnect-web/mandi/mandi.js',
  '/Agriconnect-web/mandi/mandi-loader.js',
  '/Agriconnect-web/weather/weather.html',
  '/Agriconnect-web/weather/weather.css',
  '/Agriconnect-web/weather/weather.js',
  '/Agriconnect-web/weather/weather-loader.js',
  '/Agriconnect-web/wallet/wallet.html',
  '/Agriconnect-web/wallet/wallet.css',
  '/Agriconnect-web/wallet/wallet.js',
  '/Agriconnect-web/wallet/wallet-loader.js',

  // Tools, Utilities & Voice Modules
  '/Agriconnect-web/tools/tools.html',
  '/Agriconnect-web/tools/tools.css',
  '/Agriconnect-web/tools/tools-loader.js',
  '/Agriconnect-web/utilities/utilities.html',
  '/Agriconnect-web/utilities/utilities.css',
  '/Agriconnect-web/utilities/utilities-loader.js',
  '/Agriconnect-web/voice/voice.html',
  '/Agriconnect-web/voice/voice.css',
  '/Agriconnect-web/voice/voice.js',
  '/Agriconnect-web/voice/voice-loader.js'
];

const BYPASS_HOSTS = [
  'firestore.googleapis.com',
  'firebaseio.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'maps.googleapis.com',
  'maps.gstatic.com',
  'open-meteo.com'
];

function isStaticAsset(pathname) {
  return /\.(png|jpg|jpeg|webp|gif|svg|ico)$/i.test(pathname);
}

function isSameOrigin(urlObj) {
  return urlObj.origin === self.location.origin;
}

// 1. Install Event: Precache assets and report any failures safely
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      const results = await Promise.allSettled(
        ASSETS_TO_CACHE.map((url) =>
          cache.add(new Request(url, { cache: 'reload' }))
        )
      );

      results.forEach((res, idx) => {
        if (res.status === 'rejected') {
          console.warn('[SW] Precache skipped/failed:', ASSETS_TO_CACHE[idx]);
        }
      });
    })
  );
});

// 2. Message Event: Support manual Force Update from Admin Hub
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// 3. Activate Event: Remove only stale AgriConnect caches & claim clients
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// 4. Fetch Event: Auth/API bypass, Cache-first for images, Network-first for app files
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const urlObj = new URL(event.request.url);
  if (!isSameOrigin(urlObj)) return;
  if (BYPASS_HOSTS.some((host) => urlObj.hostname.includes(host))) return;

  // Never serve stale sw.js from cache
  if (urlObj.pathname.endsWith('/sw.js')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }

  // Static images/icons: Cache-first for faster rural loading
  if (isStaticAsset(urlObj.pathname)) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;

        return fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok) {
              const clone = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
            }
            return networkResponse;
          })
          .catch(() => new Response('', { status: 504, statusText: 'Offline' }));
      })
    );
    return;
  }

  // HTML, JS, CSS, JSON: Network-first with offline fallback
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return networkResponse;
      })
      .catch(async () => {
        const cachedResponse = await caches.match(event.request, { ignoreSearch: true });
        if (cachedResponse) return cachedResponse;

        if (event.request.mode === 'navigate') {
          const indexFallback = await caches.match(`${APP_BASE}index.html`, {
            ignoreSearch: true
          });
          if (indexFallback) return indexFallback;
        }

        return new Response('', {
          status: 504,
          statusText: 'Offline / Gateway Timeout'
        });
      })
  );
});

// 5. Push Notification Event
self.addEventListener('push', (event) => {
  let data = {
    title: 'AgriConnect Updates',
    body: 'రైతు సమాచారం అందుబాటులో ఉంది!',
    url: APP_BASE
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    } catch (_) {
      const text = event.data.text();
      if (text) data.body = text;
    }
  }

  const options = {
    body: data.body,
    icon: `${APP_BASE}icon-192.png`,
    badge: `${APP_BASE}icon-192.png`,
    vibrate: [200, 100, 200],
    data: {
      url: data.url || APP_BASE
    }
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

// 6. Notification Click Event: Focus existing tab or open target URL
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawUrl = (event.notification.data && event.notification.data.url) || APP_BASE;
  const targetUrl = new URL(rawUrl, self.location.origin).href;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin + APP_BASE) && 'focus' in client) {
          if ('navigate' in client && client.url !== targetUrl) {
            client.navigate(targetUrl);
          }
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

// 7. Background Sync & Periodic Sync
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-farming-data') {
    console.log('[SW] Syncing farming background data...');
  }
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'agri-news-sync') {
    event.waitUntil(
      fetch(`${APP_BASE}index.html`, { cache: 'no-cache' })
        .then((response) => {
          if (!response || !response.ok) return;
          return caches.open(CACHE_NAME).then((cache) =>
            cache.put(`${APP_BASE}index.html`, response)
          );
        })
        .catch(() => {})
    );
  }
});
