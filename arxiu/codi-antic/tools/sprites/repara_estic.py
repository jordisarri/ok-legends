#!/usr/bin/env python3
"""Esborra el guant de dalt (la tercera mà, que sobra) d'una pose i reconstrueix l'estic que hi havia a sota: una banda recta de 9 px amb el perfil de l'estic
(contorn fosc, llum a dalt, ombra a baix), sobre els píxels que han quedat buits. Ús: python3 tools/sprites/repara_estic.py <pose>
Cada pose té la recta de la vora de dalt de l'estic (y = a·x + b, en px del PNG de 512) i el tram on era el guant (x0, x1)."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(__file__))
from cabs import hsv, BASE, COS

POSES = {'xut_front_carrega': (-0.457, 207.4, 224, 300)}
RESTES = {'xut_front_carrega': (222, 266, 100, 124)}   # trossos de la mà esborrada que queden sota l'estic, sobre els cabells (caixa x0, x1, y0, y1)   # recta de la vora de dalt (primera fila del contorn) de l'estic
PERFIL = [(41, 40, 40), (214, 180, 113), (252, 197, 116), (249, 183, 105), (249, 183, 105), (249, 183, 105), (249, 183, 105), (213, 134, 68), (44, 40, 36)]

def repara(f, a, b, x0, x1, resta=None, cos=True):
    im = np.array(Image.open(f).convert('RGBA')); H, S, V = hsv(im[..., :3]); A = im[..., 3] > 128
    g = A & (H > 195) & (H < 240) & (S > 0.3); lab, n = ndi.label(ndi.binary_closing(g, iterations=3))
    grans = [i + 1 for i in range(n) if (lab == i + 1).sum() > 120]
    dalt = min(grans, key=lambda i: ndi.center_of_mass(lab == i)[0])   # el guant més amunt
    im[ndi.binary_dilation(lab == dalt, iterations=4), 3] = 0
    for x in range(x0, x1):
        c = int(round(a * x + b))
        for k, col in enumerate(PERFIL):
            if im[c + k, x, 3] == 0: im[c + k, x] = (*col, 255)
    if resta:   # dits de la mà de dalt: píxels de pell sota l'estic; al cos sense cap s'esborren, a l'original es pinten de cabell
        rx0, rx1, ry0, ry1 = resta
        for y in range(ry0, ry1):
            for x in range(rx0, rx1):
                top = int(round(a * x + b))
                if y > top + 8 and im[y, x, 3] > 128 and 12 < H[y, x] < 42 and S[y, x] > 0.3: im[y, x] = (0, 0, 0, 0) if cos else (36, 28, 24, 255)
    lab2, n2 = ndi.label(im[..., 3] > 0, structure=np.ones((3, 3)))
    for i in range(1, n2 + 1):
        m = lab2 == i
        if m.sum() < 120: im[m, 3] = 0   # taques soltes (píxels aïllats de la retallada del cap)
    Image.fromarray(im).save(f)

if __name__ == '__main__':
    for pose in sys.argv[1:] or POSES:
        a, b, x0, x1 = POSES[pose]
        for f in (os.path.join(COS, f'sc_{pose}.png'), os.path.join(BASE, f'{pose}.png')):
            repara(f, a, b, x0, x1, RESTES.get(pose), f.startswith(COS)); print('reparat', f)
