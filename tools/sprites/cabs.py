#!/usr/bin/env python3
"""Separa el cap del cos als sprites de jugador: esborra el cap original i desa on anava (data/caps.json).
El cap nou el dibuixa el joc en vectors (src/ui/CapsVector.ts) amb els cabells i la barba de cada jugador.

Ús:
    python tools/sprites/cabs.py

Entrada (art existent, mai es modifica): assets/art/manga/jugador/<pose>.png (el cap original només serveix per localitzar-lo).
Sortida:
    assets/art/manga/cos/sc_<pose>.png   cos SENSE cap (s'esborren el cap, el coll i els cabells)
    data/caps.json                       per pose: vista del cap (tq, front o esq), centre x,y, mida w del cabell i rotació a (graus)
Només fa servir numpy, scipy i Pillow.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ARREL = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ART = os.path.join(ARREL, 'assets', 'art', 'manga')
BASE, COS = [os.path.join(ART, d) for d in ('jugador', 'cos')]
EXT_CARA = {'tq': 0.7, 'front': 0.7, 'esq': 0.25}   # fracció de l'alçada del cabell que el cap s'allarga cap avall (cara i coll)


def vista(pose):
    """Vista del cap d'una pose: de cara a la càmera, d'esquena o de tres quarts (la resta)."""
    if pose.startswith(('anim_corre_cam', 'patina_cam', 'anim_xut_front', 'xut_front')): return 'front'
    if pose in ('esquena', 'def_esquena', 'esq_xut0', 'esq_xut1'): return 'esq'
    return 'tq'


def hsv(a):
    r, g, b = [a[..., i].astype(float) / 255 for i in range(3)]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); d = mx - mn
    h = np.zeros_like(mx); m = d > 1e-6
    rc = (mx == r) & m; gc = (mx == g) & m & ~rc; bc = m & ~rc & ~gc
    h[rc] = ((g - b)[rc] / d[rc]) % 6; h[gc] = (b - r)[gc] / d[gc] + 2; h[bc] = (r - g)[bc] / d[bc] + 4
    return h * 60, np.where(mx > 0, d / np.maximum(mx, 1e-6), 0), mx


def detecta_cabell(im):
    """Quadre (x1, x2, y1, y2) del cabell: el blob fosc més a prop de la samarreta que no toca mitgetes ni pantalons (com les genolleres)."""
    A = im[..., 3] > 128; H, S, V = hsv(im[..., :3])
    fosc = A & (V < 0.32) & ~((H > 195) & (H < 240) & (S > 0.3))
    lab, n = ndi.label(ndi.binary_opening(fosc, structure=np.ones((7, 7))))
    samarreta = A & (H > 280) & (H < 340) & (S > 0.4) & (V > 0.4)
    ys, xs = np.nonzero(samarreta); sc = (xs.mean(), ys.mean()) if len(xs) else (256, 256)
    roba = (A & (H > 50) & (H < 70) & (S > 0.6) & (V > 0.6)) | (A & (H > 170) & (H < 190) & (S > 0.5) & (V > 0.6))
    millor = None
    for i in range(1, n + 1):
        m = lab == i; yy, xx = np.nonzero(m)
        if len(yy) < 250 or (ndi.binary_dilation(m, iterations=10) & ~m & roba).sum() > 8: continue
        punts = np.hypot(xx.mean() - sc[0], yy.mean() - sc[1]) - 0.02 * len(yy)
        if millor is None or punts < millor[0]: millor = (punts, int(xx.min()), int(xx.max()), int(yy.min()), int(yy.max()))
    return millor[1:] if millor else None


def regio(q, v):
    """Regió del cap (x1, x2, y1, y2) a partir del quadre del cabell: afegeix la cara i el coll per sota."""
    x1, x2, y1, y2 = q; w, h = x2 - x1, y2 - y1
    return (max(0, int(x1 - 0.1 * w)), int(x2 + 0.14 * w), max(0, int(y1 - 0.12 * h)), int(y2 + EXT_CARA[v] * h))


def classes(im):
    """Màscares de color: samarreta (es conserva), guants i pell/cabell/contorn del cap (s'esborra)."""
    A = im[..., 3] > 0; H, S, V = hsv(im[..., :3])
    samarreta = (H > 270) & (H < 350) & (S > 0.25) & (V > 0.12)   # també les ombres fosques de la samarreta (si no, es retallen amb el cap)
    guant = (H > 195) & (H < 240) & (S > 0.3)
    return A, samarreta, guant


def main():
    os.makedirs(COS, exist_ok=True)
    poses = sorted(f[:-4] for f in os.listdir(BASE) if f.endswith('.png'))
    dades = {'poses': {}}; quadres = {}
    for pose in poses:
        im = np.array(Image.open(os.path.join(BASE, pose + '.png')).convert('RGBA')); q = detecta_cabell(im)
        if not q: print('SENSE CAP:', pose); continue
        v = vista(pose); r = regio(q, v); quadres[pose] = (q, r, v)
        A, sam, guant = classes(im); cos = im.copy()
        zona = np.zeros(A.shape, bool); zona[r[2]:r[3], r[0]:r[1]] = True
        cos[zona & ~sam & ~guant, 3] = 0          # fora el cap (cabell, cara, coll i contorn); queda la samarreta
        cos[..., 3] = ndi.binary_opening(cos[..., 3] > 0, structure=np.ones((2, 2))).astype(np.uint8) * cos[..., 3]
        Image.fromarray(cos).save(os.path.join(COS, f'sc_{pose}.png'))
        dades['poses'][pose] = {'v': v, 'x': round((q[0] + q[1]) / 2, 1), 'y': round((q[2] + q[3]) / 2, 1), 'w': q[1] - q[0], 'a': 0}
    with open(os.path.join(ARREL, 'data', 'caps.json'), 'w', encoding='utf-8') as f: json.dump(dades, f, indent=1, ensure_ascii=False)
    print(len(dades['poses']), 'poses')


if __name__ == '__main__': main()
