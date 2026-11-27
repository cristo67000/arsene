'use strict';
/*
 * Le labyrinthe : un plan de salles reliées par des couloirs. Chaque salle est
 * une aventure, fermée par une serrure (js/enigmes.js). On ne voit du plan que
 * ce qu'on a ouvert, les portes qu'on peut tenter, et l'ombre des salles d'après.
 */
const Labyrinthe = (() => {
  const { h, riche, paras } = Outils;
  const PAS_X = 128, PAS_Y = 124, MARGE = 78;

  const laby = () => Donnees.d.labyrinthe;
  const salle = (id) => laby().salles.find((s) => s.id === id) || null;
  const oeuvreDe = (s) => (s && s.oeuvre ? Donnees.d.parId[s.oeuvre] : null);
  const nomDe = (s) => s.nom || (oeuvreDe(s) ? oeuvreDe(s).titre : s.id);

  function voisines(id) {
    const liste = [];
    laby().couloirs.forEach(([a, b]) => { if (a === id) liste.push(b); else if (b === id) liste.push(a); });
    return liste;
  }

  /* ouverte : serrure franchie (ou cabinet visité) ; porte : on peut y entrer ; ombre : on la devine. */
  function etats() {
    const ouvertes = Etat.get().ouvertes;
    const etat = {};
    laby().salles.forEach((s) => { if (ouvertes[s.id]) etat[s.id] = 'ouverte'; });
    if (!etat[laby().depart]) etat[laby().depart] = 'porte';
    laby().salles.forEach((s) => {
      if (etat[s.id] === 'ouverte') voisines(s.id).forEach((v) => { if (!etat[v]) etat[v] = 'porte'; });
    });
    Object.keys(etat).filter((id) => etat[id] === 'porte').forEach((id) => {
      voisines(id).forEach((v) => { if (!etat[v]) etat[v] = 'ombre'; });
    });
    return etat;
  }

  function compte() {
    const ouvertes = Etat.get().ouvertes;
    const aSerrure = laby().salles.filter((s) => s.enigme);
    return {
      total: laby().salles.length,
      ouvertes: laby().salles.filter((s) => ouvertes[s.id]).length,
      serrures: aSerrure.length,
      cles: aSerrure.filter((s) => ouvertes[s.id] === 'resolue').length,
    };
  }

  const pos = (s) => ({ x: MARGE + s.x * PAS_X, y: MARGE + s.y * PAS_Y });

  /* Un couloir : droit si possible, sinon coudé, l'angle adouci. */
  function trace(a, b) {
    const p = pos(a), q = pos(b);
    if (p.x === q.x || p.y === q.y) return 'M' + p.x + ' ' + p.y + 'L' + q.x + ' ' + q.y;
    const r = 26, sx = Math.sign(q.x - p.x), sy = Math.sign(q.y - p.y);
    return 'M' + p.x + ' ' + p.y + 'L' + (q.x - sx * r) + ' ' + p.y +
      'Q' + q.x + ' ' + p.y + ' ' + q.x + ' ' + (p.y + sy * r) + 'L' + q.x + ' ' + q.y;
  }

  function couper(nom, large) {
    const mots = nom.split(' '), lignes = [''];
    mots.forEach((m) => {
      const derniere = lignes[lignes.length - 1];
      if ((derniere + ' ' + m).trim().length > large && derniere) lignes.push(m);
      else lignes[lignes.length - 1] = (derniere + ' ' + m).trim();
    });
    if (lignes.length > 3) { lignes.length = 3; lignes[2] = lignes[2].replace(/.{0,2}$/, '…'); }
    return lignes;
  }

  function vuePlan() {
    const L = laby();
    if (!L.salles.length) return '<section class="page"><p class="attente">Le labyrinthe se dessine…</p></section>';
    const etat = etats(), c = compte();
    /* Le plan ne montre que la partie découverte : il grandit avec la visite, sans vide à faire défiler. */
    const connues = L.salles.filter((s) => etat[s.id]);
    const minX = Math.min(...connues.map((s) => s.x)), maxX = Math.max(...connues.map((s) => s.x));
    const minY = Math.min(...connues.map((s) => s.y)), maxY = Math.max(...connues.map((s) => s.y));
    const origineX = minX * PAS_X, origineY = minY * PAS_Y;
    const largeur = MARGE * 2 + (maxX - minX) * PAS_X, hauteur = MARGE * 2 + (maxY - minY) * PAS_Y + 16;
    const aile = {};
    L.ailes.forEach((a) => { aile[a.id] = a; });

    const couloirs = L.couloirs.map(([a, b]) => {
      const sa = salle(a), sb = salle(b);
      if (!sa || !sb || !etat[a] || !etat[b]) return '';
      const franchi = etat[a] === 'ouverte' || etat[b] === 'ouverte';
      const d = trace(sa, sb);
      return '<g class="couloir' + (franchi ? ' franchi' : '') + '"><path class="mur" d="' + d + '"/><path class="sol" d="' + d + '"/><path class="fil" d="' + d + '"/></g>';
    }).join('');

    const salles = L.salles.map((s) => {
      const e = etat[s.id];
      if (!e) return '';
      const p = pos(s), o = oeuvreDe(s);
      const couleur = (aile[s.aile] && aile[s.aile].couleur) || '#c9a45c';
      const ici = Etat.get().salle === s.id ? ' ici' : '';
      if (e === 'ombre') {
        return '<g class="salle ombre" transform="translate(' + p.x + ' ' + p.y + ')"><circle r="17"/><text class="salle-signe" y="6">?</text></g>';
      }
      const rayon = s.sorte === 'coeur' ? 36 : s.sorte === 'cabinet' ? 21 : 28;
      const forme = s.sorte === 'cabinet'
        ? '<rect class="salle-fond" x="-' + rayon + '" y="-' + rayon + '" width="' + rayon * 2 + '" height="' + rayon * 2 + '" rx="7" transform="rotate(45)"/>'
        : '<circle class="salle-fond" r="' + rayon + '"/><circle class="salle-anneau" r="' + (rayon - 5) + '"/>';
      const signe = e === 'ouverte'
        ? (s.sorte === 'cabinet' ? '✦' : (o ? String(o.annee).slice(2) : '✓'))
        : (s.sorte === 'cabinet' ? '✧' : '');
      const cadenas = e === 'porte' && s.sorte !== 'cabinet'
        ? '<g class="salle-cadenas" transform="translate(-9 -11) scale(.75)" fill="none" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></g>' : '';
      const passe = Etat.get().ouvertes[s.id] === 'passe' ? ' passe' : '';
      const lignes = couper(nomDe(s), 15);
      const texte = lignes.map((l, i) => '<tspan x="0" dy="' + (i ? 12.5 : 0) + '">' + h(l) + '</tspan>').join('');
      return '<a class="salle ' + e + ' ' + (s.sorte || 'salle') + ici + passe + '" href="#/salle/' + h(s.id) + '" style="--aile:' + couleur + '" transform="translate(' + p.x + ' ' + p.y + ')" aria-label="' + h(nomDe(s)) + (e === 'porte' ? ' — porte fermée' : '') + '">' +
        forme + cadenas + '<text class="salle-signe" y="6">' + signe + '</text>' +
        '<text class="salle-nom" y="' + (rayon + 15) + '">' + texte + '</text></a>';
    }).join('');

    const legende = L.ailes.map((a) => '<span class="aile-puce" style="--aile:' + a.couleur + '">' + h(a.nom) + '</span>').join('');

    return '<section class="page page-labyrinthe">' +
      '<header class="titre-page"><p class="surtitre">Parcours</p><h1>Le Labyrinthe</h1>' +
      '<p class="sous-titre">' + c.ouvertes + ' salle' + (c.ouvertes > 1 ? 's' : '') + ' sur ' + c.total + ' · ' + c.cles + ' clé' + (c.cles > 1 ? 's' : '') + ' sur ' + c.serrures + '</p>' +
      '<span class="filet" data-ornement="filet"></span></header>' +
      '<p class="chapo centre">Chaque salle est une aventure et chaque porte une serrure. Ouvrez-en une : les couloirs voisins sortent de l’ombre. Il y a plus d’un chemin, des cabinets dérobés, et un cœur. <b>Pour commencer, touchez la salle au cadenas</b> — ou choisissez une porte dans la liste sous le plan.</p>' +
      '<div class="plan-cadre"><div class="plan-defile" id="plan-defile">' +
      '<svg class="plan" viewBox="' + origineX + ' ' + origineY + ' ' + largeur + ' ' + hauteur + '" width="' + largeur + '" height="' + hauteur + '" role="group" aria-label="Plan du labyrinthe">' +
      '<defs><radialGradient id="lueur"><stop offset="0" stop-color="#f3d58a" stop-opacity=".5"/><stop offset="1" stop-color="#f3d58a" stop-opacity="0"/></radialGradient></defs>' +
      couloirs + salles + '</svg></div></div>' +
      '<div class="ailes">' + legende + '</div>' +
      portes(etat) +
      '</section>';
  }

  /* Sous le plan, les portes qu'on peut tenter, en clair : le plan se lit, la liste se touche. */
  function portes(etat) {
    const liste = laby().salles.filter((s) => etat[s.id] === 'porte');
    if (!liste.length) return '';
    return '<h2 class="intertitre">Les portes à votre portée</h2><div class="sorties">' + liste.map((s) =>
      '<a class="sortie" href="#/salle/' + h(s.id) + '"><span data-ornement="' + (s.sorte === 'cabinet' ? 'cle' : 'cadenas') + '"></span>' +
      '<span><b>' + h(nomDe(s)) + '</b><i>' + (s.sorte === 'cabinet' ? 'cabinet dérobé — entrez' : 'porte fermée — tentez la serrure') + '</i></span></a>').join('') + '</div>';
  }

  function apresPlan() {
    const defile = document.getElementById('plan-defile');
    if (!defile) return;
    const cible = defile.querySelector('.salle.ici') || defile.querySelector('.salle.porte');
    if (cible) {
      const boite = cible.getBoundingClientRect(), cadre = defile.getBoundingClientRect();
      defile.scrollLeft += boite.left - cadre.left - cadre.width / 2 + boite.width / 2;

    }
  }

  /* ——— Une salle ——— */

  function sorties(s, etat) {
    const liste = voisines(s.id).map((id) => {
      const v = salle(id);
      if (!v) return '';
      const e = etat[id];
      const marque = e === 'ouverte' ? 'ouverte' : 'porte';
      return '<a class="sortie ' + marque + '" href="#/salle/' + h(id) + '"><span data-ornement="' + (e === 'ouverte' ? 'cle' : 'cadenas') + '"></span>' +
        '<span><b>' + h(nomDe(v)) + '</b><i>' + (v.sorte === 'cabinet' ? 'cabinet dérobé' : e === 'ouverte' ? 'déjà ouverte' : 'porte fermée') + '</i></span></a>';
    }).join('');
    return '<h3 class="intertitre">Les couloirs</h3><div class="sorties">' + liste + '</div>';
  }

  function contenuOuvert(s, mode) {
    const o = oeuvreDe(s);
    let html = '';
    if (s.enigme) {
      html += '<div class="ouverture">' +
        '<p class="ouverture-titre">' + (mode === 'passe' ? 'Le passe-partout a joué' : 'La porte s’ouvre') + '</p>' +
        (s.enigme.apres ? paras([].concat(s.enigme.apres)) : '') +
        (mode === 'resolue' && s.trophee ? '<p class="trophee"><span data-ornement="cle"></span> Vous emportez : <b>' + riche(s.trophee) + '</b></p>' : '') +
        (mode === 'passe' ? '<p class="trophee manque">La clé de cette salle vous manque. <button type="button" class="lien" data-reprendre>Reprendre la serrure</button></p>' : '') +
        '</div>';
    }
    if (s.cabinet) {
      html += '<div class="cabinet"><h3>' + riche(s.cabinet.titre) + '</h3>' + paras(s.cabinet.texte) +
        (s.cabinet.lien ? '<p><a class="bouton" href="' + h(s.cabinet.lien) + '">' + riche(s.cabinet.libelle || 'En savoir plus') + '</a></p>' : '') + '</div>';
    }
    if (o) {
      html += '<div class="vers-fiche"><p class="accroche">' + riche(o.accroche || '') + '</p>' +
        (o.contenu && o.contenu.length
          ? '<ul class="liste-recits">' + o.contenu.map((n) => '<li><a href="#/aventure/' + h(n.id) + '">' + riche(n.titre) + '</a></li>').join('') + '</ul>' : '') +
        '<p><a class="bouton" href="#/aventure/' + h(o.id) + '">Lire le dossier de l’aventure</a></p></div>';
    }
    return html;
  }

  function vueSalle(id) {
    const s = salle(id);
    if (!s) return '<section class="page"><p class="attente">Cette salle n’existe pas.</p><p class="centre"><a class="bouton" href="#/labyrinthe">Revenir au plan</a></p></section>';
    const etat = etats();
    if (!etat[id] || etat[id] === 'ombre') {
      return '<section class="page"><header class="titre-page"><p class="surtitre">Labyrinthe</p><h1>Un mur</h1><span class="filet" data-ornement="filet"></span></header>' +
        '<p class="chapo centre">Aucun couloir ouvert ne mène encore ici.</p><p class="centre"><a class="bouton" href="#/labyrinthe">Revenir au plan</a></p></section>';
    }
    const o = oeuvreDe(s);
    const aile = laby().ailes.find((a) => a.id === s.aile);
    const image = Donnees.imagePour('salle:' + s.id) || (o ? Donnees.imagePour(o.id) : null);
    return '<section class="page page-salle" style="--aile:' + ((aile && aile.couleur) || '#c9a45c') + '">' +
      '<p class="retour"><a href="#/labyrinthe">← Le plan</a></p>' +
      '<header class="titre-page"><p class="surtitre">' + h(aile ? aile.nom : 'Labyrinthe') + (o ? ' · ' + o.annee : '') + '</p>' +
      '<h1>' + riche(nomDe(s)) + '</h1><span class="filet" data-ornement="filet"></span></header>' +
      (s.decor ? '<div class="decor">' + paras([].concat(s.decor)) + '</div>' : '') +
      Donnees.figure(image, 'petite') +
      '<div id="salle-coeur"></div>' +
      '<div id="salle-sorties"></div>' +
      '</section>';
  }

  function apresSalle(id) {
    const s = salle(id);
    const coeur = document.getElementById('salle-coeur');
    if (!s || !coeur) return;
    const memoire = Etat.get();
    memoire.salle = id;

    function ouvrir(mode) {
      memoire.ouvertes[id] = mode;
      Etat.garder();
      coeur.innerHTML = contenuOuvert(s, mode);
      Ornements.poser(coeur);
      const reprendre = coeur.querySelector('[data-reprendre]');
      if (reprendre) reprendre.addEventListener('click', serrure);
      const zone = document.getElementById('salle-sorties');
      zone.innerHTML = sorties(s, etats());
      Ornements.poser(zone);
    }

    function serrure() {
      document.getElementById('salle-sorties').innerHTML = '';
      const manque = s.condition && s.condition.cles ? s.condition.cles - compte().cles : 0;
      if (manque > 0) {
        coeur.innerHTML = '<div class="enigme"><div class="enigme-tete"><span data-ornement="cadenas"></span><h3>La dernière porte</h3></div>' +
          '<p class="enigme-question">' + riche(s.condition.texte || '') + '</p>' +
          '<p class="enigme-avis">Il vous manque encore ' + manque + ' clé' + (manque > 1 ? 's' : '') + '.</p></div>';
        Ornements.poser(coeur);
        return;
      }
      Enigmes.monter(coeur, s.enigme, (mode) => {
        if (mode === 'resolue' || !memoire.ouvertes[id]) ouvrir(mode); else ouvrir(memoire.ouvertes[id]);
      });
    }

    if (!s.enigme) ouvrir('resolue');
    else if (memoire.ouvertes[id]) ouvrir(memoire.ouvertes[id]);
    else serrure();
    Etat.garder();
  }

  return { vuePlan, apresPlan, vueSalle, apresSalle, compte, salle, nomDe };
})();
