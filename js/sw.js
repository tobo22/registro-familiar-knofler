// Service Worker v11 para Control Familiar
const CACHE_NAME = 'control-gastos-v11';
const ASSETS = [
    '../index.html',
    '../html/configuracion.html',
    '../html/formulario.html',
    '../html/listado.html',
    '../css/index.css',
    '../css/configuracion.css',
    '../css/formulario.css',
    '../css/listado.css',
    '../js/app.js',
    '../js/manifest.json'
];

self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.map((key) => {
                    if (key !== CACHE_NAME) {
                        return caches.delete(key);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (e) => {
    e.respondWith(
        fetch(e.request).catch(() => caches.match(e.request))
    );
});
