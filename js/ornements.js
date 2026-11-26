'use strict';
/*
 * Les ornements : tout est dessiné ici, en SVG, dans le goût de l'Art nouveau
 * (ligne « coup de fouet », iris, médaillons). Aucune image extérieure.
 */
const Ornements = (() => {
  const svg = (boite, corps, classe) =>
    '<svg class="orn ' + (classe || '') + '" viewBox="' + boite + '" aria-hidden="true" focusable="false">' + corps + '</svg>';

  const FIGURES = {
    /* Haut-de-forme et monocle : l'emblème. */
    embleme: () => svg('0 0 64 64',
      '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M19 30c0-9 1-16 2-19 6-3 16-3 22 0 1 3 2 10 2 19" fill="currentColor" fill-opacity=".16"/>' +
      '<path d="M19 26c8 3 18 3 26 0"/>' +
      '<path d="M8 32c6 6 42 6 48 0-2-3-8-4-11-4M8 32c2-3 8-4 11-4"/>' +
      '<circle cx="41" cy="47" r="7.5"/><path d="M48 50c5 2 7 6 5 11"/>' +
      '<path d="M20 45c3-2 7-2 10 0"/>' +
      '</g>'),

    note: () => svg('0 0 24 24',
      '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M9 17V5l10-2v12"/><ellipse cx="6.5" cy="17.5" rx="2.6" ry="2" fill="currentColor"/><ellipse cx="16.5" cy="15.5" rx="2.6" ry="2" fill="currentColor"/></g>'),

    'i-labyrinthe': () => svg('0 0 24 24',
      '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">' +
      '<path d="M12 12v-2.5a2.5 2.5 0 1 1 2.5 2.5"/><path d="M12 12H9.2A5.3 5.3 0 1 1 14.5 17.3"/><path d="M12 21a9 9 0 1 1 9-9c0 2.6-1 4.7-2.7 6.3"/></g>'),
    'i-livre': () => svg('0 0 24 24',
      '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 6c-2-1.6-5-2-8-1.5v13c3-.5 6-.1 8 1.5 2-1.6 5-2 8-1.5v-13c-3-.5-6-.1-8 1.5z"/><path d="M12 6v13"/></g>'),
    'i-etoile': () => svg('0 0 24 24',
      '<g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">' +
      '<path d="M12 3l7.8 13.5H4.2z"/><path d="M12 21L4.2 7.5h15.6z"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/></g>'),
    'i-iris': () => svg('0 0 24 24',
      '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 21V11"/><path d="M12 11c-3-1-4-4-3-8 2 1 3 3 3 5 0-2 1-4 3-5 1 4 0 7-3 8z"/><path d="M12 15c-3 0-5-1-7-4 3-1 5 0 7 2M12 15c3 0 5-1 7-4-3-1-5 0-7 2"/></g>'),
    'i-masque': () => svg('0 0 24 24',
      '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M3 9c3-2 6-2 9 0 3-2 6-2 9 0-.5 5-3 8-6 8-1.4 0-2.3-1-3-2-.7 1-1.6 2-3 2-3 0-5.5-3-6-8z"/><path d="M6.5 11.5c1-.8 2.3-.8 3.3 0M14.2 11.5c1-.8 2.3-.8 3.3 0"/></g>'),
    'i-phono': () => svg('0 0 24 24',
      '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M4 20h11v-4H4z"/><path d="M9 16v-3c0-2 1-3 3-3"/><path d="M12 10c1-4 4-7 9-7-1 5-1 9 0 12-4 0-8-2-9-5z"/></g>'),

    /* Le filet « coup de fouet » qui sépare les parties. */
    filet: () => svg('0 0 240 24',
      '<g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">' +
      '<path d="M4 12c30 0 46-8 70-8 18 0 22 14 34 14 6 0 9-3 12-6 3 3 6 6 12 6 12 0 16-14 34-14 24 0 40 8 70 8"/>' +
      '<path d="M40 14c14 4 30 4 44-2M200 14c-14 4-30 4-44-2" opacity=".55"/>' +
      '<circle cx="120" cy="8" r="2.2" fill="currentColor"/></g>', 'orn-filet'),

    /* Un coin de cadre, à retourner par CSS pour les trois autres. */
    coin: () => svg('0 0 80 80',
      '<g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round">' +
      '<path d="M2 78V30C2 14 14 2 30 2h48"/>' +
      '<path d="M8 78V40c0-14 6-22 16-26 8-3 12 3 9 8-2 4-8 4-9 0"/>' +
      '<path d="M78 8H40c-10 0-17 3-22 9"/>' +
      '<path d="M14 60c4-10 4-18-2-26" opacity=".6"/></g>', 'orn-coin'),

    cadenas: () => svg('0 0 24 24',
      '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></g>'),
    cle: () => svg('0 0 24 24',
      '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="12" r="3.5"/><path d="M11 12h10M17 12v3M20 12v2"/></g>'),
  };

  function poser(racine) {
    (racine || document).querySelectorAll('[data-ornement]').forEach((n) => {
      const figure = FIGURES[n.dataset.ornement];
      if (figure && !n.firstChild) n.innerHTML = figure();
    });
  }

  return { poser, figure: (nom) => (FIGURES[nom] ? FIGURES[nom]() : '') };
})();
