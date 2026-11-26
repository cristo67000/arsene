'use strict';
/* La mémoire du visiteur : tout reste sur l'appareil (localStorage). */
const Etat = (() => {
  const CLE = 'arsene-etat-v1';
  const VIDE = () => ({
    alias: '',
    salle: '',          // dernière salle visitée
    ouvertes: {},       // salles dont l'énigme est résolue : id → 'resolue' | 'passe'
    vues: {},           // cabinets et salles déjà visités
    scenes: {},         // théâtre : id de scène → { fin, jauges }
    lues: {},           // aventures dont le résumé a été ouvert
    musique: { volume: 0.7, piste: '' },
  });

  let etat = VIDE();
  try {
    const garde = JSON.parse(localStorage.getItem(CLE) || 'null');
    if (garde && typeof garde === 'object') etat = Object.assign(VIDE(), garde);
  } catch (erreur) { /* mémoire illisible : on repart de zéro */ }

  function garder() {
    try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch (erreur) { /* plein ou interdit */ }
  }

  return {
    get: () => etat,
    garder,
    effacer() { etat = VIDE(); garder(); },
  };
})();
