#!/usr/bin/env python3
"""Converteix els PNG de pentinats i barbes (fons blanc, 1024 px) en peces transparents retallades (max 512 px) i en desa
l'ancoratge a manifest.json. Ús: python3 tools/ancoratge/peces.py <carpeta_raw> <carpeta_sortida>
Manifest per peça: w,h (px), ax,ay (punt d'ancoratge dins la peça: coroní per als cabells, punta de la barbeta per a les barbes),
cw (amplada del cap dins la peça, en px, aproximada)."""
import sys, os, glob, json
import numpy as np
from PIL import Image

# amplada del cap com a fracció de l'amplada de la peça
CAP_FRAC = {'curt': .92, 'despentinat': .82, 'mitja': .88}
# estils amb capa del darrere (la peça sencera, que es dibuixa SOTA el cap) i capa del davant `_f` (la mateixa peça amb la zona de la cara buidada)
SPLIT = {'despentinat', 'mitja'}
# zona de la cara buidada: (centre x com a fracció de l'amplada, radi x com a fracció de l'amplada del cap, inici y com a fracció de l'alçada del cap, comptada des del coroní)
CARA = {'front': (.5, .42, .56), 'tq': (.58, .40, .56), 'perfil': (.68, .30, .56)}
BARBA = {'front': .96, 'tq': .85, 'perfil': .8}

def treu_blanc(im):
    a = np.array(im.convert('RGB')).astype(float); w = a.min(axis=2)
    al = np.clip((250 - w) / 25.0, 0, 1)
    out = np.dstack([a.astype(np.uint8), (al * 255).astype(np.uint8)])
    return Image.fromarray(out, 'RGBA')

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True); man = {}
    for f in sorted(glob.glob(os.path.join(src, '*.png'))):
        n = os.path.splitext(os.path.basename(f))[0]
        tipus, estil, vista = n.split('_', 2) if n.count('_') >= 2 else (n.split('_')[0], '', n.split('_')[1])
        im = treu_blanc(Image.open(f)); bb = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox(); im = im.crop(bb)
        k = 512 / max(im.size)
        if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        w, h = im.size; al = np.array(im.getchannel('A')) > 40
        if tipus == 'h':
            ax = w / 2; ay = h * 0.08
            cw = w * CAP_FRAC[estil]
        else:
            ys, xs = np.where(al); y0 = ys.max(); fila = xs[ys > y0 - max(3, h * 0.04)]
            ax = float(fila.mean()); ay = float(y0); cw = w * BARBA[vista]
        im.save(os.path.join(dst, n + '.png'), optimize=True)
        if tipus == 'h' and estil in SPLIT and vista in CARA:
            fx, fr, fy = CARA[vista]; yy, xx = np.mgrid[0:h, 0:w]
            top = ay + fy * 1.15 * cw; ry = max(8.0, (h - top) * 1.3)   # el cap fa 1,15 cops la seva amplada; el serrell ha de quedar fins a les celles
            dins = ((xx - fx * w) / (fr * cw)) ** 2 + ((yy - (top + ry)) / ry) ** 2 < 1
            a2 = np.array(im); a2[dins, 3] = 0; Image.fromarray(a2, 'RGBA').save(os.path.join(dst, n + '_f.png'), optimize=True)
            man[n + '_f'] = {'t': tipus, 'e': estil, 'v': vista, 'w': w, 'h': h, 'ax': round(ax, 1), 'ay': round(ay, 1), 'cw': round(cw, 1)}
        man[n] = {'t': tipus, 'e': estil, 'v': vista, 'w': w, 'h': h, 'ax': round(ax, 1), 'ay': round(ay, 1), 'cw': round(cw, 1)}
    json.dump(man, open(os.path.join(dst, 'manifest.json'), 'w'), indent=1)
    print(len(man), 'peces')
