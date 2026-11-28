const STATIC_CACHE = "studyverse-static-v1";
const PDF_CACHE = "studyverse-offline-resources-v1";

const APP_SHELL_URLS = [
  "/",
  "/notes",
  "/pyqs",
  "/syllabus",
  "/ai-assistant",
  "/manifest.webmanifest",
  "/icons/icon-192.svg",
  "/icons/icon-512.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(APP_SHELL_URLS).catch(() => undefined))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== PDF_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Listen for explicit offline resource caching messages from the client
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "CACHE_RESOURCE_PDF" && event.data.url) {
    event.waitUntil(
      caches.open(PDF_CACHE).then(async (cache) => {
        try {
          const response = await fetch(event.data.url);
          if (response.ok) {
            await cache.put(event.data.url, response.clone());
          }
        } catch {
          // Ignore offline failure
        }
      })
    );
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never cache dynamic authenticated API requests
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  // Serve cached offline PDFs first (including signed Supabase Storage URLs)
  if (
    url.pathname.includes(".pdf") ||
    url.pathname.includes("/storage/v1/object/") ||
    request.headers.get("accept")?.includes("application/pdf")
  ) {
    event.respondWith(
      caches.open(PDF_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          return await fetch(request);
        } catch {
          return new Response("Offline: PDF not cached yet.", { status: 503 });
        }
      })
    );
    return;
  }

  if (url.hostname.includes("supabase")) {
    return;
  }

  // Network-first with static fallback for app pages and assets
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const clone = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return caches.match("/") || new Response("Offline", { status: 503 });
        })
    );
  }
});
