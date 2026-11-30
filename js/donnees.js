'use strict';
/* Lecture des fichiers de données et petits index. */
const Donnees = (() => {
  const d = {
    oeuvres: [], parId: {}, volumes: [],
    arcanes: [], arcaneParId: {},
    epoque: { chronologie: [], articles: [] }, articleParId: {},
    musique: [], images: [], imageParId: {}, illustrations: {},
    labyrinthe: { depart: '', ailes: [], salles: [], couloirs: [] },
    scenes: [], extraits: {},
  };

  async function lire(fichier) {
    try {
      const reponse = await fetch('data/' + fichier);
      if (!reponse.ok) return null;
      return await reponse.json();
    } catch (erreur) { return null; }
  }

  async function charger() {
    const [o1, o2, o3, eso, epoque, musique, images, illustrations, laby, scenes, extraits] = await Promise.all([
      'oeuvres-1.json', 'oeuvres-2.json', 'oeuvres-3.json', 'esoterisme.json', 'belle-epoque.json',
      'musique.json', 'images.json', 'illustrations.json', 'labyrinthe.json', 'scenes.json', 'extraits.json',
    ].map(lire));

    d.oeuvres = [].concat(o1 || [], o2 || [], o3 || []);
    d.oeuvres.forEach((o) => { d.parId[o.id] = o; o.contenu = []; });
    d.oeuvres.forEach((o) => { if (o.recueil && d.parId[o.recueil]) d.parId[o.recueil].contenu.push(o); });
    d.oeuvres.forEach((o) => o.contenu.sort((a, b) => (a.ordre || 0) - (b.ordre || 0)));
    d.volumes = d.oeuvres.filter((o) => !o.recueil || !d.parId[o.recueil])
      .sort((a, b) => (a.annee - b.annee) || ((a.ordre || 0) - (b.ordre || 0)));

    d.arcanes = (eso && eso.articles) || [];
    d.arcanes.forEach((a) => { d.arcaneParId[a.id] = a; });

    if (epoque) d.epoque = { chronologie: epoque.chronologie || [], articles: epoque.articles || [] };
    d.epoque.articles.forEach((a) => { d.articleParId[a.id] = a; });

    d.musique = Array.isArray(musique) ? musique : ((musique && musique.pistes) || []);
    d.images = Array.isArray(images) ? images : [];
    d.images.forEach((i) => { d.imageParId[i.id] = i; });
    d.illustrations = illustrations || {};
    if (laby) d.labyrinthe = laby;
    d.scenes = (scenes && scenes.scenes) || [];
    d.extraits = (extraits && extraits.extraits) || {};
    return d;
  }

  /* L'image choisie pour une fiche (œuvre, article, arcane, salle), s'il y en a une. */
  function imagePour(id) {
    const choix = d.illustrations[id];
    return choix ? d.imageParId[choix] || null : null;
  }

  function figure(image, classe) {
    if (!image) return '';
    const credit = [image.auteur, image.annee].filter(Boolean).join(', ');
    return '<figure class="illustration ' + (classe || '') + '">' +
      '<img src="' + Outils.h(image.fichier) + '" alt="' + Outils.h(image.legende || '') + '" loading="lazy" data-agrandir="' + Outils.h(image.id) + '"' +
      (image.largeur ? ' width="' + image.largeur + '" height="' + image.hauteur + '"' : '') + '>' +
      '<figcaption>' + Outils.riche(image.legende || '') + (credit ? ' <span class="credit">— ' + Outils.h(credit) + '</span>' : '') + '</figcaption></figure>';
  }

  return { d, charger, imagePour, figure };
})();
