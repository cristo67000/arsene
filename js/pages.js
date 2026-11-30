'use strict';
/* Les pages de lecture : seuil, aventures, arcanes, Belle Époque, salon de musique. */
const Pages = (() => {
  const { h, riche, paras } = Outils;
  const D = () => Donnees.d;

  const titrePage = (sur, titre, sous) =>
    '<header class="titre-page"><p class="surtitre">' + h(sur) + '</p><h1>' + riche(titre) + '</h1>' +
    (sous ? '<p class="sous-titre">' + riche(sous) + '</p>' : '') + '<span class="filet" data-ornement="filet"></span></header>';

  const GENRES = { roman: 'Roman', recueil: 'Recueil', nouvelle: 'Nouvelle', theatre: 'Théâtre' };

  /* ——— Seuil ——— */

  const ALIAS = ['Prince Paul Sernine', 'Don Luis Perenna', 'Jim Barnett', 'Raoul d’Andrésy', 'Prince Serge Rénine', 'Horace Velmont', 'Bernard d’Andrézy', 'Victor Hautin'];

  function seuil() {
    const c = Labyrinthe.compte();
    const memoire = Etat.get();
    const image = Donnees.imagePour('seuil');
    const commence = c.ouvertes > 0;
    const scenesJouees = Object.keys(memoire.scenes).length;
    return '<section class="page page-seuil">' +
      '<div class="frontispice">' +
      '<span class="coin c1" data-ornement="coin"></span><span class="coin c2" data-ornement="coin"></span><span class="coin c3" data-ornement="coin"></span><span class="coin c4" data-ornement="coin"></span>' +
      '<span class="frontispice-embleme" data-ornement="embleme"></span>' +
      '<p class="surtitre">1890 — 1910</p>' +
      '<h1 class="grand-titre">Arsène</h1>' +
      '<p class="devise">le labyrinthe de la Belle Époque</p>' +
      '<span class="filet" data-ornement="filet"></span>' +
      '<div class="carte-visite"><span class="carte-visite-nom">' + h(memoire.alias || 'Arsène Lupin') + '</span><span class="carte-visite-etat">gentleman-cambrioleur</span>' +
      '<span class="carte-visite-pied">reviendra quand les meubles seront authentiques</span></div>' +
      '<p class="chapo">Soixante aventures, un pays de falaises et d’abbayes, des cryptogrammes, des souterrains, sept étoiles sur une carte — et, derrière chaque porte, un monsieur très poli qui vous a déjà pris votre montre.</p>' +
      '<p class="actions"><a class="bouton majeur" href="#/labyrinthe">' + (commence ? 'Reprendre le labyrinthe' : 'Entrer dans le labyrinthe') + '</a></p>' +
      (commence ? '<p class="progres">' + c.ouvertes + ' salles ouvertes sur ' + c.total + ' · ' + c.cles + ' clés · ' + scenesJouees + ' rôle' + (scenesJouees > 1 ? 's' : '') + ' tenu' + (scenesJouees > 1 ? 's' : '') + '</p>' : '') +
      '</div>' +
      Donnees.figure(image, 'large') +
      '<div class="portes">' +
      porte('#/aventures', 'i-livre', 'Les Aventures', D().oeuvres.length + ' dossiers : chaque roman, chaque nouvelle, chaque pièce, résumés et replacés dans leur temps.') +
      porte('#/arcanes', 'i-etoile', 'Les Arcanes', 'Géométrie sacrée, nombres, trésors des rois : ce que Leblanc a écrit, et ce qu’on lui a fait dire.') +
      porte('#/epoque', 'i-iris', 'La Belle Époque', 'Chronologie, société, arts, police et presse : le monde où Lupin opère.') +
      porte('#/theatre', 'i-masque', 'Le Théâtre', 'Prenez un rôle — cambrioleur, policier, lycéen de génie — et jouez la scène.') +
      porte('#/musique', 'i-phono', 'Le Salon de musique', 'Satie, Debussy, Fauré et le phonographe : la musique du temps, pour accompagner la visite.') +
      '</div>' +
      '<div class="masques"><h2 class="intertitre">Votre masque</h2><p class="chapo centre">Sous quel nom vous présentera-t-on ?</p><div class="masques-liste">' +
      ['Arsène Lupin'].concat(ALIAS).map((a) => '<button type="button" class="masque-choix' + ((memoire.alias || 'Arsène Lupin') === a ? ' choisi' : '') + '" data-alias="' + h(a) + '">' + h(a) + '</button>').join('') +
      '</div></div>' +
      '<p class="pied-page"><a href="#/apropos">À propos, sources et crédits</a></p>' +
      '</section>';
  }

  const porte = (lien, icone, titre, texte) =>
    '<a class="porte" href="' + lien + '"><span class="porte-icone" data-ornement="' + icone + '"></span><span><b>' + h(titre) + '</b><i>' + riche(texte) + '</i></span></a>';

  function apresSeuil() {
    document.querySelectorAll('[data-alias]').forEach((b) => b.addEventListener('click', () => {
      Etat.get().alias = b.dataset.alias === 'Arsène Lupin' ? '' : b.dataset.alias;
      Etat.garder();
      App.rendre();
    }));
  }

  /* ——— Aventures ——— */

  function ligneOeuvre(o) {
    const lue = Etat.get().lues[o.id] ? ' lue' : '';
    return '<a class="oeuvre' + lue + '" href="#/aventure/' + h(o.id) + '">' +
      '<span class="oeuvre-annee">' + o.annee + '</span>' +
      '<span class="oeuvre-corps"><b>' + riche(o.titre) + '</b><em>' + h(GENRES[o.genre] || '') +
      (o.contenu && o.contenu.length ? ' · ' + o.contenu.length + ' récits' : '') +
      (nbExtraits(o) ? ' · ' + nbExtraits(o) + (nbExtraits(o) > 1 ? ' pages choisies' : ' page choisie') : '') + '</em>' +
      '<i>' + riche(o.accroche || '') + '</i></span></a>';
  }

  /* Les extraits d'un dossier ; pour un recueil, ceux de tous ses récits. */
  function nbExtraits(o) {
    const propres = (D().extraits[o.id] || []).length;
    return propres + (o.contenu || []).reduce((n, r) => n + (D().extraits[r.id] || []).length, 0);
  }

  /* Pages choisies : passages recopiés de Wikisource, chacun replié sauf le premier. */
  function pagesChoisies(o) {
    const liste = D().extraits[o.id] || [];
    if (!liste.length) return '';
    return '<section class="papier feuillets" aria-label="Pages choisies"><h2 class="feuillets-titre">Pages choisies</h2>' +
      '<p class="feuillets-chapo">' + (liste.length > 1 ? liste.length + ' passages' : 'Un passage') + ' de Maurice Leblanc, recopiés du texte original.</p>' +
      liste.map((x, i) =>
        '<details class="extrait' + (x.devoile ? ' devoile' : '') + '"' + (i === 0 && !x.devoile ? ' open' : '') + '>' +
        '<summary><b>' + riche(x.titre) + '</b><i>' + riche(x.situation || '') + '</i>' +
        (x.devoile ? '<small>Ce passage dévoile une part du dénouement.</small>' : '') + '</summary>' +
        '<div class="extrait-texte">' + paras(x.texte) + '</div></details>').join('<p class="extrait-fleuron" aria-hidden="true">❦</p>') +
      '</section>';
  }

  function aventures(filtre) {
    const genres = ['tout', 'roman', 'recueil', 'theatre'];
    const actif = genres.includes(filtre) ? filtre : 'tout';
    const liste = D().volumes.filter((o) => actif === 'tout' || o.genre === actif || (actif === 'recueil' && o.genre === 'nouvelle'));
    return '<section class="page">' +
      titrePage('Bibliothèque', 'Les Aventures', D().oeuvres.length + ' dossiers, de 1905 au manuscrit retrouvé') +
      '<div class="filtres">' + genres.map((g) => '<a class="filtre' + (g === actif ? ' actif' : '') + '" href="#/aventures/' + g + '">' +
        ({ tout: 'Tout', roman: 'Romans', recueil: 'Nouvelles', theatre: 'Théâtre' })[g] + '</a>').join('') + '</div>' +
      (liste.length ? '<div class="oeuvres">' + liste.map(ligneOeuvre).join('') + '</div>' : '<p class="attente">Les dossiers arrivent…</p>') +
      '</section>';
  }

  function liens(ids, base, index, etiquette) {
    const liste = (ids || []).map((id) => index[id]).filter(Boolean);
    if (!liste.length) return '';
    return '<div class="renvois"><h3 class="intertitre">' + h(etiquette) + '</h3><div class="renvois-liste">' +
      liste.map((x) => '<a class="renvoi" href="' + base + h(x.id) + '">' + riche(x.titre) + '</a>').join('') + '</div></div>';
  }

  function aventure(id) {
    const o = D().parId[id];
    if (!o) return '<section class="page"><p class="attente">Dossier introuvable.</p></section>';
    const parent = o.recueil ? D().parId[o.recueil] : null;
    const freres = parent ? parent.contenu : D().volumes;
    const rang = freres.indexOf(o);
    const avant = freres[rang - 1], apres = freres[rang + 1];
    const salle = D().labyrinthe.salles.find((s) => s.oeuvre === id);
    const arcanes = D().arcanes.filter((a) => (a.oeuvres || []).includes(id));
    const articles = D().epoque.articles.filter((a) => (a.oeuvres || []).includes(id));
    const liste = (titre, items) => (items && items.length
      ? '<div class="fiche-bloc"><h3>' + titre + '</h3><ul>' + items.map((i) => '<li>' + riche(i) + '</li>').join('') + '</ul></div>' : '');
    const ouvert = Etat.get().lues[id];

    return '<section class="page page-fiche">' +
      '<p class="retour"><a href="' + (parent ? '#/aventure/' + h(parent.id) : '#/aventures') + '">← ' + (parent ? riche(parent.titre) : 'Les Aventures') + '</a></p>' +
      titrePage((GENRES[o.genre] || '') + ' · ' + o.annee, o.titre, o.prepublication || '') +
      '<article class="papier">' +
      '<p class="accroche">' + riche(o.accroche || '') + '</p>' +
      Donnees.figure(Donnees.imagePour(id), 'dans-papier') +
      (o.epoque ? '<p class="fiche-ligne"><b>L’action</b> ' + riche(o.epoque) + '</p>' : '') +
      (o.identites && o.identites.length ? '<p class="fiche-ligne"><b>Lupin s’y nomme</b> ' + o.identites.map(riche).join(', ') + '</p>' : '') +
      (o.genre === 'recueil'
        ? paras(o.resume) + '<h3>Les récits</h3><div class="oeuvres dans-papier">' + o.contenu.map(ligneOeuvre).join('') + '</div>'
        : '<details class="resume"' + (ouvert ? ' open' : '') + ' data-resume="' + h(id) + '"><summary>Le résumé <small>— il dévoile le dénouement</small></summary>' + paras(o.resume) +
          (o.enigme ? '<div class="ressort"><b>Le ressort</b> ' + riche(o.enigme) + '</div>' : '') + '</details>') +
      (o.citation && o.citation.texte ? '<blockquote class="citation">' + riche(o.citation.texte) + (o.citation.source ? '<cite>' + riche(o.citation.source) + '</cite>' : '') + '</blockquote>' : '') +
      '<div class="fiche-colonnes">' + liste('Personnages', o.personnages) + liste('Lieux', o.lieux) + '</div>' +
      (o.themes && o.themes.length ? '<p class="themes">' + o.themes.map((t) => '<span>' + riche(t) + '</span>').join('') + '</p>' : '') +
      '</article>' +
      pagesChoisies(o) +
      (salle ? '<p class="centre"><a class="bouton" href="#/salle/' + h(salle.id) + '">Sa salle dans le labyrinthe</a></p>' : '') +
      liens(arcanes.map((a) => a.id), '#/arcane/', D().arcaneParId, 'Dans les Arcanes') +
      liens(articles.map((a) => a.id), '#/article/', D().articleParId, 'Dans la Belle Époque') +
      '<nav class="precedent-suivant">' +
      (avant ? '<a href="#/aventure/' + h(avant.id) + '">← ' + riche(avant.titre) + '</a>' : '<span></span>') +
      (apres ? '<a href="#/aventure/' + h(apres.id) + '">' + riche(apres.titre) + ' →</a>' : '<span></span>') + '</nav>' +
      sources(o.sources) +
      '</section>';
  }

  function apresAventure() {
    document.querySelectorAll('details[data-resume]').forEach((d) => d.addEventListener('toggle', () => {
      if (d.open) { Etat.get().lues[d.dataset.resume] = 1; Etat.garder(); }
    }));
  }

  function sources(liste) {
    if (!liste || !liste.length) return '';
    return '<details class="sources"><summary>Sources</summary><ul>' + liste.map((s) =>
      /^https?:\/\//.test(s)
        ? '<li><a href="' + h(s) + '" target="_blank" rel="noopener noreferrer">' + h(decodeURI(s).replace(/^https?:\/\//, '').replace(/_/g, ' ')) + '</a></li>'
        : '<li>' + riche(s) + '</li>').join('') + '</ul></details>';
  }

  /* ——— Arcanes ——— */

  const STATUTS = {
    texte: ['Dans le texte', 'Ce que Leblanc a écrit.'],
    histoire: ['Histoire', 'Faits attestés autour de l’auteur et de son temps.'],
    lecture: ['Lecture tardive', 'Interprétation postérieure, exposée sans être garantie.'],
  };
  const CATEGORIES_ARCANES = { geometrie: 'Géométrie', nombres: 'Nombres', tresors: 'Trésors', occultisme: 'Occultisme', lieux: 'Lieux', lectures: 'Lectures' };

  function arcanes(filtre) {
    const statuts = ['tout', 'texte', 'histoire', 'lecture'];
    const actif = statuts.includes(filtre) ? filtre : 'tout';
    const liste = D().arcanes.filter((a) => actif === 'tout' || a.statut === actif);
    return '<section class="page">' +
      titrePage('Géométrie sacrée & ésotérisme', 'Les Arcanes', 'Trois plans à ne pas confondre') +
      '<div class="trois-plans">' + Object.keys(STATUTS).map((s) =>
        '<div class="plan-statut statut-' + s + '"><b>' + STATUTS[s][0] + '</b><i>' + STATUTS[s][1] + '</i></div>').join('') + '</div>' +
      figureOurse() +
      '<div class="filtres">' + statuts.map((s) => '<a class="filtre' + (s === actif ? ' actif' : '') + '" href="#/arcanes/' + s + '">' + (s === 'tout' ? 'Tout' : STATUTS[s][0]) + '</a>').join('') + '</div>' +
      (liste.length ? '<div class="cartes">' + liste.map((a) =>
        '<a class="carte statut-' + h(a.statut) + '" href="#/arcane/' + h(a.id) + '"><span class="carte-etiquette">' + h((STATUTS[a.statut] || [''])[0]) + ' · ' + h(CATEGORIES_ARCANES[a.categorie] || '') + '</span>' +
        '<b>' + riche(a.titre) + '</b><i>' + riche(a.chapo || '') + '</i></a>').join('') + '</div>' : '<p class="attente">Les arcanes se recopient…</p>') +
      '</section>';
  }

  /* La carte des sept abbayes, si le dossier en donne les coordonnées. */
  function figureOurse(article) {
    const source = article || D().arcanes.find((a) => a.points && a.points.length >= 7);
    if (!source || !source.points || source.points.length < 3) return '';
    const pts = source.points;
    const lons = pts.map((p) => p.lon), lats = pts.map((p) => p.lat);
    const x0 = Math.min(...lons), x1 = Math.max(...lons), y0 = Math.min(...lats), y1 = Math.max(...lats);
    const L = 320, H = 200, m = 34;
    const k = Math.cos(((y0 + y1) / 2) * Math.PI / 180);
    const echelle = Math.min((L - 2 * m) / ((x1 - x0) * k || 1), (H - 2 * m) / ((y1 - y0) || 1));
    const X = (p) => m + ((p.lon - x0) * k) * echelle + ((L - 2 * m) - (x1 - x0) * k * echelle) / 2;
    const Y = (p) => H - m - (p.lat - y0) * echelle - ((H - 2 * m) - (y1 - y0) * echelle) / 2;
    /* Le nom sans sa parenthèse ; à gauche du point quand il est près du bord droit, dessous quand un voisin est juste au-dessus. */
    const etoiles = pts.map((p) => {
      const x = X(p), y = Y(p), gauche = x > L * 0.62;
      const gene = pts.some((q) => q !== p && Math.abs(X(q) - x) < 60 && Y(q) < y && y - Y(q) < 14);
      return '<g class="ourse-etoile"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.6"/>' +
        '<text x="' + (x + (gauche ? -7 : 7)).toFixed(1) + '" y="' + (y + (gene ? 14 : -7)).toFixed(1) + '"' + (gauche ? ' text-anchor="end"' : '') + '>' +
        h(String(p.nom).replace(/\s*\(.*\)\s*/, '')) + '</text></g>';
    }).join('');
    return '<figure class="ourse carte-ciel"><svg viewBox="0 0 ' + L + ' ' + H + '" role="img" aria-label="Carte des lieux">' + etoiles + '</svg>' +
      '<figcaption>' + riche(source.titre) + (article ? '' : ' — <a href="#/arcane/' + h(source.id) + '">lire</a>') + '</figcaption></figure>';
  }

  function arcane(id) {
    const a = D().arcaneParId[id];
    if (!a) return '<section class="page"><p class="attente">Arcane introuvable.</p></section>';
    const st = STATUTS[a.statut] || ['', ''];
    return '<section class="page page-fiche">' +
      '<p class="retour"><a href="#/arcanes">← Les Arcanes</a></p>' +
      titrePage(CATEGORIES_ARCANES[a.categorie] || 'Arcane', a.titre) +
      '<article class="papier">' +
      '<p class="statut statut-' + h(a.statut) + '"><b>' + st[0] + '</b> ' + st[1] + '</p>' +
      '<p class="accroche">' + riche(a.chapo || '') + '</p>' +
      Donnees.figure(Donnees.imagePour(id), 'dans-papier') +
      paras(a.texte) +
      (a.points && a.points.length >= 3 ? figureOurse(a) : '') +
      (a.reserve ? '<p class="reserve"><b>Réserve</b> ' + riche(a.reserve) + '</p>' : '') +
      '</article>' +
      liens(a.oeuvres, '#/aventure/', D().parId, 'Les aventures concernées') +
      sources(a.sources) + '</section>';
  }

  /* ——— Belle Époque ——— */

  const CATEGORIES_EPOQUE = { histoire: 'Histoire', societe: 'Société', arts: 'Arts', musique: 'Musique', presse: 'Presse', police: 'Police & crime', techniques: 'Techniques' };
  const SORTES = { histoire: 'Histoire', culture: 'Culture', musique: 'Musique', sciences: 'Sciences', crime: 'Crime', lupin: 'Lupin' };

  function epoque(volet) {
    const volets = { dossiers: 'Dossiers', chronologie: 'Chronologie', galerie: 'Galerie' };
    const actif = volets[volet] ? volet : 'dossiers';
    let corps = '';
    if (actif === 'dossiers') {
      const parCat = {};
      D().epoque.articles.forEach((a) => { (parCat[a.categorie] = parCat[a.categorie] || []).push(a); });
      corps = Object.keys(CATEGORIES_EPOQUE).filter((c) => parCat[c]).map((c) =>
        '<h2 class="intertitre">' + CATEGORIES_EPOQUE[c] + '</h2><div class="cartes">' + parCat[c].map((a) =>
          '<a class="carte" href="#/article/' + h(a.id) + '"><b>' + riche(a.titre) + '</b><i>' + riche(a.chapo || '') + '</i></a>').join('') + '</div>').join('') ||
        '<p class="attente">Les dossiers arrivent…</p>';
    } else if (actif === 'chronologie') {
      let annee = 0;
      corps = '<div class="legende-frise">' + Object.keys(SORTES).map((s) => '<span class="sorte-' + s + '">' + SORTES[s] + '</span>').join('') + '</div><ol class="frise">' +
        D().epoque.chronologie.map((c) => {
          const tete = c.annee !== annee ? '<span class="frise-annee">' + c.annee + '</span>' : '';
          annee = c.annee;
          return '<li class="sorte-' + h(c.sorte) + (tete ? ' premiere' : '') + '">' + tete + '<p>' + (c.date ? '<b>' + riche(c.date) + '</b> — ' : '') + riche(c.fait) + '</p></li>';
        }).join('') + '</ol>';
    } else {
      corps = D().images.length ? '<div class="galerie">' + D().images.map((i) =>
        '<figure><img src="' + h(i.fichier) + '" alt="' + h(i.legende || '') + '" loading="lazy" data-agrandir="' + h(i.id) + '"' +
        (i.largeur ? ' width="' + i.largeur + '" height="' + i.hauteur + '"' : '') + '><figcaption>' + riche(i.legende || '') + '</figcaption></figure>').join('') + '</div>'
        : '<p class="attente">La galerie s’accroche…</p>';
    }
    return '<section class="page">' +
      titrePage('1889 — 1914', 'La Belle Époque', 'Le monde où Lupin opère') +
      '<div class="filtres">' + Object.keys(volets).map((v) => '<a class="filtre' + (v === actif ? ' actif' : '') + '" href="#/epoque/' + v + '">' + volets[v] + '</a>').join('') + '</div>' +
      corps + '</section>';
  }

  function article(id) {
    const a = D().articleParId[id];
    if (!a) return '<section class="page"><p class="attente">Dossier introuvable.</p></section>';
    return '<section class="page page-fiche">' +
      '<p class="retour"><a href="#/epoque">← La Belle Époque</a></p>' +
      titrePage(CATEGORIES_EPOQUE[a.categorie] || 'Belle Époque', a.titre) +
      '<article class="papier"><p class="accroche">' + riche(a.chapo || '') + '</p>' +
      Donnees.figure(Donnees.imagePour(id), 'dans-papier') +
      paras(a.texte) +
      (a.lupin ? '<p class="reserve lupin"><b>Chez Lupin</b> ' + riche(a.lupin) + '</p>' : '') +
      '</article>' +
      liens(a.oeuvres, '#/aventure/', D().parId, 'Les aventures concernées') +
      sources(a.sources) + '</section>';
  }

  /* ——— Salon de musique ——— */

  const SORTES_MUSIQUE = { piano: 'Au piano', orchestre: 'Orchestre et musique de chambre', chanson: 'Chansons', phonographe: 'Le phonographe — enregistrements d’époque' };

  function musique() {
    const pistes = Musique.pistes();
    const courante = Musique.courante();
    const groupes = {};
    pistes.forEach((p) => { (groupes[p.sorte || 'piano'] = groupes[p.sorte || 'piano'] || []).push(p); });
    const ordre = Object.keys(SORTES_MUSIQUE).filter((s) => groupes[s]).concat(Object.keys(groupes).filter((s) => !SORTES_MUSIQUE[s]));
    return '<section class="page page-musique">' +
      titrePage('Phonographe', 'Le Salon de musique', pistes.length ? pistes.length + ' pièces du temps, dont sept disques d’avant 1925' : '') +
      '<div class="phonographe' + (Musique.enLecture() ? ' tourne' : '') + '" id="phonographe">' +
      '<div class="disque"><span class="disque-etiquette"></span></div>' +
      '<div class="phono-infos"><p class="phono-compositeur" id="ph-compositeur">' + h(courante ? courante.compositeur : 'Choisissez une pièce') + '</p>' +
      '<p class="phono-oeuvre" id="ph-oeuvre">' + riche(courante ? courante.oeuvre : 'ou laissez tourner le salon') + '</p>' +
      '<div class="phono-jauge"><span id="ph-jauge"></span></div>' +
      '<div class="phono-touches"><button type="button" class="rond" data-phono="avant" aria-label="Pièce précédente">⏮</button>' +
      '<button type="button" class="rond grand" data-phono="jouer" aria-label="Lecture ou pause" id="ph-jouer">' + (Musique.enLecture() ? '❚❚' : '▶') + '</button>' +
      '<button type="button" class="rond" data-phono="apres" aria-label="Pièce suivante">⏭</button></div>' +
      '<label class="phono-volume">Volume <input type="range" min="0" max="1" step="0.05" value="' + Etat.get().musique.volume + '" id="ph-volume"></label></div></div>' +
      (pistes.length ? ordre.map((s) => '<h2 class="intertitre">' + h(SORTES_MUSIQUE[s] || s) + '</h2><ol class="pistes">' + groupes[s].map((p) =>
        '<li><button type="button" class="piste' + (courante && courante.id === p.id ? ' active' : '') + '" data-piste="' + h(p.id) + '">' +
        '<span class="piste-titre"><b>' + riche(p.oeuvre) + '</b><i>' + h(p.compositeur) + (p.annee ? ', ' + p.annee : '') + '</i></span>' +
        '<span class="piste-credit">' + h([p.interprete, p.licence].filter(Boolean).join(' · ')) + '</span></button></li>').join('') + '</ol>').join('')
        : '<p class="attente">On accorde le piano…</p>') +
      liens(D().epoque.articles.filter((a) => a.categorie === 'musique').map((a) => a.id), '#/article/', D().articleParId, 'La musique du temps') +
      '</section>';
  }

  function apresMusique() {
    const racine = document.querySelector('.page-musique');
    if (!racine) return;
    racine.querySelectorAll('[data-piste]').forEach((b) => b.addEventListener('click', () => Musique.basculer(b.dataset.piste)));
    racine.querySelector('[data-phono="jouer"]').addEventListener('click', () => Musique.basculer());
    racine.querySelector('[data-phono="avant"]').addEventListener('click', Musique.precedente);
    racine.querySelector('[data-phono="apres"]').addEventListener('click', Musique.suivante);
    document.getElementById('ph-volume').addEventListener('input', (e) => Musique.volume(Number(e.target.value)));
    Musique.ecouter(() => {
      const phono = document.getElementById('phonographe');
      if (!phono) return;
      const c = Musique.courante(), joue = Musique.enLecture();
      phono.classList.toggle('tourne', joue);
      document.getElementById('ph-jouer').textContent = joue ? '❚❚' : '▶';
      document.getElementById('ph-jauge').style.width = (Musique.avancement() * 100).toFixed(1) + '%';
      if (c) {
        document.getElementById('ph-compositeur').textContent = c.compositeur;
        document.getElementById('ph-oeuvre').textContent = c.oeuvre;
        racine.querySelectorAll('[data-piste]').forEach((b) => b.classList.toggle('active', b.dataset.piste === c.id));
      }
    });
  }

  /* ——— À propos ——— */

  function apropos() {
    const d = D();
    const mots = d.oeuvres.reduce((n, o) => n + (o.resume || []).join(' ').split(/\s+/).length, 0);
    return '<section class="page page-fiche">' +
      '<p class="retour"><a href="#/seuil">← Le seuil</a></p>' +
      titrePage('Colophon', 'À propos') +
      '<article class="papier">' +
      '<p>Cette application est un hommage à l’œuvre de Maurice Leblanc (1864-1941), entrée dans le domaine public. Les résumés, les dossiers, les énigmes et les scènes du théâtre ont été rédigés pour elle ; les citations et les « pages choisies » de Leblanc sont recopiées du texte original publié par Wikisource, et signalées comme telles.</p>' +
      '<p><b>Ce qu’elle contient.</b> ' + d.oeuvres.length + ' dossiers d’aventures (' + mots.toLocaleString('fr-FR') + ' mots de résumés), ' + d.arcanes.length + ' arcanes, ' +
      d.epoque.articles.length + ' dossiers et ' + d.epoque.chronologie.length + ' dates sur la Belle Époque, ' + d.labyrinthe.salles.length + ' salles de labyrinthe, ' + d.scenes.length + ' scènes à jouer, ' +
      d.musique.length + ' pièces de musique, ' + d.images.length + ' images.</p>' +
      '<p><b>Les Arcanes.</b> Trois plans y sont tenus séparés : ce que dit le texte, ce qu’atteste l’histoire, et les lectures ésotériques venues plus tard. Ces dernières sont exposées, non garanties.</p>' +
      '<p><b>Le jeu.</b> Les énigmes du labyrinthe s’inspirent des ressorts des récits ; les scènes du théâtre sont des inventions dans la manière de Leblanc, avec des personnages de son monde.</p>' +
      '<p><b>Vie privée.</b> Rien ne quitte l’appareil : ni compte, ni mesure d’audience. Votre parcours est gardé dans le navigateur. <button type="button" class="lien" id="tout-effacer">Effacer mon parcours</button></p>' +
      '<h3>Musique</h3><ul class="credits">' + d.musique.map((p) => '<li>' + h(p.compositeur) + ', <i>' + riche(p.oeuvre) + '</i> — ' + h([p.interprete, p.licence].filter(Boolean).join(', ')) +
        (p.source ? ' (<a href="' + h(p.source) + '" target="_blank" rel="noopener noreferrer">source</a>)' : '') + '</li>').join('') + '</ul>' +
      '<h3>Images</h3><ul class="credits">' + d.images.map((i) => '<li>' + riche(i.legende || i.id) + ' — ' + h([i.auteur, i.licence].filter(Boolean).join(', ')) +
        (i.source ? ' (<a href="' + h(i.source) + '" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>)' : '') + '</li>').join('') + '</ul>' +
      '</article></section>';
  }

  function apresApropos() {
    const b = document.getElementById('tout-effacer');
    if (b) b.addEventListener('click', () => {
      if (confirm('Effacer le parcours : salles ouvertes, clés, rôles tenus ?')) { Etat.effacer(); location.hash = '#/seuil'; App.rendre(); }
    });
  }

  return { seuil, apresSeuil, aventures, aventure, apresAventure, arcanes, arcane, epoque, article, musique, apresMusique, apropos, apresApropos, titrePage };
})();
