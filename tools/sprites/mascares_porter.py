"""Màscares de l'equipament del porter (assets/art/pell/<nom>_casc.png, _guardes.png i _guants.png): el joc hi tenyeix el casc, les guardes de les cames i els guants
amb els colors triats a l'editor d'equips. Casc i guardes són blanques (components blancs: el casc, el que és a prop de la cara; les guardes, els grans);
les rodes dels patins (blanques i petites) en queden fora. Els guants són blau marí (to 195-245).
Ús: python3 tools/sprites/mascares_porter.py   (necessita assets/art/pell/<nom>.png de la cara, de mascares_pell.py)"""
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(__file__))
from mascares_pell import hsv

ARREL = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'art'))

def masc(path):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(float); h, s, v = hsv(a[..., :3]); al = a[..., 3] > 200
    cara_f = os.path.join(ARREL, 'pell', os.path.basename(path)); cara = np.asarray(Image.open(cara_f).convert('L')) > 127 if os.path.exists(cara_f) else np.zeros(al.shape, bool)
    guants = al & (h > 195) & (h < 245) & (s > 0.45) & (v > 0.15)
    gl, gn = ndi.label(guants, structure=np.ones((3, 3))); guants = np.isin(gl, [i + 1 for i in range(gn) if (gl == i + 1).sum() > 300])
    blanc = al & (s < 0.22) & (v > 0.4)
    lab, n = ndi.label(blanc, structure=np.ones((3, 3)))
    casc = np.zeros(al.shape, bool); gu = np.zeros(al.shape, bool)
    verd = al & (h > 90) & (h < 150) & (s > 0.5); vy = np.nonzero(verd)[0]
    ycasc = (vy.min() + 0.3 * (vy.max() - vy.min())) if len(vy) else 0   # placeholder
    for i in range(1, n + 1):
        m = lab == i; mida = int(m.sum())
        if mida < 40: continue
        yy, xx = np.nonzero(m)
        prop = (ndi.binary_dilation(cara, iterations=14)[m].any() and mida < 4000) or yy.mean() < ycasc   # el casc és a prop de la cara o per damunt del tòrax verd
        compacte = mida / ((np.ptp(yy) + 1) * (np.ptp(xx) + 1)) > 0.3   # l'estic (llarg i prim) no és ni casc ni guarda
        if prop and compacte: casc |= m
        elif mida > 1200 and compacte: gu |= m
    kernel = np.ones((3, 3))
    return ndi.binary_dilation(casc, kernel) & al & (s < 0.3), ndi.binary_dilation(gu, kernel) & al & (s < 0.3), ndi.binary_dilation(guants, kernel) & al

def main():
    for f in sorted(glob.glob(os.path.join(ARREL, 'manga', 'porter', '*.png'))):
        nom = os.path.basename(f)[:-4]; casc, gu, gt = masc(f)
        for suf, m in (('casc', casc), ('guardes', gu), ('guants', gt)):
            Image.fromarray((m * 255).astype(np.uint8)).convert('1').save(os.path.join(ARREL, 'pell', f'{nom}_{suf}.png'))
        print(nom, int(casc.sum()), int(gu.sum()), int(gt.sum()))

if __name__ == '__main__': main()
