const CACHE_NAME = 'agriconnect-v9.1';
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

  // Admin & App Control Modules
  '/Agriconnect-web/admin-hunb.html',
  '/Agriconnect-web/control/admin-hub.css',
  '/Agriconnect-web/control/admin-hub.js',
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
  '/Agriconnect-web/tools/tools.js',
  '/Agriconnect-web/tools/tools-loader.js',
  '/Agriconnect-web/utilities/utilities.html',
  '/Agriconnect-web/utilities/utilities.css',
  '/Agriconnect-web/utilities/utilities.js',
  '/Agriconnect-web/utilities/utilities-loader.js',
  '/Agriconnect-web/voice/voice.html',
  '/Agriconnect-web/voice/voice.css',
  '/Agriconnect-web/voice/voice.js',
  '/Agriconnect-web/voice/voice-loader.js'
];

// 1. Install Event: Cache Core & All Module Assets Safely
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        ASSETS_TO_CACHE.map((url) => cache.add(new Request(url, { cache: 'reload' })))
      );
    })
  );
});

// 2. Activate Event: Clean up old caches immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// 3. Fetch Event: Network-first (Bypassing stale HTTP cache) with Offline Fallback
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = event.request.url;
  if (
    url.includes('firestore.googleapis.com') ||
    url.includes('firebaseio.com') ||
    url.includes('maps.googleapis.com') ||
    url.includes('maps.gstatic.com') ||
    url.includes('open-meteo.com')
  ) {
    return;
  }

  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          if (event.request.mode === 'navigate') {
            return caches.match('/Agriconnect-web/index.html');
          }
        });
      })
  );
});

// 4. Push Notification Event
self.addEventListener('push', (event) => {
  let data = { title: 'AgriConnect Updates', body: 'రైతు సమాచారం అందుబాటులో ఉంది!' };
  try {
    if (event.data) {
      data = event.data.json();
    }
  } catch (e) {
    data = { title: 'AgriConnect Updates', body: event.data.text() };
  }

  const options = {
    body: data.body,
    icon: '/Agriconnect-web/icon-192.png',
    badge: '/Agriconnect-web/icon-192.png',
    vibrate: [200, 100, 200],
    data: {
      url: data.url || '/Agriconnect-web/'
    }
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// 5. Notification Click Event: Open App
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data.url || '/Agriconnect-web/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (let client of windowClients) {
        if (client.url.includes('/Agriconnect-web/') && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

// 6. Background Sync & Periodic Sync
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-farming-data') {
    console.log('AgriConnect: Syncing background data...');
  }
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'agri-news-sync') {
    event.waitUntil(
      fetch('/Agriconnect-web/index.html', { cache: 'no-cache' })
        .then((response) => {
          return caches.open(CACHE_NAME).then((cache) => {
            return cache.put('/Agriconnect-web/index.html', response);
          });
        })
        .catch((err) => console.log('Periodic sync failed:', err))
    );
  }
});
