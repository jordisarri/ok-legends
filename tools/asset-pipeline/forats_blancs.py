"""Forats blancs: l'eliminació de fons dels PNG generats només treu el blanc que toca la vora de la imatge, i els buits
tancats (entre el braç i el cos, entre els cabells, entre les rodes) queden blancs. Aquesta eina els troba i els fa
transparents, sense tocar els blancs que són de debò (ulls, dents, dorsals, cordons).

Criteris d'un forat:
  - la majoria dels píxels són blanc pur (el fons pla de la generació), no un blanc ombrejat;
  - píxels quasi blancs i grisos (min(r,g,b) >= LLUM, max-min <= GRIS), opacs, connexos, d'una mida mínima;
  - no és a la zona dels ulls (retrats: entre el 38 % i el 75 % de l'alçada; cossos: al cap, el 22 % de dalt de la silueta);
  - l'anell que l'envolta (a 3-4 px) no és gairebé tot negre (els dorsals i els cordons són blancs sobre negre).

Ús:
  python tools/asset-pipeline/forats_blancs.py --prova <sortida.png>   # només marca en magenta el que trauria
  python tools/asset-pipeline/forats_blancs.py --aplica                # escriu els PNG
"""
import glob
import json
import re
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

LLUM = 232          # llum mínima d'un píxel de forat
GRIS = 14           # diferència màxima entre canals (blanc o gris, no color)
MIDA_MIN = 45       # píxels mínims d'un forat (més petits: trossos de dorsal o dents)
MIDA_MAX = 900      # més gran: és una peça blanca de debò (protectors, casc, samarreta)
NEGRE_MAX = 0.62    # fracció màxima d'anell negre (més: dorsal o cordó sobre negre)
PORTER = re.compile(r'gebre|comodi09|comodi11|adam|_guardia_|_lateral_|_parada_|_cara_|_retrat_|_esquena_|_celebrar_|_repos_|_caure_')   # porters, retrats, dorsals d'esquena i primers plans: no es toquen (hi ha blancs de debò)
PUR = 250           # el fons de generació és blanc pur i pla
PUR_FRAC = 0.7      # fracció mínima de píxels purs d'un forat


def candidats(rgba: np.ndarray, retrat: bool) -> np.ndarray:
    """Màscara dels píxels dels forats blancs d'un fotograma (o d'un retrat) RGBA."""
    r, g, b, a = (rgba[..., i].astype(int) for i in range(4))
    mn, mx = np.minimum(np.minimum(r, g), b), np.maximum(np.maximum(r, g), b)
    blanc = (mn >= LLUM) & (mx - mn <= GRIS) & (a > 200)
    lab, n = ndimage.label(blanc)
    if n == 0:
        return np.zeros_like(blanc)
    opac = a > 0
    files = np.where(opac.any(axis=1))[0]
    dalt, baix = (files[0], files[-1]) if len(files) else (0, rgba.shape[0])
    alt = max(1, baix - dalt)
    fosc = (mx < 60) & opac
    sortida = np.zeros_like(blanc)
    for k, sl in enumerate(ndimage.find_objects(lab), start=1):
        comp = lab[sl] == k
        mida = int(comp.sum())
        if mida < MIDA_MIN or mida > MIDA_MAX:
            continue
        pur = (mn[sl][comp] >= PUR).mean()
        if pur < PUR_FRAC:
            continue   # blanc ombrejat (protectors, samarretes, casc): és una peça de debò, no el fons pla
        cy = (sl[0].start + sl[0].stop) / 2
        rel = (cy - dalt) / alt
        if retrat and 0.38 <= rel <= 0.75:
            continue   # ulls i dents
        if not retrat and rel < 0.22:
            continue   # el cap: ulls i dents
        # anell a 3-4 px del forat
        y0, y1 = max(0, sl[0].start - 5), min(rgba.shape[0], sl[0].stop + 5)
        x0, x1 = max(0, sl[1].start - 5), min(rgba.shape[1], sl[1].stop + 5)
        m = lab[y0:y1, x0:x1] == k
        anell = ndimage.binary_dilation(m, iterations=4) & ~ndimage.binary_dilation(m, iterations=2)
        if not anell.any():
            continue
        anell &= opac[y0:y1, x0:x1]   # només la part opaca de l'anell (un dorsal a la vora del pantaló també toca el transparent)
        if not anell.any():
            continue
        frac_fosc = fosc[y0:y1, x0:x1][anell].mean()
        if frac_fosc > NEGRE_MAX:
            continue
        # també els píxels de vora clars i grisos (antialias del fons) que toquen el forat
        clar = (mn[y0:y1, x0:x1] >= 185) & (mx[y0:y1, x0:x1] - mn[y0:y1, x0:x1] <= 22)
        vora = ndimage.binary_dilation(m, iterations=2) & clar
        sortida[y0:y1, x0:x1] |= m | vora
    return sortida


def fitxers():
    """(png, retalls) a revisar: els atles exportats (fotogrames del .json) i els retrats solts."""
    for js in sorted(glob.glob('assets/art/*/export/*.json')):
        if js.endswith('_anims.json'):
            continue
        try:
            fr = json.load(open(js, encoding='utf-8'))['frames']
        except Exception:
            continue
        rs = []
        for nom, f in fr.items():
            if PORTER.search(nom):
                continue   # porters: protectors i cascos blancs de debò
            f = f.get('frame', f)
            rs.append((nom, f['x'], f['y'], f['w'], f['h'], '_retrat_' in nom))
        yield js[:-5] + '.png', rs
    for png in sorted(glob.glob('assets/art/*/*/*_retrat_[ABCD].png')):
        if PORTER.search(png) or '/personatges/' in png.replace('\\', '/'):
            continue
        im = Image.open(png)
        yield png, [(png, 0, 0, im.width, im.height, True)]


def main():
    prova = '--prova' in sys.argv
    mostres = []
    total = 0
    for png, rs in fitxers():
        im = np.array(Image.open(png).convert('RGBA'))
        canvi = False
        for nom, x, y, w, h, retrat in rs:
            tros = im[y:y + h, x:x + w]
            m = candidats(tros, retrat)
            n = int(m.sum())
            if not n:
                continue
            total += n
            canvi = True
            if prova:
                vis = Image.new('RGBA', (w, h), (0, 150, 0, 255))
                t = Image.fromarray(tros.copy())
                vis.alpha_composite(t)
                v = np.array(vis)
                v[m] = (255, 0, 255, 255)
                mostres.append((n, nom, Image.fromarray(v)))
            else:
                tros[m, 3] = 0
        if canvi and not prova:
            Image.fromarray(im).save(png)
            print('net:', png)
    print('píxels de forat:', total)
    if prova and mostres:
        mostres.sort(key=lambda t: -t[0])
        sel = [im for _, _, im in mostres[:24]]
        for n, nom, _ in mostres[:24]:
            print(n, nom)
        cel = 180
        full = Image.new('RGB', (cel * 6, cel * ((len(sel) + 5) // 6)), (30, 30, 30))
        for i, im in enumerate(sel):
            im.thumbnail((cel, cel))
            full.paste(im, ((i % 6) * cel, (i // 6) * cel))
        full.save(sys.argv[sys.argv.index('--prova') + 1])


if __name__ == '__main__':
    main()
