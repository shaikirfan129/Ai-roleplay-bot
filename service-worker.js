const CACHE_NAME = "roleforge-shell-v17";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./404.html",
  "./assets/roleforge-icon.svg",
  "./src/main.js",
  "./src/core/app.js",
  "./src/core/config.js",
  "./src/core/errors.js",
  "./src/core/module-registry.js",
  "./src/core/router.js",
  "./src/storage/indexed-db.js",
  "./src/storage/record-validation.js",
  "./src/storage/storage-module.js",
  "./src/conversations/conversation-service.js",
  "./src/conversations/conversation-module.js",
  "./src/api/api-errors.js",
  "./src/api/provider-client.js",
  "./src/api/api-module.js",
  "./src/account/credential-session.js",
  "./src/account/openrouter-key-validator.js",
  "./src/account/account-module.js",
  "./src/models/model-catalog.js",
  "./src/models/model-manager.js",
  "./src/models/model-module.js",
  "./src/ui/ui-module.js",
  "./src/ui/views.js",
  "./src/ui/styles.css"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("roleforge-shell-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;

      try {
        const response = await fetch(request);
        if (response.ok && url.pathname.startsWith(new URL("./", self.registration.scope).pathname)) {
          cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        if (request.mode === "navigate") {
          return (await cache.match("./index.html")) || Response.error();
        }
        throw error;
      }
    })
  );
});
