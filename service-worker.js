// Lets the app open without internet once it has been visited, and makes it installable.
// When you change any app file, bump CACHE_VERSION so phones pick up the new version.
const CACHE_VERSION = 'breathe-v65';
const APP_FILES = [
    './',
    './index.html',
    './css/style.css',
    './js/i18n.js',
    './js/audio.js',
    './js/programs.js',
    './js/visual.js',
    './js/figure.js',
    './js/reminders.js',
    './js/stats.js',
    './js/research.js',
    './js/survey.js',
    './js/tour.js',
    './js/quotes.js',
    './js/notice.js',
    './js/notes.js',
    './js/dialogs.js',
    './js/app-settings.js',
    './js/app-session.js',
    './js/app-sheets.js',
    './js/app-breathing.js',
    './js/app-menu.js',
    './js/app.js',
    './manifest-sha.webmanifest',
    './icons/sha.svg',
    './icons/sha-192.png',
    './icons/sha-512.png',
    './icons/sha-maskable-512.png',
    './icons/sha-apple-touch-180.png',
    './sounds/rain.mp3',
    './sounds/ocean.mp3',
    './sounds/stream.mp3',
    './sounds/forest.mp3',
    './sounds/fireplace.mp3',
    './sounds/night.mp3',
    './sounds/wind.mp3'
];
// The personal version (my.html). Only a phone that has opened it keeps it: my/my.js asks for that,
// and from then on every new version of the app brings it along.
const MY_FILES = [
    './my.html',
    './my/texts.js',
    './my/access.js',
    './my/technique.js',
    './my/page.js',
    './my/my.js',
    './my/my.css',
    './manifest-my.webmanifest'
];

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const keepsMine = !!await caches.match('./my.html');
        const cache = await caches.open(CACHE_VERSION);
        await cache.addAll(keepsMine ? [...APP_FILES, ...MY_FILES] : APP_FILES);
    })());
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then(keys => Promise.all(
            keys.filter(key => key !== CACHE_VERSION).map(key => caches.delete(key))
        ))
    );
    self.clients.claim();
});

self.addEventListener('message', (event) => {
    if (event.data === 'keep-my') event.waitUntil(caches.open(CACHE_VERSION).then(cache => cache.addAll(MY_FILES)));
});

// Network first, so updates show up right away when online; fall back to the cache when offline.
// 'no-cache' makes the browser check with the website every time instead of reusing a
// copy it kept from earlier, so a phone never mixes old and new files after an update.
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    const sameSite = new URL(event.request.url).origin === self.location.origin;
    const request = sameSite ? new Request(event.request.url, { cache: 'no-cache' }) : event.request;
    event.respondWith(
        fetch(request)
            .then(response => {
                const copy = response.clone();
                caches.open(CACHE_VERSION).then(cache => cache.put(event.request, copy));
                return response;
            })
            .catch(() => caches.match(event.request).then(hit => hit || caches.match('./index.html')))
    );
});
