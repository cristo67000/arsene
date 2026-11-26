'use strict';
/*
 * Les serrures du labyrinthe. Trois mécanismes :
 *   qcm       — une question, plusieurs réponses, une seule bonne ;
 *   code      — un mot ou un nombre à écrire ;
 *   sequence  — des touches à presser dans l'ordre (pierre gravée, cadran d'horloge).
 * Une énigme peut montrer une figure : document chiffré, carte percée, constellation.
 * Chaque énigme porte ses indices ; le passe-partout ouvre sans résoudre.
 */
const Enigmes = (() => {
  const { h, riche, nu, el } = Outils;

  /* ——— Figures ——— */

  function figureDocument(f) {
    return '<div class="doc' + (f.grave ? ' doc-grave' : '') + '">' +
      (f.titre ? '<div class="doc-titre">' + riche(f.titre) + '</div>' : '') +
      (f.lignes || []).map((l) => '<div class="doc-ligne">' + h(l) + '</div>').join('') +
      (f.note ? '<div class="doc-note">' + riche(f.note) + '</div>' : '') + '</div>';
  }

  /* Une mosaïque de lettres ; la carte percée, posée dessus, n'en laisse voir que quelques-unes. */
  function figureCarte(f) {
    const trous = new Set(f.trous || []);
    let rang = 0;
    const cases = (f.grille || []).map((ligne) =>
      '<div class="carte7-ligne">' + ligne.split('').map((lettre) => {
        const marque = trous.has(rang++) ? ' trou' : '';
        return '<span class="carte7-case' + marque + '">' + h(lettre) + '</span>';
      }).join('') + '</div>').join('');
    return '<div class="carte7"><div class="carte7-grille">' + cases + '</div>' +
      '<button type="button" class="bouton discret" data-carte7>Poser la carte percée</button></div>';
  }

  /* Sept points disposés comme la Grande Ourse — et un huitième, à peine visible. */
  function figureOurse(f) {
    const pts = f.points || [];
    const traits = pts.slice(0, 7).map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' ') +
      (pts.length >= 7 ? ' L' + pts[3].x + ' ' + pts[3].y : '');
    const etoiles = pts.map((p, i) =>
      '<g class="ourse-etoile' + (p.discret ? ' discret' : '') + '">' +
      '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (p.discret ? 2.2 : 4) + '"/>' +
      '<text x="' + (p.x + (p.dx == null ? 8 : p.dx)) + '" y="' + (p.y + (p.dy == null ? -8 : p.dy)) + '">' + h(p.nom || '') + '</text></g>').join('');
    return '<div class="ourse"><svg viewBox="0 0 320 190" role="img" aria-label="' + h(f.alt || 'Sept points disposés comme la Grande Ourse') + '">' +
      '<path class="ourse-trait" d="' + traits + '"/>' + etoiles + '</svg></div>';
  }

  function figure(f) {
    if (!f) return '';
    if (f.sorte === 'carte7') return figureCarte(f);
    if (f.sorte === 'ourse') return figureOurse(f);
    return figureDocument(f);
  }

  /* ——— Mécanismes ——— */

  function corpsQcm(e) {
    return '<div class="qcm">' + e.choix.map((c, i) =>
      '<button type="button" class="qcm-choix" data-choix="' + i + '"><span class="qcm-lettre">' + 'ABCDEFGH'[i] + '</span>' + riche(c) + '</button>').join('') + '</div>';
  }

  function corpsCode(e) {
    return '<form class="code" autocomplete="off"><input type="text" name="reponse" inputmode="' + (e.chiffres ? 'numeric' : 'text') + '"' +
      ' aria-label="Votre réponse" placeholder="' + h(e.amorce || 'Votre réponse…') + '" autocapitalize="off" spellcheck="false">' +
      '<button type="submit" class="bouton">Essayer</button></form>';
  }

  function corpsSequence(e) {
    const n = e.touches.length;
    if (e.style === 'horloge') {
      const touches = e.touches.map((t, i) => {
        const angle = (i / n) * 2 * Math.PI - Math.PI / 2 + (2 * Math.PI / n);
        const x = 50 + 39 * Math.cos(angle), y = 50 + 39 * Math.sin(angle);
        return '<button type="button" class="touche" data-touche="' + i + '" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%">' + h(t) + '</button>';
      }).join('');
      return '<div class="sequence horloge"><div class="horloge-cadran">' + touches +
        '<span class="horloge-aiguille a1"></span><span class="horloge-aiguille a2"></span><span class="horloge-axe"></span></div>' +
        '<div class="sequence-suite" aria-live="polite"></div></div>';
    }
    return '<div class="sequence pierre"><div class="pierre-ligne">' + e.touches.map((t, i) =>
      '<button type="button" class="touche" data-touche="' + i + '">' + h(t) + '</button>').join('') + '</div>' +
      '<div class="sequence-suite" aria-live="polite"></div></div>';
  }

  /*
   * Monte l'énigme dans `boite`. `fini(mode)` est appelé avec 'resolue' ou 'passe'.
   */
  function monter(boite, e, fini) {
    let essais = 0, indicesVus = 0, suite = [];
    const indices = e.indices || (e.indice ? [e.indice] : []);

    boite.innerHTML =
      '<div class="enigme">' +
      '<div class="enigme-tete"><span data-ornement="cadenas"></span><h3>La serrure</h3></div>' +
      (e.intro ? '<div class="enigme-intro">' + Outils.paras([].concat(e.intro)) + '</div>' : '') +
      figure(e.figure) +
      '<p class="enigme-question">' + riche(e.question) + '</p>' +
      (e.type === 'qcm' ? corpsQcm(e) : e.type === 'sequence' ? corpsSequence(e) : corpsCode(e)) +
      '<p class="enigme-avis" aria-live="polite"></p>' +
      '<div class="enigme-indices"></div>' +
      '<div class="enigme-pied">' +
      (indices.length ? '<button type="button" class="bouton discret" data-indice>Un indice</button>' : '') +
      '<button type="button" class="bouton discret" data-passe><span data-ornement="cle"></span> Passe-partout</button>' +
      '</div></div>';
    Ornements.poser(boite);

    const avis = boite.querySelector('.enigme-avis');
    const zoneIndices = boite.querySelector('.enigme-indices');
    const boutonIndice = boite.querySelector('[data-indice]');

    function donnerIndice() {
      if (indicesVus >= indices.length) return;
      zoneIndices.appendChild(el('<p class="indice"><b>Indice ' + (indices.length > 1 ? (indicesVus + 1) : '') + '</b> ' + riche(indices[indicesVus]) + '</p>'));
      indicesVus += 1;
      if (indicesVus >= indices.length && boutonIndice) boutonIndice.hidden = true;
    }

    function rate(message) {
      essais += 1;
      avis.textContent = message || RATES[essais % RATES.length];
      avis.classList.remove('secoue');
      void avis.offsetWidth;
      avis.classList.add('secoue');
      if (essais >= 2 && indicesVus === 0) donnerIndice();
    }

    function gagne() {
      boite.querySelector('.enigme').classList.add('ouverte');
      fini('resolue');
    }

    if (boutonIndice) boutonIndice.addEventListener('click', donnerIndice);
    boite.querySelector('[data-passe]').addEventListener('click', () => {
      if (confirm('Le passe-partout ouvre la porte, mais la salle ne vous donnera pas sa clé. L’employer ?')) fini('passe');
    });

    const carte = boite.querySelector('[data-carte7]');
    if (carte) carte.addEventListener('click', () => {
      const pose = boite.querySelector('.carte7').classList.toggle('posee');
      carte.textContent = pose ? 'Ôter la carte' : 'Poser la carte percée';
    });

    if (e.type === 'qcm') {
      boite.querySelectorAll('.qcm-choix').forEach((b) => b.addEventListener('click', () => {
        if (Number(b.dataset.choix) === e.bon) { b.classList.add('juste'); gagne(); }
        else { b.classList.add('faux'); b.disabled = true; rate(e.rate && e.rate[b.dataset.choix]); }
      }));
    } else if (e.type === 'sequence') {
      const zone = boite.querySelector('.sequence-suite');
      boite.querySelectorAll('.touche').forEach((b) => b.addEventListener('click', () => {
        const rang = Number(b.dataset.touche);
        if (rang === e.bon[suite.length]) {
          suite.push(rang);
          b.classList.add('prise');
          zone.textContent = suite.map((r) => e.touches[r]).join(' · ');
          if (suite.length === e.bon.length) gagne();
        } else {
          suite = [];
          boite.querySelectorAll('.touche.prise').forEach((t) => t.classList.remove('prise'));
          zone.textContent = '';
          rate('Le mécanisme résiste, puis tout revient en place.');
        }
      }));
    } else {
      const formulaire = boite.querySelector('form.code');
      const admises = (e.reponses || []).map(nu);
      formulaire.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const tape = nu(formulaire.reponse.value);
        if (!tape) return;
        if (admises.includes(tape) || (e.contient && admises.some((a) => tape.includes(a)))) gagne();
        else rate();
      });
    }
  }

  const RATES = [
    'Non. Lupin sourit, quelque part.',
    'La serrure ne bouge pas.',
    'Ce n’est pas cela — regardez mieux.',
    'Fausse piste. Il y en a toujours une.',
  ];

  return { monter };
})();
