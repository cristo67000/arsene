# Arsène — le labyrinthe de la Belle Époque

Application web hors ligne (PWA, sans compte, sans mesure d'audience) autour
d'Arsène Lupin et de son temps.

- **Le Labyrinthe** — 37 salles reliées par des couloirs : chaque salle est une
  aventure fermée par une serrure (question, mot à trouver, mécanisme à
  actionner). On ne voit du plan que ce qu'on a ouvert. Cinq ailes, six
  cabinets dérobés, un cœur qui demande quinze clés. Un passe-partout ouvre
  sans résoudre, mais ne donne pas la clé.
- **Les Aventures** — un dossier par roman, nouvelle et pièce de Maurice
  Leblanc : accroche, résumé complet (replié, il dévoile la fin), ressort de
  l'énigme, personnages, lieux, identités de Lupin.
- **Les Arcanes** — géométrie sacrée et ésotérisme, sur trois plans tenus
  séparés : ce que dit le texte, ce qu'atteste l'histoire, les lectures
  tardives (exposées, non garanties).
- **La Belle Époque** — dossiers, chronologie 1889-1914, galerie d'images du
  domaine public.
- **Le Théâtre** — quatre scènes à jouer (Lupin, Ganimard, Beautrelet, la
  comtesse de Cagliostro), à plusieurs rideaux ; trois jauges : panache, ruse,
  cœur.
- **Le Salon de musique** — Satie, Debussy, Ravel, Fauré, et sept disques
  d'avant 1925.

## Lancer

    node -e "import('./build/serveur_local.mjs').then(m => m.demarrerServeur(8310))"

puis <http://127.0.0.1:8310/> (ajouter `?sans-sw` pour travailler sans service
worker). Aucune compilation : HTML, CSS et JavaScript tels quels.

## Organisation

    index.html            la page
    css/arsene.css        la charte (nuit aubergine, or, ivoire ; ornements SVG)
    js/                   outils, ornements, etat (localStorage), donnees,
                          musique, enigmes, labyrinthe, pages, theatre, app
    data/oeuvres-1..3.json   les aventures (1905-1913, 1915-1924, 1927-2012)
    data/esoterisme.json     les Arcanes
    data/belle-epoque.json   chronologie et dossiers
    data/labyrinthe.json     salles, serrures, couloirs
    data/scenes.json         le théâtre
    data/extraits.json       les pages choisies (extraits recopiés de Wikisource)
    data/musique.json, images.json, illustrations.json
    audio/, img/          musique et images
    build/                outils (voir ci-dessous)
    sw.js                 service worker (coquille versionnée ; images et
                          musique dans des caches à part, remplis en fond)

## Outils

    node build/essais.mjs          épreuves statiques (renvois, salles hors
                                   d'atteinte, couloirs qui traversent une
                                   salle, scènes en impasse, liste du sw)
    python build/musique.py        refait audio/ et data/musique.json d'après
                                   build/musique.txt
    python build/images.py         refait img/ et data/images.json d'après
                                   build/images.txt (domaine public ou CC0)
    python build/generer-icones.py
    python build/textes.py         télécharge le texte intégral des aventures
                                   (Wikisource) dans build/.textes/, non versionné
    node build/extraits.mjs [lot]  recoupe chaque extrait mot pour mot avec ces
                                   textes ; --fusionner lot.json … les verse dans
                                   data/extraits.json (essais.mjs le recoupe aussi)

Toute retouche publiée : changer ensemble `VERSION` dans `sw.js` et
`application-version` dans `index.html`.

## Formats

**Une salle** (`data/labyrinthe.json`) : `id`, `x`, `y` (cases du plan),
`aile`, `oeuvre`, `nom`, `decor`, `trophee`, et soit `enigme`, soit `cabinet`.
Une énigme : `type` (`qcm` avec `choix` et `bon` ; `code` avec `reponses` ;
`sequence` avec `touches`, `bon`, `style` pierre ou horloge), `intro`,
`question`, `indices`, `apres`, et au besoin une `figure` (`document`,
`carte7`, `ourse`). Un couloir se trace à l'horizontale puis à la verticale :
l'ordre des deux salles compte, et `essais.mjs` refuse un couloir qui en
traverse une troisième.

**Un extrait** (`data/extraits.json`, rangé par id de dossier) : `titre`,
`situation` (chapitre et contexte, sans dévoiler la suite), `texte` (liste de
paragraphes consécutifs, tels quels ; « […] » marque une coupe), et
`devoile: true` pour le rare passage qui dévoile le dénouement (replié, signalé).

**Une scène** (`data/scenes.json`) : `depart`, puis des `noeuds` ; chacun a un
texte `t` et des choix `c` (`t` libellé, `v` nœud suivant, `e` effet sur les
jauges, `si` seuil exigé), ou bien `fin` (titre du rideau) et `palme`.

## Sources et droits

L'œuvre de Maurice Leblanc (1864-1941) est dans le domaine public. Les
résumés, dossiers, énigmes et scènes ont été rédigés pour cette application ;
les sources consultées figurent au bas de chaque fiche. Les musiques et les
images portent leur crédit et leur licence dans « À propos ».
