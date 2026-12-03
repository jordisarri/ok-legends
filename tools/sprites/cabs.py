#!/usr/bin/env python3
"""Sistema de caps intercanviables: separa el cap del cos als sprites de jugador i desa els caps com a peces a part.

Ús:
    python tools/sprites/cabs.py            # genera cossos sense cap, caps i data/caps.json
    python tools/sprites/cabs.py --prova    # a més, desa un full de prova a production/qa/evidence/caps-prova.png

Entrada (art existent, mai es modifica):
    assets/art/manga/jugador/<pose>.png        els cossos base (la cara 0 és el cap que duen dibuixat)
    assets/art/manga/jugador_v/<pose>_vN.png   les mateixes poses amb altres caps (cares 2, 3 i 4); només s'hi fa servir el cap
Sortida:
    assets/art/manga/cos/sc_<pose>.png         cos SENSE cap (el cap, el coll i els cabells s'esborren)
    assets/art/manga/caps/cap_<cara>_<vista>.png   el cap de cada cara en cada vista (tq = tres quarts, front = de cara, esq = d'esquena)
    data/caps.json                             on va el cap a cada pose (vista, centre i mida) i l'àncora de cada vista

Així totes les animacions són el MATEIX cos per a tots els jugadors i només canvia el cap, que el joc enganxa per codi
(src/ui/Sprites.ts, texturaEquip). Per afegir una cara nova: posar `cap_<cara>_<vista>.png` a la carpeta caps (veure docs/ok-legends/CAPS.md).
Només fa servir numpy, scipy i Pillow.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ARREL = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ART = os.path.join(ARREL, 'assets', 'art', 'manga')
BASE, VARIANTS, COS, CAPS = [os.path.join(ART, d) for d in ('jugador', 'jugador_v', 'cos', 'caps')]
CARES_DONANT = [2, 3, 4]                       # cares que es treuen de jugador_v (la 0 surt del cos base)
VISTA_DONANT = {'tq': 'idle', 'front': 'patina_cam_00', 'esq': 'esquena'}   # pose de la qual es treu el cap de cada vista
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
    prova = '--prova' in sys.argv
    os.makedirs(COS, exist_ok=True); os.makedirs(CAPS, exist_ok=True)
    poses = sorted(f[:-4] for f in os.listdir(BASE) if f.endswith('.png'))
    dades = {'vistes': {}, 'poses': {}}; quadres = {}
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
    # caps: la regió del cap de cada vista, de la pose donant, tallada a cada cara
    for vst, pose in VISTA_DONANT.items():
        q, r, _ = quadres[pose]; w, h = q[1] - q[0], q[3] - q[2]
        m = (int(0.35 * w), int(0.35 * h))                                   # marge: perruques més grans que el cabell base
        c = (max(0, r[0] - m[0]), r[1] + m[0], max(0, r[2] - m[1]), r[3])    # el cap es talla per sota (coll) a la regió
        dades['vistes'][vst] = {'ax': round((q[0] + q[1]) / 2 - c[0], 1), 'ay': round((q[2] + q[3]) / 2 - c[2], 1), 'w': w, 'pose': pose}
        for cara in [0] + CARES_DONANT:
            f = os.path.join(BASE, pose + '.png') if cara == 0 else os.path.join(VARIANTS, f'{pose}_v{cara}.png')
            im = np.array(Image.open(f).convert('RGBA')); A, sam, guant = classes(im)
            tall = im[c[2]:c[3], c[0]:c[1]].copy(); sm = sam[c[2]:c[3], c[0]:c[1]]; gu = guant[c[2]:c[3], c[0]:c[1]]
            tall[sm | gu, 3] = 0                                              # sense samarreta ni guants
            Image.fromarray(tall).save(os.path.join(CAPS, f'cap_{cara}_{vst}.png'))
    with open(os.path.join(ARREL, 'data', 'caps.json'), 'w', encoding='utf-8') as f: json.dump(dades, f, indent=1, ensure_ascii=False)
    print(len(dades['poses']), 'poses,', len(dades['vistes']), 'vistes')
    if prova: fullProva(dades)


def fullProva(dades):
    """Full de prova: unes quantes poses amb les 4 cares enganxades (el mateix que fa el joc)."""
    triades = ['idle', 'patinac_03', 'xut_pala_carrega', 'anim_xut_lat_02', 'anim_xut_front_04', 'patina_cam_00', 'esquena', 'defensa', 'anim_intercepta_04', 'celebra']
    sz = 256; fulla = Image.new('RGB', (len(triades) * sz, 4 * sz), (120, 170, 120))
    for j, cara in enumerate([0] + CARES_DONANT):
        for i, pose in enumerate(triades):
            im = compon(pose, cara, dades).resize((sz, sz)); fulla.paste(im, (i * sz, j * sz), im)
    os.makedirs(os.path.join(ARREL, 'production', 'qa', 'evidence'), exist_ok=True)
    fulla.save(os.path.join(ARREL, 'production', 'qa', 'evidence', 'caps-prova.png'))


def compon(pose, cara, dades):
    """Pose amb el cap de la cara: cos sense cap + cap escalat al cabell de la pose (versió Python del que fa Sprites.ts)."""
    cos = Image.open(os.path.join(COS, f'sc_{pose}.png')).convert('RGBA'); p = dades['poses'][pose]; vi = dades['vistes'][p['v']]
    cap = Image.open(os.path.join(CAPS, f"cap_{cara}_{p['v']}.png")).convert('RGBA'); k = p['w'] / vi['w']
    cap = cap.resize((max(1, round(cap.width * k)), max(1, round(cap.height * k))), Image.LANCZOS)
    cos.alpha_composite(cap, (round(p['x'] - vi['ax'] * k), round(p['y'] - vi['ay'] * k))) if round(p['x'] - vi['ax'] * k) >= 0 and round(p['y'] - vi['ay'] * k) >= 0 else cos.paste(cap, (round(p['x'] - vi['ax'] * k), round(p['y'] - vi['ay'] * k)), cap)
    return cos


if __name__ == '__main__': main()
