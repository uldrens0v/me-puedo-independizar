const root = self.registration.scope;
const prefix = "mpi:" + root + ":";
const name = prefix + version;
const urls = files.map((file) => new URL(file, root).href);
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(name)
      .then((cache) =>
        cache.addAll(urls.map((url) => new Request(url, { cache: "reload" }))),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  // Never cache query strings, network diagnostics, external listings or user data.
  if (event.request.mode === "navigate") url.search = "";
  const key = url.href === root ? urls[0] : url.href;
  if (!urls.includes(key)) return;
  event.respondWith(
    caches
      .open(name)
      .then(async (cache) => (await cache.match(key)) ?? fetch(event.request)),
  );
});
