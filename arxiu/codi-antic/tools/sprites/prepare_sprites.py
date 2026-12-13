#!/usr/bin/env python3
"""Prepara els sprites generats (PNG sobre fons blanc) per al joc: fons transparent, vores netes, escala comuna i peus alineats.

Ús:
    python3 tools/sprites/prepare_sprites.py <carpeta_entrada> <carpeta_sortida> [--size 512] [--centre cau,dive] [--xarxa porteria]

Què fa, per a cada PNG:
  1. Treu el fons blanc amb un flood-fill des de les vores i els forats blancs grans entre braç i tors (les rodes, els ulls i
     altres blancs petits del personatge es queden).
  2. Neteja la franja blanca de les vores suavitzades (desbarreja el blanc) perquè no hi hagi halo sobre fons foscos.
  3. Redueix tots els sprites amb el MATEIX factor (size/mida original), de manera que les poses conserven l'escala relativa.
  4. Col·loca cada sprite al quadre size x size, centrat horitzontalment i amb el punt més baix (els patins) a la línia base
     (92% de l'alçada). Les poses d'aire (`cau`, `dive`...) es centren verticalment (--centre).
  5. Escriu un manifest.json amb el quadre de cada sprite (bbox dins del quadre) perquè el joc pugui alinear-los.
Només fa servir numpy i Pillow.
"""
import argparse, json, os, sys
import numpy as np
from PIL import Image

BLANC = 232      # un píxel és «blanc de fons» si les tres components són >= BLANC
BASE = 0.92      # línia base dels peus (fracció de l'alçada)
BUIT_MIN = 1200  # àrea mínima (px a 1024) d'un forat blanc TANCAT dins el personatge perquè es consideri fons (entre braç i tors...); rodes i ulls són més petits


def flood_fons(blanc: np.ndarray) -> np.ndarray:
    """Píxels blancs connectats a la vora (flood-fill per segments, sense scipy)."""
    h, w = blanc.shape
    vist = np.zeros_like(blanc)
    pila = [(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)]
    while pila:
        x, y = pila.pop()
        if vist[y, x] or not blanc[y, x]:
            continue
        a = x
        while a > 0 and blanc[y, a - 1] and not vist[y, a - 1]:
            a -= 1
        b = x
        while b < w - 1 and blanc[y, b + 1] and not vist[y, b + 1]:
            b += 1
        vist[y, a:b + 1] = True
        for ny in (y - 1, y + 1):
            if 0 <= ny < h:
                fila = blanc[ny, a:b + 1] & ~vist[ny, a:b + 1]
                if fila.any():
                    # un seed per cada tram de la fila veïna
                    xs = np.flatnonzero(fila) + a
                    ant = -2
                    for xx in xs:
                        if xx != ant + 1:
                            pila.append((int(xx), ny))
                        ant = int(xx)
    return vist


def forats_grans(blanc: np.ndarray, fons: np.ndarray, area_min: float, area_baix: float = 0, y_cap: float = 0.33) -> np.ndarray:
    """Zones blanques TANCADES (no connectades a la vora) prou grans per ser fons que es veu entre braç i tors, cames, etc."""
    resta = blanc & ~fons
    h, w = resta.shape
    vist = np.zeros_like(resta)
    gran = np.zeros_like(resta)
    fig = np.nonzero((~fons).any(axis=1))[0]
    y_top, y_alt = (int(fig[0]), int(fig[-1] - fig[0] + 1)) if len(fig) else (0, h)
    for y0, x0 in zip(*np.nonzero(resta)):
        if vist[y0, x0]:
            continue
        pila, px = [(int(x0), int(y0))], []
        while pila:
            x, y = pila.pop()
            if x < 0 or y < 0 or x >= w or y >= h or vist[y, x] or not resta[y, x]:
                continue
            vist[y, x] = True; px.append((y, x))
            pila += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
        cy = sum(p[0] for p in px) / len(px)
        if len(px) >= (area_baix if area_baix and cy > y_top + y_cap * y_alt else area_min):   # sota el cap el llindar és més baix: els petits forats entre braços i cames són fons (els ulls i les dents, al cap, no)
            ys, xs = zip(*px); gran[list(ys), list(xs)] = True
    return gran


def treu_fons(rgb: np.ndarray, buit_min: float = BUIT_MIN, buit_baix: float = 0) -> np.ndarray:
    """RGB (h, w, 3) uint8 → RGBA amb el fons transparent i les vores desbarrejades del blanc."""
    blanc = (rgb >= BLANC).all(axis=2)
    fons = flood_fons(blanc)
    if buit_min > 0:
        fons = fons | forats_grans(blanc, fons, buit_min * (rgb.shape[1] / 1024.0) ** 2, buit_baix * (rgb.shape[1] / 1024.0) ** 2)
    alfa = (~fons).astype(np.float32)
    img = rgb.astype(np.float32)
    # dues passades sobre la franja de vora: estima l'alfa pel que s'allunya del blanc i recupera el color del contorn
    for _ in range(2):
        veí = np.zeros_like(fons)
        veí[1:, :] |= fons[:-1, :]; veí[:-1, :] |= fons[1:, :]; veí[:, 1:] |= fons[:, :-1]; veí[:, :-1] |= fons[:, 1:]
        vora = veí & ~fons & (alfa > 0)
        mx = img.max(axis=2)
        a = np.clip((255.0 - mx) / (255.0 - 40.0), 0.0, 1.0)         # 40 ≈ el valor del contorn fosc
        a = np.where(vora, np.maximum(a, 0.25), alfa)
        for k in range(3):
            c = np.where(vora, (img[..., k] - (1 - a) * 255.0) / np.maximum(a, 0.25), img[..., k])
            img[..., k] = np.clip(c, 0, 255)
        alfa = np.where(vora, a, alfa)
        fons = fons | (alfa <= 0.0)
    out = np.dstack([img, alfa * 255.0]).clip(0, 255).astype(np.uint8)
    return out


def blanc_a_alfa(rgb: np.ndarray, fosc: int = 90) -> np.ndarray:
    """Per a objectes amb xarxa (porteries): el blanc passa a transparent a TOT el quadre (no només des de la vora), de manera que la
    xarxa queda translúcida i el marc opac. L'alfa surt de com s'allunya el píxel del blanc; `fosc` és el valor mínim d'un color
    «ple» (el marc taronja), que queda a alfa 1."""
    img = rgb.astype(np.float32)
    mn = img.min(axis=2)
    a = np.clip((255.0 - mn) / (255.0 - fosc), 0.0, 1.0)
    out = np.zeros(rgb.shape[:2] + (4,), np.float32)
    for k in range(3):
        out[..., k] = np.clip((img[..., k] - (1 - a) * 255.0) / np.maximum(a, 1e-3), 0, 255)
    out[..., 3] = a * 255.0
    return out.astype(np.uint8)


def prepara(path: str, mida: int, centre: bool, xarxa: bool = False, buit_min: float = BUIT_MIN) -> tuple[Image.Image, dict]:
    src = Image.open(path).convert('RGB')
    rgba = Image.fromarray(blanc_a_alfa(np.asarray(src)) if xarxa else treu_fons(np.asarray(src), buit_min), 'RGBA')
    f = mida / src.width
    rgba = rgba.resize((round(src.width * f), round(src.height * f)), Image.LANCZOS)
    bb = rgba.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    if not bb:
        raise SystemExit(f'{path}: sprite buit')
    ret = rgba.crop(bb)
    quadre = Image.new('RGBA', (mida, mida), (0, 0, 0, 0))
    x = (mida - ret.width) // 2
    y = (mida - ret.height) // 2 if centre else int(mida * BASE) - ret.height
    quadre.alpha_composite(ret, (x, max(0, y)))
    return quadre, {'bbox': [x, max(0, y), x + ret.width, max(0, y) + ret.height], 'ancora': 'centre' if centre else 'peus', 'escala': round(f, 4)}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('entrada'); ap.add_argument('sortida')
    ap.add_argument('--size', type=int, default=512)
    ap.add_argument('--buit-min', type=float, default=BUIT_MIN, help="àrea mínima d'un forat blanc tancat per eliminar-lo (0 = no n'elimina cap; cal 0 al porter, que té les guardes blanques)")
    ap.add_argument('--xarxa', default='', help='noms (subcadenes) que es tracten com a objectes amb xarxa: el blanc és transparent a tot el quadre')
    ap.add_argument('--centre', default='cau,dive', help='noms (sense extensió) que es centren verticalment en lloc d\'alinear els peus')
    a = ap.parse_args()
    centrats = set(s for s in a.centre.split(',') if s)
    xarxes = [s for s in a.xarxa.split(',') if s]
    os.makedirs(a.sortida, exist_ok=True)
    manifest = {}
    for nom in sorted(os.listdir(a.entrada)):
        if not nom.lower().endswith('.png'):
            continue
        base = nom[:-4]
        im, info = prepara(os.path.join(a.entrada, nom), a.size, any(c in base for c in centrats), any(x in base for x in xarxes), a.buit_min)
        im.save(os.path.join(a.sortida, nom)); manifest[base] = info
        print(f'{nom}: {info["ancora"]} {info["bbox"]}')
    with open(os.path.join(a.sortida, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)


if __name__ == '__main__':
    main()
