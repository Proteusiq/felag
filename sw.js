/* Félag offline.

   The whole site is static files, so once they are on the device a learner on
   a train, in a basement or out of data can keep studying. Every request is
   network first: online, a learner always gets what is published now, and
   the cache is only the fallback. That matters here more than speed, because
   a stale answer is the one thing this project must not serve.

   The list below is fetched on install, so the first visit is enough. Anything
   it misses is still cached the first time it loads, so a forgotten entry
   costs one offline visit, not correctness. Only this site's own files are
   touched; links out to SIRI are left alone. */
const CACHE = 'felag-v3';

const SHELL = [
  './', './index.html', './danmark.html', './site.webmanifest', './favicon.ico',
  './css/fonts.css', './css/app.css', './css/danmark.css', './js/danmark.js', './js/danmark-scene.js', './data/danmark.json',
  './js/app.js', './js/cast.js', './js/ceremony.js', './js/content.js', './js/explanations.js',
  './js/halls.js', './js/icons.js', './js/map.js', './js/navigation.js', './js/profiles.js',
  './js/random.js', './js/reading.js', './js/review.js', './js/scenes.js', './js/search.js',
  './js/sky.js', './js/sound.js', './js/speech.js', './js/stories.js',
  './data/questions.jsonl', './data/explanations.jsonl', './data/currency.jsonl',
  './data/principles.jsonl', './data/eras.jsonl', './data/sagas.jsonl', './data/stories.jsonl',
  './data/kinship.jsonl', './data/papers.jsonl', './data/further.json', './data/sources.json',
  './data/exams.json',
  './assets/favicon.svg', './assets/favicon-32.png', './assets/apple-touch-icon.png',
  './assets/fonts/atkinson-400-normal.woff2', './assets/fonts/atkinson-400-italic.woff2',
  './assets/fonts/atkinson-700-normal.woff2', './assets/fonts/metamorphous-400-normal.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // One file failing must not stop the rest from being kept.
      .then((cache) => Promise.allSettled(SHELL.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        if (request.mode === 'navigate') return (await caches.match('./index.html')) ?? Response.error();
        return Response.error();
      }),
  );
});
