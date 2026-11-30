/*
 * Épreuves statiques : node build/essais.mjs
 *
 * Elles relisent toutes les données et refusent ce qui casserait la visite :
 * un renvoi vers une fiche absente, une salle hors d'atteinte, une énigme sans
 * bonne réponse, une scène de théâtre en impasse, un fichier manquant, une
 * liste du service worker qui ne correspond pas à ce que la page charge.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifierExtraits } from './extraits.mjs';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lire = (f) => JSON.parse(fs.readFileSync(path.join(RACINE, f), 'utf8'));
const existe = (f) => fs.existsSync(path.join(RACINE, f));

let reussies = 0;
const echecs = [];
function verifier(condition, message) {
  if (condition) reussies += 1; else echecs.push(message);
}

/* ——— Œuvres ——— */
const oeuvres = [].concat(lire('data/oeuvres-1.json'), lire('data/oeuvres-2.json'), lire('data/oeuvres-3.json'));
const parId = new Map(oeuvres.map((o) => [o.id, o]));
verifier(parId.size === oeuvres.length, 'identifiants d’œuvres en double');
for (const o of oeuvres) {
  verifier(o.titre && Number.isInteger(o.annee), o.id + ' : titre ou année');
  verifier(['roman', 'recueil', 'nouvelle', 'theatre'].includes(o.genre), o.id + ' : genre ' + o.genre);
  verifier(Array.isArray(o.resume) && o.resume.join(' ').length > 300, o.id + ' : résumé trop court');
  verifier(!!o.accroche, o.id + ' : pas d’accroche');
  verifier(!o.recueil || parId.has(o.recueil), o.id + ' : recueil inconnu ' + o.recueil);
  verifier(!/\\u[0-9a-f]{4}/i.test(JSON.stringify(o.resume)), o.id + ' : séquence \\u dans le texte');
}

/* ——— Pages choisies : recoupées mot pour mot avec Wikisource (build/extraits.mjs) ——— */
const sansTexte = verifierExtraits(lire('data/extraits.json').extraits, new Set(parId.keys()), verifier);
if (sansTexte) console.log('(' + sansTexte + ' dossiers d’extraits non recoupés : lancer python build/textes.py)');

/* ——— Arcanes et Belle Époque ——— */
const arcanes = lire('data/esoterisme.json').articles;
for (const a of arcanes) {
  verifier(['texte', 'histoire', 'lecture'].includes(a.statut), 'arcane ' + a.id + ' : statut');
  for (const o of a.oeuvres || []) verifier(parId.has(o), 'arcane ' + a.id + ' → œuvre inconnue ' + o);
}
const epoque = lire('data/belle-epoque.json');
for (const a of epoque.articles) {
  for (const o of a.oeuvres || []) verifier(parId.has(o), 'article ' + a.id + ' → œuvre inconnue ' + o);
}
let annee = 0;
for (const c of epoque.chronologie) { verifier(c.annee >= annee, 'chronologie hors d’ordre : ' + c.annee); annee = c.annee; }

/* ——— Musique, images ——— */
const musique = lire('data/musique.json');
for (const p of musique) verifier(existe(p.fichier), 'piste absente : ' + p.fichier);
const images = lire('data/images.json');
const imageParId = new Map(images.map((i) => [i.id, i]));
for (const i of images) {
  verifier(existe(i.fichier), 'image absente : ' + i.fichier);
  verifier(/domaine public|public domain|^PD|CC0|CC-PD/i.test(i.licence || ''), 'image ' + i.id + ' : licence « ' + i.licence + ' »');
}
const illustrations = lire('data/illustrations.json');
const cibles = new Set([...parId.keys(), ...arcanes.map((a) => a.id), ...epoque.articles.map((a) => a.id), 'seuil']);

/* ——— Labyrinthe ——— */
const laby = lire('data/labyrinthe.json');
const salles = new Map(laby.salles.map((s) => [s.id, s]));
verifier(salles.size === laby.salles.length, 'salles en double');
verifier(salles.has(laby.depart), 'salle de départ inconnue');
const ailes = new Set(laby.ailes.map((a) => a.id));
const places = new Set();
for (const s of laby.salles) {
  verifier(ailes.has(s.aile), s.id + ' : aile inconnue');
  verifier(!places.has(s.x + ',' + s.y), s.id + ' : deux salles au même endroit');
  places.add(s.x + ',' + s.y);
  verifier(!s.oeuvre || parId.has(s.oeuvre), s.id + ' : œuvre inconnue ' + s.oeuvre);
  verifier(!!s.enigme || !!s.cabinet, s.id + ' : ni serrure ni cabinet');
  const e = s.enigme;
  if (!e) continue;
  verifier(!!e.question && !!e.apres, s.id + ' : question ou suite manquante');
  verifier((e.indices || []).length >= 1, s.id + ' : pas d’indice');
  if (e.type === 'qcm') verifier(e.bon >= 0 && e.bon < e.choix.length, s.id + ' : bonne réponse hors liste');
  else if (e.type === 'sequence') verifier(e.bon.every((r) => r >= 0 && r < e.touches.length), s.id + ' : touche hors clavier');
  else if (e.type === 'code') verifier((e.reponses || []).length > 0, s.id + ' : pas de réponse admise');
  else verifier(false, s.id + ' : mécanisme inconnu ' + e.type);
  if (e.figure && e.figure.sorte === 'carte7') {
    const lettres = e.figure.grille.join('');
    const mot = e.figure.trous.map((t) => lettres[t]).join('').toLowerCase();
    verifier(e.reponses.includes(mot), s.id + ' : la carte percée épelle « ' + mot + ' »');
  }
}
for (const [a, b] of laby.couloirs) verifier(salles.has(a) && salles.has(b), 'couloir vers une salle inconnue : ' + a + ' — ' + b);
/* toutes les salles doivent pouvoir être atteintes depuis le départ */
const vues = new Set([laby.depart]);
for (let change = true; change;) {
  change = false;
  for (const [a, b] of laby.couloirs) {
    if (vues.has(a) !== vues.has(b)) { vues.add(a); vues.add(b); change = true; }
  }
}
for (const id of salles.keys()) verifier(vues.has(id), 'salle hors d’atteinte : ' + id);
/* un couloir ne doit traverser aucune salle (même tracé que js/labyrinthe.js : horizontal, puis vertical) */
for (const [a, b] of laby.couloirs) {
  const p = salles.get(a), q = salles.get(b);
  if (!p || !q) continue;
  const points = [];
  for (let x = p.x; x !== q.x; x += Math.sign(q.x - p.x)) points.push(x + ',' + p.y);
  for (let y = p.y; y !== q.y; y += Math.sign(q.y - p.y)) points.push(q.x + ',' + y);
  for (const point of points.slice(1)) verifier(!places.has(point), 'le couloir ' + a + ' — ' + b + ' traverse une salle en ' + point);
}
const cles = laby.salles.filter((s) => s.enigme).length;
for (const s of laby.salles) if (s.condition) verifier(s.condition.cles < cles, s.id + ' : condition impossible');
for (const cible of Object.keys(illustrations)) {
  verifier(cibles.has(cible) || (cible.startsWith('salle:') && salles.has(cible.slice(6))), 'illustration pour une fiche inconnue : ' + cible);
  verifier(imageParId.has(illustrations[cible]), 'illustration inconnue : ' + illustrations[cible]);
}

/* ——— Théâtre : chaque scène se joue jusqu'à un rideau, par tous les chemins ——— */
const scenes = lire('data/scenes.json').scenes;
for (const s of scenes) {
  verifier(!!s.noeuds[s.depart], s.id + ' : départ inconnu');
  verifier(!s.oeuvre || parId.has(s.oeuvre), s.id + ' : œuvre inconnue');
  const atteints = new Set();
  const fins = new Set();
  const borne = (v) => Math.max(0, Math.min(5, v));
  const file = [{ n: s.depart, j: { panache: 1, ruse: 1, coeur: 1 } }];
  const etats = new Set();
  while (file.length) {
    const { n, j } = file.pop();
    const cle = n + '|' + j.panache + j.ruse + j.coeur;
    if (etats.has(cle)) continue;
    etats.add(cle);
    atteints.add(n);
    const noeud = s.noeuds[n];
    if (!noeud) { verifier(false, s.id + ' : nœud absent ' + n); continue; }
    if (noeud.fin) { fins.add(n); continue; }
    const ouverts = (noeud.c || []).filter((c) => !c.si || Object.keys(c.si).every((k) => j[k] >= c.si[k]));
    verifier(ouverts.length > 0, s.id + ' : impasse en ' + n + ' (' + JSON.stringify(j) + ')');
    for (const c of ouverts) {
      const suite = { ...j };
      for (const k of Object.keys(c.e || {})) suite[k] = borne(suite[k] + c.e[k]);
      file.push({ n: c.v, j: suite });
    }
  }
  for (const n of Object.keys(s.noeuds)) verifier(atteints.has(n), s.id + ' : nœud jamais atteint ' + n);
  verifier(fins.size >= 3, s.id + ' : moins de trois rideaux');
}

/* ——— Coquille ——— */
const sw = fs.readFileSync(path.join(RACINE, 'sw.js'), 'utf8');
const html = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
const version = /const VERSION = '([^']+)'/.exec(sw)[1];
verifier(html.includes('name="application-version" content="' + version + '"'), 'version de index.html ≠ sw.js (' + version + ')');
const liste = [...sw.matchAll(/^\s+'([^']+)',$/gm)].map((m) => m[1]).filter((f) => f !== './');
for (const f of liste) verifier(existe(f), 'sw.js cite un fichier absent : ' + f);
for (const m of html.matchAll(/(?:src|href)="((?:js|css|icons)\/[^"]+)"/g)) verifier(liste.includes(m[1]), 'sw.js oublie ' + m[1]);
for (const f of fs.readdirSync(path.join(RACINE, 'data'))) verifier(liste.includes('data/' + f), 'sw.js oublie data/' + f);

const mots = oeuvres.reduce((n, o) => n + o.resume.join(' ').split(/\s+/).length, 0);
console.log(oeuvres.length + ' œuvres (' + mots + ' mots), ' + arcanes.length + ' arcanes, ' + epoque.articles.length + ' articles, ' +
  epoque.chronologie.length + ' dates, ' + laby.salles.length + ' salles (' + cles + ' serrures), ' + scenes.length + ' scènes, ' +
  musique.length + ' pistes, ' + images.length + ' images');
if (echecs.length) {
  console.log('\n' + echecs.length + ' ÉCHEC(S) :\n- ' + echecs.join('\n- '));
  process.exit(1);
}
console.log(reussies + ' épreuves réussies.');
