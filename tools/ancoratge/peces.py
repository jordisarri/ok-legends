#!/usr/bin/env python3
"""Converteix els PNG de pentinats i barbes (fons blanc, 1024 px) en peces transparents retallades (max 512 px) i en desa
l'ancoratge a manifest.json. Ús: python3 tools/ancoratge/peces.py <carpeta_raw> <carpeta_sortida>
Manifest per peça: w,h (px), ax,ay (punt d'ancoratge dins la peça: coroní per als cabells, punta de la barbeta per a les barbes),
cw (amplada del cap dins la peça, en px, aproximada)."""
import sys, os, glob, json
import numpy as np
from PIL import Image

# amplada del cap com a fracció de l'amplada de la peça
CAP_FRAC = {'curt': .86, 'serrells': .82, 'arrissat': .62, 'llarg': .85, 'cua': .8}
CRESTA = {'front': .38, 'tq': 1.0, 'perfil': .9, 'esq': .4}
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
            cf = CRESTA[vista] if estil == 'cresta' else CAP_FRAC[estil]
            cw = w * cf
        else:
            ys, xs = np.where(al); y0 = ys.max(); fila = xs[ys > y0 - max(3, h * 0.04)]
            ax = float(fila.mean()); ay = float(y0); cw = w * BARBA[vista]
        im.save(os.path.join(dst, n + '.png'), optimize=True)
        man[n] = {'t': tipus, 'e': estil, 'v': vista, 'w': w, 'h': h, 'ax': round(ax, 1), 'ay': round(ay, 1), 'cw': round(cw, 1)}
    json.dump(man, open(os.path.join(dst, 'manifest.json'), 'w'), indent=1)
    print(len(man), 'peces')
