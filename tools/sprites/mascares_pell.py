"""Màscares de pell dels cossos PNG (assets/art/pell/<nom>.png): el joc hi tenyeix la pell dels braços, les cames i el coll amb el color triat a l'editor.
Una màscara marca els píxels de color pell (to 12-44, saturats) dels components connexos que toquen la roba amb color clau (samarreta magenta, pantalons
cian, mitgetes grogues; verd al porter). L'estic, que només toca els guants, en queda fora (és un component llarg i prim, o un tros prim enganxat a un de llarg).

Ús: python3 tools/sprites/mascares_pell.py   (regenera totes les màscares a partir de assets/art/manga i assets/art/cares)
Noms: jugador/<nom>.png -> <nom>.png, cos/sc_<nom>.png -> sc_<nom>.png, cares/<pose>/base.png -> cares_<pose>_base.png, porter/<nom>.png -> <nom>.png.
"""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
def hsv(a):
    r,g,b=a[...,0]/255,a[...,1]/255,a[...,2]/255
    mx=np.maximum(np.maximum(r,g),b); mn=np.minimum(np.minimum(r,g),b); d=mx-mn
    h=np.zeros_like(mx); m=d>0
    rc=(mx==r)&m; gc=(mx==g)&m&~rc; bc=m&~rc&~gc
    h[rc]=(((g-b)[rc]/d[rc])%6); h[gc]=((b-r)[gc]/d[gc]+2); h[bc]=((r-g)[bc]/d[bc]+4)
    return h*60, np.where(mx>0,d/np.maximum(mx,1e-6),0), mx
def mascara_porter(path):
    """Cara del porter: components de pell compactes (no prims com l'estic) que toquen el casc blanc."""
    a=np.asarray(Image.open(path).convert('RGBA')).astype(float)
    h,sat,v=hsv(a[...,:3]); al=a[...,3]>200
    pell=al&(h>=18)&(h<=46)&(sat>=0.45)&(v>=0.35)
    blanc=al&(sat<0.14)&(v>0.80)
    prop=ndi.binary_dilation(blanc,structure=np.ones((3,3)),iterations=4)
    lab,k=ndi.label(pell,structure=np.ones((3,3))); out=np.zeros(pell.shape,bool); cand=[]
    for i,sl in enumerate(ndi.find_objects(lab)):
        m=lab==i+1; area=int(m.sum())
        if area<120: continue
        w=sl[1].stop-sl[1].start; hh=sl[0].stop-sl[0].start
        if max(w,hh)>140 or area/(w*hh)<0.30: continue      # massa gran o massa prima: estic
        if (prop&m).sum()<0.04*area: continue                # la cara toca el casc
        cand.append((sl[0].start, m))
    if cand:
        top=min(c[0] for c in cand)
        for t, m in cand:
            if t<=top+90: out|=m                          # la cara és el més alt: l'estic, més avall, queda fora
    return out, pell

def mascara_cabell_porter(path, cara):
    """Cabells rossos del porter: píxels rossos poc saturats a prop de la cara (sota/vora el casc blanc)."""
    a=np.asarray(Image.open(path).convert('RGBA')).astype(float)
    h,sat,v=hsv(a[...,:3]); al=a[...,3]>200
    ros=al&(h>=34)&(h<=66)&(sat>=0.10)&(sat<0.50)&(v>=0.55)
    prop=ndi.binary_dilation(cara,structure=np.ones((3,3)),iterations=34)
    return ros&prop

def mascara(path, tocar=5, area_min=40, diag_estic=100, ample_estic=20, prim=16, prop_estic=14, porter=False):
    a=np.asarray(Image.open(path).convert('RGBA')).astype(float)
    h,s,v=hsv(a[...,:3]); al=a[...,3]>200
    pell=al&(h>=12)&(h<=44)&(s>=0.28)&(v>=0.40)
    clau=al&(s>=0.45)&(v>=0.3)&(((h>=270)&(h<=335))|((h>=165)&(h<=195))|((h>=50)&(h<=70))|(porter&(h>=90)&(h<=150)))   # magenta, cian, groc (i verd del porter)
    if porter: clau|=al&(s<0.12)&(v>0.85)   # al porter la cara toca el casc blanc
    prop=ndi.binary_dilation(clau,structure=np.ones((3,3)),iterations=tocar)
    lab,k=ndi.label(pell,structure=np.ones((3,3)))
    out=np.zeros(pell.shape,bool)
    if not k: return out, pell
    idx=np.arange(1,k+1)
    toca=ndi.maximum(prop,lab,index=idx); area=ndi.sum(pell,lab,index=idx)
    sl=ndi.find_objects(lab)
    diag=np.array([np.hypot(s_[0].stop-s_[0].start, s_[1].stop-s_[1].start) for s_ in sl])
    ample0=area/np.maximum(diag,1)
    llarg=(diag>=diag_estic)&(area>=300)&(ample0<=ample_estic)
    estic=np.zeros(pell.shape,bool)
    for i in range(k):
        if llarg[i]: estic|=(lab==i+1)
    prop_est=ndi.binary_dilation(estic,structure=np.ones((3,3)),iterations=prop_estic)
    ample=area/np.maximum(diag,1)
    prop_estic_c=ndi.maximum(prop_est,lab,index=idx)
    for i in range(k):
        if area[i]<area_min or not toca[i] or llarg[i]: continue
        if prop_estic_c[i] and ample[i]<=prim: continue      # tros prim enganxat a l'estic
        out|=(lab==i+1)
    return out, pell

if __name__ == '__main__':
    import glob, os
    arrel = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'art')
    sortida = os.path.join(arrel, 'pell'); os.makedirs(sortida, exist_ok=True)
    feines = []
    for f in sorted(glob.glob(os.path.join(arrel, 'manga', 'jugador', '*.png'))): feines.append((f, os.path.basename(f), False))
    for f in sorted(glob.glob(os.path.join(arrel, 'manga', 'cos', '*.png'))): feines.append((f, os.path.basename(f), False))
    for f in sorted(glob.glob(os.path.join(arrel, 'manga', 'porter', '*.png'))): feines.append((f, os.path.basename(f), True))
    for f in sorted(glob.glob(os.path.join(arrel, 'cares', '*', 'base.png'))): feines.append((f, f'cares_{os.path.basename(os.path.dirname(f))}_base.png', False))
    n = 0
    for f, nom, porter in feines:
        m, _ = mascara_porter(f) if porter else mascara(f)
        if porter: Image.fromarray((mascara_cabell_porter(f, m) * 255).astype(np.uint8)).convert('1').save(os.path.join(sortida, nom.replace('.png', '_cab.png')), optimize=True)
        Image.fromarray((m * 255).astype(np.uint8)).convert('1').save(os.path.join(sortida, nom), optimize=True); n += 1
    print(n, 'màscares a', sortida)
