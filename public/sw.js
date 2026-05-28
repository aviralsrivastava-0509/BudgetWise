const CACHE_NAME = "budgetwise-cache-v1";
const ASSETS_TO_CACHE = [
  "/",
  "/index.html",
  "/src/main.tsx",
  "/src/App.tsx",
  "/src/index.css",
  "/manifest.json",
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap",
  "https://img.icons8.com/isometric/512/wallet.png"
];

// Install: Cache all baseline resources
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[PWA Service Worker] Pre-caching offline-first baseline resources.");
      return cache.addAll(ASSETS_TO_CACHE).catch((err) => {
        // Safe check in case some external resources fail, doesn't halt worker registration
        console.warn("Pre-cache warning on initialization:", err);
      });
    })
  );
  self.skipWaiting();
});

// Activate: Purge old cache blocks
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log("[PWA Service Worker] Purging stale offline cache:", key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch interception: Network falling back to Cache
self.addEventListener("fetch", (e) => {
  // Only process standard GET commands to prevent errors with POST analytics/Gemini requests
  if (e.request.method !== "GET") return;

  e.respondWith(
    fetch(e.request)
      .then((response) => {
        // Cache clone for asset caching
        if (response.status === 200) {
          const resClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            // Keep APIs and third-party keys out of direct static cache structures
            if (!e.request.url.includes("/api/")) {
              cache.put(e.request, resClone);
            }
          });
        }
        return response;
      })
      .catch(() => {
        return caches.match(e.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          
          // Return sparse standard HTML if matching index paths to avoid broken loops
          if (e.request.mode === "navigate") {
            return caches.match("/");
          }
          return new Response("Network unavailable. Please connect online.", {
            status: 503,
            statusText: "Offline",
            headers: new Headers({ "Content-Type": "text/plain" })
          });
        });
      })
  );
});
