/*
 * Pages choisies : chaque paragraphe d'un extrait doit se lire tel quel dans le
 * texte de Wikisource (build/.textes/<id>.txt, rempli par python build/textes.py).
 * « […] » marque une coupe : chaque morceau est cherché à part, dans l'ordre.
 *
 *   node build/extraits.mjs                     vérifie data/extraits.json
 *   node build/extraits.mjs lot.json ...        vérifie d'autres fichiers
 *   node build/extraits.mjs --fusionner a.json b.json   les verse dans data/extraits.json
 *
 * Format : { "extraits": { "<id de dossier>": [ { titre, situation, texte: [paragraphes], devoile? } ] } }
 * (un lot peut aussi être directement { "<id>": [...] }).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

export const plat = (t) => String(t).normalize('NFC').replace(/[\ufeff\u200b]/g, '').replace(/[\s\u00a0\u202f\u2009]+/g, ' ')
  .replace(/[‘’ʼ']/g, '’').replace(/\.\.\./g, '…').replace(/ ([;:!?»…])/g, '$1').replace(/« /g, '«').trim();

/* Coquilles de numérisation corrigées dans les extraits : la vérification les corrige
   aussi dans le texte de référence, et rien d'autre ne peut s'écarter de Wikisource. */
const ERRATA = {
  'edith-au-cou-de-cygne': [['Asène Lupin', 'Arsène Lupin']],
  'victor-brigade-mondaine': [['Vous ayez la preuve', 'Vous avez la preuve']],
  'cagliostro-se-venge': [['qu’il n’eut fallu', 'qu’il n’eût fallu']],
};

const sources = new Map();
function source(id) {
  if (!sources.has(id)) {
    const f = path.join(RACINE, 'build/.textes/' + id + '.txt');
    let brut = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter((l) => !l.startsWith('#')).join(' ') : null;
    for (const [faux, juste] of ERRATA[id] || []) if (brut) brut = brut.split(faux).join(juste);
    sources.set(id, brut === null ? null : plat(brut));
  }
  return sources.get(id);
}

/* Appelle verifier(condition, message) pour chaque contrôle ; rend le nombre de dossiers sans texte de référence. */
export function verifierExtraits(extraits, ids, verifier) {
  let sansTexte = 0;
  for (const [id, liste] of Object.entries(extraits)) {
    verifier(ids.has(id), 'extraits pour une œuvre inconnue : ' + id);
    verifier(Array.isArray(liste), id + ' : la valeur doit être une liste');
    const s = source(id);
    if (!s) sansTexte += 1;
    for (const x of Array.isArray(liste) ? liste : []) {
      const nom = id + ' « ' + x.titre + ' »';
      verifier(x.titre && x.situation && Array.isArray(x.texte) && x.texte.length, nom + ' : champ manquant');
      const tout = (x.texte || []).join(' ');
      verifier(tout.length >= 250 && tout.length <= 3200, nom + ' : longueur ' + tout.length + ' (250 à 3200)');
      verifier(!/[*<>\ufeff\u200b]|\\u[0-9a-f]{4}/i.test(tout + x.titre + x.situation), nom + ' : caractère interdit (* < > ou \\u)');
      if (!s) continue;
      let depuis = 0;
      for (const p of x.texte || []) {
        for (const morceau of String(p).split(/\s*\[…\]\s*/).filter(Boolean)) {
          const i = s.indexOf(plat(morceau), depuis);
          verifier(i >= 0, nom + ' : absent du texte ou hors d’ordre — « ' + morceau.slice(0, 80) + '… »');
          if (i >= 0) depuis = i;
        }
      }
    }
  }
  return sansTexte;
}

function ouvrir(f) {
  const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  return d.extraits && !Array.isArray(d.extraits) ? d.extraits : d;
}

function idsConnus() {
  const lire = (f) => JSON.parse(fs.readFileSync(path.join(RACINE, f), 'utf8'));
  return new Set([].concat(lire('data/oeuvres-1.json'), lire('data/oeuvres-2.json'), lire('data/oeuvres-3.json')).map((o) => o.id));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const fusion = args[0] === '--fusionner';
  const fichiers = fusion ? args.slice(1) : (args.length ? args : [path.join(RACINE, 'data/extraits.json')]);
  const ids = idsConnus();
  const tout = {};
  for (const f of fichiers) Object.assign(tout, ouvrir(f));
  const echecs = [];
  let n = 0;
  const sansTexte = verifierExtraits(tout, ids, (c, m) => { n += 1; if (!c) echecs.push(m); });
  const nb = Object.values(tout).reduce((a, l) => a + (Array.isArray(l) ? l.length : 0), 0);
  console.log(nb + ' extraits dans ' + Object.keys(tout).length + ' dossiers, ' + (n - echecs.length) + '/' + n + ' contrôles réussis' +
    (sansTexte ? ', ' + sansTexte + ' dossier(s) sans texte de référence' : ''));
  for (const e of echecs) console.log('  ✗ ' + e);
  if (fusion) {
    if (echecs.length) { console.log('Fusion refusée.'); process.exit(1); }
    const cible = path.join(RACINE, 'data/extraits.json');
    const existant = fs.existsSync(cible) ? ouvrir(cible) : {};
    const ordre = [...idsConnus()];
    const fusionne = { ...existant, ...tout };
    const trie = Object.fromEntries(ordre.filter((id) => fusionne[id]).map((id) => [id, fusionne[id]]));
    fs.writeFileSync(cible, JSON.stringify({ extraits: trie }, null, 1) + '\n', 'utf8');
    console.log('→ data/extraits.json : ' + Object.keys(trie).length + ' dossiers');
  }
  process.exit(echecs.length ? 1 : 0);
}
