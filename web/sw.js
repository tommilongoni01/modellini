// Servizio offline: i file dell'app restano in cache, così si apre anche senza rete.
// I dati e le foto già viste restano sul dispositivo (store.js), quindi offline si consulta tutto in lettura.
// Cambia VERSIONE a ogni aggiornamento dei file web.
const VERSIONE = 'modellini-2';

self.addEventListener('install', evento => {
    self.skipWaiting();
    evento.waitUntil(caches.open(VERSIONE).then(cache => cache.addAll([
        './', './index.html', './css/app.css', './manifest.webmanifest',
        './vendor/vue.esm-browser.prod.js', './vendor/supabase.js', './icone/icona-180.png'
    ])));
});

self.addEventListener('activate', evento => {
    evento.waitUntil((async () => {
        // "modellini-foto" è la copia locale delle foto (gestita da store.js): non va cancellata.
        for (const nome of await caches.keys()) if (nome !== VERSIONE && nome !== 'modellini-foto') await caches.delete(nome);
        await self.clients.claim();
    })());
});

// File dell'app: prima la rete (per avere sempre l'ultima versione), la cache se offline.
self.addEventListener('fetch', evento => {
    const richiesta = evento.request;
    if (richiesta.method !== 'GET' || new URL(richiesta.url).origin !== self.location.origin) return;
    evento.respondWith((async () => {
        try {
            // "no-cache": chiede sempre al server se il file è cambiato (GitHub Pages lo considera valido per 10 minuti).
            const risposta = await fetch(richiesta, { cache: 'no-cache' });
            if (risposta.ok) (await caches.open(VERSIONE)).put(richiesta, risposta.clone());
            return risposta;
        } catch {
            return (await caches.match(richiesta)) ?? (await caches.match('./index.html'));
        }
    })());
});
