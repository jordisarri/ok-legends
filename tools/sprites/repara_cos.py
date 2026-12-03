#!/usr/bin/env python3
"""Repara els cossos sense cap (assets/art/manga/cos/sc_<pose>.png) de les poses on una mà, un guant o l'estic passen per davant o per darrere del cap:
`cabs.py` esborra tot el rectangle del cap i s'emporta part del guant i de l'estic. Aquí es recuperen de l'original els píxels que són a prop d'un guant
(dins la zona del cap, fora de l'el·lipse del cap pròpiament dit). Només escriu els `sc_*.png` que canvien. Ús: python tools/sprites/repara_cos.py [pose ...]"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(__file__))
from cabs import hsv, BASE, COS, ARREL

def main():
    caps = json.load(open(os.path.join(ARREL, 'data', 'caps.json')))['poses']
    poses = sys.argv[1:] or sorted(caps)
    for pose in poses:
        if pose not in caps: continue
        o = np.array(Image.open(os.path.join(BASE, pose + '.png')).convert('RGBA')); sc = np.array(Image.open(os.path.join(COS, f'sc_{pose}.png')).convert('RGBA'))
        d = caps[pose]; x, y, w = d['x'], d['y'], d['w']
        H, S, V = hsv(o[..., :3]); A = o[..., 3] > 128
        guant = A & (H > 195) & (H < 240) & (S > 0.3)
        prop = ndi.binary_dilation(guant, iterations=16); molt_prop = ndi.binary_dilation(guant, iterations=2)
        yy, xx = np.mgrid[0:o.shape[0], 0:o.shape[1]]
        cy = y + 0.2 * w; nucli = ((xx - x) / (0.62 * w)) ** 2 + ((yy - cy) / (0.85 * w)) ** 2 < 1
        fosc = V < 0.32
        rec = A & (sc[..., 3] == 0) & (molt_prop | ((~nucli | (yy < y + 0.3 * w)) & prop & ~fosc & (S > 0.15)))   # el guant (i el seu contorn) es recupera sempre; l'estic i la mà, només fora de l'el·lipse del cap
        if rec.sum() < 5: continue
        sc[rec] = o[rec]
        Image.fromarray(sc).save(os.path.join(COS, f'sc_{pose}.png')); print(pose, int(rec.sum()))

if __name__ == '__main__': main()
