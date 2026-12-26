const CACHE_NAME = "president-baou-v4";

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
          .filter(key => key.startsWith("president-baou-") && key !== CACHE_NAME)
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

self.addEventListener("push", event => {
  let contenu = {};
  try {
    contenu = event.data ? event.data.json() : {};
  } catch (e) {
    contenu = { title: "Président du Baou", body: event.data ? event.data.text() : "Nouvelle activité du challenge." };
  }

  event.waitUntil(
    self.registration.showNotification(contenu.title || "Président du Baou", {
      body: contenu.body || "Nouvelle activité du challenge.",
      icon: "./icone-coq.png",
      badge: "./icone-coq.png",
      tag: contenu.tag || "president-baou-activite",
      renotify: true,
      data: { url: contenu.url || "./#activite" }
    })
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const scope = self.registration.scope;
  let destination = new URL("./#activite", scope).href;
  try {
    const url = new URL(event.notification.data?.url || "./#activite", scope);
    if (url.href.startsWith(scope)) destination = url.href;
  } catch (e) { /* Conserver l’activité locale. */ }
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(clients => {
      const existant = clients.find(client => client.url.startsWith(scope));
      if (existant) {
        return existant.navigate(destination).then(client => (client || existant).focus());
      }
      return self.clients.openWindow(destination);
    })
  );
});
