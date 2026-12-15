"""Pics blancs/grisos al cabell: petits residus clars (de la retirada del fons) entre les punxes o dins del cabell negre. Se'n treuen els
components clars petits que NO toquen la pell (els ulls, els dents i les orelles sí en toquen, i es queden) a la franja de dalt del cos.

Ús: python tools/asset-pipeline/pics_cabell.py <atles.png> <atles.json> <prefix> [--aplica] [--png <carpeta>]
"""
import argparse, json
import numpy as np
from PIL import Image
from scipy import ndimage

def es_pell(z):
    r, g, b = [z[..., i].astype(int) for i in range(3)]
    return (z[..., 3] > 128) & (r > 190) & (g > 120) & (g < 215) & (b > 80) & (b < 190) & (r - b > 35)

def neteja(z: np.ndarray, franja: float = 0.3, maxim: int = 40) -> int:
    h = z.shape[0]; zona = np.zeros(z.shape[:2], bool); zona[:max(1, int(h * franja))] = True
    rgb = z[..., :3].astype(int)
    clar = (rgb.min(2) >= 140) & ((rgb.max(2) - rgb.min(2)) <= 50) & (z[..., 3] > 0) & zona
    pell = ndimage.binary_dilation(es_pell(z), iterations=3)
    lab, n = ndimage.label(clar, structure=np.ones((3, 3)))
    fora = np.zeros(clar.shape, bool); tot = 0
    for i in range(1, n + 1):
        c = lab == i; a = int(c.sum())
        if a <= maxim and not (c & pell).any(): fora |= c; tot += a
    z[ndimage.binary_dilation(fora) & (rgb.min(2) >= 120), 3] = 0
    return tot

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('png'); ap.add_argument('json'); ap.add_argument('prefix'); ap.add_argument('--aplica', action='store_true')
    a = ap.parse_args()
    at = np.array(Image.open(a.png).convert('RGBA')); j = json.load(open(a.json))
    for k, v in j['frames'].items():
        if not k.startswith(a.prefix) or 'retrat' in k: continue
        f = v['frame']; z = at[f['y']:f['y'] + f['h'], f['x']:f['x'] + f['w']]
        print(k, neteja(z))
    if a.aplica: Image.fromarray(at).save(a.png)
