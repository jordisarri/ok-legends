// Estil visual comú, manga esportiu: tipografia Rajdhani (esportiva, condensada) per als textos i
// Bangers (còmic) per als títols; panells foscos amb vora de color i tall en diagonal; barres
// arrodonides. La mida lògica és 360 x 640 (vertical 9:16) però es renderitza al doble (Z = 2)
// perquè els vectors i els textos siguin nítids en qualsevol pantalla.
import * as Phaser from 'phaser';
import { TSUBASA } from '../look';

export const W = 360, H = 640, TOP_H = 352;
/**
 * Marge de seguretat: cap text ni opció tocable s'acosta a les vores de la pantalla més que això
 * (es tallen amb les cantonades arrodonides i les barres del mòbil, o es toquen sense voler amb el dit).
 * Lateral: MARGE per banda. Inferior: H - MARGE_BAIX.
 */
export const MARGE = 22, MARGE_BAIX = 22;
/** La part de dalt (0..TOP_H) és només per a l'acció. Sota hi ha una franja petita de marcador (BARRA_Y..BAIX_Y) i després els textos, el menú i el mapa. */
export const BARRA_Y = 352, BAIX_Y = 388;
/** Zona segura de la meitat inferior (menú, narrador, mapa i botons): x de MARGE a W - MARGE, y fins a H - MARGE_BAIX. */
export const SEGUR = { x: MARGE, w: W - 2 * MARGE, y1: H - MARGE_BAIX };
/** Factor de supermostreig: el joc es renderitza a Z vegades la mida lògica. */
export const Z = 2;
export const FONT_UI = 'Rajdhani', FONT_TITOL = 'Bangers';
export const COL = { blanc: '#ffffff', groc: '#ffe14a', roig: '#ff5470', blau: '#7fd1ff', verd: '#7dff9a', gris: '#a9b2d6', negre: '#14121f', or: '#ffcf33' };
export const COLOR_CAT: Record<string, number> = { DRIBBLE: 0x35c4ff, PASS: 0x5ee08a, SHOOT: 0xff6b3d, DEFENSE: 0xffd23f, GOALKEEPER: 0xff9ff3, '': 0x9aa3c7 };

/** Col·loca una càmera: rectangle a la pantalla (en coordenades lògiques) i zona del món que mostra. */
export function posaCamera(cam: Phaser.Cameras.Scene2D.Camera, vx: number, vy: number, vw: number, vh: number, wx: number, wy: number): void {
  cam.setViewport(vx * Z, vy * Z, vw * Z, vh * Z); cam.setZoom(Z); cam.setScroll(wx - vw / 2, wy - vh / 2);
}

/**
 * Estil de text. `mida` segueix l'escala històrica (8 = text petit, 16 = títol): 8 → 13 px de
 * Rajdhani en negreta; 16 o més → Bangers (còmic). Tots amb contorn fosc per llegir-se sobre qualsevol fons.
 */
export function estilText(mida = 8, color: string = COL.blanc, extra: any = {}): Phaser.Types.GameObjects.Text.TextStyle {
  const titol = mida >= 16, px = titol ? Math.round(mida * 1.7) : Math.round(mida * 1.6);
  return { fontFamily: titol ? FONT_TITOL : FONT_UI, fontStyle: titol ? 'normal' : 'bold', fontSize: `${px}px`, color, stroke: '#0a0f24', strokeThickness: titol ? 5 : 3, resolution: Z, ...extra } as any;
}

/** Panell esportiu: degradat blau fosc amb vora de color, brillantor a dalt i tall diagonal a la cantonada. */
export function finestra(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, accent = 0xffffff): void {
  if (TSUBASA) { g.fillStyle(0x000000, 1); g.fillRoundedRect(x, y, w, h, 9); g.lineStyle(3, 0xffffff, 1); g.strokeRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, 8); return; }   // aspecte Tsubasa: negre amb vora blanca
  g.fillStyle(0x000000, 0.35); g.fillRoundedRect(x + 1, y + 3, w, h, 8);
  g.fillGradientStyle(0x1b2a63, 0x1b2a63, 0x0a1030, 0x0a1030, 0.96); g.fillRoundedRect(x, y, w, h, 8);
  g.fillStyle(0xffffff, 0.07); g.fillRoundedRect(x + 2, y + 2, w - 4, Math.min(16, h / 3), { tl: 6, tr: 6, bl: 0, br: 0 });
  g.lineStyle(2, accent, 1); g.strokeRoundedRect(x + 0.5, y + 0.5, w - 1, h - 1, 8);
  g.fillStyle(accent, 1); g.fillTriangle(x + 1, y + 1, x + 22, y + 1, x + 1, y + 12);                       // accent de manga a la cantonada
}

/** Barra d'energia arrodonida. */
export function barra(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, frac: number): void {
  const f = Math.max(0, Math.min(1, frac)), col = f > 0.55 ? 0x4ee07a : f > 0.28 ? 0xffb43b : 0xff4d5e;
  g.fillStyle(0x000000, 0.7); g.fillRoundedRect(x, y, w, h, h / 2); g.fillStyle(0x2a3160, 1); g.fillRoundedRect(x + 1, y + 1, w - 2, h - 2, (h - 2) / 2);
  if (f > 0.02) { g.fillStyle(col, 1); g.fillRoundedRect(x + 1, y + 1, Math.max(h - 2, (w - 2) * f), h - 2, (h - 2) / 2); g.fillStyle(0xffffff, 0.35); g.fillRoundedRect(x + 3, y + 2, Math.max(2, (w - 6) * f), 2, 1); }
}

export const clampN = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const seg = (t: number, a: number, b: number): number => clampN((t - a) / (b - a), 0, 1);
export const suau = (t: number): number => t * t * (3 - 2 * t);
export const surt = (t: number): number => 1 - Math.pow(1 - t, 3);
/** Entrada amb rebot (overshoot) per als cartells. */
export const rebot = (t: number): number => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const hashN = (n: number): number => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
