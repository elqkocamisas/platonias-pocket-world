// Limpieza del antiguo caché de la aplicación: nunca conserva páginas privadas.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.allSettled(
          keys.filter((key) => key === "lagrange-v1").map((key) => caches.delete(key)),
        );
        await self.clients.claim();
      } finally {
        await self.registration.unregister();
      }
    })(),
  );
});
