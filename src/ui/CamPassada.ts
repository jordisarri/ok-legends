// Càmera i dibuix d'anime per als plans de la passada, el duel per la pilota i l'àrbitre (família «passada» de les cinemàtiques).
// A l'aspecte per defecte (Tsubasa) la càmera del visor no gira ni s'amplia (PanelSlot.camera és un no-op), així que aquí hi ha una càmera
// MANUAL: transforma punts del món cap a la pantalla (centre, ampliació, gir, mirall segons qui ataca) i els plans hi col·loquen els sprites i
// els dibuixos. També hi ha les peces de manga: ratlles de velocitat dirigides, línies de concentració afilades, estela de la pilota,
// bandes inclinades, polígons i el tall en diagonal. Tot són funcions pures sobre un Graphics: no toquen mai l'estat del joc.
import { W, TOP_H, hashN } from './Estil';
import type * as Phaser from 'phaser';

type G = Phaser.GameObjects.Graphics;
export type Pt = [number, number];
export const TAU = Math.PI * 2;
export const CX = W / 2, CY = TOP_H / 2;

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const c01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
/** Progrés 0..1 de `t` dins la finestra [a, b]. */
export const fin = (t: number, a: number, b: number): number => c01((t - a) / (b - a));
export const sua = (t: number): number => t * t * (3 - 2 * t);
export const surt3 = (t: number): number => 1 - Math.pow(1 - t, 3);
export const entra3 = (t: number): number => t * t * t;
/** Amb una mica de rebot al final (el cop de zoom d'un tall d'anime). */
export const cop = (t: number): number => { const k = c01(t); return k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 9) : 1; };

/**
 * Càmera 2D manual. Les escenes s'escriuen amb l'atac sempre cap a +x («món normalitzat»); `m` (+1 o -1, `dir` de la vista) mirallitza el
 * resultat a la pantalla quan ataca el rival. `cx`,`cy` és el punt del món que queda al centre; `z` l'ampliació; `roll` el gir (graus, horari).
 */
export class CamManual {
  cx = CX; cy = CY; z = 1; roll = 0;
  constructor(public m: number = 1) {}
  set(cx: number, cy: number, z = 1, roll = 0): this { this.cx = cx; this.cy = cy; this.z = z; this.roll = roll; return this; }
  /** Punt del món → punt de la pantalla (X mirallada si cal). */
  p(x: number, y: number): { x: number; y: number } {
    const a = this.roll * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = (x - this.cx) * this.z, dy = (y - this.cy) * this.z;
    const X = CX + dx * c - dy * s, Y = CY + dx * s + dy * c;
    return { x: this.m === 1 ? X : W - X, y: Y };
  }
  /** Gir del sprite a la pantalla (graus). */
  get angle(): number { return this.m * this.roll; }
}

/** Angle (graus) a la pantalla del segment a → b. */
export const angEntre = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;

/** Polígon convex ple (ventall de triangles). */
export function poli(g: G, ox: number, pts: Pt[], col: number, alpha = 1): void {
  g.fillStyle(col, alpha);
  for (let i = 1; i < pts.length - 1; i++) g.fillTriangle(ox + pts[0][0], pts[0][1], ox + pts[i][0], pts[i][1], ox + pts[i + 1][0], pts[i + 1][1]);
}
/** Rectangle girat `ang` graus, centrat a (cx, cy). */
export function banda(g: G, ox: number, cx: number, cy: number, w: number, h: number, ang: number, col: number, alpha = 1): void {
  const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), pt = (x: number, y: number): Pt => [cx + x * c - y * s, cy + x * s + y * c];
  poli(g, ox, [pt(-w / 2, -h / 2), pt(w / 2, -h / 2), pt(w / 2, h / 2), pt(-w / 2, h / 2)], col, alpha);
}
/** Cobreix tot el quadre. */
export function omple(g: G, ox: number, col: number, alpha = 1): void { g.fillStyle(col, alpha); g.fillRect(ox - 300, -300, W + 600, TOP_H + 600); }

/**
 * Ratlles de velocitat DIRIGIDES: línies paral·leles a `ang` (graus a la pantalla) que creuen tot el quadre, de llargada i velocitat diferents.
 * `sentit` -1 = passen en sentit contrari a `ang` (el fons que se'n va quan la càmera segueix el moviment); +1 = hi van a favor (estela).
 */
export function liniesDirigides(g: G, ox: number, o: { ang: number; t: number; n?: number; vel?: number; llarg?: number; cols?: number[]; alpha?: number; gruix?: number; ample?: number; sentit?: number; sem?: number; cx?: number; cy?: number }): void {
  const a = o.ang * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, n = o.n ?? 22, R = Math.hypot(W, TOP_H) / 2 + 60, T = 2 * R + 260, cols = o.cols ?? [0xffffff];
  const sg = o.sentit ?? -1, sem = o.sem ?? 0, cx = o.cx ?? CX, cy = o.cy ?? CY;
  for (let i = 0; i < n; i++) {
    const off = (hashN(i * 3.1 + sem) - 0.5) * 2 * R * (o.ample ?? 1), L = (o.llarg ?? 130) * (0.45 + hashN(i * 7.7 + sem)), v = (o.vel ?? 900) * (0.55 + hashN(i * 5.3 + sem) * 0.9);
    const pos = ((((hashN(i * 1.9 + sem) * T + sg * o.t * v) % T) + T) % T) - T / 2;
    const x0 = cx + nx * off + dx * pos, y0 = cy + ny * off + dy * pos;
    g.lineStyle((o.gruix ?? 2) * (0.5 + hashN(i * 2.7 + sem)), cols[i % cols.length], (o.alpha ?? 0.6) * (0.5 + 0.5 * hashN(i * 8.3 + sem)));
    g.lineBetween(ox + x0, y0, ox + x0 + dx * L, y0 + dy * L);
  }
}
/**
 * Línies de concentració de manga: raigs afilats (punta cap al centre) al voltant de (fx, fy), entre els radis `r0` i `r1`; parpellegen a 12 fps com
 * l'animació «a dos». Els fotogrames parells i imparells no tenen els raigs al mateix lloc.
 */
export function liniesConc(g: G, ox: number, fx: number, fy: number, o: { t: number; n?: number; r0: number; r1: number; col?: number; alpha?: number; gruix?: number; sem?: number }): void {
  const n = o.n ?? 34, f = Math.floor(o.t * 12), sem = o.sem ?? 0;
  g.fillStyle(o.col ?? 0xffffff, o.alpha ?? 0.8);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (hashN(i * 1.3 + f * 7.1 + sem) - 0.5) * (TAU / n) * 1.4, r0 = o.r0 * (0.8 + 0.5 * hashN(i * 2.9 + f + sem)), r1 = o.r1 * (0.75 + 0.5 * hashN(i * 4.1 + f * 3.3 + sem));
    const w = (o.gruix ?? 7) * (0.4 + hashN(i * 6.7 + sem)) / 2, ca = Math.cos(a), sa = Math.sin(a), px = -sa * w, py = ca * w;
    g.fillTriangle(ox + fx + ca * r0, fy + sa * r0, ox + fx + ca * r1 + px, fy + sa * r1 + py, ox + fx + ca * r1 - px, fy + sa * r1 - py);
  }
}
/** Estela afilada de la pilota: del cap (x1, y1, ample `w`) cap enrere fins a la cua (x0, y0), en tres capes que s'aclareixen. */
export function estela(g: G, ox: number, x0: number, y0: number, x1: number, y1: number, w: number, col = 0xffffff, alpha = 0.9): void {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  for (const [k, w2, a2] of [[1, 1, 0.3], [0.78, 0.62, 0.45], [0.55, 0.3, 0.9]] as [number, number, number][]) {
    const tx = x1 - dx * k, ty = y1 - dy * k;
    g.fillStyle(col, alpha * a2); g.fillTriangle(ox + x1 + nx * w * w2 / 2, y1 + ny * w * w2 / 2, ox + x1 - nx * w * w2 / 2, y1 - ny * w * w2 / 2, ox + tx, ty);
  }
}
/** Tall en diagonal que escombra el quadre (de dreta a esquerra o al revés): `k` 0..1; la vora clara és la línia del tall. Va a gFront. */
export function escombra(g: G, ox: number, k: number, ang: number, col = 0xffffff, gruix = 46): void {
  if (k <= 0 || k >= 1) return;
  const R = Math.hypot(W, TOP_H), s = lerp(-R * 0.75, R * 0.75, k);
  banda(g, ox, CX + Math.cos((ang + 90) * Math.PI / 180) * s, CY + Math.sin((ang + 90) * Math.PI / 180) * s, gruix, R * 2.4, ang + 90, col, 0.95 * Math.sin(k * Math.PI));
}
/** Fosc una mica un color (0..1). */
export function fosc(col: number, f: number): number { return (Math.round(((col >> 16) & 255) * f) << 16) | (Math.round(((col >> 8) & 255) * f) << 8) | Math.round((col & 255) * f); }
/** Aclareix un color cap al blanc (0..1). */
export function clar(col: number, f: number): number { const m = (v: number) => Math.round(v + (255 - v) * f); return (m((col >> 16) & 255) << 16) | (m((col >> 8) & 255) << 8) | m(col & 255); }
