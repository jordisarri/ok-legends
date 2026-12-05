#!/usr/bin/env python3
"""Prepara l'eina d'ancoratge de cabells/barba sobre els jugadors calbs.
Genera a <out>/: img/*.jpg (poses a 512 px i fulls d'animacio a 1024 px, fons blanc) i init.json (proposta automatica de cap per fotograma).
Coordenades: fraccions del costat del fotograma (0..1). Ús: python3 tools/ancoratge/build.py <out>"""
import sys, os, glob, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'sprites'))
from scipy import ndimage as ndi

def pell(a):
    r, g, b, al = [a[..., i].astype(float) for i in range(4)]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    s = d / np.maximum(mx, 1)
    return (al > 200) & (h > 14) & (h < 42) & (s > 0.28) & (s < 0.8) & (mx > 170)

def cap(im):
    a = np.array(im.convert('RGBA'))
    n = a.shape[0]
    m = ndi.binary_closing(ndi.binary_opening(pell(a), iterations=1), iterations=3)
    lab, k = ndi.label(m); millor = None
    for i in range(1, k + 1):
        ys, xs = np.where(lab == i)
        if len(ys) < 1200 * (n / 1024) ** 2: continue
        w, h = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
        fill = len(ys) / (w * h)
        if not (0.75 < h / w < 1.9 and fill > 0.5): continue
        p = len(ys) * fill ** 2 - 2 * ys.min()
        if millor is None or p > millor[0]: millor = (p, i)
    if not millor: return None
    ys, xs = np.where(lab == millor[1]); y0 = ys.min()
    cr = ys < y0 + 0.62 * (ys.max() - y0 + 1)
    x1, x2 = xs[cr].min(), xs[cr].max()
    return (x1 + x2) / 2 / n, y0 / n, (x2 - x1 + 1) / n

def vista(nom):
    if any(nom.startswith(p) for p in ('anim_corre_cam', 'anim_patina_cam', 'anim_xut_front', 'patina_cam', 'xut_front', 'front_alt', 'celebra', 'cau', 'defensa')): return 'front'
    if nom in ('esquena', 'def_esquena', 'esq_xut0', 'esq_xut1'): return 'esq'
    return 'tq'

def blanc(im):
    im = im.convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im); return bg.convert('RGB')

def guarda_init(res, clau, nom, c):
    v = vista(nom)
    if c: x, y, w = c; res[clau] = {'v': v, 'hx': round(x, 4), 'hy': round(y, 4), 'w': round(w, 4), 'a': 0, 'bx': round(x, 4), 'by': round(y + w * 1.15, 4), 'auto': True}
    else: res[clau] = {'v': v, 'hx': 0.5, 'hy': 0.2, 'w': 0.2, 'a': 0, 'bx': 0.5, 'by': 0.43, 'auto': False}

if __name__ == '__main__':
    out = sys.argv[1]; arrel = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'art', 'nou_calb')
    os.makedirs(os.path.join(out, 'img'), exist_ok=True); res = {}; llista = {'poses': [], 'anims': []}
    for f in sorted(glob.glob(os.path.join(arrel, 'raw', '*.png'))):
        n = os.path.splitext(os.path.basename(f))[0]; im = Image.open(f).convert('RGBA')
        a = np.array(im); blanc_px = (a[..., :3].min(axis=2) > 245); a[..., 3] = np.where(blanc_px, 0, 255); rgba = Image.fromarray(a)
        guarda_init(res, 'pose__' + n, n, cap(rgba))
        blanc(im).resize((512, 512), Image.LANCZOS).save(os.path.join(out, 'img', 'pose__%s.jpg' % n), quality=88); llista['poses'].append(n)
    for f in sorted(glob.glob(os.path.join(arrel, 'anim', 'anim_*.png'))):
        n = os.path.splitext(os.path.basename(f))[0]; im = Image.open(f).convert('RGBA'); W, H = im.size; fw = W // 4; nf = (H // fw) * 4
        for i in range(nf):
            r, c = divmod(i, 4); fr = im.crop((c * fw, r * fw, (c + 1) * fw, (r + 1) * fw)); guarda_init(res, '%s__%d' % (n, i), n, cap(fr))
        blanc(im).resize((1024, 1024 * H // W), Image.LANCZOS).save(os.path.join(out, 'img', n + '.jpg'), quality=85); llista['anims'].append({'n': n, 'frames': nf})
    json.dump({'llista': llista, 'init': res}, open(os.path.join(out, 'init.json'), 'w'), separators=(',', ':'))
    print(len(res), 'fotogrames', sum(1 for v in res.values() if v['auto']), 'amb cap detectat')
