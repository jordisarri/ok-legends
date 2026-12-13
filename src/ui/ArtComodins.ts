// Art dels comodins (assets/art/comodins/export, generat amb spritesheet-studio): 9 jugadors base amb l'equipació en COLORS CLAU
// (samarreta magenta, pantalons cian, mitgetes grogues; porter verd) i el cabell marró molt fosc. Cada equip de comodins
// (data/equips.json: `comodi` i `cabell` de cada jugador) els pinta amb la seva equipació i el color de cabell de cada jugador.
// Com l'art de l'Alpicat, es fa servir a la vista de joc i no a les cinemàtiques.
import * as Phaser from 'phaser';
import { QUADRE } from './Sprites';
import { recolorEquip } from './Recolor';
import { CAMP, PORTER, PATINA } from './ArtAlpicat';
import { state } from '../core/rt';
import dades from '../../data/equips_comodins.json';

const PNGS = import.meta.glob('../../assets/art/comodins/export/comodi*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const JSONS = import.meta.glob('../../assets/art/comodins/export/comodi*.json', { eager: true, import: 'default' }) as Record<string, any>;

/** Atles de cada comodí (per id: comodi01..comodi09). */
const ATLES: Record<string, { png: string; json: any }> = {};
for (const [cami, url] of Object.entries(PNGS)) {
  const id = (cami.split('/').pop() as string).replace('.png', ''), json = JSONS[cami.replace('.png', '.json')];
  if (json?.frames) ATLES[id] = { png: url, json };
}
/** Colors de cabell per nom (data/equips_comodins.json). 'natural' és el de l'art: no es recolora. */
const CABELLS: Record<string, string> = dades.cabells;

/** Carrega els atles dels comodins (BootScene.preload). */
export function carregaComodins(loader: Phaser.Loader.LoaderPlugin): void {
  for (const [id, a] of Object.entries(ATLES)) loader.atlas(`com_${id}`, a.png, a.json);
}

/** Comodí d'un jugador, o null si no en fa servir (o és una cinemàtica). */
function quiComodi(p: any): string | null {
  if (!p?.comodi || state.mode === 'CINEMATICA') return null;
  return ATLES[p.comodi] ? p.comodi : null;
}

/** Fotograma de l'atles per a una pose, o null (la pose es dibuixa amb l'art de sempre). */
function fotograma(id: string, p: any, pose: string): string | null {
  const m = /^patinac_(\d\d)$/.exec(pose);
  const f = m ? PATINA[Math.floor(Number(m[1]) / 3) % 4] : p.keeper ? PORTER[pose] : CAMP[pose];
  return f && ATLES[id].json.frames[`${id}_${f}`] ? `${id}_${f}` : null;
}

/** Color de cabell d'un jugador (#rrggbb), o undefined si porta el de l'art. */
export function cabellComodi(nom: string | undefined): string | undefined {
  return nom && nom !== 'natural' ? CABELLS[nom] : undefined;
}

/**
 * Textura d'un comodí en una pose, pintada amb l'equipació `kit` i el seu color de cabell (un llenç per combinació, guardat), o null
 * si s'ha de dibuixar amb l'art de sempre. `customData` segueix el conveni de Sprites.ts.
 */
export function texturaComodi(scene: Phaser.Scene, p: any, kit: any, pose: string): string | null {
  const id = quiComodi(p); if (!id) return null;
  const nom = fotograma(id, p, pose); if (!nom || !scene.textures.exists(`com_${id}`)) return null;
  const hair = cabellComodi(p.cabell);
  const clau = `comf_${nom}_${kit.shirt}${kit.shorts}${kit.sock}${kit.keeper}${kit.guantsJug ?? ''}_${hair ?? 'n'}`;
  if (scene.textures.exists(clau)) return clau;
  const d = ATLES[id].json.frames[nom], ss = d.sourceSize, src = scene.textures.get(`com_${id}`).getSourceImage() as HTMLImageElement;
  const cv = document.createElement('canvas'); cv.width = ss.w; cv.height = ss.h;
  const c = cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  c.drawImage(src, d.frame.x, d.frame.y, d.frame.w, d.frame.h, d.spriteSourceSize.x, d.spriteSourceSize.y, d.frame.w, d.frame.h);
  const im = c.getImageData(0, 0, ss.w, ss.h);
  recolorEquip(im.data, { shirt: kit.shirt, shorts: kit.shorts, sock: kit.sock, keeper: kit.keeper, hair, gloves: kit.guantsJug });
  c.putImageData(im, 0, 0);
  const tex = scene.textures.addCanvas(clau, cv) as Phaser.Textures.Texture;
  (tex as any).customData = { u: ss.w / QUADRE, ox: d.pivot.x, oy: d.pivot.y };
  return clau;
}

/** Punta de l'estic d'un comodí (unitats lògiques respecte als peus, `cara` +1 = mira a la dreta), com `puntaAlpicat`; null si no en fa servir. */
export function puntaComodi(p: any, pose: string, cara = 1): { x: number; y: number } | null {
  const id = quiComodi(p); if (!id) return null;
  const nom = fotograma(id, p, pose), d = nom ? ATLES[id].json.frames[nom] : null, t = d?.anchors?.punta;
  if (!t) return null;
  const u = d.sourceSize.w / QUADRE;
  return { x: ((t.x - d.sourceSize.w * d.pivot.x) / u) * cara, y: (t.y - d.sourceSize.h * d.pivot.y) / u };
}
