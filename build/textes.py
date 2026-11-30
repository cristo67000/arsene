"""
Télécharge le texte intégral des aventures depuis Wikisource, pour choisir et
vérifier les extraits mot pour mot.

    python build/textes.py            tout ce qui manque
    python build/textes.py 813 ...    seulement ces dossiers (refaits)
    python build/textes.py --tout     tout refaire (le HTML reste en cache dans .textes/html)

Écrit build/.textes/<id>.txt : en tête, la liste des pages lues ; puis le texte,
un paragraphe par ligne, les intertitres précédés de « ## ». Le dossier n'est pas
versionné : il se reconstruit à la demande.
"""
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
SORTIE = RACINE / 'build' / '.textes'
API = 'https://fr.wikisource.org/w/api.php'
AGENT = {'User-Agent': 'arsene-build/1.0 (script de construction ; usage ponctuel)'}
sys.stdout.reconfigure(encoding='utf-8')

GC = 'Arsène Lupin gentleman-cambrioleur/'
HS = 'Arsène Lupin contre Herlock Sholmès (1914)/'
CF = 'Les confidences d’Arsène Lupin/'
AB = 'L’Agence Barnett et Cie/Chapitre '

# Page(s) de départ de chaque dossier. Une page qui renvoie à « Texte entier »
# ou à des sous-pages est suivie ; sinon son propre texte est pris.
PAGES = {
    'arrestation': [GC + 'L’arrestation d’Arsène Lupin'],
    'en-prison': [GC + 'Arsène Lupin en prison'],
    'evasion': [GC + 'L’évasion d’Arsène Lupin'],
    'mysterieux-voyageur': [GC + 'Le mystérieux voyageur'],
    'collier-de-la-reine': [GC + 'Le collier de la Reine'],
    'sept-de-coeur': [GC + 'Le sept de cœur'],
    'coffre-fort-imbert': [GC + 'Le coffre-fort de Madame Imbert'],
    'perle-noire': [GC + 'La perle noire'],
    'herlock-sholmes-arrive-trop-tard': [GC + 'Herlock Sholmès arrive trop tard'],
    'dame-blonde': [HS + 'I/' + str(i) for i in range(1, 7)],
    'lampe-juive': [HS + 'II/1', HS + 'II/2'],
    'arsene-lupin-piece': ['Arsène Lupin (pièce de théâtre)'],
    'aiguille-creuse': ['L’Aiguille creuse'],
    'huit-cent-treize': ['813 (1910, Lafitte)'],
    'aventure-arsene-lupin': ['Une aventure d’Arsène Lupin'],
    'bouchon-de-cristal': ['Le Bouchon de cristal'],
    **{k: [CF + str(i)] for i, k in enumerate(['jeux-du-soleil', 'anneau-nuptial', 'signe-de-l-ombre', 'piege-infernal',
        'echarpe-de-soie-rouge', 'mort-qui-rode', 'edith-au-cou-de-cygne', 'fetu-de-paille', 'mariage-arsene-lupin'], 1)},
    'eclat-d-obus': ['L’Éclat d’obus/1923'],
    'triangle-d-or': ['Le Triangle d’or'],
    'ile-aux-trente-cercueils': ['L’Île aux trente cercueils'],
    'retour-arsene-lupin': ['Le Retour d’Arsène Lupin'],
    'dents-du-tigre': ['Les Dents du tigre'],
    'au-sommet-de-la-tour': ['Au sommet de la tour'],
    'carafe-d-eau': ['La Carafe d’eau'],
    'therese-et-germaine': ['Thérèse et Germaine'],
    'film-revelateur': ['Le Film révélateur'],
    'cas-de-jean-louis': ['Le Cas de Jean-Louis'],
    'dame-a-la-hache': ['La Dame à la hache'],
    'pas-sur-la-neige': ['Des pas sur la neige'],
    'au-dieu-mercure': ['« Au dieu Mercure »'],
    'comtesse-de-cagliostro': ['La Comtesse de Cagliostro'],
    'demoiselle-aux-yeux-verts': ['La Demoiselle aux yeux verts'],
    'homme-a-la-peau-de-bique': ['L’Homme à la peau de bique'],
    **{k: [AB + r] for k, r in zip(['gouttes-qui-tombent', 'lettre-d-amour-du-roi-george', 'partie-de-baccara',
        'homme-aux-dents-d-or', 'douze-africaines-de-bechoux', 'hasard-fait-des-miracles',
        'gants-blancs-guetres-blanches', 'bechoux-arrete-jim-barnett'], ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'])},
    'demeure-mysterieuse': ['La Demeure mystérieuse'],
    'cabochon-d-emeraude': ['Le Cabochon d’émeraude'],
    'barre-y-va': ['La Barre-y-va'],
    'femme-aux-deux-sourires': ['La Femme aux deux sourires'],
    'victor-brigade-mondaine': ['Victor, de la Brigade mondaine'],
    'cagliostro-se-venge': ['La Cagliostro se venge'],
    'milliards-arsene-lupin': ['Les Milliards d’Arsène Lupin'],
    'pieces-courtes': ['Le Pardessus d’Arsène Lupin'],
}


CACHE = SORTIE / 'html'


def appel(page):
    garde = CACHE / (re.sub(r'[\/:*?"<>|]', '_', page) + '.json')
    if garde.exists():
        d = json.loads(garde.read_text(encoding='utf-8'))
        return d['title'], d['text']
    titre, corps = telecharger(page)
    CACHE.mkdir(parents=True, exist_ok=True)
    garde.write_text(json.dumps({'title': titre, 'text': corps}, ensure_ascii=False), encoding='utf-8')
    return titre, corps


def telecharger(page):
    params = {'action': 'parse', 'page': page, 'prop': 'text', 'format': 'json', 'formatversion': '2', 'redirects': '1'}
    url = API + '?' + urllib.parse.urlencode(params)
    for essai in range(8):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=60) as r:
                brut = r.read().decode('utf-8')
            if not brut.startswith('{'):           # « too many requests », servi en 200
                raise ValueError('freiné')
            d = json.loads(brut)
            if 'error' in d:
                raise SystemExit('Wikisource : ' + page + ' — ' + d['error'].get('info', ''))
            time.sleep(2.5)
            return d['parse']['title'], d['parse']['text']
        except SystemExit:
            raise
        except Exception:
            print('  (freiné, pause)', flush=True)
            time.sleep(30 + essai * 30)
    raise SystemExit('Wikisource ne répond pas : ' + page)


SAUTER = re.compile(r'\b(ws-noexport|pagenum|reference|mw-editsection|ws-header|headertemplate|mw-references-wrap|ws-summary|noprint|navigation-not-searchable)\b')
BLOCS = {'p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'li', 'br', 'tr', 'dd', 'dt', 'blockquote', 'center'}
TITRES = {'h1', 'h2', 'h3', 'h4', 'h5'}


class Texte(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.pile = []          # (balise, sauter)
        self.lignes = ['']
        self.titre = False

    def saute(self):
        return any(s for _, s in self.pile)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ('br', 'img', 'hr', 'wbr', 'meta', 'link', 'input'):
            if tag == 'br' and not self.saute():
                self.lignes.append('')
            return
        cache = bool(SAUTER.search(a.get('class', '') or '')) or tag in ('style', 'script') or \
            'display:none' in (a.get('style', '') or '').replace(' ', '')
        self.pile.append((tag, cache))
        if tag in BLOCS and not self.saute():
            self.lignes.append('## ' if tag in TITRES else '')

    def handle_endtag(self, tag):
        for i in range(len(self.pile) - 1, -1, -1):
            if self.pile[i][0] == tag:
                del self.pile[i:]
                break
        if tag in BLOCS and not self.saute():
            self.lignes.append('')

    def handle_data(self, data):
        if not self.saute():
            self.lignes[-1] += data

    def resultat(self):
        propres = []
        for l in self.lignes:
            l = re.sub(r'[ \t\u00a0\u202f\n]+', lambda m: '\u202f' if m.group(0) == '\u202f' else ' ', l.replace('\ufeff', '').replace('\u200b', '')).strip()
            if l and l not in ('##', '↑') and not re.search(r'\(p\. ?\d+\)$', l):   # légende d'illustration
                propres.append(l)
        return propres


def sous_pages(titre, corps):
    vus, liste = set(), []
    for lien in re.findall(r'href="/wiki/([^"#?]+)"', corps):
        t = urllib.parse.unquote(html.unescape(lien)).replace('_', ' ')
        if t.startswith(titre + '/') and t not in vus:
            vus.add(t)
            liste.append(t)
    return liste


def lire(page, pages_lues, profondeur=0):
    titre, corps = appel(page)
    sp = sous_pages(titre, corps)
    entier = [s for s in sp if s.endswith('/Texte entier')]
    if entier and profondeur < 2:
        return lire(entier[0], pages_lues, profondeur + 1)
    lignes = Texte()
    lignes.feed(corps)
    propre = lignes.resultat()
    longueur = sum(len(l) for l in propre)
    if sp and longueur < 40000 and profondeur < 2:
        tout = []
        for s in sp:
            if re.search(r'/(Préface|Dédicace|Table)$', s):
                continue
            tout += ['## [' + s + ']'] + lire(s, pages_lues, profondeur + 1)
        return tout
    pages_lues.append(titre)
    return propre


def main():
    args = sys.argv[1:]
    tout = '--tout' in args
    demandes = [a for a in args if not a.startswith('--')]
    SORTIE.mkdir(parents=True, exist_ok=True)
    ids = demandes or list(PAGES)
    # ce qui manque d'abord, puis ce qu'on refait
    ids.sort(key=lambda i: (SORTIE / (i + '.txt')).exists())
    for ident in ids:
        cible = SORTIE / (ident + '.txt')
        if not demandes and not tout and cible.exists():
            continue
        pages_lues, lignes = [], []
        for d in PAGES[ident]:
            lignes += lire(d, pages_lues)
        entete = ['# ' + ident] + ['# source : https://fr.wikisource.org/wiki/' + urllib.parse.quote(p.replace(' ', '_')) for p in pages_lues]
        cible.write_text(chr(10).join(entete + [''] + lignes) + chr(10), encoding='utf-8')
        print(f'{ident:36} {len(pages_lues):3} pages {sum(len(l) for l in lignes):8} car.', flush=True)


if __name__ == '__main__':
    main()
