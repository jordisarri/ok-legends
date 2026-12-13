"""Fa transparents els forats de fons blanc que queden tancats dins dels sprites (entre el braç i el cos, l'estic i la cama...).

El batch només treu el fons blanc connectat a la vora; els trossos tancats queden blancs i al joc es veuen com a espais blancs.
L'opció `enclosedHoles` del batch no serveix aquí: es menjaria blancs bons (les cames del porter, els dorsals).

Ús (des de l'arrel del repo):
    python3 spritesheet-studio/tools/treu_forats.py [--mostra sortida.png] fitxer.png ...

Regla: un component de píxels gairebé blancs (canal mínim >= LLINDAR) de més de MINIM píxels és un forat; es fa transparent amb
la seva vora antialiasada. No el passis als primers plans (retrat, celebrar: dents i ulls) ni a les poses d'esquena de l'Alpicat
(dorsal blanc). Als comodins la màscara de l'equipació és magenta i cian, així que el blanc pur que hi queda sempre és forat.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

LLINDAR = 244
MINIM = 150


def forats(a: np.ndarray) -> np.ndarray:
    """Màscara dels forats blancs d'una imatge RGBA (enters)."""
    wh = (a[..., 3] > 200) & (a[..., :3].min(-1) >= LLINDAR)
    lab, n = ndimage.label(wh)
    if n == 0:
        return np.zeros(wh.shape, bool)
    sz = ndimage.sum(wh, lab, range(1, n + 1))
    return np.isin(lab, [i + 1 for i in range(n) if sz[i] > MINIM])


def neteja(cami: str) -> int:
    """Treu els forats d'un fitxer (el reescriu). Retorna quants píxels ha fet transparents."""
    a = np.array(Image.open(cami).convert('RGBA'))
    m = forats(a.astype(int))
    if not m.any():
        return 0
    clar = (a[..., :3].min(-1) > 200) & (a[..., 3] > 0)
    vora = ndimage.binary_dilation(m, iterations=2) & clar
    a[m | vora, 3] = 0
    Image.fromarray(a).save(cami)
    return int((m | vora).sum())


def mostra(sortida: str, fitxers: list) -> None:
    """Full de contactes amb els forats en magenta, sense tocar els fitxers."""
    out = Image.new('RGB', (260 * len(fitxers), 300), (0, 90, 0))
    for i, f in enumerate(fitxers):
        im = Image.open(f).convert('RGBA')
        a = np.array(im)
        a[forats(a.astype(int))] = [255, 0, 255, 255]
        fons = Image.new('RGBA', im.size, (0, 90, 0, 255))
        fons.alpha_composite(Image.fromarray(a))
        fons.thumbnail((300, 300))
        out.paste(fons.convert('RGB'), (i * 260 - 20, 0))
    out.save(sortida)


if __name__ == '__main__':
    args = sys.argv[1:]
    if args[:1] == ['--mostra']:
        mostra(args[1], args[2:])
    else:
        for f in args:
            n = neteja(f)
            if n:
                print('net', f, n)
