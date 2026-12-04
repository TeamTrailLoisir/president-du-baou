const CACHE_NAME = "president-baou-v3";

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./baou-header.jpg.jpg",
  "./icone-coq.png",
  "./manifest.json"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES_TO_CACHE))
  );

  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      );
    })
  );

  self.clients.claim();
});

self.addEventListener("fetch", event => {

  if (event.request.method !== "GET") {
    return;
  }

  // On ne met en cache que les fichiers de l'appli
  // (pas les photos ni les données Supabase).
  if (new URL(event.request.url).origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(response => {

        const copie = response.clone();

        caches.open(CACHE_NAME)
          .then(cache => {
            cache.put(event.request, copie);
          });

        return response;
      })
      .catch(() => caches.match(event.request))
  );

});
