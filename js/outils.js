'use strict';
/* Petits outils communs. */
const Outils = (() => {
  const ECHAPPE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const FINE = String.fromCharCode(0x202f);      // espace fine insécable
  const MARQUES = new RegExp('\\p{M}', 'gu');    // accents décomposés

  function h(texte) {
    return String(texte == null ? '' : texte).replace(/[&<>"']/g, (c) => ECHAPPE[c]);
  }

  /* Texte courant : échappé, *italique* rendu, typographie soignée. */
  function riche(texte) {
    return typo(h(texte)).replace(/\*([^*]+)\*/g, '<i>$1</i>');
  }

  function typo(t) {
    return String(t)
      .replace(/&#39;/g, '’')
      .replace(/[ \xa0]([;:!?»])/g, FINE + '$1')
      .replace(/«[ \xa0]/g, '«' + FINE);
  }

  /* Pour comparer une réponse tapée : sans accents, sans ponctuation, en minuscules. */
  function nu(texte) {
    return String(texte || '')
      .normalize('NFKD').replace(MARQUES, '')
      .toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function paras(liste, classe) {
    return (liste || []).map((p) => '<p' + (classe ? ' class="' + classe + '"' : '') + '>' + riche(p) + '</p>').join('');
  }

  function el(html) {
    const boite = document.createElement('template');
    boite.innerHTML = html.trim();
    return boite.content.firstElementChild;
  }

  function romain(n) {
    const table = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let reste = n, sortie = '';
    for (const [valeur, signe] of table) while (reste >= valeur) { sortie += signe; reste -= valeur; }
    return sortie;
  }

  return { h, riche, typo, nu, paras, el, romain };
})();
