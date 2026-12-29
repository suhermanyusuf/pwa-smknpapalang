// Service Worker untuk PWA cangkang
// Hanya cache "cangkang" (shell), bukan data aplikasi
// Data aplikasi (menu, order) tetap online via Apps Script

const CACHE_NAME = 'smknpapalang-pwa-v1';
const SHELL_FILES = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// Install: cache shell
self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(SHELL_FILES);
    }).then(function() {
      return self.skipWaiting();
    })
  );
});

// Activate: hapus cache lama
self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE_NAME; })
            .map(function(k) { return caches.delete(k); })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

// Fetch: network-first untuk shell, fallback ke cache
self.addEventListener('fetch', function(event) {
  // Hanya handle GET
  if (event.request.method !== 'GET') return;

  // Jangan cache request ke Apps Script (googleusercontent.com, script.google.com)
  const url = new URL(event.request.url);
  if (url.hostname.includes('google') || url.hostname.includes('googleusercontent')) {
    return; // biarkan browser handle langsung (network only)
  }

  // Untuk shell: network-first, fallback cache
  event.respondWith(
    fetch(event.request).then(function(response) {
      // Cache response yang sukses
      if (response && response.status === 200) {
        const clone = response.clone();
        caches.open(CACHE_NAME).then(function(cache) {
          cache.put(event.request, clone);
        });
      }
      return response;
    }).catch(function() {
      // Offline: ambil dari cache
      return caches.match(event.request).then(function(cached) {
        return cached || caches.match('./index.html');
      });
    })
  );
});
