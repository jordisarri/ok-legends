"""Estic del porter d'hoquei patins: negre amb gràfics vermells (com els Etisport / Genial reals), en lloc de la fusta clara de l'art original.
Recolora la fusta (to 26-46, saturada, clara) dels PNG de assets/art/manga/porter/ (menys la cara i els cabells, que tenen el mateix to)
conservant l'ombrejat, i hi afegeix bandes vermelles amb una vora blanca al llarg del mànec i una taca vermella al taló de la pala.
Ús: python3 tools/sprites/estic_porter.py   (idempotent només sobre l'art original: no es pot repetir sobre els PNG ja recolorats)."""
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(__file__))
from mascares_pell import hsv
ARREL = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'art')

def mascara_estic(a, nom, smin=0.54, vmin=0.8):
    h, s, v = hsv(a[..., :3]); al = a[..., 3] > 200
    p = os.path.join(ARREL, 'pell', nom + '.png')
    cara = (np.asarray(Image.open(p).convert('L')) > 0) if os.path.exists(p) else np.zeros(al.shape, bool)
    prop = ndi.binary_dilation(cara, iterations=45) if cara.any() else np.zeros(al.shape, bool)   # cara, coll i cabells rossos (mateix to que la fusta)
    tan = al & (h >= 28) & (h <= 44) & (s >= smin) & (v >= vmin) & ~prop
    lab, k = ndi.label(tan, structure=np.ones((3, 3))); out = np.zeros_like(tan)
    for i, sl in enumerate(ndi.find_objects(lab)):
        m = lab == i + 1
        if m.sum() >= 40 and np.hypot(sl[0].stop - sl[0].start, sl[1].stop - sl[1].start) >= 18: out |= m
    return out

def recolora(a, m):
    ys, xs = np.nonzero(m)
    if len(xs) < 40: return a
    pts = np.stack([xs, ys], 1).astype(float); c = pts.mean(0); u, sv, vt = np.linalg.svd(pts - c, full_matrices=False); ax = vt[0]
    t = (pts - c) @ ax; t = t - t.min()
    out = a.copy(); lum = a[ys, xs, :3].max(axis=1) / 255.0            # ombrejat original
    base = np.array([26., 26., 34.]); col = base[None, :] * (0.55 + 0.9 * lum[:, None])
    fase = (t % 46.0); roig = fase < 9; vora = (fase >= 9) & (fase < 11.5)
    col[roig] = np.array([205., 22., 32.]) * (0.7 + 0.4 * lum[roig, None]); col[vora] = np.array([235., 235., 240.])
    llarg = t.max()
    pal = t > llarg * 0.9; col[pal & ~roig] = np.array([205., 22., 32.]) * (0.7 + 0.4 * lum[pal & ~roig, None])   # extrem de la pala (taló): vermell
    out[ys, xs, :3] = np.clip(col, 0, 255)
    return out

if __name__ == '__main__':
    for f in sorted(glob.glob(os.path.join(ARREL, 'manga', 'porter', '*.png'))):
        nom = os.path.basename(f)[:-4]
        a = np.asarray(Image.open(f).convert('RGBA')).astype(float)
        m = mascara_estic(a, nom); n = int(m.sum())
        if n < 40: m = mascara_estic(a, nom, 0.32, 0.7); n = int(m.sum())   # poses de primer pla: la fusta hi és més clara
        if n: Image.fromarray(recolora(a, m).astype(np.uint8), 'RGBA').save(f, optimize=True)
        print(nom, n)
