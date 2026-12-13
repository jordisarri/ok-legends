// Art propi de l'Alpicat (assets/art/alpicat/export, generat amb spritesheet-studio): cada jugador té la seva cara, el seu cos i
// l'equipació vermella i negra ja pintada. Es fa servir a la vista de joc (no a les cinemàtiques, que tenen animacions pròpies) quan
// l'equip porta la primera equipació per defecte; si l'usuari canvia els colors, es torna a l'art recolorable.
import * as Phaser from 'phaser';
import { QUADRE } from './Sprites';
import { state } from '../core/rt';
import { KITS } from '../data/equipament';

/** Atles exportats: `<id>.png` + `<id>.json` (JSON hash amb pivot als peus i `anchors.punta`). */
const PNGS = import.meta.glob('../../assets/art/alpicat/export/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const JSONS = import.meta.glob('../../assets/art/alpicat/export/*.json', { eager: true, import: 'default' }) as Record<string, any>;

/** Atles de cada jugador (per id: arnau, pol, teo, kenneth, adam). */
const ATLES: Record<string, { png: string; json: any }> = {};
for (const [cami, url] of Object.entries(PNGS)) {
  const id = (cami.split('/').pop() as string).replace('.png', ''), json = JSONS[cami.replace('.png', '.json')];
  if (json?.frames) ATLES[id] = { png: url, json };
}

/** Pose del joc → fotograma de l'atles (sense el prefix del jugador). Les que no hi són es dibuixen amb l'art de sempre. */
export const CAMP: Record<string, string> = {
  idle: 'repos_A', driblat: 'patinar_A', regat: 'patinar_A', defensa: 'defensar_A', cau: 'caure_A',
  corre0: 'patinar_A', corre1: 'patinar_B', corre2: 'patinar_C', corre3: 'patinar_B',
  patina_1: 'patinar_A', patina_2: 'patinar_B', patina_3: 'patinar_C',
};
export const PORTER: Record<string, string> = { porter_ajupit: 'guardia_A', k_idle: 'guardia_A', porter_idle: 'guardia_A', k_guardes: 'lateral_A', k_dive: 'parada_B' };
/** Cicle de patinar de la vista de joc (`patinac_00`..`11`): A-B-C-B, tres fotogrames de 12 per pas. */
export const PATINA = ['patinar_A', 'patinar_B', 'patinar_C', 'patinar_B'];

/** Carrega els atles (BootScene.preload, via carregaImatges). */
export function carregaAlpicat(loader: Phaser.Loader.LoaderPlugin): void {
  for (const [id, a] of Object.entries(ATLES)) loader.atlas(`alp_${id}`, a.png, a.json);
}

/** Id de l'art de l'Alpicat d'un jugador, o null si no en té (o no és el moment de fer-lo servir). */
function quiAlpicat(p: any, kit: any): string | null {
  if (!p || p.team !== 0 || state.mode === 'CINEMATICA') return null;
  if ((kit?.shirt ?? '').toLowerCase() !== KITS.home.shirt) return null;   // l'art porta l'equipació titular pintada: amb altres colors, l'art recolorable
  const id = String(p.name ?? '').toLowerCase();
  return ATLES[id] ? id : null;
}

/** Fotograma de l'atles per a una pose, o null. */
function fotograma(id: string, p: any, pose: string): string | null {
  const m = /^patinac_(\d\d)$/.exec(pose);
  const f = m ? PATINA[Math.floor(Number(m[1]) / 3) % 4] : p.keeper ? PORTER[pose] : CAMP[pose];
  return f && ATLES[id].json.frames[`${id}_${f}`] ? `${id}_${f}` : null;
}

/**
 * Textura d'un jugador de l'Alpicat en una pose (un llenç per fotograma, amb el retall tornat a la mida sencera perquè l'origen
 * sigui el mateix a tots), o null si s'ha de dibuixar amb l'art de sempre. `customData` segueix el conveni de Sprites.ts.
 */
export function texturaAlpicat(scene: Phaser.Scene, p: any, kit: any, pose: string): string | null {
  const id = quiAlpicat(p, kit); if (!id) return null;
  const nom = fotograma(id, p, pose); if (!nom || !scene.textures.exists(`alp_${id}`)) return null;
  const clau = `alpf_${nom}`; if (scene.textures.exists(clau)) return clau;
  const d = ATLES[id].json.frames[nom], ss = d.sourceSize, src = scene.textures.get(`alp_${id}`).getSourceImage() as HTMLImageElement;
  const cv = document.createElement('canvas'); cv.width = ss.w; cv.height = ss.h;
  (cv.getContext('2d') as CanvasRenderingContext2D).drawImage(src, d.frame.x, d.frame.y, d.frame.w, d.frame.h, d.spriteSourceSize.x, d.spriteSourceSize.y, d.frame.w, d.frame.h);
  const tex = scene.textures.addCanvas(clau, cv) as Phaser.Textures.Texture;
  (tex as any).customData = { u: ss.w / QUADRE, ox: d.pivot.x, oy: d.pivot.y };
  return clau;
}

/**
 * Punta de l'estic (on va la pilota) d'un jugador de l'Alpicat, en unitats lògiques respecte als peus i amb `cara` +1 mirant a la
 * dreta, com `puntaEstic`; null si el jugador no fa servir aquest art o la pose no porta l'estic a la vista.
 */
export function puntaAlpicat(p: any, kit: any, pose: string, cara = 1): { x: number; y: number } | null {
  const id = quiAlpicat(p, kit); if (!id) return null;
  const nom = fotograma(id, p, pose), d = nom ? ATLES[id].json.frames[nom] : null, t = d?.anchors?.punta;
  if (!t) return null;
  const u = d.sourceSize.w / QUADRE;
  return { x: ((t.x - d.sourceSize.w * d.pivot.x) / u) * cara, y: (t.y - d.sourceSize.h * d.pivot.y) / u };
}
