#!/usr/bin/env python3
"""Prepara les poses manga per combinació de cabell i barba (assets/art/poses_manga/<combo>/<pose>.png, 1024 px sobre blanc) per al joc.

Ús:
    python3 tools/sprites/prepara_cap.py [entrada=assets/art/poses_manga] [sortida=assets/art/manga_cap] [combo ...]

Per a cada pose escriu a <sortida>/<combo>/:
  - <pose>.png       sprite de 512 x 512 (fons transparent, mateixa escala per a totes les poses, peus a la línia base, centrat com tools/sprites/prepare_sprites.py)
  - <pose>_pelo.png  capa de cabells i barba en verd pla (#00FF00 amb ombres verd fosc), que el joc tenyeix amb el color de cada jugador (ui/CapesPng.ts: tintaCapa)
  - manifest.json    punta de l'estic (px de 512) de cada pose lateral i centre de la samarreta de les vistes d'esquena, mesurats sobre la imatge
La capa és la mateixa imatge (no un dibuix a part): al joc es pinta sobre el sprite, de manera que no queden forats.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prepare_sprites import treu_fons, BASE, BUIT_MIN  # noqa: E402

MIDA = 512
FACTOR = 0.5 * 0.93          # les poses noves omplen tot el quadre de 1024: es redueixen perquè el personatge faci la mateixa alçada que l'art anterior
CENTRAR: set[str] = set()    # poses que es centrarien verticalment en lloc d'alinear els peus (cap: fins i tot `cau` i `celebra` van alineades pel punt més baix)
FINA: set[str] = set()   # combinacions amb barba fina: màscara amb obertura més petita (cap per ara)
SENSE_PELO = {'calb0', 'calb3', 'calbc'}   # calbs: sense barba, amb ombrejat de 3 dies o amb barba curta fina (la màscara no la separa bé de celles i rodes): es queden tal com estan dibuixats
LATERALS = {'idle', 'patina_1', 'patina_2', 'patina_3', 'driblat', 'xut_pala_copeja', 'intercepta'}   # el punt més a la dreta és la fulla de l'estic


def hsv(rgb: np.ndarray):
    x = rgb.astype(np.float32) / 255.0
    mx, mn = x.max(axis=2), x.min(axis=2); d = mx - mn
    r, g, b = x[..., 0], x[..., 1], x[..., 2]
    h = np.zeros_like(mx)
    m = d > 1e-6
    h = np.where(m & (mx == r), ((g - b) / np.maximum(d, 1e-6)) % 6, h)
    h = np.where(m & (mx == g), (b - r) / np.maximum(d, 1e-6) + 2, h)
    h = np.where(m & (mx == b), (r - g) / np.maximum(d, 1e-6) + 4, h)
    return h * 60.0, np.where(mx > 0, d / np.maximum(mx, 1e-6), 0), mx


def mascara_pelo(rgba: np.ndarray, obertura: int = 7, area_min: int = 2500, radi: int = 220, dalt: bool = False) -> np.ndarray:
    """Cabells i barba: píxels foscos o bruns (no guants blaus, samarreta, genolleres...) que formen una massa gruixuda (els contorns, les celles i els ulls són fins i no hi entren)."""
    h, s, v = hsv(rgba[..., :3]); viu = rgba[..., 3] > 128
    bru = (h >= 8) & (h <= 45) & (s > 0.3) & (v < 0.62)
    negre = v < 0.22
    fosc = viu & (bru | negre)
    obert = ndi.binary_opening(fosc, iterations=obertura)
    lab, n = ndi.label(obert)
    if n == 0:
        return np.zeros_like(fosc)
    area = ndi.sum(obert, lab, range(1, n + 1))
    grans = [i + 1 for i, a in enumerate(area) if a >= area_min]
    if not grans:
        return np.zeros_like(fosc)
    cm = ndi.center_of_mass(obert, lab, grans)
    if dalt:   # el bloc més gran de la meitat de dalt de la figura (la barba: ni les celles, que són més petites, ni les rodes, que són a baix)
        ys = np.where(viu.any(axis=1))[0]; mig = (ys.min() + ys.max()) / 2
        alts = [k for k, c in enumerate(cm) if c[0] < mig] or list(range(len(cm)))
        gran = max(alts, key=lambda k: area[grans[k] - 1])
    else:
        gran = int(np.argmax([area[i - 1] for i in grans]))
    # només el que és a prop de la massa més gran (el cap): la barba i els flocs sí, un patí fosc no
    prop = [g for g, c in zip(grans, cm) if np.hypot(c[0] - cm[gran][0], c[1] - cm[gran][1]) < radi]
    mantén = np.isin(lab, prop)
    m = (ndi.binary_dilation(mantén, iterations=9) & fosc) | mantén
    m = ndi.binary_closing(m, iterations=3)
    return ndi.binary_fill_holes(m) & viu


def capa_verda(rgba: np.ndarray, m: np.ndarray) -> np.ndarray:
    """RGBA verd pla amb l'ombrejat del pèl (valor relatiu al seu percentil 90) a la zona de la màscara."""
    _, _, v = hsv(rgba[..., :3])
    ref = max(float(np.percentile(v[m], 90)), 0.12)
    val = np.clip(0.95 * v / ref, 0.22, 0.95)
    mitja = float(val[m].mean())
    if mitja < 0.55:  # pèl molt fosc a l'original: puja el nivell perquè el to s'apliqui igual que a la resta de poses
        val = np.clip(val * 0.58 / mitja, 0.22, 1.0)
    out = np.zeros(rgba.shape, np.float32)
    out[..., 1] = val * 255.0; out[..., 0] = val * 40.0; out[..., 2] = val * 20.0
    out[..., 3] = np.where(m, rgba[..., 3], 0)
    return out.clip(0, 255).astype(np.uint8)


def prepara(path: str, centre: bool, pelo: bool = True, fina: bool = False, primer_pla: bool = False, pose_nom: str = ''):
    src = Image.open(path).convert('RGB')
    rgba = treu_fons(np.asarray(src), 0 if primer_pla else BUIT_MIN, 0 if (primer_pla or pose_nom.startswith(('cau', 'celebra'))) else 150)   # primer pla: sense «forats grans» (les dents blanques de la boca oberta no han de quedar transparents)
    m = (mascara_pelo(rgba, 2, 250, 70, True) if fina else mascara_pelo(rgba)) if pelo else np.zeros(rgba.shape[:2], bool)
    capa = capa_verda(rgba, m) if m.sum() > 300 else None
    n = round(src.width * FACTOR)
    a = Image.fromarray(rgba, 'RGBA').resize((n, n), Image.LANCZOS)
    c = Image.fromarray(capa, 'RGBA').resize((n, n), Image.LANCZOS) if capa is not None else None
    bb = a.getchannel('A').point(lambda t: 255 if t > 24 else 0).getbbox()
    x = (MIDA - (bb[2] - bb[0])) // 2 - bb[0]
    y = ((MIDA - (bb[3] - bb[1])) // 2 if centre else int(MIDA * BASE) - (bb[3] - bb[1])) - bb[1]
    quadre = Image.new('RGBA', (MIDA, MIDA)); quadre.paste(a, (x, y), a)
    quadre_c = None
    if c is not None:
        quadre_c = Image.new('RGBA', (MIDA, MIDA)); quadre_c.paste(c, (x, y), c)
    return quadre, quadre_c


def punta_dreta(im: Image.Image) -> list[int]:
    m = np.asarray(im)[..., 3] > 128
    ys, xs = np.where(m); xm = int(xs.max())
    fila = np.where(m[:, xm - 6:xm + 1].any(axis=1))[0]
    return [xm - 8, int(fila.mean())]


def centre_samarreta(im: Image.Image) -> list[int]:
    """Centre de la samarreta (magenta) d'una vista d'esquena, px de 512: aquí el joc hi dibuixa el número del jugador."""
    a = np.asarray(im); h, s, v = hsv(a[..., :3])
    m = (a[..., 3] > 128) & (h >= 285) & (h <= 335) & (s > 0.5) & (v > 0.45)
    ys, xs = np.where(m)
    return [int(np.median(xs)), int(np.percentile(ys, 40))]


def main() -> None:
    ent = sys.argv[1] if len(sys.argv) > 1 else 'assets/art/poses_manga'
    sort = sys.argv[2] if len(sys.argv) > 2 else 'assets/art/manga_cap'
    nomes = sys.argv[3:]   # opcional: només aquestes combinacions
    for combo in sorted(os.listdir(ent)):
        if nomes and combo not in nomes:
            continue
        os.makedirs(f'{sort}/{combo}', exist_ok=True)
        nomes_pose = set(filter(None, os.environ.get('POSES', '').split(',')))   # POSES=celebra_puny,...: només aquestes poses (la resta del manifest es conserva)
        man = json.load(open(f'{sort}/{combo}/manifest.json')) if nomes_pose and os.path.exists(f'{sort}/{combo}/manifest.json') else {}
        for f in sorted(os.listdir(f'{ent}/{combo}')):
            if not f.endswith('.png'):
                continue
            pose = f[:-4]
            if nomes_pose and pose not in nomes_pose:
                continue
            im, capa = prepara(f'{ent}/{combo}/{f}', pose in CENTRAR, combo not in SENSE_PELO, combo in FINA, pose.startswith('celebra_puny'), pose)
            im.save(f'{sort}/{combo}/{pose}.png', optimize=True)
            if capa is not None:
                capa.save(f'{sort}/{combo}/{pose}_pelo.png', optimize=True)
            else:
                p = f'{sort}/{combo}/{pose}_pelo.png'
                if os.path.exists(p): os.remove(p)
            man[pose] = {'pelo': capa is not None}
            if pose in ('esquena', 'esq_xut0', 'esq_xut1'):
                man[pose]['num'] = centre_samarreta(im)
            if pose in LATERALS:
                man[pose]['punta'] = punta_dreta(im)
        json.dump(man, open(f'{sort}/{combo}/manifest.json', 'w'), indent=1)
        print(combo, len(man), 'poses')


if __name__ == '__main__':
    main()
