/* Tally service worker. The build copies this file to dist/sw.js and fills in the two
   placeholders below. It lets the app open with no internet. */

const BUILD_ID = "__BUILD_ID__";
const PRECACHE = __PRECACHE__;

const CACHE = `tally-${BUILD_ID}`;
const toUrl = (path) => new URL(path, self.registration.scope).href;
const INDEX = toUrl("index.html");

// Save every file of this version. If any one fails, the install fails and the
// old version keeps running, so the app can never end up half-updated.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(
          PRECACHE.map((path) => new Request(toUrl(path), { cache: "reload" })),
        ),
      ),
  );
  // No skipWaiting() here: the app asks the user before switching versions.
});

// Throw away the caches of older versions
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("tally-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // the API and other sites go straight to the network

  // Opening any page (/, /stock, /sell...): the app itself decides what to show
  if (request.mode === "navigate") {
    event.respondWith(
      caches
        .open(CACHE)
        .then((cache) => cache.match(INDEX))
        .then((hit) => hit || fetch(request)),
    );
    return;
  }

  // Everything else: the saved copy first, the network only if it was never saved
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(request))
      .then((hit) => hit || fetch(request)),
  );
});

// The app sends this when the user taps "Update now"
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
