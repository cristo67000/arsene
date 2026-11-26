"""
Cherche des fichiers sur Wikimedia Commons, avec leur licence.

    python build/commons.py cat "Tour Magdala"          les fichiers d'une catégorie
    python build/commons.py cherche "Coustaussa château"  une recherche plein texte
    python build/commons.py souscat "Rennes-le-Château"   les sous-catégories

Une ligne par fichier : licence | largeur x hauteur ou durée | titre.
"""
import json
import sys
import time
import urllib.parse
import urllib.request

API = 'https://commons.wikimedia.org/w/api.php'
AGENT = {'User-Agent': 'decors/1.0 (script de construction ; usage ponctuel)'}
sys.stdout.reconfigure(encoding='utf-8')


def appel(params):
    params = dict(params, format='json', formatversion='2')
    url = API + '?' + urllib.parse.urlencode(params)
    for essai in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=30) as r:
                return json.load(r)
        except Exception as e:  # 429 : on attend, on recommence
            time.sleep(3 + essai * 4)
    raise SystemExit('Commons ne répond pas : ' + url)


def decrire(titres):
    for i in range(0, len(titres), 40):
        d = appel({'action': 'query', 'titles': '|'.join(titres[i:i + 40]), 'prop': 'imageinfo',
                   'iiprop': 'size|extmetadata|mime', 'iiextmetadatafilter': 'LicenseShortName|Artist|DateTimeOriginal'})
        for p in d['query']['pages']:
            ii = (p.get('imageinfo') or [{}])[0]
            em = ii.get('extmetadata', {})
            lic = em.get('LicenseShortName', {}).get('value', '?')
            taille = f"{ii.get('width')}x{ii.get('height')}" if ii.get('width') else ''
            if ii.get('duration'):
                taille = f"{int(ii['duration'])} s, {ii.get('size', 0) // 1024} Ko"
            print(f"{lic:16.16} | {taille:14} | {p['title'][5:]}")


mode, quoi = sys.argv[1], sys.argv[2]
limite = sys.argv[3] if len(sys.argv) > 3 else '60'
if mode == 'souscat':
    d = appel({'action': 'query', 'list': 'categorymembers', 'cmtitle': 'Category:' + quoi, 'cmtype': 'subcat', 'cmlimit': '100'})
    print('\n'.join(m['title'][9:] for m in d['query']['categorymembers']))
elif mode == 'cat':
    d = appel({'action': 'query', 'list': 'categorymembers', 'cmtitle': 'Category:' + quoi, 'cmtype': 'file', 'cmlimit': limite})
    decrire([m['title'] for m in d['query']['categorymembers']])
else:
    d = appel({'action': 'query', 'list': 'search', 'srsearch': quoi, 'srnamespace': '6', 'srlimit': limite})
    decrire([m['title'] for m in d['query']['search']])
