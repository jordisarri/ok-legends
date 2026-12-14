"""
Treu el fons blanc que queda enganxat a la vora d'un sprite (p. ex. entre les punxes dels cabells): els píxels clars i poc
saturats connectats amb la zona transparent, només dins una franja de dalt (el cap), passen a transparents. El blanc tancat
per la línia negra (ulls, dents, dorsal) no s'hi connecta i es queda.

Ús: python vores_blanques.py <png> [--rect x,y,w,h] [--franja 0.45] [--aplica]
    --rect: zona dins el PNG (un fotograma d'un atles); per defecte tota la imatge.
    --franja: fracció de dalt de la zona que es revisa (per defecte 0,45: el cap).
Sense --aplica, només diu quants píxels canviaria.
"""
import argparse
from collections import deque

import numpy as np
from PIL import Image

LLUM = 185      # mínim del canal més fosc perquè un píxel compti com a «blanc de fons»
SAT = 40        # diferència màxima entre canals (poc saturat)


def neteja(rgba: np.ndarray, franja: float) -> int:
    """Fa transparents els píxels clars connectats amb la transparència a la franja de dalt; retorna quants n'ha canviat."""
    h, w, _ = rgba.shape
    hmax = int(h * franja)
    rgb = rgba[..., :3].astype(int)
    clar = (rgb.min(2) >= LLUM) & ((rgb.max(2) - rgb.min(2)) <= SAT) & (rgba[..., 3] > 0)
    transp = rgba[..., 3] < 40
    vist = np.zeros((h, w), bool)
    q = deque()
    for y in range(hmax):
        for x in range(w):
            if clar[y, x] and not vist[y, x]:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if not (0 <= nx < w and 0 <= ny < h) or transp[ny, nx]:
                        vist[y, x] = True; q.append((x, y)); break
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < hmax and clar[ny, nx] and not vist[ny, nx]:
                vist[ny, nx] = True; q.append((nx, ny))
    rgba[vist, 3] = 0
    return int(vist.sum())


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('png'); ap.add_argument('--rect'); ap.add_argument('--franja', type=float, default=0.45); ap.add_argument('--aplica', action='store_true')
    a = ap.parse_args()
    im = np.array(Image.open(a.png).convert('RGBA'))
    x, y, w, h = map(int, a.rect.split(',')) if a.rect else (0, 0, im.shape[1], im.shape[0])
    zona = im[y:y + h, x:x + w].copy()
    n = neteja(zona, a.franja)
    print(f'{a.png} {a.rect or "sencer"}: {n} píxels de fons blanc a la vora')
    if a.aplica and n:
        im[y:y + h, x:x + w] = zona
        Image.fromarray(im).save(a.png)


if __name__ == '__main__':
    main()
