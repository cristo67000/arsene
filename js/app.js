'use strict';
/* L'aiguillage : une adresse (#/rubrique/argument), une page. */
const App = (() => {
  const vue = () => document.getElementById('vue');

  const ROUTES = {
    seuil: { onglet: '', rendre: () => Pages.seuil(), apres: () => Pages.apresSeuil() },
    labyrinthe: { onglet: 'labyrinthe', rendre: () => Labyrinthe.vuePlan(), apres: () => Labyrinthe.apresPlan() },
    salle: { onglet: 'labyrinthe', rendre: (a) => Labyrinthe.vueSalle(a), apres: (a) => Labyrinthe.apresSalle(a) },
    aventures: { onglet: 'aventures', rendre: (a) => Pages.aventures(a) },
    aventure: { onglet: 'aventures', rendre: (a) => Pages.aventure(a), apres: () => Pages.apresAventure() },
    arcanes: { onglet: 'arcanes', rendre: (a) => Pages.arcanes(a) },
    arcane: { onglet: 'arcanes', rendre: (a) => Pages.arcane(a) },
    epoque: { onglet: 'epoque', rendre: (a) => Pages.epoque(a) },
    article: { onglet: 'epoque', rendre: (a) => Pages.article(a) },
    theatre: { onglet: 'theatre', rendre: () => Theatre.liste() },
    scene: { onglet: 'theatre', rendre: (a) => Theatre.vueScene(a), apres: (a) => Theatre.commencer(a) },
    musique: { onglet: 'musique', rendre: () => Pages.musique(), apres: () => Pages.apresMusique() },
    apropos: { onglet: '', rendre: () => Pages.apropos(), apres: () => Pages.apresApropos() },
  };

  let derniere = '';

  function rendre() {
    const morceaux = location.hash.replace(/^#\/?/, '').split('/');
    const nom = ROUTES[morceaux[0]] ? morceaux[0] : 'seuil';
    const argument = morceaux[1] ? decodeURIComponent(morceaux[1]) : '';
    const route = ROUTES[nom];
    Musique.ecouter(null);
    vue().innerHTML = route.rendre(argument);
    vue().dataset.page = nom;
    Ornements.poser(document);
    if (route.apres) route.apres(argument);
    document.querySelectorAll('.barre a').forEach((a) => a.classList.toggle('actif', a.dataset.onglet === route.onglet));
    /* Un filtre ou un volet de la même rubrique ne renvoie pas en haut de page. */
    if (derniere !== nom || nom === 'salle' || nom === 'aventure' || nom === 'arcane' || nom === 'article') window.scrollTo(0, 0);
    derniere = nom;
    document.title = (vue().querySelector('h1') ? vue().querySelector('h1').textContent + ' — ' : '') + 'Arsène';
  }

  /* La visionneuse : une image en grand, fermée d'un geste ou par « retour ». */
  function visionneuse() {
    const boite = document.getElementById('visionneuse');
    const fermer = () => { boite.hidden = true; };
    document.addEventListener('click', (e) => {
      const cible = e.target.closest('[data-agrandir]');
      if (cible) {
        const image = Donnees.d.imageParId[cible.dataset.agrandir];
        if (!image) return;
        boite.querySelector('img').src = image.fichier;
        boite.querySelector('img').alt = image.legende || '';
        boite.querySelector('figcaption').innerHTML = Outils.riche(image.legende || '') +
          '<small>' + Outils.h([image.auteur, image.annee, image.licence].filter(Boolean).join(' · ')) + '</small>';
        boite.hidden = false;
      } else if (!boite.hidden && (e.target === boite || e.target.closest('.visionneuse-fermer') || e.target.tagName === 'IMG')) fermer();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermer(); });
    window.addEventListener('hashchange', fermer);
  }

  /*
   * Hors ligne complet : une fois le service worker en place, on demande une à
   * une les images puis les musiques ; il les range à mesure. Rien en mode
   * « économie de données ».
   */
  async function garnir() {
    const reseau = navigator.connection || {};
    if (reseau.saveData) return;
    await new Promise((suite) => setTimeout(suite, 4000));
    const fichiers = Donnees.d.images.map((i) => i.fichier).concat(Donnees.d.musique.map((p) => p.fichier));
    for (const fichier of fichiers) {
      try { await fetch(fichier); } catch (erreur) { return; }
    }
  }

  function serviceWorker() {
    if (!('serviceWorker' in navigator) || location.search.includes('sans-sw')) return;
    navigator.serviceWorker.register('sw.js').then((inscription) => {
      const proposer = (sw) => {
        const bandeau = document.getElementById('bandeau');
        bandeau.innerHTML = 'Une nouvelle version est prête. <button type="button" class="lien">Recharger</button>';
        bandeau.hidden = false;
        bandeau.querySelector('button').addEventListener('click', () => sw.postMessage({ type: 'passer-devant' }));
      };
      if (inscription.waiting && navigator.serviceWorker.controller) proposer(inscription.waiting);
      inscription.addEventListener('updatefound', () => {
        const sw = inscription.installing;
        if (sw) sw.addEventListener('statechange', () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) proposer(sw); });
      });
      navigator.serviceWorker.ready.then(garnir);
    }).catch(() => { /* pas de hors-ligne cette fois */ });
    /* Seul un changement de version recharge la page — pas la première installation. */
    const avait = !!navigator.serviceWorker.controller;
    let recharge = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (avait && !recharge) { recharge = true; location.reload(); } });
  }

  async function demarrer() {
    Ornements.poser(document);
    Musique.init();
    visionneuse();
    vue().innerHTML = '<section class="page"><p class="attente">On allume les lampes…</p></section>';
    await Donnees.charger();
    window.addEventListener('hashchange', rendre);
    rendre();
    serviceWorker();
  }

  document.addEventListener('DOMContentLoaded', demarrer);
  return { rendre };
})();
