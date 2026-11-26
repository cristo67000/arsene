'use strict';
/* Le salon de musique : un lecteur discret, qui continue d'une page à l'autre. */
const Musique = (() => {
  let lecteur, bouton, titre;
  let courante = null;
  const ecouteurs = [];

  function pistes() { return Donnees.d.musique; }
  function piste(id) { return pistes().find((p) => p.id === id) || null; }

  function prevenir() { ecouteurs.forEach((f) => { try { f(); } catch (e) { /* vue partie */ } }); }

  function afficher() {
    const joue = courante && !lecteur.paused;
    bouton.classList.toggle('joue', !!joue);
    titre.textContent = joue ? courante.oeuvre : '';
    bouton.title = joue ? courante.compositeur + ' — ' + courante.oeuvre : 'Salon de musique';
  }

  function jouer(id) {
    const p = piste(id) || pistes()[0];
    if (!p) return;
    if (!courante || courante.id !== p.id) {
      courante = p;
      lecteur.src = p.fichier;
      Etat.get().musique.piste = p.id;
      Etat.garder();
    }
    lecteur.volume = Etat.get().musique.volume;
    lecteur.play().catch(() => { /* le navigateur attend un geste */ });
  }

  function basculer(id) {
    if (courante && (!id || id === courante.id) && !lecteur.paused) { lecteur.pause(); return; }
    jouer(id || (courante && courante.id) || Etat.get().musique.piste);
  }

  function voisine(pas) {
    const liste = pistes();
    if (!liste.length) return;
    const rang = courante ? liste.findIndex((p) => p.id === courante.id) : -1;
    jouer(liste[(rang + pas + liste.length) % liste.length].id);
  }

  function volume(v) {
    Etat.get().musique.volume = v;
    Etat.garder();
    lecteur.volume = v;
  }

  function init() {
    lecteur = document.getElementById('lecteur');
    bouton = document.getElementById('bouton-phono');
    titre = document.getElementById('phono-titre');
    bouton.addEventListener('click', () => { location.hash = '#/musique'; });
    ['play', 'pause', 'ended', 'error'].forEach((ev) => lecteur.addEventListener(ev, () => { afficher(); prevenir(); }));
    lecteur.addEventListener('ended', () => voisine(1));
    lecteur.addEventListener('timeupdate', prevenir);
  }

  return {
    init, jouer, basculer, volume, pistes,
    suivante: () => voisine(1), precedente: () => voisine(-1),
    courante: () => courante,
    enLecture: () => !!courante && !lecteur.paused,
    avancement: () => (lecteur && lecteur.duration ? lecteur.currentTime / lecteur.duration : 0),
    ecouter: (f) => { ecouteurs.length = 0; if (f) ecouteurs.push(f); },
  };
})();
