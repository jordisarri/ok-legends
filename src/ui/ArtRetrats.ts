// Retrats de l'art nou (spritesheet-studio, acció «retrat»): cara i espatlles de cada jugador de l'Alpicat i de cada comodí, en quatre
// expressions: A decidida (mirada desafiant), B sorpresa, C pànic i D esforç (esgotat). Són les cares de la presentació dels capitans i dels primers plans.
// Els comodins es pinten amb l'equipació de l'equip i el cabell de cada jugador.
import * as Phaser from 'phaser';
import { recolorEquip } from './Recolor';
import { cabellComodi } from './ArtComodins';

const ALP = import.meta.glob(['../../assets/art/alpicat/*/*_retrat_[ABCD].png', '../../assets/art/tempesta/*/*_retrat_[ABCD].png'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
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
const VARIANT: Record<string, string> = { decidida: 'A', esforc: 'D', sorpresa: 'B', panic: 'C' };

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
