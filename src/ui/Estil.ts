// Estil visual comú: mida lògica, tipografia de píxels, finestres de JRPG (blau amb vora blanca,
// com Captain Tsubasa de Super Nintendo) i barres. Tot el que es veu en pantalla usa això.
import * as Phaser from 'phaser';

export const W = 360, H = 640, TOP_H = 352;          // mida interna: vertical 9:16 (es reescala sencera)
export const FONT = '"Press Start 2P"';
export const COL = { blanc: '#ffffff', groc: '#ffe14a', roig: '#ff5470', blau: '#7fd1ff', verd: '#7dff9a', gris: '#9aa3c7', negre: '#14121f', or: '#ffcf33' };
export const COLOR_CAT: Record<string, number> = { DRIBBLE: 0x35c4ff, PASS: 0x7dff9a, SHOOT: 0xff6b3d, DEFENSE: 0xffd23f, GOALKEEPER: 0xff9ff3, '': 0x9aa3c7 };

/** Estil de text de píxels amb contorn negre (llegible sobre qualsevol fons). */
export function estilText(mida = 8, color: string = COL.blanc, extra: any = {}): Phaser.Types.GameObjects.Text.TextStyle {
  return { fontFamily: FONT, fontSize: `${mida}px`, color, stroke: '#000000', strokeThickness: mida >= 16 ? 4 : 2, ...extra };
}

/** Finestra de JRPG: degradat blau fosc, vora blanca doble i cantonades tallades. */
export function finestra(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, accent = 0xffffff): void {
  g.fillGradientStyle(0x1a24a8, 0x1a24a8, 0x070a3c, 0x070a3c, 1);
  g.fillRect(x + 2, y + 2, w - 4, h - 4);
  g.lineStyle(2, accent, 1); g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  g.lineStyle(1, 0x7a8aff, 1); g.strokeRect(x + 4, y + 4, w - 8, h - 8);
  g.fillStyle(0x000000, 1); // cantonades tallades (píxel)
  g.fillRect(x, y, 2, 2); g.fillRect(x + w - 2, y, 2, 2); g.fillRect(x, y + h - 2, 2, 2); g.fillRect(x + w - 2, y + h - 2, 2, 2);
}

/** Barra d'energia de píxels. */
export function barra(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, frac: number): void {
  const f = Math.max(0, Math.min(1, frac)), col = f > 0.55 ? 0x58e07a : f > 0.28 ? 0xffb43b : 0xff4d5e;
  g.fillStyle(0x000000, 1); g.fillRect(x, y, w, h);
  g.fillStyle(0x2a2f5a, 1); g.fillRect(x + 1, y + 1, w - 2, h - 2);
  if (f > 0) { g.fillStyle(col, 1); g.fillRect(x + 1, y + 1, Math.max(1, Math.floor((w - 2) * f)), h - 2); g.fillStyle(0xffffff, 0.35); g.fillRect(x + 1, y + 1, Math.max(1, Math.floor((w - 2) * f)), 1); }
}

export const clampN = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const seg = (t: number, a: number, b: number): number => clampN((t - a) / (b - a), 0, 1);
export const suau = (t: number): number => t * t * (3 - 2 * t);
export const surt = (t: number): number => 1 - Math.pow(1 - t, 3);
/** Entrada amb rebot (overshoot), per als cartells d'anime. */
export const rebot = (t: number): number => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const hashN = (n: number): number => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
