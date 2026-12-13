

// Equipacions i equipament tècnic (estics i patins). Correspon a data/equipment.json del GDD.

/**
 * Cara de cada equip: tots els jugadors d'un equip comparteixen el color de cabell i de pell, i entre equips canvien (els PNG tenen una sola cara
 * i `recolorEquip` canvia el cabell i la pell). L'equip de l'usuari conserva l'aspecte original dels PNG (sense `hair` ni `skin`).
 */
export const CARES = { rival: { hair: '#d9a441', skin: '#f7c9a0' } };

export const KITS = {
  home: { shirt: '#d7263d', shorts: '#15151c', trim: '#ffffff', sock: '#15151c', keeper: '#f2c200', name: 'titular' },
  away: { shirt: '#f4f1ea', shorts: '#f4f1ea', trim: '#15151c', sock: '#15151c', keeper: '#f2c200', name: 'suplent' },   // suplent de l'Alpicat (samarreta i pantalons blancs, mitges negres): ara no cal, cap rival va de vermell
  rival: { shirt: '#7a8290', shorts: '#7a8290', trim: '#15151c', sock: '#7a8290', keeper: '#24b070', name: 'rival', ...CARES.rival },   // la Llista Grisa: tot gris
};

/** Colors triables a la pantalla del títol per a la samarreta, els pantalons i les mitgetes (el primer de cada part és el de l'HC Alpicat titular). */
export const PALETA_EQUIP = ['#d7263d', '#2d6cdf', '#f4f1ea', '#15151c', '#f2c200', '#24b070', '#ff7a2a', '#8a3fd1'];
/** Equipació per defecte de l'equip de l'usuari: la titular de l'HC Alpicat. */
/** Colors de cabell triables: el primer és el natural dels PNG (sense recolorar). */
export const PALETA_CABELL = ['#2a1a14', '#6b3f1d', '#d9a441', '#c2412d', '#d9d9d9', '#4d7cff'];
export const CABELL_NATURAL = PALETA_CABELL[0];
/** Equipament del porter: el casc i les guardes dels PNG són blancs (primer color = el de l'art, no es tenyeix) i els guants blau marí. */
export const PORTER_BLANC = '#f4f1ea', GUANTS_ORIGINAL = '#ff6a00';
export const PALETA_GUANTS = [GUANTS_ORIGINAL, '#d7263d', '#2d6cdf', '#f4f1ea', '#15151c', '#f2c200', '#24b070', '#1c2a5c'];
/** Colors de l'equipament del porter (casc, guardes de les cames i guants). */
/** Guants dels jugadors de camp: negres de sèrie (tots els equips) i triables a l'editor d'equips. */
export const GUANTS_JUG = '#15151c';
export const EQUIP_PORTER = { casc: PORTER_BLANC, guardes: PORTER_BLANC, guants: GUANTS_ORIGINAL };
export const COLORS_PER_DEFECTE = { shirt: KITS.home.shirt, shorts: KITS.home.shorts, sock: KITS.home.sock, keeper: KITS.home.keeper, hair: CABELL_NATURAL, ...EQUIP_PORTER, guantsJug: GUANTS_JUG };
/** Colors per defecte de l'equip rival (editables a la portada). */
export const COLORS_RIVAL_DEFECTE = { shirt: KITS.rival.shirt, shorts: KITS.rival.shorts, sock: KITS.rival.sock, keeper: KITS.rival.keeper, hair: CARES.rival.hair, ...EQUIP_PORTER, guantsJug: GUANTS_JUG };

const rgb = (h: string): number[] => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** Distància entre dos colors `#rrggbb` (0 = iguals, ~441 = blanc contra negre). */
export function distanciaColor(a: string, b: string): number { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); }
const esClar = (h: string): boolean => { const c = rgb(h); return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] > 150; };

/**
 * Equipació pròpia a partir dels colors triats pel jugador: samarreta, pantalons, mitgetes i samarreta del porter (groga per
 * defecte). Els detalls (vores, números) són blancs o foscos segons la samarreta.
 */
/** Colors de l'equipament del porter que s'han canviat respecte als de l'art (els altres no es tenyeixen). */
export function equipPorterTriat(c: { casc?: string; guardes?: string; guants?: string; guantsJug?: string }) {
  return { ...(c.guantsJug && c.guantsJug !== GUANTS_JUG ? { guantsJug: c.guantsJug } : {}), ...(c.casc && c.casc !== PORTER_BLANC ? { casc: c.casc } : {}), ...(c.guardes && c.guardes !== PORTER_BLANC ? { guardes: c.guardes } : {}), ...(c.guants && c.guants !== GUANTS_ORIGINAL ? { guants: c.guants } : {}) };
}
export function kitPropi(c: { shirt: string; shorts: string; sock: string; keeper?: string; hair?: string; casc?: string; guardes?: string; guants?: string; guantsJug?: string }) {
  return { shirt: c.shirt, shorts: c.shorts, sock: c.sock, trim: esClar(c.shirt) ? '#15151c' : '#ffffff', keeper: c.keeper || '#f2c200', name: 'propi', ...(c.hair && c.hair !== CABELL_NATURAL ? { hair: c.hair } : {}), ...equipPorterTriat(c) };
}
/** Equipació del rival triada a mà: els mateixos colors que l'equip propi més la pell clara de l'equip rival. */
export function kitRivalTriat(c: { shirt: string; shorts: string; sock: string; keeper?: string; hair?: string; casc?: string; guardes?: string; guants?: string; guantsJug?: string }) { return { ...kitPropi(c), name: 'rival', skin: CARES.rival.skin }; }
/** Equipació del rival: la negra de la Llista Grisa, o la més diferent de la samarreta de l'usuari si s'hi assemblés (que no es confonguin). */
export function kitRival(shirtUsuari: string, porterUsuari: string = KITS.home.keeper) {
  // el porter rival evita el color del porter de l'usuari
  const porter = ['#24b070', '#ff7a2a', '#8a3fd1', '#f2c200'].find(c => distanciaColor(c, porterUsuari) >= 120) || '#24b070';
  if (distanciaColor(shirtUsuari, KITS.rival.shirt) >= 150) return porter === KITS.rival.keeper ? KITS.rival : { ...KITS.rival, keeper: porter };
  const opcions = ['#f4f1ea', '#ff7a2a', '#24b070', '#2d6cdf', '#15151c'];
  const millor = opcions.reduce((m, c) => (distanciaColor(c, shirtUsuari) > distanciaColor(m, shirtUsuari) ? c : m));
  const clar = esClar(millor);
  return { shirt: millor, shorts: clar ? '#15151c' : '#f4f1ea', trim: clar ? '#15151c' : '#ffffff', sock: millor, keeper: porter, name: 'rival', ...CARES.rival };
}

export const EQUIP = {
  sticks: {
    freixe:  { id: 'freixe',  name: 'Canya de freixe',   shaftMaterial: 'FUSTA_FREIXE',      shaftThickness: 'M', bladeCurve: 'CORBA_SUAU', statModifiers: { REG: 4, XUT: -2 } },
    carboni: { id: 'carboni', name: 'Canya de carboni',  shaftMaterial: 'COMPOSITE_CARBONI', shaftThickness: 'S', bladeCurve: 'PLANA',      statModifiers: { XUT: 5, PAS: 2 } },
    fibra:   { id: 'fibra',   name: 'Canya de fibra',    shaftMaterial: 'FIBRA_VIDRE',       shaftThickness: 'L', bladeCurve: 'PALA_OBERTA', statModifiers: { PAS: 3, REG: 2 } },
  },
  skates: {
    tova88:  { id: 'tova88',  name: 'Rodes toves 88A',   wheelHardness: '88A_TOVA',  statModifiers: { REG: 3, PAT: -2 } },
    mixta92: { id: 'mixta92', name: 'Rodes mixtes 92A',  wheelHardness: '92A_MIXTA', statModifiers: { BLQ: 2 } },
    dura95:  { id: 'dura95',  name: 'Rodes dures 95A',   wheelHardness: '95A_DURA',  statModifiers: { PAT: 5, REG: -2 } },
  },
};
