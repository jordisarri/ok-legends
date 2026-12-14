// Peces comunes de les pantalles de menú (inici, equips i jugadors): rectangles tàctils, botons, mostres de color i l'<input> DOM del nom.
// Tot el text ve de src/i18n/ca.ts; aquestes funcions només dibuixen i no toquen l'estat del partit.
import * as Phaser from 'phaser';
import { W, COL, estilText, finestra, FONT_UI } from './Estil';

/** Rectangle tàctil en coordenades lògiques (360 x 640). */
export interface Rect { x: number; y: number; w: number; h: number }
/** Cert si el punt és dins el rectangle. */
export const dins = (r: Rect, p: { x: number; y: number }): boolean => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
/** Botó «Enrere» comú a totes les pantalles: sempre dalt a l'esquerra. */
export const BTN_ENRERE: Rect = { x: 8, y: 8, w: 78, h: 26 };
/** Mostres de color d'una fila centrada: `n` mostres de 34 x 28 amb 6 de separació. */
export function filaMostres(n: number, y: number): Rect[] {
  const w = 34, gap = 6, x0 = (W - (n * w + (n - 1) * gap)) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + gap), y, w, h: 28 }));
}
/** Dibuixa un botó rectangular amb vora de color (`actiu` = escollit; `premut` = el botó s'enfonsa un píxel). */
export function boto(g: Phaser.GameObjects.Graphics, r: Rect, accent: number, actiu = false): void {
  finestra(g, r.x, r.y, r.w, r.h, accent);
  if (actiu) { g.fillStyle(accent, 0.3); g.fillRoundedRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 6); }
}
/** Mostres de color amb la triada marcada amb un contorn blanc gruixut. */
export function mostres(g: Phaser.GameObjects.Graphics, rs: Rect[], cols: string[], triat: string | undefined): void {
  rs.forEach((r, i) => {
    const t = cols[i] === triat;
    g.fillStyle(0x000000, 0.5); g.fillRoundedRect(r.x, r.y + 2, r.w, r.h, 6);
    g.fillStyle(parseInt(cols[i].slice(1), 16), 1); g.fillRoundedRect(r.x, r.y, r.w, r.h, 6);
    g.lineStyle(t ? 4 : 1.5, t ? 0xffffff : 0x000000, t ? 1 : 0.55); g.strokeRoundedRect(r.x, r.y, r.w, r.h, 6);
  });
}
/** Text centrat dins un rectangle (retorna l'objecte per poder canviar-ne el text). */
export function textEn(s: Phaser.Scene, r: Rect, text: string, color: string = COL.blanc, mida = 8): Phaser.GameObjects.Text {
  return s.add.text(r.x + r.w / 2, r.y + r.h / 2, text, estilText(mida, color)).setOrigin(0.5);
}
/** Camp de text DOM (#nomEquip) posat a sobre del llenç, al rectangle lògic `r`. */
export function posaInput(canvas: HTMLCanvasElement, input: HTMLInputElement, r: Rect): void {
  const b = canvas.getBoundingClientRect(), k = b.width / W;
  Object.assign(input.style, { display: 'block', left: `${b.left + r.x * k}px`, top: `${b.top + r.y * k}px`, width: `${r.w * k}px`, height: `${r.h * k}px`, fontSize: `${14 * k}px`, fontFamily: FONT_UI, fontWeight: '400' });
}
/** Amaga el camp de text DOM. */
export function amagaInput(input: HTMLInputElement): void { input.style.display = 'none'; input.blur(); }
