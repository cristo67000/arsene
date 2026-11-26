"""Dessine les icônes : un haut-de-forme et un monocle d'or sur une nuit aubergine.

    python build/generer-icones.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

RACINE = Path(__file__).resolve().parent.parent
NUIT, PRUNE, OR, OR_CLAIR = (18, 13, 24), (58, 38, 71), (201, 164, 92), (236, 212, 154)


def dessiner(taille, marge):
    k = 4  # suréchantillonnage
    T = taille * k
    image = Image.new("RGB", (T, T), NUIT)
    lueur = Image.new("RGB", (T, T), NUIT)
    ImageDraw.Draw(lueur).ellipse([T * 0.1, -T * 0.25, T * 0.9, T * 0.75], fill=PRUNE)
    image = Image.blend(image, lueur.filter(ImageFilter.GaussianBlur(T * 0.12)), 0.9)
    d = ImageDraw.Draw(image)

    def p(x, y):  # coordonnées 0..100 dans la zone utile
        utile = T * (1 - 2 * marge)
        return (T * marge + utile * x / 100, T * marge + utile * y / 100)

    e = max(2, int(T * (1 - 2 * marge) * 0.022))
    # un filet rond
    d.ellipse([*p(4, 4), *p(96, 96)], outline=OR, width=max(1, e // 2))
    # le haut-de-forme
    d.polygon([p(33, 50), p(35, 20), p(65, 20), p(67, 50)], fill=OR)
    d.ellipse([*p(35, 15), *p(65, 25)], fill=OR_CLAIR)
    d.polygon([p(33.4, 42), p(66.6, 42), p(67, 50), p(33, 50)], fill=(120, 40, 52))
    d.ellipse([*p(18, 44), *p(82, 58)], fill=OR)
    d.ellipse([*p(33, 45), *p(67, 54)], fill=(150, 118, 58))
    # le monocle et son cordon
    d.ellipse([*p(52, 62), *p(72, 82)], outline=OR_CLAIR, width=e)
    d.arc([*p(60, 70), *p(84, 100)], start=280, end=20, fill=OR_CLAIR, width=max(1, e // 2))
    # la moustache
    d.arc([*p(26, 66), *p(44, 78)], start=200, end=340, fill=OR_CLAIR, width=e)
    return image.resize((taille, taille), Image.LANCZOS)


def main():
    dossier = RACINE / "icons"
    dossier.mkdir(exist_ok=True)
    dessiner(192, 0.06).save(dossier / "icon-192.png")
    dessiner(512, 0.06).save(dossier / "icon-512.png")
    dessiner(512, 0.18).save(dossier / "icon-maskable-512.png")
    print("icônes écrites dans", dossier)


if __name__ == "__main__":
    main()
