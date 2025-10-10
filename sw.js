const CACHE_NAME = 'ai-projector-cache-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/icon.svg',
  '/index.tsx',
  '/App.tsx',
  '/types.ts',
  '/services/geminiService.ts',
  '/utils/imageUtils.ts',
  '/utils/perspective.ts',
  '/components/WelcomeScreen.tsx',
  '/components/CaptureScreen.tsx',
  '/components/EditorView.tsx',
  '/components/LiveView.tsx',
  '/components/MappingView.tsx',
  '/components/ProjectionView.tsx',
  '/components/Spinner.tsx',
  '/components/icons.tsx',
  '/components/CalibrationGuideModal.tsx',
  '/components/EffectsOverlay.tsx',
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
  'https://aistudiocdn.com/react@^19.2.0',
  'https://aistudiocdn.com/react-dom@^19.2.0/client',
  'https://aistudiocdn.com/@google/genai@^1.23.0'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        // Use no-cache to ensure we get the latest from the network on first install
        const requests = urlsToCache.map(url => new Request(url, {cache: 'no-cache'}));
        return cache.addAll(requests);
      })
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Cache hit - return response
        if (response) {
          return response;
        }
        // Clone the request because it's a stream and can only be consumed once.
        const fetchRequest = event.request.clone();
        return fetch(fetchRequest).then(
          response => {
            // Check if we received a valid response
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            // Clone the response because it's a stream and can only be consumed once.
            const responseToCache = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });
            return response;
          }
        );
      })
  );
});

self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});
