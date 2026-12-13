// Art final en PNG (assets/art/manga): carrega les imatges, les recolora amb l'equipació triada (Recolor.ts) i en dona la textura.
// Els PNG de 512 x 512 duen els peus a la línia base (92%) i el personatge centrat; el joc els tracta com a quadres de 56 x 56
// unitats lògiques, de manera que les escales (`s`) de les escenes són les mateixes que amb els vectors provisionals.
import * as Phaser from 'phaser';
import { recolorEquip } from './Recolor';
import { puntaMitjana } from './ArtNou';
import { texturaRetrat } from './ArtRetrats';
import caps from '../../data/caps.json';
import { posaCap, type Aspecte } from './CapsVector';
import { URLS_CAPES, teCapesPng, caixaCap, tintaCapa, tintaPell } from './CapesPng';
import { URLS_CAP, teCap, poseNova, comboCap, comboPuny, ES_ESQUENA, PUNTA_CAP, NUM_CAP, tePelo } from './PosesCap';

/** URL de cada PNG: «idle», «porter_idle», «porteria_34», «fons_pavello»... (Vite els resol i els empaqueta). */
const FITXERS = import.meta.glob('../../assets/art/manga/**/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const IMATGES: Record<string, string> = {};
for (const [cami, url] of Object.entries(FITXERS)) { if (cami.includes('/jugador_v/') || cami.includes('/caps/')) continue;   // obsolets: els caps ara són vectorials (ui/CapsVector.ts)
   const nom = (cami.split('/').pop() as string).replace('.png', ''); IMATGES[cami.includes('/fons/') ? 'fons_' + nom : nom] = url; }

/** Mida lògica d'un quadre PNG i píxels de PNG per unitat lògica. */
export const QUADRE = 56, PX = 512 / QUADRE;
/** Línia base dels peus dins del quadre (fracció de l'alçada), la mateixa que fa servir tools/sprites/prepare_sprites.py. */
export const BASE = 0.92;

/** Pose del joc → nom del PNG (les poses de xut es poden demanar directament, p. ex. `xut_giro_copeja`). */
const ALIAS: Record<string, string> = {
  idle: 'idle', corre0: 'patina_1', corre1: 'patina_2', corre2: 'patina_3', corre3: 'patina_2',
  carrega: 'xut_pala_carrega', copeja: 'xut_pala_copeja', driblat: 'driblat', defensa: 'defensa', cau: 'cau', celebra: 'celebra',
  // totes les variants de xut reaprofiten les poses de pala (la diferència la fan la càmera, la pilota i els efectes)
  xut_ras_carrega: 'xut_pala_carrega', xut_ras_copeja: 'xut_pala_copeja', xut_reves_carrega: 'xut_pala_carrega', xut_reves_copeja: 'xut_pala_copeja',
  xut_giro_carrega: 'xut_pala_carrega', xut_giro_copeja: 'xut_pala_copeja', xut_lliscant_carrega: 'xut_pala_carrega', xut_lliscant_copeja: 'xut_pala_copeja',
  esquena: 'esquena', esq_xut0: 'esq_xut0', esq_xut1: 'esq_xut1',
  k_idle: 'porter_idle', k_guardes: 'porter_guardes', k_dive: 'porter_dive', k_atrapa: 'porter_atrapa', kf0: 'porter_cara', kf1: 'porter_cara_amunt',
};
/** Nom del PNG d'una pose del joc, o null si encara no té art (llavors es dibuixa el vector provisional). */
export function nomPng(pose: string, cara = 0): string | null {
  const n = ALIAS[pose] ?? pose, v = cara > 0 ? `${n}_v${cara}` : '';   // `cara`: variant de cara i pentinat del jugador (0 = la base; 2-4 = cabell curt, barba, pentinat de costat)
  return v && IMATGES[v] ? v : IMATGES[n] ? n : null;
}

/**
 * Punt on seria la pilota en cada pose (la punta de la pala o, a les poses d'armar, on caurà el cop), en píxels del PNG de 512.
 * Mesurat sobre cada imatge. Les poses que no hi són (caiguda, celebració, defensa d'esquena...) no porten pilota.
 */
const PUNTA: Record<string, [number, number]> = {
  idle: [475, 447], patina_1: [470, 462], patina_2: [470, 462], patina_3: [497, 440], driblat: [495, 440], defensa: [446, 430],
  xut_pala_carrega: [480, 466], xut_pala_copeja: [500, 445], xut_ras_carrega: [420, 455], xut_ras_copeja: [505, 425],
  xut_reves_carrega: [445, 462], xut_reves_copeja: [400, 440], xut_giro_carrega: [400, 455], xut_giro_copeja: [469, 115],
  xut_lliscant_carrega: [430, 455], xut_lliscant_copeja: [487, 52], esq_xut0: [380, 440], esq_xut1: [443, 36],
};
// el cicle de patinar porta la pilota a la pala, al mateix lloc a tots els fotogrames (perquè no tremoli)
PUNTA.passada = [470, 455]; PUNTA.regat = [500, 445]; PUNTA.entrada = [505, 452];
for (let i = 0; i < 12; i++) PUNTA[`patinac_${String(i).padStart(2, '0')}`] = [494, 446];
// poses de cara a la càmera: a l'armar, la pilota és a terra davant dels patins; al cop i al patinar de cara, a la pala (que es mou a cada fotograma)
PUNTA.xut_front_carrega = [280, 468]; PUNTA.xut_front_copeja = [295, 464]; PUNTA.intercepta = [498, 450];
[[291, 461], [376, 462], [317, 459], [256, 459], [247, 461], [285, 463], [377, 459], [382, 462], [305, 465], [257, 462], [269, 461], [291, 461]]
  .forEach((t, i) => { PUNTA[`patina_cam_${String(i).padStart(2, '0')}`] = t as [number, number]; });
/**
 * Poses que el PNG no pot dibuixar a la mida de les altres sense sortir del quadre (p. ex. la passada, molt allargada): el joc les
 * mostra més grans perquè el jugador faci la mateixa alçada que a la resta de poses.
 */
const ESCALA_EXTRA: Record<string, number> = { passada: 1.3, xut_pala_copeja: 1.3, regat: 1.15, entrada: 1.4, intercepta: 1.4, xut_front_carrega: 1.11, xut_front_copeja: 1.11 };
// el cicle de patinar de cara està desat al 90 % perquè el balanceig no surti del quadre
for (let i = 0; i < 12; i++) ESCALA_EXTRA[`patina_cam_${String(i).padStart(2, '0')}`] = 1.11;
// animacions per fotogrames (spritesheets `anim_<nom>_00..07`): escala per fotograma perquè la figura faci la mateixa alçada aparent que la resta
const ESCALA_ANIM: Record<string, number[]> = {
  corre_cam: [1.35, 1.35, 1.35, 1.35, 1.35, 1.35, 1.35, 1.35], xut_lat: [1.45, 1.45, 1.5, 1.6, 1.6, 1.6, 1.6, 1.6],
  xut_front: [1.6, 1.55, 1.4, 1.45, 1.5, 1.5, 1.5, 1.5], passa: [1.45, 1.5, 1.55, 1.6, 1.6, 1.55, 1.45, 1.45], intercepta: [1.15, 1.2, 1.75, 1.75, 1.75, 1.75, 1.75, 1.75],
};
/** Punta de l'estic (px del PNG de 512, cara base) a cada fotograma de les animacions: on es dibuixa la pilota. */
const PUNTA_ANIM: Record<string, [number, number][]> = {
  corre_cam: [[272, 434], [392, 403], [284, 437], [272, 412], [413, 419], [284, 438], [251, 403], [272, 434]],
  xut_lat: [[144, 149], [160, 135], [207, 106], [132, 337], [429, 414], [425, 409], [424, 408], [424, 408]],
  xut_front: [[365, 84], [286, 73], [70, 372], [267, 465], [282, 464], [283, 464], [283, 464], [283, 464]],
  passa: [[494, 386], [449, 422], [325, 471], [172, 471], [141, 446], [372, 472], [500, 311], [500, 312]],
  intercepta: [[421, 482], [418, 454], [398, 386], [471, 366], [476, 364], [476, 364], [476, 364], [476, 364]],
};
for (const [n, v] of Object.entries(ESCALA_ANIM)) v.forEach((k, f) => { ESCALA_EXTRA[`anim_${n}_${String(f).padStart(2, '0')}`] = k; });
for (const [n, v] of Object.entries(PUNTA_ANIM)) v.forEach((t, f) => { PUNTA[`anim_${n}_${String(f).padStart(2, '0')}`] = t; });
export const escalaExtra = (nom: string): number => ESCALA_EXTRA[nom.replace(/_v\d+$/, '')] ?? 1;
/** Desplaçament de la pilota respecte a l'origen del sprite (peus, centre), en unitats lògiques; `cara` +1 mira a la dreta. */
export function puntaEstic(pose: string, cara = 1): { x: number; y: number } {
  const nou = puntaMitjana(pose, cara); if (nou) return nou;   // tots els equips fan servir l'art nou (Alpicat i comodins)
  const nv = teCap() ? poseNova(ALIAS[pose] ?? pose) : null, tc = nv ? PUNTA_CAP[nv] ?? PUNTA[nv === 'patina_cam' ? 'patina_cam_00' : nv] : undefined;   // poses manga completes: mateixa escala per a totes (sense escala extra)
  if (tc) return { x: ((tc[0] - 256) / PX) * cara, y: (tc[1] - BASE * 512) / PX };
  const n = nomPng(pose), t = n ? PUNTA[n] : undefined;
  if (!t) return { x: 22 * cara, y: -1.5 };
  const k = escalaExtra(n as string);
  return { x: ((t[0] - 256) / PX) * cara * k, y: ((t[1] - BASE * 512) / PX) * k };
}
/** On es dibuixa el número del jugador a les vistes d'esquena (centre de la samarreta), en píxels del PNG. */
export const NUM_ESQUENA: Record<string, [number, number]> = { def_esquena: [280, 178], esquena: [265, 162], esq_xut0: [313, 166], esq_xut1: [288, 164] };
/** Centre de la samarreta (px del PNG de 512) de cada vista d'esquena i de cada variant de cara (`_v2`..`_v4`): la samarreta no és al mateix lloc a tots els dibuixos. */
const CENTRE_SAMARRETA: Record<string, [number, number]> = {
  esquena: [259, 153], esquena_v2: [258, 152], esquena_v3: [259, 153], esquena_v4: [259, 152],
  esq_xut0: [309, 158], esq_xut0_v2: [314, 158], esq_xut0_v3: [308, 156], esq_xut0_v4: [311, 157],
  esq_xut1: [278, 159], esq_xut1_v2: [279, 153], esq_xut1_v3: [279, 158], esq_xut1_v4: [278, 158],
  def_esquena: [280, 173], def_esquena_v2: [258, 153], def_esquena_v3: [254, 167], def_esquena_v4: [268, 141],
};
/** On es dibuixa el número d'un jugador (amb la cara `cara`) en una vista d'esquena: el centre de la seva samarreta més el desplaçament de la pose base; null si la pose no és d'esquena. */
export function posicioNumero(pose: string, cara = 0): [number, number] | null {
  const base = NUM_ESQUENA[pose]; if (!base) return null;
  if (teCap()) { const nv = poseNova(ALIAS[pose] ?? pose); if (nv && NUM_CAP[nv]) return NUM_CAP[nv]; }   // poses manga completes: el centre de la samarreta, mesurat sobre cada vista d'esquena
  const c0 = CENTRE_SAMARRETA[pose], c = CENTRE_SAMARRETA[cara > 0 ? `${pose}_v${cara}` : pose] ?? c0;
  return c0 && c ? [c[0] + (base[0] - c0[0]), c[1] + (base[1] - c0[1])] : base;
}

// màscares de pell (assets/art/pell/<nom>.png, generades per tools/sprites/mascares_pell.py): marquen la pell dels braços, les cames i el coll (no l'estic)
const FITXERS_PELL = import.meta.glob('../../assets/art/pell/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const URLS_PELL: Record<string, string> = {};
for (const [cami, url] of Object.entries(FITXERS_PELL)) URLS_PELL['pell_' + (cami.split('/').pop() as string).replace('.png', '')] = url;
/** Pell original dels cossos PNG (el color per defecte: no es tenyeix). */
export const PELL_BASE = '#f8b068';
const hexRgb = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
/**
 * Tenyeix amb `hex` la pell d'un cos: els píxels marcats a la màscara `clauMasc` agafen el color triat conservant l'ombrejat (valor relatiu a `vBase`);
 * la pell no marcada (i l'estic, la samarreta...) no es toca. També es tenyeix un píxel de vora (a 1 px de la màscara) si encara és de color de pell, perquè no quedi un halo taronja.
 * Torna fals si la màscara no existeix (llavors no es fa res).
 */
export function tintaMascara(scene: Phaser.Scene, c: CanvasRenderingContext2D, clauMasc: string, hex: string, vBase = 0.97): boolean {
  if (!scene.textures.exists(clauMasc)) return false;
  const font = scene.textures.get(clauMasc).getSourceImage() as HTMLImageElement, w = font.width, h = font.height;
  const mc = document.createElement('canvas'); mc.width = w; mc.height = h; const mx = mc.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D; mx.drawImage(font, 0, 0);
  const m = mx.getImageData(0, 0, w, h).data, im = c.getImageData(0, 0, w, h), px = im.data, [r0, g0, b0] = hexRgb(hex);
  const on = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h && m[(y * w + x) * 4] > 127;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (px[i + 3] === 0) continue;
    const dins = on(x, y), vora = !dins && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1));
    if (!dins && !vora) continue;
    const r = px[i], g = px[i + 1], b = px[i + 2], mxv = Math.max(r, g, b), mnv = Math.min(r, g, b), d = mxv - mnv;
    if (vora) { // la vora només si encara és color pell (to taronja i saturat); si no, és contorn: no es toca
      const to = d === 0 ? 0 : mxv === r ? (((g - b) / d) % 6 + 6) % 6 * 60 : mxv === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
      if (to < 8 || to > 52 || d / Math.max(mxv, 1) < 0.2) continue;
    }
    const f = Math.min(1.12, (mxv / 255) / vBase);
    px[i] = Math.min(255, r0 * f); px[i + 1] = Math.min(255, g0 * f); px[i + 2] = Math.min(255, b0 * f);
  }
  c.putImageData(im, 0, 0); return true;
}

/** Afegeix al carregador de Phaser tots els PNG (es crida a BootScene.preload). */
/** Fulls de parla (8 quadres de 128 px) del comentarista i l'àrbitre: bust en estil manga amb la boca que s'obre i es tanca. */
const FULLS_PARLA = import.meta.glob('../../assets/art/narrador/*_parla.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** Poses de primer pla de l'àrbitre (assets/art/arbitre/<nom>.png): `arbitre_<nom>`. */
const FITXERS_ARBITRE = import.meta.glob('../../assets/art/arbitre/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** Efectes de primer pla (assets/art/efectes/<nom>.png): `efecte_<nom>`. */
const FITXERS_EFECTES = import.meta.glob('../../assets/art/efectes/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const FITXERS_EXPR = import.meta.glob('../../assets/art/expressions/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** Cares expressives (sorpresa, esforç, decidida, pànic) generades amb AutoSprite; la samarreta és magenta clau i es recolora amb l'equip. */
export function texturaExpressio(scene: Phaser.Scene, nom: string, kit: Kit): string | null {
  if (nom.startsWith('retrat:')) return texturaRetrat(scene, nom, kit);   // retrats de l'art nou (ArtRetrats)
  const base = 'expr_' + nom; if (!scene.textures.exists(base)) return null;
  const clau = `${base}_${kit.shirt}`.replace(/#/g, ''); if (scene.textures.exists(clau)) return clau;
  const font = scene.textures.get(base).getSourceImage() as HTMLImageElement, cv = document.createElement('canvas'); cv.width = font.width; cv.height = font.height;
  const c = cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D; c.drawImage(font, 0, 0);
  const d = c.getImageData(0, 0, cv.width, cv.height); recolorEquip(d.data, { shirt: kit.shirt, shorts: kit.shorts, sock: kit.sock, keeper: kit.keeper }); c.putImageData(d, 0, 0);
  (scene.textures.addCanvas(clau, cv) as any).customData = { u: 1 }; return clau;
}
export function carregaImatges(loader: Phaser.Loader.LoaderPlugin): void { for (const [cami, url] of Object.entries(FITXERS_EXPR)) loader.image('expr_' + (cami.split('/').pop() as string).replace('.png', ''), url); for (const [cami, url] of Object.entries(FITXERS_EFECTES)) loader.image('efecte_' + (cami.split('/').pop() as string).replace('.png', ''), url); for (const [cami, url] of Object.entries(FITXERS_ARBITRE)) loader.image('arbitre_' + (cami.split('/').pop() as string).replace('.png', ''), url); for (const [cami, url] of Object.entries(FULLS_PARLA)) loader.spritesheet('parla_' + (cami.split('/').pop() as string).replace('_parla.png', ''), url, { frameWidth: 128, frameHeight: 128 }); for (const [nom, url] of Object.entries(IMATGES)) loader.image('png_' + nom, url); for (const [k, url] of Object.entries(URLS_CAPES)) loader.image(k, url); for (const [k, url] of Object.entries(URLS_CAP)) loader.image(k, url); for (const [k, url] of Object.entries(URLS_PELL)) loader.image(k, url); }
export const teImatges = (): boolean => Object.keys(IMATGES).length > 0;

type Kit = { shirt: string; shorts: string; sock: string; keeper: string; hair?: string; skin?: string; casc?: string; guardes?: string; guants?: string; guantsJug?: string };
/** Cap posat per codi sobre cossos sense cap: desactivat perquè desquadrava el cap i el cos; ara es fan servir els sprites originals, amb el cap (cabell i barba) dins del dibuix. */
const CAP_PER_CODI = false;
/** Textura d'un PNG recolorada amb l'equipació `kit` (es crea la primera vegada i es guarda). */
export function texturaEquip(scene: Phaser.Scene, nom: string, kit: Kit, aspecte?: { aspecte: Aspecte; clau: string }, porterLook?: { pell?: string; cabell?: string }): string {
  if (aspecte && teCapesPng(nom) && scene.textures.exists(`cares_${nom}_base`)) return texturaAmbCapes(scene, nom, kit, aspecte);   // cap calb del cos + capes PNG de cabell i barba
  const dc = (caps.poses as Record<string, unknown>)[nom], sc = `png_sc_${nom}`;
  const ambCap = CAP_PER_CODI && !!dc && !!aspecte && scene.textures.exists(sc);   // cos sense cap (igual per a tothom) + el cap vectorial del jugador (ui/CapsVector.ts)
  const pellHex = aspecte?.aspecte.pell && aspecte.aspecte.pell !== PELL_BASE ? aspecte.aspecte.pell : undefined;   // pell triada (no la base): es tenyeix tot el cos
  const clau = `png_${nom}_${ambCap ? aspecte!.clau : 'x'}_${kit.shirt}${kit.shorts}${kit.sock}${kit.keeper}${kit.hair || ''}${kit.skin || ''}${porterLook ? (kit.casc || '') + (kit.guardes || '') + (kit.guants || '') : kit.guantsJug || ''}_${pellHex || ''}${porterLook?.pell || ''}${porterLook?.cabell || ''}`.replace(/#/g, '');
  if (scene.textures.exists(clau)) return clau;
  const font = scene.textures.get(ambCap ? sc : 'png_' + nom).getSourceImage() as HTMLImageElement;
  const cv = document.createElement('canvas'); cv.width = font.width; cv.height = font.height;
  const c = cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  c.drawImage(font, 0, 0);
  const dades = c.getImageData(0, 0, cv.width, cv.height); recolorEquip(dades.data, { shirt: kit.shirt, shorts: kit.shorts, sock: kit.sock, keeper: kit.keeper, hair: ambCap ? undefined : kit.hair, skin: kit.skin, gloves: porterLook ? undefined : kit.guantsJug }); c.putImageData(dades, 0, 0);
  if (pellHex) tintaMascara(scene, c, ambCap ? `pell_sc_${nom}` : `pell_${nom}`, pellHex);   // braços, cames i coll amb el color de pell triat (el cap vectorial ja el porta)
  if (porterLook?.pell) tintaMascara(scene, c, `pell_${nom}`, porterLook.pell, 0.88);          // porter: la cara
  if (porterLook?.cabell) tintaMascara(scene, c, `pell_${nom}_cab`, porterLook.cabell, 0.94);   // porter: els cabells que surten del casc
  if (porterLook) { // equipament del porter triat a l'editor d'equips: casc i guardes (blancs a l'art) i guants (blau marí)
    if (kit.casc) tintaMascara(scene, c, `pell_${nom}_casc`, kit.casc, 0.96);
    if (kit.guardes) tintaMascara(scene, c, `pell_${nom}_guardes`, kit.guardes, 0.96);
    if (kit.guants) tintaMascara(scene, c, `pell_${nom}_guants`, kit.guants, 0.96);
  }
  if (ambCap && !posaCapPng(scene, c, nom, aspecte!.aspecte, kit)) posaCap(c, nom, { ...aspecte!.aspecte, samarreta: kit.shirt });   // el cap es dibuixa DESPRÉS del recolorat: el color dels cabells és el de cares.json
  const tex = scene.textures.addCanvas(clau, cv) as Phaser.Textures.Texture;
  (tex as any).customData = { u: cv.width / QUADRE / escalaExtra(nom), ox: 0.5, oy: BASE };
  return clau;
}
/** Pose de referència amb capes PNG per a cada vista del cap (caps.json) i la zona de la seva base que és el cap: el·lipse [centre x, centre y, radi x, radi y] o rectangle [x, y, w, h]. */
const CAP_REF: Record<string, { pose: string; el?: number[]; rect?: number[] }> = {
  tq: { pose: 'idle', el: [292, 89, 40, 48] }, front: { pose: 'patina_cam_00', el: [257, 101, 40, 49] }, esq: { pose: 'esquena', rect: [250, 0, 100, 104] },
};
/**
 * Cap de les poses sense art de cap propi: s'agafa el cap en PNG de la pose de referència de la seva vista (tres quarts → `idle`, de cara → `patina_cam_00`,
 * d'esquena → `esquena`): cap calb tenyit de pell + cabells i barba, es retalla i es posa a la posició, mida i gir de data/caps.json.
 * Torna fals si la pose no té cap o falta l'art (llavors es dibuixa el cap vectorial).
 */
function posaCapPng(scene: Phaser.Scene, c: CanvasRenderingContext2D, nom: string, a: Aspecte, kit: Kit): boolean {
  const cp = caps.poses as Record<string, { v: string; x: number; y: number; w: number; a: number }>, d = cp[nom], R = d && CAP_REF[d.v], ref = R && cp[R.pose];
  if (!d || !R || !ref || nom === R.pose || !scene.textures.exists(`cares_${R.pose}_base`)) return false;
  const base = scene.textures.get(`cares_${R.pose}_base`).getSourceImage() as HTMLImageElement;
  const cv = document.createElement('canvas'); cv.width = base.width; cv.height = base.height;
  const t = cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D; t.drawImage(base, 0, 0);
  { const im = t.getImageData(0, 0, cv.width, cv.height); recolorEquip(im.data, { shirt: kit.shirt, shorts: kit.shorts, sock: kit.sock, keeper: kit.keeper }); t.putImageData(im, 0, 0); }   // la vora del coll (samarreta) amb el color de l'equip
  if (a.pell && a.pell !== PELL_BASE) tintaMascara(scene, t, `pell_cares_${R.pose}_base`, a.pell);
  const k = d.w / ref.w; c.save(); c.translate(d.x, d.y); c.rotate((d.a * Math.PI) / 180); c.scale(k, k); c.translate(-ref.x, -ref.y);
  c.save(); c.beginPath();
  if (R.el) c.ellipse(R.el[0], R.el[1], R.el[2], R.el[3], 0, 0, Math.PI * 2); else c.rect(R.rect![0], R.rect![1], R.rect![2], R.rect![3]);
  c.clip(); c.drawImage(cv, 0, 0); c.restore();   // només el cap (i el coll): la samarreta és la del cos d'aquesta pose
  const capa = (fitxer: string | undefined): void => { const q = fitxer ? `cares_${R.pose}_${fitxer}` : ''; if (q && scene.textures.exists(q)) c.drawImage(tintaCapa(scene.textures.get(q).getSourceImage() as HTMLImageElement, a.color), 0, 0); };
  capa(a.barba.png ? `barba_${a.barba.png}` : undefined); capa(a.cabell.png ? `cabell_${a.cabell.png}` : undefined);
  c.restore(); return true;
}
/**
 * Textura d'una pose amb art de cap en PNG: el cos amb el cap calb (recolorat amb l'equipació), la pell del cap tenyida, la barba i els cabells
 * (aquests dos tenyits amb el color triat). Es guarda per equipació i aspecte.
 */
function texturaAmbCapes(scene: Phaser.Scene, nom: string, kit: Kit, aspecte: { aspecte: Aspecte; clau: string }): string {
  const a = aspecte.aspecte, clau = `capes_${nom}_${aspecte.clau}_${kit.shirt}${kit.shorts}${kit.sock}${kit.keeper}${kit.guantsJug || ''}`.replace(/#/g, '');
  if (scene.textures.exists(clau)) return clau;
  const font = scene.textures.get(`cares_${nom}_base`).getSourceImage() as HTMLImageElement;
  const cv = document.createElement('canvas'); cv.width = font.width; cv.height = font.height;
  const c = cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D; c.drawImage(font, 0, 0);
  const dades = c.getImageData(0, 0, cv.width, cv.height); recolorEquip(dades.data, { shirt: kit.shirt, shorts: kit.shorts, sock: kit.sock, keeper: kit.keeper, gloves: kit.guantsJug }); c.putImageData(dades, 0, 0);
  if (a.pell && a.pell !== PELL_BASE && !tintaMascara(scene, c, `pell_cares_${nom}_base`, a.pell)) tintaPell(c, caixaCap(nom), a.pell);   // cap, braços, cames i coll (si no hi ha màscara, només el cap)
  const capa = (fitxer: string | undefined, color: string): void => { const k = fitxer ? `cares_${nom}_${fitxer}` : ''; if (k && scene.textures.exists(k)) c.drawImage(tintaCapa(scene.textures.get(k).getSourceImage() as HTMLImageElement, color), 0, 0); };
  capa(a.barba.png ? `barba_${a.barba.png}` : undefined, a.color); capa(a.cabell.png ? `cabell_${a.cabell.png}` : undefined, a.color);
  const tex = scene.textures.addCanvas(clau, cv) as Phaser.Textures.Texture;
  (tex as any).customData = { u: cv.width / QUADRE / escalaExtra(nom), ox: 0.5, oy: BASE };
  return clau;
}
/** Píxels de textura per unitat lògica d'una textura (els PNG i els vectors en tenen de diferents). */
export function pxPerUnitat(scene: Phaser.Scene, clau: string, perDefecte: number): number { return ((scene.textures.get(clau) as any)?.customData?.u as number) ?? perDefecte; }

/** Textura (sense recolorar) d'un fons PNG ja carregat, o null. */
export function fonsPng(scene: Phaser.Scene, nom: string): HTMLImageElement | null {
  const clau = 'png_fons_' + nom; return scene.textures.exists(clau) ? (scene.textures.get(clau).getSourceImage() as HTMLImageElement) : null;
}

/** Posa l'origen i l'escala d'un sprite solt (portada, menú) segons la textura: PNG (peus a la base) o vector provisional. `escala` és el factor sobre la mida lògica. */
export function ajustaSprite(scene: Phaser.Scene, spr: Phaser.GameObjects.Image, clau: string, escala: number, tex: number): void {
  const cd = ((scene.textures.get(clau) as any).customData || {}) as { u?: number; ox?: number; oy?: number };
  spr.setOrigin(cd.ox ?? 0.42, cd.oy ?? 0.93).setScale(escala / (cd.u ?? tex));
}

/** Dóna a les textures PNG sense recolorar (porteries) les dades d'escala i origen (cridar un cop carregades, a BootScene.create). */
export function preparaTextures(scene: Phaser.Scene): void {
  for (const nom of Object.keys(IMATGES)) { if (nom.startsWith('fons_')) continue; const t = scene.textures.get('png_' + nom) as any; if (t && t.key !== '__MISSING') t.customData = { u: 512 / QUADRE / escalaExtra(nom), ox: 0.5, oy: BASE }; }
}

/**
 * Textura d'un jugador de camp amb les poses manga completes: el dibuix de la seva combinació de cabell i barba (`cap_<combo>_<pose>`), recolorat amb
 * l'equipació, i a sobre la capa de cabell i barba tenyida amb el color triat. Torna null si el jugador és calb, o la pose o la combinació no tenen art
 * (llavors es dibuixa amb l'art anterior). Es guarda per equipació i color.
 */
export function texturaCap(scene: Phaser.Scene, pose: string, kit: Kit, aspecte: { aspecte: Aspecte; clau: string }): string | null {
  if (!teCap()) return null;
  const nom = ALIAS[pose] ?? pose, nova = poseNova(nom); if (!nova) return null;
  const a = aspecte.aspecte, combo = nova === 'celebra_puny' ? comboPuny((a.cabell as { cap?: string }).cap, (a.barba as { cap?: string }).cap) : comboCap((a.cabell as { cap?: string }).cap, (a.barba as { cap?: string }).cap, ES_ESQUENA.has(nova)); if (!combo) return null;
  const base = `cap_${combo}_${nova}`; if (!scene.textures.exists(base)) return null;
  const pelo = tePelo(combo, nova) && scene.textures.exists(`${base}_pelo`);
  const clau = `${base}_${kit.shirt}${kit.shorts}${kit.sock}${kit.keeper}${kit.guantsJug || ''}_${pelo ? a.color : ''}`.replace(/#/g, '');
  if (scene.textures.exists(clau)) return clau;
  const font = scene.textures.get(base).getSourceImage() as HTMLImageElement;
  const cv = document.createElement('canvas'); cv.width = font.width; cv.height = font.height;
  const c = cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D; c.drawImage(font, 0, 0);
  const dades = c.getImageData(0, 0, cv.width, cv.height); recolorEquip(dades.data, { shirt: kit.shirt, shorts: kit.shorts, sock: kit.sock, keeper: kit.keeper, gloves: kit.guantsJug }); c.putImageData(dades, 0, 0);
  if (pelo) c.drawImage(tintaCapa(scene.textures.get(`${base}_pelo`).getSourceImage() as HTMLImageElement, a.color), 0, 0);
  const tex = scene.textures.addCanvas(clau, cv) as Phaser.Textures.Texture;
  (tex as any).customData = { u: cv.width / QUADRE, ox: 0.5, oy: BASE };
  return clau;
}
