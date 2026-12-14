// Retrats de l'art nou (spritesheet-studio, acció «retrat»): cara i espatlles de cada jugador de l'Alpicat i de cada comodí, en quatre
// expressions: A decidida (mirada desafiant), B sorpresa, C pànic i D esforç (esgotat). Són les cares de la presentació dels capitans i dels primers plans.
// Els comodins es pinten amb l'equipació de l'equip i el cabell de cada jugador.
import * as Phaser from 'phaser';
import { recolorEquip } from './Recolor';
import { cabellComodi } from './ArtComodins';
import { TEAMS } from '../data/equips';
import { kitRivalTriat, COLORS_RIVAL_DEFECTE } from '../data/equipament';
import { EXPRESSIONS } from '../core/GuioParser';

const ALP = import.meta.glob(['../../assets/art/alpicat/*/*_retrat_[ABCD].png', '../../assets/art/tempesta/*/*_retrat_[ABCD].png', '../../assets/art/llista/*/*_retrat_[ABCD].png'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const COM = import.meta.glob('../../assets/art/comodins/*/*_retrat_[ABCD].png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** Mida a què es dibuixen (la de les cares genèriques, perquè els primers plans les col·loquin igual). */
const MIDA = 512;
/** Fracció de dalt del retrat on hi ha el cabell (fins a sobre dels ulls). */
const ZONA_CABELL = 0.4;

const id = (cami: string): string => (cami.split('/').pop() as string).replace(/_retrat_([ABCD])\.png$/, '_$1');
const RETRATS: Record<string, string> = {};
for (const [c, u] of Object.entries(ALP)) RETRATS[`alp_${id(c)}`] = u;
for (const [c, u] of Object.entries(COM)) RETRATS[`com_${id(c)}`] = u;

/** Retrats dels personatges que no juguen (assets/art/personatges: comentarista, titellaire, albert): `pers_<id>_<A|B|C>` (A repòs, B parlant, C cridant). */
const PERS = import.meta.glob('../../assets/art/personatges/*/*_retrat_[ABC].png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** Carrega els retrats (BootScene.preload). */
export function carregaRetrats(loader: Phaser.Loader.LoaderPlugin): void {
  for (const [k, u] of Object.entries(RETRATS)) loader.image(`retrat_${k}`, u);
  for (const [c, u] of Object.entries(PERS)) loader.image(`pers_${id(c)}`, u);
}

/** Variant del retrat de cada expressió dels primers plans (la que no hi sigui fa servir la decidida). */
/** Només dues cares durant el partit: decidida (agressiva) i sorpresa. Les d'esforç (esgotat) i pànic no s'usen: es confonien amb el cansament i no s'entenien. */
const VARIANT: Record<string, string> = { decidida: 'A', esforc: 'A', sorpresa: 'B', panic: 'B' };

/**
 * Nom del retrat d'un jugador amb l'expressió `expr` (`retrat:<clau>:<cabell>`) per a `texturaExpressio`, o null si no en té:
 * els jugadors de l'Alpicat i els fets amb comodins.
 */
export function nomRetrat(p: any, expr = 'decidida'): string | null {
  const base = p?.art ? `alp_${p.art}` : p?.comodi ? `com_${p.comodi}` : p?.team === 0 ? `alp_${String(p?.nomBase ?? p?.name ?? '').toLowerCase()}` : '';
  const clau = [`${base}_${VARIANT[expr] ?? 'A'}`, `${base}_A`].find(k => RETRATS[k]);
  return clau ? `retrat:${clau}:${p?.comodi ? p.cabell ?? 'natural' : 'natural'}` : null;
}

/** Textura d'un retrat (`nom` de `nomRetrat`) a 512 × 512, amb l'equipació `kit` i el cabell del jugador si és un comodí; null si no hi és. */
export function texturaRetrat(scene: Phaser.Scene, nom: string, kit: any): string | null {
  const [, clau, cabell] = nom.split(':'), font = `retrat_${clau}`;
  if (!scene.textures.exists(font)) return null;
  const com = clau.startsWith('com_'), hair = com ? cabellComodi(cabell) : undefined;
  const k = com ? `rt_${clau}_${kit.shirt}${kit.keeper}_${hair ?? 'n'}`.replace(/#/g, '') : `rt_${clau}`;
  if (scene.textures.exists(k)) return k;
  const img = scene.textures.get(font).getSourceImage() as HTMLImageElement, cv = document.createElement('canvas'); cv.width = MIDA; cv.height = MIDA;
  const c = cv.getContext('2d', { willReadFrequently: com }) as CanvasRenderingContext2D; c.drawImage(img, 0, 0, MIDA, MIDA);
  if (com) { const d = c.getImageData(0, 0, MIDA, MIDA); recolorEquip(d.data, { shirt: kit.shirt, shorts: kit.shorts, sock: kit.sock, keeper: kit.keeper, hair, zonaCabell: ZONA_CABELL }); c.putImageData(d, 0, 0); }
  (scene.textures.addCanvas(k, cv) as any).customData = { u: 1 };
  return k;
}

/** Equipació amb què es pinten els retrats dels comodins de les escenes que no són d'un equip concret (La Tempesta emmascarada: tot negre). */
const KIT_NEGRE = { shirt: '#1a1a21', shorts: '#1a1a21', sock: '#1a1a21', keeper: '#1a1a21' };

/**
 * Textura del retrat d'un personatge de les escenes del mode història (`clau` del repartiment de dialegs.ca.md) amb l'expressió `expr`
 * (neutral, parla, crida, sorpresa, esforc, trist). Formes de `clau`: `alpicat:<id>`, `tempesta:<id>`, `llista:<id>` (retrats dels jugadors),
 * `pers:<id>` (personatges), `comodins:<comodiNN>` (emmascarat, tot negre) i `jugador:<equip>:<nom>` (un jugador amb comodí d'un equip, amb el seu cabell i equipació).
 * Si l'expressió no existeix per a aquell personatge, fa servir la A. Torna null si el personatge encara no té art.
 */
export function retratEscena(scene: Phaser.Scene, clau: string | null, expr: string): string | null {
  if (!clau) return null;
  const v = EXPRESSIONS[expr] ?? 'A', [tipus, a, b] = clau.split(':');
  const prova = (f: (x: string) => string | null): string | null => { for (const x of [v, 'A']) { const k = f(x); if (k) return k; } return null; };
  const tex = (k: string): string | null => (scene.textures.exists(k) ? k : null);
  if (tipus === 'alpicat' || tipus === 'tempesta' || tipus === 'llista') return prova(x => tex(`retrat_alp_${a}_${x}`));
  if (tipus === 'pers') return prova(x => tex(`pers_${a}_${x}`));
  if (tipus === 'comodins') return prova(x => texturaRetrat(scene, `retrat:com_${a}_${x}:natural`, KIT_NEGRE));
  if (tipus === 'jugador') {
    const eq = TEAMS[a], p = eq?.players.find((q: any) => q.name === b); if (!eq || !p?.comodi) return null;
    const kit = kitRivalTriat({ ...COLORS_RIVAL_DEFECTE, ...eq.kit });
    return prova(x => texturaRetrat(scene, `retrat:com_${p.comodi}_${x}:${p.cabell ?? 'natural'}`, kit));
  }
  return null;
}

/** Fons (`assets/art/historia/fons/<clau>.png`, 9:16) i imatges (`.../imatges/<clau>.png`) de les escenes: textures `hfons_<clau>` i `himg_<clau>`. */
const HFONS = import.meta.glob('../../assets/art/historia/fons/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const HIMG = import.meta.glob('../../assets/art/historia/imatges/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** Claus de textura de les imatges d'una escena que encara no són a la memòria: fons `hfons_<c>`, imatge `himg_<c>`, plans de cinemàtica `himg_cine_<c>_<n>`. */
export function carregaEscenaHistoria(loader: Phaser.Loader.LoaderPlugin, textures: Phaser.Textures.TextureManager, fons: string[], imatges: string[], cines: string[]): string[] {
  const nous: string[] = [];
  const posa = (k: string, u: string | undefined): void => { if (u && !textures.exists(k) && !nous.includes(k)) { loader.image(k, u); nous.push(k); } };
  const url = (m: Record<string, string>, c: string): string | undefined => m[Object.keys(m).find(r => r.endsWith('/' + c + '.png')) ?? ''];
  for (const c of fons) posa('hfons_' + c, url(HFONS, c));
  for (const c of imatges) posa('himg_' + c, url(HIMG, c));
  for (const c of cines) for (let n = 1; url(HIMG, `cine_${c}_${n}`); n++) posa(`himg_cine_${c}_${n}`, url(HIMG, `cine_${c}_${n}`));
  return nous;   // les imatges es carreguen només quan cal (cada una pesa uns 4 MB a la GPU) i l'escena les allibera en sortir
}
