'use strict';
/*
 * Le théâtre : des scènes à jouer. On choisit un rôle, puis, de réplique en
 * réplique, ce qu'on fait. Trois jauges — panache, ruse, cœur — décident du rideau.
 *
 * Une scène (data/scenes.json) :
 *   { id, titre, role, lieu, annee, argument, depart, noeuds: { nom: {
 *       t: [paragraphes], c: [ { t: libellé, v: nœud suivant, e: { panache: 1 }, si: { ruse: 2 } } ],
 *       fin: 'Titre du rideau' (nœud final), palme: 'or' | 'argent' | 'noir' } } }
 */
const Theatre = (() => {
  const { h, riche, paras } = Outils;
  const JAUGES = { panache: 'Panache', ruse: 'Ruse', coeur: 'Cœur' };
  let partie = null;

  const scenes = () => Donnees.d.scenes;
  const scene = (id) => scenes().find((s) => s.id === id) || null;

  function liste() {
    const jouees = Etat.get().scenes;
    return '<section class="page">' +
      Pages.titrePage('Jeux de rôle', 'Le Théâtre', 'Prenez un rôle. Le rideau dépend de vous.') +
      '<p class="chapo centre">Ces scènes sont des inventions dans la manière de Maurice Leblanc. Chacune se joue en quelques minutes et connaît plusieurs rideaux : on peut la rejouer sous un autre jour.</p>' +
      (scenes().length ? '<div class="affiches">' + scenes().map((s) => {
        const faite = jouees[s.id];
        return '<a class="affiche" href="#/scene/' + h(s.id) + '">' +
          '<span class="affiche-role">Vous êtes</span><b class="affiche-nom">' + riche(s.role) + '</b>' +
          '<span class="affiche-titre">' + riche(s.titre) + '</span>' +
          '<i>' + riche(s.lieu || '') + (s.annee ? ', ' + s.annee : '') + '</i>' +
          '<span class="affiche-argument">' + riche(s.argument || '') + '</span>' +
          (faite ? '<span class="affiche-rideau">Dernier rideau : ' + riche(faite.fin) + '</span>' : '') + '</a>';
      }).join('') + '</div>' : '<p class="attente">Les comédiens répètent…</p>') +
      '</section>';
  }

  function vueScene(id) {
    const s = scene(id);
    if (!s) return '<section class="page"><p class="attente">Scène introuvable.</p></section>';
    return '<section class="page page-scene">' +
      '<p class="retour"><a href="#/theatre">← Le Théâtre</a></p>' +
      Pages.titrePage('Vous êtes ' + s.role, s.titre, (s.lieu || '') + (s.annee ? ', ' + s.annee : '')) +
      '<div class="jauges" id="jauges"></div>' +
      '<div class="scene" id="scene"></div></section>';
  }

  function admis(choix) {
    if (!choix.si) return true;
    return Object.keys(choix.si).every((j) => (partie.jauges[j] || 0) >= choix.si[j]);
  }

  function montrer() {
    const s = partie.scene, n = s.noeuds[partie.noeud];
    const zone = document.getElementById('scene'), jauges = document.getElementById('jauges');
    if (!zone || !n) return;
    jauges.innerHTML = Object.keys(JAUGES).map((j) =>
      '<span class="jauge"><i>' + JAUGES[j] + '</i><b>' + '◆'.repeat(Math.max(0, partie.jauges[j])) + '<u>' + '◇'.repeat(Math.max(0, 5 - partie.jauges[j])) + '</u></b></span>').join('');

    if (n.fin) {
      Etat.get().scenes[s.id] = { fin: n.fin, palme: n.palme || '' };
      Etat.garder();
      zone.innerHTML = '<div class="rideau palme-' + h(n.palme || 'argent') + '"><p class="surtitre">Rideau</p><h2>' + riche(n.fin) + '</h2>' + paras(n.t) +
        '<p class="actions"><button type="button" class="bouton" data-rejouer>Rejouer la scène</button> <a class="bouton discret" href="#/theatre">Autres rôles</a></p>' +
        (s.oeuvre && Donnees.d.parId[s.oeuvre] ? '<p class="centre"><a class="lien" href="#/aventure/' + h(s.oeuvre) + '">Dans la même veine : ' + riche(Donnees.d.parId[s.oeuvre].titre) + '</a></p>' : '') +
        '</div>';
      zone.querySelector('[data-rejouer]').addEventListener('click', () => commencer(s.id));
    } else {
      zone.innerHTML = '<div class="replique">' + paras(n.t) + '</div><div class="choix">' +
        n.c.map((c, i) => (admis(c)
          ? '<button type="button" class="choix-bouton" data-choix="' + i + '">' + riche(c.t) + '</button>'
          : '<button type="button" class="choix-bouton ferme" disabled>' + riche(c.t) + ' <small>(il y faudrait plus de ' +
            Object.keys(c.si).map((j) => JAUGES[j].toLowerCase()).join(', ') + ')</small></button>')).join('') + '</div>';
      zone.querySelectorAll('[data-choix]').forEach((b) => b.addEventListener('click', () => {
        const c = n.c[Number(b.dataset.choix)];
        Object.keys(c.e || {}).forEach((j) => { partie.jauges[j] = Math.max(0, Math.min(5, (partie.jauges[j] || 0) + c.e[j])); });
        partie.noeud = c.v;
        montrer();
        document.getElementById('scene').scrollIntoView({ block: 'start', behavior: 'smooth' });
      }));
    }
  }

  function commencer(id) {
    const s = scene(id);
    if (!s) return;
    partie = { scene: s, noeud: s.depart, jauges: { panache: 1, ruse: 1, coeur: 1 } };
    montrer();
  }

  return { liste, vueScene, commencer };
})();
