// Art nou (spritesheet-studio): l'Alpicat i els comodins. Atles exportats amb pocs fotogrames per jugador (repòs, patinar A-B-C,
// passar A-B, xutar A-B-C, defensar, caure, celebrar en primer pla; porter: guàrdia, lateral A-B, parada A-B, celebrar).
// Aquí hi ha el que comparteixen: quin fotograma fa servir cada pose del joc (també les de les cinemàtiques), la mida a la
// pantalla i com es fa una textura o la punta de l'estic a partir d'un fotograma de l'atles.
import * as Phaser from 'phaser';
import { QUADRE } from './Sprites';
import { tune } from '../core/rt';

/** Cicle de patinar: A-D-B-C-E-B (D i E: la cama de darrere es recupera enlaire). Qui encara no té D o E fa servir A o C (RESERVA). */
export const PATINA = ['patinar_A', 'patinar_D', 'patinar_B', 'patinar_C', 'patinar_E', 'patinar_B'];
/** Cicle de patinar de cara a la càmera: A-B-C-B. */
export const PATINA_CARA = ['patinarcara_A', 'patinarcara_B', 'patinarcara_C', 'patinarcara_B'];
/** Fotogrames de reserva, per ordre, per a un d'art nou que un jugador encara no té. */
const RESERVA: Record<string, string[]> = {
  patinar_D: ['patinar_A'], patinar_E: ['patinar_C'],
  esquena_A: ['patinar_A'], patinarcara_A: ['patinar_A'], patinarcara_B: ['patinarcara_A', 'patinar_B'], patinarcara_C: ['patinarcara_A', 'patinar_C'],
  xutarcara_A: ['xutar_A'], xutarcara_B: ['xutarcara_A', 'xutar_B'], regat_A: ['patinar_A'], entrada_A: ['defensar_A'], cara_A: ['guardia_A'],
};
/**
 * Nom complet (`<id>_<fotograma>`) del fotograma de `pose` que hi ha a `frames`, provant els de reserva si cal (primer la mateixa
 * vista, perquè una animació de cara no salti al perfil a mig cicle); null si no n'hi ha cap.
 */
export function triaFotograma(id: string, frames: Record<string, any>, pose: string, porter: boolean): string | null {
  const f = fotogramaNou(pose, porter); if (!f) return null;
  for (const q of [f, ...(RESERVA[f] ?? [])]) if (frames[`${id}_${q}`]) return `${id}_${q}`;
  return null;
}
/** Unitats d'alçada que ocupa el llenç d'un primer pla (la celebració): com un jugador sencer de l'art antic. */
const ALCADA_PRIMER_PLA = 50;

/** Escala de l'art nou respecte al llenç (data/config.json: escala_art_nou). */
const escala = (): number => { try { return tune.escala_art_nou ?? 1.3; } catch { return 1.3; } };

/** Fotograma d'un pas d'una animació de `n` passos repartit en trams (p. ex. [3, 2, 3] → A, B, C). */
function tram(f: number, trams: number[], lletres: string[], acc: string): string {
  let s = 0; for (let i = 0; i < trams.length; i++) { s += trams[i]; if (f < s) return `${acc}_${lletres[i]}`; }
  return `${acc}_${lletres[lletres.length - 1]}`;
}

/**
 * Fotograma de l'atles (sense el prefix del jugador) per a una pose del joc, o null si no n'hi ha cap d'equivalent. La de repòs es
 * dibuixa patinant: en un partit no s'està mai quiet. Si un jugador no té el fotograma, `triaFotograma` en prova un de reserva.
 */
export function fotogramaNou(pose: string, porter: boolean): string | null {
  const n = pose.replace(/_v\d+$/, '').replace(/^sc_/, '');
  const num = /_(\d\d)$/.exec(n), f = num ? Number(num[1]) : 0, arrel = num ? n.slice(0, -3) : n;
  if (porter || n.startsWith('porter_') || n.startsWith('k_') || n.startsWith('kf')) {
    if (n === 'celebra') return 'celebrar_A';
    if (/guardes|cama/.test(n)) return n.includes('cama') ? 'lateral_B' : 'lateral_A';
    if (/dive|gran|desvia/.test(n)) return 'parada_B';
    if (/braç|atrapa|bloca/.test(n)) return 'parada_A';
    if (/^kf|^porter_cara/.test(n)) return 'cara_A';   // de cara a la càmera (ajupit, estic)
    return 'guardia_A';   // ajupit, idle, estic...
  }
  switch (arrel) {
    case 'patinac': return PATINA[Math.floor(f / 2) % PATINA.length];
    case 'patina_cam': return PATINA_CARA[Math.floor(f / 3) % 4];
    case 'anim_corre_cam': return PATINA_CARA[Math.floor(f / 2) % 4];
    case 'anim_passa': return f < 4 ? 'passar_A' : 'passar_B';
    case 'anim_xut_front': return f < 3 ? 'xutarcara_A' : 'xutarcara_B';
    case 'anim_xut_lat': return tram(f, [3, 2, 3], ['A', 'B', 'C'], 'xutar');
    case 'anim_intercepta': return 'entrada_A';
  }
  if (/^corre(\d)$/.test(n)) return PATINA[[0, 2, 3, 2][Number(n.slice(5)) % 4]];
  if (/^patina_(\d)$/.test(n)) return PATINA[[0, 2, 3][(Number(n.slice(7)) - 1) % 3]];
  if (n === 'xut_front_carrega') return 'xutarcara_A';
  if (n === 'xut_front_copeja') return 'xutarcara_B';
  if (/carrega$/.test(n) || n === 'esq_xut0') return 'xutar_A';
  if (/copeja$/.test(n) || n === 'esq_xut1') return 'xutar_B';
  switch (n) {
    case 'idle': return 'patinar_A';
    case 'repos': return 'repos_A';   // dret, quiet, l'estic recolzat a terra (plantejament)
    case 'esquena': case 'def_esquena': return 'esquena_A';
    case 'driblat': case 'regat': return 'regat_A';
    case 'defensa': return 'defensar_A';
    case 'intercepta': case 'entrada': return 'entrada_A';
    case 'passada': case 'passa': return 'passar_B';
    case 'cau': return 'caure_A';
    case 'celebra': return 'celebrar_A';
    case 'celebra_puny': return 'celebrar_B';
  }
  return null;
}

/** Píxels del fotograma per unitat lògica: els primers plans ocupen ALCADA_PRIMER_PLA d'alt; la resta, el llenç fa QUADRE / escala d'ample. */
function pxUnitat(d: any): number { return d.pivot.y >= 0.999 ? d.sourceSize.h / ALCADA_PRIMER_PLA : d.sourceSize.w / QUADRE / escala(); }

/**
 * Textura (llenç sencer, amb el retall al seu lloc perquè l'origen sigui el mateix a tots els fotogrames) d'un fotograma de l'atles
 * `atles`; `pinta` recolora els píxels si cal. Es guarda amb la clau `clau`. `customData` segueix el conveni de Sprites.ts.
 */
export function texturaFotograma(scene: Phaser.Scene, atles: string, d: any, clau: string, pinta?: (px: Uint8ClampedArray) => void): string {
  if (scene.textures.exists(clau)) return clau;
  const ss = d.sourceSize, src = scene.textures.get(atles).getSourceImage() as HTMLImageElement;
  const cv = document.createElement('canvas'); cv.width = ss.w; cv.height = ss.h;
  const c = cv.getContext('2d', { willReadFrequently: !!pinta }) as CanvasRenderingContext2D;
  c.drawImage(src, d.frame.x, d.frame.y, d.frame.w, d.frame.h, d.spriteSourceSize.x, d.spriteSourceSize.y, d.frame.w, d.frame.h);
  if (pinta) { const im = c.getImageData(0, 0, ss.w, ss.h); pinta(im.data); c.putImageData(im, 0, 0); }
  const tex = scene.textures.addCanvas(clau, cv) as Phaser.Textures.Texture;
  (tex as any).customData = { u: pxUnitat(d), ox: d.pivot.x, oy: d.pivot.y };
  return clau;
}

/** Punta de l'estic d'un fotograma, en unitats lògiques respecte a l'origen (`cara` +1 = mira a la dreta), o null si no en té. */
export function puntaFotograma(d: any, cara = 1): { x: number; y: number } | null {
  const t = d?.anchors?.punta; if (!t) return null;
  const u = pxUnitat(d);
  return { x: ((t.x - d.sourceSize.w * d.pivot.x) / u) * cara, y: (t.y - d.sourceSize.h * d.pivot.y) / u };
}

/** Fotogrames registrats de tots els atles (Alpicat i comodins): la mitjana de la punta de cada fotograma es calcula el primer cop. */
const REGISTRATS: { prefix: string; frames: Record<string, any> }[] = [];
let puntes: Record<string, { x: number; y: number }> | null = null;
/** Registra els fotogrames d'un atles (`prefix` = id del jugador) per a `puntaMitjana`. */
export function registraPuntes(prefix: string, frames: Record<string, any>): void { REGISTRATS.push({ prefix, frames }); puntes = null; }
function calculaPuntes(): Record<string, { x: number; y: number }> {
  const acc: Record<string, { x: number; y: number; n: number }> = {};
  for (const { prefix, frames } of REGISTRATS) for (const [nom, d] of Object.entries(frames)) {
    const t = puntaFotograma(d); if (!t) continue;
    const f = nom.slice(prefix.length + 1), m = acc[f] ?? (acc[f] = { x: 0, y: 0, n: 0 });
    m.x += t.x; m.y += t.y; m.n++;
  }
  return Object.fromEntries(Object.entries(acc).map(([f, m]) => [f, { x: m.x / m.n, y: m.y / m.n }]));
}
/**
 * Punta de l'estic de l'art nou per a una pose (mitjana de tots els jugadors), per a les cinemàtiques que col·loquen la pilota
 * sense saber quin jugador la porta; null si la pose no té equivalent a l'art nou.
 */
export function puntaMitjana(pose: string, cara = 1): { x: number; y: number } | null {
  const f = fotogramaNou(pose, false), P = (puntes ??= calculaPuntes()), m = f ? [f, ...(RESERVA[f] ?? [])].map(q => P[q]).find(Boolean) : undefined;
  return m ? { x: m.x * cara, y: m.y } : null;
}
