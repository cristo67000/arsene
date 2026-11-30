'use strict';
/*
 * Service worker.
 *
 * La coquille — page, styles, scripts, icônes, données — est rangée d'un bloc
 * dans un cache propre à la version : « cache d'abord », hors ligne dès le
 * premier lancement. Les images et la musique ont chacune leur cache, qui
 * survit aux versions : un fichier y entre la première fois qu'on le demande,
 * et la page les demande tous, un à un, peu après son ouverture (js/app.js).
 *
 * Une version suivante attend le feu vert du bandeau pour prendre la main.
 */

const VERSION = 'v1.1.0';
const COQUILLE = 'arsene-coquille-' + VERSION;
const IMAGES = 'arsene-images';
const MUSIQUE = 'arsene-musique';

const FICHIERS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/arsene.css',
  'js/outils.js',
  'js/ornements.js',
  'js/etat.js',
  'js/donnees.js',
  'js/musique.js',
  'js/enigmes.js',
  'js/labyrinthe.js',
  'js/pages.js',
  'js/theatre.js',
  'js/app.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'data/oeuvres-1.json',
  'data/oeuvres-2.json',
  'data/oeuvres-3.json',
  'data/esoterisme.json',
  'data/belle-epoque.json',
  'data/musique.json',
  'data/images.json',
  'data/illustrations.json',
  'data/labyrinthe.json',
  'data/scenes.json',
  'data/extraits.json',
];

const MARQUE = '?coquille=' + encodeURIComponent(VERSION);

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(COQUILLE);
    try {
      await Promise.all(FICHIERS.map(async (url) => {
        const reponse = await fetch(new Request(url + MARQUE, { cache: 'reload' }));
        if (!reponse.ok) throw new Error(url + ' : ' + reponse.status);
        await cache.put(url, reponse);
      }));
    } catch (erreur) {
      await caches.delete(COQUILLE);
      throw erreur;
    }
  })());
});

self.addEventListener('message', (e) => {
  if ((e.data || {}).type === 'passer-devant') self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const nom of await caches.keys()) {
      if (nom.startsWith('arsene-coquille-') && nom !== COQUILLE) await caches.delete(nom);
    }
    await self.clients.claim();
  })());
});

/* Un fichier gardé une fois pour toutes ; pour l'audio, on sait servir un morceau (« Range »). */
async function servirGarde(requete, nomCache, type) {
  const cache = await caches.open(nomCache);
  const adresse = new URL(requete.url);
  adresse.search = '';
  let reponse = await cache.match(adresse.href);
  if (!reponse) {
    const fraiche = await fetch(adresse.href);
    if (fraiche.status !== 200) return fraiche;
    await cache.put(adresse.href, fraiche.clone());
    reponse = fraiche;
  }
  const plage = /^bytes=(\d+)-(\d*)$/.exec(requete.headers.get('range') || '');
  if (!plage) return reponse;
  const octets = await reponse.arrayBuffer();
  const debut = Number(plage[1]);
  const fin = plage[2] ? Math.min(Number(plage[2]), octets.byteLength - 1) : octets.byteLength - 1;
  if (debut > fin) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + octets.byteLength } });
  return new Response(octets.slice(debut, fin + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': type,
      'Content-Range': 'bytes ' + debut + '-' + fin + '/' + octets.byteLength,
      'Content-Length': String(fin - debut + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/audio/')) { e.respondWith(servirGarde(e.request, MUSIQUE, 'audio/mpeg')); return; }
  if (url.pathname.includes('/img/')) { e.respondWith(servirGarde(e.request, IMAGES, 'image/webp')); return; }

  e.respondWith((async () => {
    const coquille = await caches.open(COQUILLE);
    const enCache = await coquille.match(e.request, { ignoreSearch: true, ignoreVary: true });
    if (enCache) return enCache;
    try {
      return await fetch(e.request);
    } catch (erreur) {
      if (e.request.mode === 'navigate') {
        const accueil = await coquille.match('index.html');
        if (accueil) return accueil;
      }
      throw erreur;
    }
  })());
});
