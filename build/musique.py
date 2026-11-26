"""
Prépare les musiques d'époque de l'appli à partir d'enregistrements libres.

    python build/musique.py            télécharge ce qui manque, encode, écrit data/musique.json
    python build/musique.py --refaire  réencode tout à partir des originaux déjà téléchargés

Lit build/musique.txt (le format est décrit en tête de ce fichier), va chercher
chaque enregistrement sur Internet Archive ou sur Wikimedia Commons, vérifie sa
licence (domaine public, CC0, CC BY, CC BY-SA : rien d'autre), en garde un
extrait, l'ouvre et le ferme en fondu, égalise son niveau, et l'encode en MP3
dans audio/. Les crédits vont dans data/musique.json : un tableau d'objets
{ id, fichier, compositeur, oeuvre, annee, interprete, enregistrement, licence,
licenceUrl, source, sorte, duree }. Les pistes « phonographe » (cylindres et
78 tours d'avant 1925) sont gardées en mono, avec leur souffle.

Les originaux sont gardés dans build/.sources-musique/ (hors du dépôt).
Il faut Python avec numpy, scipy et soundfile.
"""
import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from math import gcd

import numpy as np
import soundfile as sf
from scipy import signal

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
SOURCE = os.path.join(ICI, 'musique.txt')
ORIGINAUX = os.path.join(ICI, '.sources-musique')
SORTIE_AUDIO = os.path.join(RACINE, 'audio')
SORTIE_JSON = os.path.join(RACINE, 'data', 'musique.json')
AGENT = {'User-Agent': 'musique/1.0 (script de construction ; usage ponctuel)'}
API = 'https://commons.wikimedia.org/w/api.php'
DUREE = 130          # secondes gardées, par défaut
CADENCE = 44100
NIVEAU = 0.085       # la valeur efficace visée : une musique de fond, pas un concert
SORTES = ('piano', 'orchestre', 'chanson', 'phonographe')
LICENCES = re.compile(r'^(public domain|pd\b|cc0|cc by(-sa)? \d)', re.I)

sys.stdout.reconfigure(encoding='utf-8')


def arret(message):
    print('✗ ' + message)
    sys.exit(1)


def appel(params):
    url = API + '?' + urllib.parse.urlencode(dict(params, format='json', formatversion='2'))
    for essai in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=40) as r:
                return json.load(r)
        except Exception:
            time.sleep(4 + essai * 6)
    arret('Commons ne répond pas')


def telecharger(url, chemin):
    for essai in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=180) as r:
                donnees = r.read()
            with open(chemin, 'wb') as f:
                f.write(donnees)
            return
        except Exception as erreur:
            # Wikimedia bride les téléchargements en rafale (429) : on attend longtemps, et l'on y va doucement
            print(f'    … {getattr(erreur, "code", erreur)} — nouvelle tentative dans {40 + essai * 40} s')
            time.sleep(40 + essai * 40)
    arret('téléchargement impossible : ' + url)


def sans_balises(texte):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', texte or ''))).strip()


def lire_plan():
    pistes = {}
    with open(SOURCE, encoding='utf-8') as f:
        for n, brute in enumerate(f, 1):
            ligne = brute.strip()
            if not ligne or ligne.startswith('#'):
                continue
            c = [x.strip() for x in ligne.split('|')]
            if len(c) < 4 or not re.match(r'^[a-z0-9]+(-[a-z0-9]+)*$', c[0]):
                arret(f'musique.txt:{n} — ligne illisible')
            if c[0] in pistes:
                arret(f'musique.txt:{n} — identifiant en double : {c[0]}')
            c += [''] * (10 - len(c))
            if c[7] not in SORTES:
                arret(f'musique.txt:{n} — sorte inconnue : « {c[7]} » ({", ".join(SORTES)})')
            if not c[6].isdigit():
                arret(f"musique.txt:{n} — année de l'œuvre manquante")
            if c[7] == 'phonographe' and not (c[9].isdigit() and int(c[9]) < 1925):
                arret(f"musique.txt:{n} — un enregistrement d'époque doit dater d'avant 1925")
            pistes[c[0]] = {'fichier': c[1], 'compositeur': c[2], 'oeuvre': c[3],
                            'debut': float(c[4]) if c[4] else 0.0,
                            'duree': float(c[5]) if c[5] else float(DUREE),
                            'annee': int(c[6]), 'sorte': c[7], 'interprete': c[8],
                            'enregistrement': int(c[9]) if c[9].isdigit() else None}
    return pistes


def preparer(original, sortie, debut, duree, mono=False):
    son, cadence = sf.read(original, dtype='float32', always_2d=True)
    son = son[int(debut * cadence):int((debut + duree) * cadence)]
    if mono:
        son = son.mean(axis=1, keepdims=True)
    elif son.shape[1] > 2:
        son = son[:, :2]
    if cadence != CADENCE:
        d = gcd(CADENCE, cadence)
        son = signal.resample_poly(son, CADENCE // d, cadence // d, axis=0).astype(np.float32)
    # le silence du début s'en va : la musique doit venir tout de suite
    fort = np.flatnonzero(np.abs(son).max(axis=1) > 0.004)
    if len(fort):
        son = son[max(0, fort[0] - int(0.15 * CADENCE)):]
    n = len(son)
    ouverture, fermeture = int(1.2 * CADENCE), int(5.0 * CADENCE)
    enveloppe = np.ones(n, dtype=np.float32)
    enveloppe[:ouverture] = np.linspace(0, 1, ouverture) ** 1.5
    enveloppe[-fermeture:] = np.linspace(1, 0, fermeture) ** 1.5
    son = son * enveloppe[:, None]
    efficace = float(np.sqrt(np.mean(son ** 2))) or 1.0
    son = son * (NIVEAU / efficace)
    crete = float(np.abs(son).max())
    if crete > 0.89:
        son = son * (0.89 / crete)
    sf.write(sortie, son, CADENCE, format='MP3', subtype='MPEG_LAYER_III', compression_level=0.62, bitrate_mode='VARIABLE')
    return n / CADENCE


def licence_archive(url):
    """La licence d'un dépôt d'Internet Archive, d'après son adresse Creative Commons."""
    u = (url or '').lower()
    if '/nc' in u or '-nc' in u or '-nd' in u:
        return None
    if 'publicdomain/zero' in u:
        return 'CC0'
    if 'publicdomain' in u:
        return 'Domaine public'
    m = re.search(r'/licenses/(by(?:-sa)?)/(\d\.\d)', u)
    return ('CC ' + m.group(1).upper() + ' ' + m.group(2)) if m else None


def source_archive(ident, chemin):
    """Internet Archive : « archive:identifiant/fichier »."""
    depot, fichier = chemin.split('/', 1)
    url = 'https://archive.org/metadata/' + urllib.parse.quote(depot)
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=60) as r:
        d = json.load(r)
    meta = d.get('metadata', {})
    if not any(f['name'] == fichier for f in d.get('files', [])):
        arret(f'{ident} — fichier introuvable dans le dépôt {depot} : {fichier}')
    licence = licence_archive(meta.get('licenseurl'))
    if not licence:
        arret(f'{ident} — licence refusée : « {meta.get("licenseurl")} »')
    createur = meta.get('creator') or ''
    if isinstance(createur, list):
        createur = ', '.join(createur)
    return {'url': 'https://archive.org/download/' + urllib.parse.quote(depot) + '/' + urllib.parse.quote(fichier),
            'licence': licence, 'licenceUrl': meta.get('licenseurl', ''), 'auteur': sans_balises(createur),
            'page': 'https://archive.org/details/' + depot}


def source_commons(ident, fichier):
    """Wikimedia Commons : « commons:nom du fichier »."""
    d = appel({'action': 'query', 'titles': 'File:' + fichier, 'prop': 'imageinfo',
               'iiprop': 'url|size|extmetadata', 'iiextmetadatafilter': 'LicenseShortName|LicenseUrl|Artist|Credit'})
    page = d['query']['pages'][0]
    if not page.get('imageinfo'):
        arret(f'{ident} — fichier introuvable sur Commons : {fichier}')
    ii = page['imageinfo'][0]
    em = ii.get('extmetadata', {})
    licence = sans_balises(em.get('LicenseShortName', {}).get('value', ''))
    if not LICENCES.match(licence):
        arret(f'{ident} — licence refusée : « {licence} »')
    auteur = sans_balises(em.get('Artist', {}).get('value', '')) or sans_balises(em.get('Credit', {}).get('value', ''))
    if re.match(r'^(public domain|pd\b)', licence, re.I):
        licence = 'Domaine public'
    return {'url': ii['url'], 'licence': licence, 'licenceUrl': em.get('LicenseUrl', {}).get('value', ''),
            'auteur': auteur, 'page': ii.get('descriptionurl', '')}


def principal():
    refaire = '--refaire' in sys.argv
    pistes = lire_plan()
    os.makedirs(ORIGINAUX, exist_ok=True)
    os.makedirs(SORTIE_AUDIO, exist_ok=True)

    credits = {}
    total = 0
    for ident, p in pistes.items():
        origine, _, chemin = p['fichier'].partition(':')
        if origine not in ('archive', 'commons') or not chemin:
            arret(f'{ident} — source illisible : « {p["fichier"]} » (archive:dépôt/fichier ou commons:fichier)')
        src = source_archive(ident, chemin) if origine == 'archive' else source_commons(ident, chemin)
        # certains dépôts donnent le compositeur pour auteur : ce n'est pas l'interprète
        if p['compositeur'].split()[-1].lower() in src['auteur'].lower():
            src['auteur'] = ''
        original = os.path.join(ORIGINAUX, ident + os.path.splitext(chemin)[1].lower())
        if not os.path.exists(original):
            telecharger(src['url'], original)
            time.sleep(4)
        sortie = os.path.join(SORTIE_AUDIO, ident + '.mp3')
        if refaire or not os.path.exists(sortie):
            preparer(original, sortie, p['debut'], p['duree'], mono=p['sorte'] == 'phonographe')
        duree = sf.info(sortie).duration
        taille = os.path.getsize(sortie)
        total += taille
        credits[ident] = {
            'id': ident, 'fichier': 'audio/' + ident + '.mp3', 'compositeur': p['compositeur'],
            'oeuvre': p['oeuvre'], 'annee': p['annee'],
            'interprete': p['interprete'] or src['auteur'][:120] or 'interprète non précisé',
            'enregistrement': p['enregistrement'], 'licence': src['licence'],
            'licenceUrl': src['licenceUrl'], 'source': src['page'], 'sorte': p['sorte'],
            'duree': round(duree),
        }
        print(f"  ✓ {ident:14} {src['licence']:14} {duree:5.0f} s {taille // 1024:5} Ko  {src['auteur'][:44]}")

    for nom in os.listdir(SORTIE_AUDIO):
        if nom.endswith('.mp3') and nom[:-4] not in credits:
            os.remove(os.path.join(SORTIE_AUDIO, nom))
    with open(SORTIE_JSON, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(list(credits.values()), f, ensure_ascii=False, indent=1)
    print(f'\n{len(credits)} pistes, {total // 1024} Ko → audio/, data/musique.json')


principal()
