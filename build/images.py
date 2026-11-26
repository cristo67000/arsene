"""
Réunit les images d'époque de l'application.

    python build/images.py            télécharge ce qui manque, convertit, écrit data/images.json
    python build/images.py --verifier ne télécharge rien : dit ce qui manque
    python build/images.py --fiches   montre licence, auteur et date selon Commons, sans télécharger

Lit build/images.txt. Un bloc par image :

    = identifiant
    commons: titre du fichier sur Wikimedia Commons (sans « File: »)
    legende: légende en français, précise et datée
    auteur: nom de l'auteur (ou « Anonyme »)
    mort: année de mort de l'auteur, « avant-1900 » si on ne sait que cela,
          ou « anonyme » (image anonyme d'avant 1915)
    annee: année de l'œuvre
    sujets: mots-clés séparés par des virgules
    recadrer: g h d b  (facultatif, fractions de l'image : gauche haut droite bas)

Deux verrous, l'un et l'autre obligatoires :
  - la licence rendue par l'API de Commons doit être le domaine public ou CC0 ;
  - l'auteur doit être mort avant 1956 (ou l'image anonyme et antérieure à 1915).

Bridage : upload.wikimedia.org répond 429 pendant plus de dix minutes après
des téléchargements en rafale. Donc une vignette (et non l'original) à la
fois, une pause entre deux, et chaque fichier reçu est gardé dans
build/.sources-images/ pour ne jamais être redemandé. Sur un 429, le script
attend plusieurs minutes, puis s'arrête plutôt que d'insister.
"""
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
SOURCE = os.path.join(ICI, 'images.txt')
ORIGINAUX = os.path.join(ICI, '.sources-images')
FICHES = os.path.join(ORIGINAUX, 'fiches.json')
DOSSIER_IMG = os.path.join(RACINE, 'img')
SORTIE = os.path.join(RACINE, 'data', 'images.json')

AGENT = {'User-Agent': 'arsene-appli/1.0 (script de construction ; usage ponctuel)'}
API = 'https://commons.wikimedia.org/w/api.php'
LARGEUR_VIGNETTE = 1200
GRAND_COTE = 1100
QUALITE = 76
PAUSE = 5
ATTENTE_429 = 420
SUJETS = {'lupin', 'leblanc', 'etretat', 'normandie', 'paris', 'expo-1900', 'art-nouveau', 'affiche', 'mondanites',
          'techniques', 'police', 'crime', 'musique', 'esoterisme', 'theatre', 'presse'}
CHAMPS = {'commons', 'legende', 'auteur', 'mort', 'annee', 'sujets', 'recadrer'}

sys.stdout.reconfigure(encoding='utf-8')
erreurs = []


def lire():
    images, courant = [], None
    for n, ligne in enumerate(io.open(SOURCE, encoding='utf-8').read().splitlines(), 1):
        lieu = 'images.txt:%d' % n
        if not ligne.strip() or ligne.startswith('#'):
            continue
        if ligne.startswith('= '):
            courant = {'id': ligne[2:].strip(), 'lieu': lieu}
            if not re.fullmatch(r'[a-z0-9][a-z0-9-]*', courant['id']):
                erreurs.append(lieu + ' — identifiant invalide')
            images.append(courant)
            continue
        m = re.match(r'^([a-z]+):\s?(.*)$', ligne)
        if not m or courant is None or m.group(1) not in CHAMPS:
            erreurs.append(lieu + ' — ligne incomprise : ' + ligne[:60])
            continue
        courant[m.group(1)] = m.group(2).strip()
    vus = set()
    for im in images:
        if im['id'] in vus:
            erreurs.append(im['lieu'] + ' — identifiant en double : ' + im['id'])
        vus.add(im['id'])
        for champ in ('commons', 'legende', 'auteur', 'mort', 'annee', 'sujets'):
            if not im.get(champ):
                erreurs.append(im['lieu'] + ' — « ' + champ + ' » manque pour ' + im['id'])
        mort = im.get('mort', '')
        m = re.fullmatch(r'(avant-)?(\d{4})', mort)
        if mort != 'anonyme' and not (m and int(m.group(2)) < 1956):
            erreurs.append(im['lieu'] + ' — auteur mort en ' + mort + ' : refusé (il faut avant 1956) — ' + im['id'])
        im['sujets'] = [s.strip() for s in im.get('sujets', '').split(',') if s.strip()]
        for s in im['sujets']:
            if s not in SUJETS:
                erreurs.append(im['lieu'] + ' — sujet inconnu « ' + s + ' »')
    return images


def nettoyer(html):
    texte = re.sub(r'<[^>]+>', ' ', str(html or ''))
    return re.sub(r'\s+', ' ', texte.replace('&amp;', '&')).strip()


def api(titres):
    """Une seule requête pour tout un lot de titres : l'API de Commons bride
    elle aussi les appels en rafale. Rend { titre demandé : fiche }."""
    p = {'action': 'query', 'titles': '|'.join('File:' + t for t in titres), 'prop': 'imageinfo', 'redirects': '1',
         'iiprop': 'url|size|extmetadata|mime', 'iiurlwidth': str(LARGEUR_VIGNETTE), 'format': 'json',
         'formatversion': '2'}
    requete = urllib.request.Request(API, data=urllib.parse.urlencode(p).encode('utf-8'), headers=AGENT)
    for essai in range(5):
        try:
            with urllib.request.urlopen(requete, timeout=60) as r:
                d = json.load(r)
            break
        except Exception as e:
            if essai == 4:
                raise
            print('    API :', e, '— attente de 150 s', flush=True)
            time.sleep(150)
    q = d['query']
    suite = {}
    for cle in ('normalized', 'redirects'):
        for x in q.get(cle, []):
            suite[x['from']] = x['to']
    pages = {page['title']: page for page in q['pages']}
    fiches = {}
    for t in titres:
        nom = 'File:' + t
        for _ in range(3):
            nom = suite.get(nom, nom)
        page = pages.get(nom)
        if not page or 'imageinfo' not in page:
            continue
        ii = page['imageinfo'][0]
        em = ii.get('extmetadata', {})
        fiches[t] = {
            'titre': page['title'][5:], 'vignette': ii.get('thumburl') or ii['url'], 'page': ii.get('descriptionurl'),
            'mime': ii.get('mime', ''), 'w': ii['width'], 'h': ii['height'],
            'licence': nettoyer(em.get('LicenseShortName', {}).get('value')),
            'code': nettoyer(em.get('License', {}).get('value')).lower(),
            'droits': nettoyer(em.get('Copyrighted', {}).get('value')),
            'artiste': nettoyer(em.get('Artist', {}).get('value'))[:200],
            'date': nettoyer(em.get('DateTimeOriginal', {}).get('value'))[:80],
            'description': nettoyer(em.get('ImageDescription', {}).get('value'))[:300],
        }
    return fiches


def libre(fiche):
    lic, code = fiche['licence'].lower(), fiche['code']
    if code in ('cc0', 'pd') or code.startswith('pd-'):
        return True
    return lic.startswith('public domain') or lic.startswith('pd') or lic == 'cc0' or 'domaine public' in lic


def telecharger(url, chemin):
    """Une vignette. Sur un 429 : une longue attente, deux fois, puis on renonce."""
    for essai in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=90) as r:
                donnees = r.read()
            with open(chemin, 'wb') as f:
                f.write(donnees)
            return True
        except urllib.error.HTTPError as e:
            if e.code == 429 and essai < 2:
                print('    429 : attente de', ATTENTE_429, 's…', flush=True)
                time.sleep(ATTENTE_429)
                continue
            print('    échec HTTP', e.code, url, flush=True)
            return e.code
        except Exception as e:
            print('    échec', e, flush=True)
            time.sleep(20)
    return False


def convertir(chemin, image, sortie):
    with Image.open(chemin) as im:
        im.load()
        if im.mode in ('P', 'LA', 'RGBA') or 'transparency' in im.info:
            fond = Image.new('RGB', im.size, (255, 255, 255))
            im = im.convert('RGBA')
            fond.paste(im, mask=im.split()[3])
            im = fond
        else:
            im = im.convert('RGB')
        if image.get('recadrer'):
            g, h, d, b = [float(x) for x in image['recadrer'].split()]
            W, H = im.size
            im = im.crop((round(g * W), round(h * H), round(d * W), round(b * H)))
        grand = max(im.size)
        if grand > GRAND_COTE:
            k = GRAND_COTE / grand
            im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        im.save(sortie, 'WEBP', quality=QUALITE, method=6)
        return im.width, im.height


def main():
    verifier = '--verifier' in sys.argv
    images = lire()
    if erreurs:
        fin()
    os.makedirs(ORIGINAUX, exist_ok=True)
    os.makedirs(DOSSIER_IMG, exist_ok=True)
    os.makedirs(os.path.dirname(SORTIE), exist_ok=True)
    fiches = json.load(io.open(FICHES, encoding='utf-8')) if os.path.exists(FICHES) else {}

    # Les fiches qui manquent, demandées en une fois (par lots de 25)
    manquent = [im for im in images if fiches.get(im['id'], {}).get('demande') != im['commons']]
    if manquent and not verifier:
        for i in range(0, len(manquent), 25):
            lot = manquent[i:i + 25]
            recues = api([im['commons'] for im in lot])
            for im in lot:
                if im['commons'] in recues:
                    fiches[im['id']] = dict(recues[im['commons']], demande=im['commons'])
            json.dump(fiches, io.open(FICHES, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
            time.sleep(PAUSE)
    if '--fiches' in sys.argv:   # ce que dit Commons, pour relire avant de télécharger
        for im in images:
            f = fiches.get(im['id'])
            print(im['id'], '|', (f['licence'] + ' | ' + f['droits'] + ' | %d×%d | ' % (f['w'], f['h']) + f['artiste']
                                  + ' | ' + f['date'] + '\n     ' + f['description']) if f else 'INTROUVABLE')
        return

    resultat = []
    for image in images:
        ident = image['id']
        fiche = fiches.get(ident)
        if not fiche or fiche.get('demande') != image['commons']:
            erreurs.append(image['lieu'] + (' — pas encore vérifiée : ' if verifier else ' — introuvable sur Commons : ')
                           + image['commons'])
            continue
        if not libre(fiche):
            erreurs.append(image['lieu'] + ' — licence refusée (' + fiche['licence'] + ') : ' + image['commons'])
            continue
        source = os.path.join(ORIGINAUX, ident + '.bin')
        if not os.path.exists(source):
            if verifier:
                erreurs.append(image['lieu'] + ' — pas encore téléchargée : ' + ident)
                continue
            print('  ↓', ident, flush=True)
            recu = telecharger(fiche['vignette'], source)
            time.sleep(PAUSE)
            if recu is not True:
                if os.path.exists(source):
                    os.remove(source)
                erreurs.append(image['lieu'] + ' — téléchargement manqué : ' + ident)
                if recu == 429:
                    print('Bridage persistant : arrêt. Relancer plus tard.')
                    break
                continue
        sortie = os.path.join(DOSSIER_IMG, ident + '.webp')
        w, h = convertir(source, image, sortie)
        print('  ✓ %-28s %4d × %-4d %4d Ko  %s' % (ident, w, h, round(os.path.getsize(sortie) / 1024), fiche['licence']), flush=True)
        resultat.append({
            'id': ident, 'fichier': 'img/' + ident + '.webp', 'largeur': w, 'hauteur': h,
            'legende': image['legende'], 'auteur': image['auteur'], 'annee': image['annee'],
            'licence': 'domaine public' if fiche['licence'].lower() != 'cc0' else 'CC0',
            'source': fiche['page'], 'sujets': image['sujets'],
        })

    if not verifier:
        gardes = {r['id'] for r in resultat}
        for f in os.listdir(DOSSIER_IMG):
            if f.endswith('.webp') and f[:-5] not in gardes:
                os.remove(os.path.join(DOSSIER_IMG, f))
        json.dump(resultat, io.open(SORTIE, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    poids = sum(os.path.getsize(os.path.join(DOSSIER_IMG, r['id'] + '.webp')) for r in resultat)
    print(len(resultat), 'images,', round(poids / 1024), 'Ko en tout')
    if erreurs:
        fin()


def fin():
    print('\n%d ERREUR(S) :' % len(erreurs))
    for e in erreurs:
        print('  ✗ ' + e)
    sys.exit(1)


if __name__ == '__main__':
    main()
