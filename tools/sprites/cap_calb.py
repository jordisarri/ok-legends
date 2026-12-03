#!/usr/bin/env python3
"""Detecta el cap CALB dels sprites de jugador (cap amb cara i sense cabell ni barba) i en desa l'ancoratge a data/caps_calb.json.
El joc hi posa per codi els cabells i la barba (capes PNG de les poses de referència) escalats i traslladats segons aquest ancoratge:
així la cara sempre quadra amb el cos i els cabells sempre queden al mateix lloc respecte al cap.

Ús:
    python3 tools/sprites/cap_calb.py <carpeta_sprites_calbs> [--cares assets/art/cares] [--out data/caps_calb.json] [--debug carpeta]
Ancoratge per pose: x (centre del cap), y (part de dalt del crani), w (amplada del cap), a (inclinació, graus).
"""
import argparse, json, os, glob
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi


def pell(a):
    """Màscara de píxels de pell (tons ataronjats clars; exclou samarreta magenta, guants blaus, pantalons cian i mitgetes grogues)."""
    r, g, b, al = [a[..., i].astype(float) for i in range(4)]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    s = d / np.maximum(mx, 1)
    return (al > 200) & (h > 14) & (h < 42) & (s > 0.28) & (s < 0.8) & (mx > 170)


def cap(path):
    a = np.array(Image.open(path).convert('RGBA'))
    m = ndi.binary_closing(ndi.binary_opening(pell(a), iterations=1), iterations=3)   # el tancament salva els contorns, els ulls i la boca oberta
    lab, n = ndi.label(m)
    millor = None
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(ys) < 1200: continue
        w, h = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
        fill = len(ys) / (w * h)
        # el cap: bloc compacte (ni braç ni cama, que són llargs i prims)
        if not (0.75 < h / w < 1.9 and fill > 0.5): continue
        punt = len(ys) * fill ** 2 - 2 * ys.min()   # entre els compactes, el més ple, gran i alt
        if millor is None or punt > millor[0]: millor = (punt, i)
    if not millor: return None
    ys, xs = np.where(lab == millor[1]); y0 = ys.min()
    cranial = ys < y0 + 0.62 * (ys.max() - y0 + 1)             # sense el coll
    x1, x2 = xs[cranial].min(), xs[cranial].max()
    # inclinació: eix principal del crani
    cx, cy = xs[cranial].mean(), ys[cranial].mean()
    cov = np.cov(np.vstack([xs[cranial] - cx, ys[cranial] - cy]))
    return {'x': round(float((x1 + x2) / 2), 1), 'y': round(float(y0), 1), 'w': round(float(x2 - x1 + 1), 1), 'a': 0}


def vista(pose):
    """Vista del cap d'una pose (la mateixa regla que cabs.py): de cara, d'esquena o de tres quarts."""
    if pose.startswith(('anim_corre_cam', 'patina_cam', 'anim_xut_front', 'xut_front')): return 'front'
    if pose in ('esquena', 'def_esquena', 'esq_xut0', 'esq_xut1'): return 'esq'
    return 'tq'


REF = {'tq': 'idle', 'front': 'patina_cam_00', 'esq': 'esquena'}   # pose de referència (assets/art/cares/<pose>/base.png) de cada vista

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('entrada'); ap.add_argument('--cares', default='assets/art/cares'); ap.add_argument('--out', default='data/caps_calb.json'); ap.add_argument('--debug', default='')
    o = ap.parse_args(); res = {'refs': {}, 'poses': {}}
    for v, r in REF.items():
        res['refs'][v] = cap(os.path.join(o.cares, r, 'base.png')); print('ref', v, res['refs'][v])
    for f in sorted(glob.glob(os.path.join(o.entrada, '*.png'))):
        n = os.path.splitext(os.path.basename(f))[0]; r = cap(f)
        print(n, r)
        if r: res['poses'][n] = {'v': vista(n), **r}
        if o.debug and r:
            im = Image.open(f).convert('RGBA'); bg = Image.new('RGBA', im.size, (40, 60, 100, 255)); bg.alpha_composite(im)
            d = ImageDraw.Draw(bg); d.rectangle([r['x'] - r['w'] / 2, r['y'], r['x'] + r['w'] / 2, r['y'] + r['w'] * 1.2], outline=(255, 255, 0))
            os.makedirs(o.debug, exist_ok=True); bg.save(os.path.join(o.debug, n + '.png'))
    json.dump(res, open(o.out, 'w'), indent=1)
