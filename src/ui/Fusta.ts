// Estil «la tanca del pavelló»: tota la interfície surt de la pista d'un pavelló de poble. Els panells són taulons de fusta
// envernissada, les opcions són rètols pintats a mà sobre un tauló (com els anuncis dels comerços a la tanca), el marcador
// té plaques de números pintades i les barres són solcs amb pintura. Tot es dibuixa amb vectors (cap imatge nova).
// Les irregularitats (vores de la pintura, vetes, nusos) són deterministes segons la posició: no tremolen d'un fotograma a l'altre.
// Referència visual: production/qa/evidence/2026-12-14_proposta-ui2-B-tanca.jpg.
import type * as Phaser from 'phaser';

/** Colors de la fusta i de la pintura base. */
export const FUSTA = {
  clara: 0xc8a06a, mitja: 0x9a6b3e, fosca: 0x6b4a2c, nogal: 0x4a321d, vora: 0x2a1d12,
  crema: 0xf4efe2, groc: 0xffd23f,
};
/** Pintura de rètol de cada categoria de jugada (la mateixa clau que COLOR_CAT). */
export const PINTURA: Record<string, number> = { DRIBBLE: 0x1f4f8f, PASS: 0x2f6b3a, SHOOT: 0xc8312c, DEFENSE: 0xa8731a, GOALKEEPER: 0x7d3c6e, '': 0x4f5d6b };
/** Color del text pintat sobre un rètol (crema) i del seu contorn (fusta fosca). */
export const TINTA = { text: '#f4efe2', vora: '#2a1d12', apagat: '#b9ab90' };

type G = Phaser.GameObjects.Graphics;
type Pt = { x: number; y: number };
/** Atzar determinista de -1 a 1 per a una llavor i un índex. */
/** Aclareix (k > 0) o enfosqueix (k < 0) un color, en percentatge. */
const to = (c: number, k: number): number => { const f = (v: number) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k / 100 : v * (1 + k / 100)))); return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255); };
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const j = (s: number, i: number): number => { const v = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
/** Llavor estable a partir d'una posició (el mateix tauló dibuixa sempre les mateixes vetes). */
export const llavor = (x: number, y: number, w = 0): number => Math.round(x) * 0.731 + Math.round(y) * 1.913 + Math.round(w) * 0.377;

/** Pintura pròpia d'un color d'accent de la UI antiga (els colors de categoria passen a la seva pintura; la resta s'enfosqueix i es dessatura). */
export function pinturaDe(accent: number, cats: Record<string, number>): number {
  for (const k of Object.keys(cats)) if (cats[k] === accent) return PINTURA[k] ?? PINTURA[''];
  const r = (accent >> 16) & 255, g = (accent >> 8) & 255, b = accent & 255, m = (r + g + b) / 3;
  const f = (c: number) => Math.round((c * 0.55 + m * 0.45) * 0.62);
  return (f(r) << 16) | (f(g) << 8) | f(b);
}

/** Vetes de la fusta: línies fines i ondulades i, de tant en tant, un nus. */
function vetes(g: G, x: number, y: number, w: number, h: number, base: number, s: number): void {
  const n = Math.max(2, Math.round(h / 6)), fosc = to(base, -18);
  g.lineStyle(1, fosc, 0.35);
  for (let k = 0; k < n; k++) {
    const y0 = y + (k + 0.5) * h / n + j(s, k) * 1.2, ona = 18 + 14 * (j(s, k + 40) + 1), fase = j(s, k + 80) * 6;
    g.beginPath();
    for (let xx = 0; xx <= w; xx += 10) { const yy = clamp(y0 + Math.sin(xx / ona + fase) * 1.1, y + 1, y + h - 1); if (xx === 0) g.moveTo(x, yy); else g.lineTo(x + xx, yy); }
    g.strokePath();
  }
  if (w > 60 && j(s, 7) > 0.2) { const kx = x + w * (0.25 + 0.5 * (j(s, 8) + 1) / 2), ky = y + h * (0.35 + 0.3 * (j(s, 9) + 1) / 2); g.lineStyle(1, fosc, 0.45); g.strokeEllipse(kx, ky, 9, Math.min(4, h * 0.3)); g.fillStyle(fosc, 0.35); g.fillEllipse(kx, ky, 3, 1.6); }
}

/**
 * Tauló de fusta: ombra dura, color de la fusta, vetes, llum a la vora de dalt i fosc a la de baix. `claus` hi posa dos claus a cada punta.
 * Ex.: `taulo(g, 146, 400, 204, 44, FUSTA.clara)` → un tauló de la tanca per a una opció del menú.
 */
export function taulo(g: G, x: number, y: number, w: number, h: number, color: number = FUSTA.clara, o: { ombra?: boolean; claus?: boolean; alfa?: number } = {}): void {
  const a = o.alfa ?? 1, s = llavor(x, y, w);
  if (o.ombra !== false) { g.fillStyle(FUSTA.vora, 0.7 * a); g.fillRect(x + 1, y + 3, w, h); }
  g.fillStyle(color, a); g.fillRect(x, y, w, h);
  vetes(g, x, y, w, h, color, s);
  g.fillStyle(0xffffff, 0.13 * a); g.fillRect(x, y, w, 1);
  g.fillStyle(FUSTA.vora, 0.45 * a); g.fillRect(x, y + h - 1, w, 1);
  if (o.claus) for (const cx of [x + 5, x + w - 5]) for (const cy of [y + h * 0.3, y + h * 0.7]) { g.fillStyle(FUSTA.vora, 0.8); g.fillCircle(cx, cy, 1.3); g.fillStyle(0xffffff, 0.25); g.fillCircle(cx - 0.4, cy - 0.4, 0.5); }
}

/** Contorn irregular d'un rètol pintat a mà: les vores no són mai rectes del tot i les cantonades queden una mica desiguals. */
function contornPintat(x: number, y: number, w: number, h: number, s: number): Pt[] {
  const P: Pt[] = [], pas = 9, nx = Math.max(2, Math.round(w / pas)), ny = Math.max(2, Math.round(h / pas));
  for (let i = 0; i < nx; i++) P.push({ x: x + (w * i) / nx + j(s, i) * 0.6, y: y + j(s, i + 100) * (i === 0 ? 1.6 : 0.8) });
  for (let i = 0; i < ny; i++) P.push({ x: x + w + j(s, i + 200) * (i === 0 ? 1.6 : 1.1), y: y + (h * i) / ny });
  for (let i = 0; i < nx; i++) P.push({ x: x + w - (w * i) / nx, y: y + h + j(s, i + 300) * (i === 0 ? 1.6 : 0.8) });
  for (let i = 0; i < ny; i++) P.push({ x: x + j(s, i + 400) * (i === 0 ? 1.6 : 1.1), y: y + h - (h * i) / ny });
  return P;
}

/**
 * Rètol pintat a mà: taca de pintura de vores irregulars, amb les passades del pinzell una mica més clares.
 * Ex.: `retol(g, 152, 405, 192, 34, PINTURA.SHOOT)` → el rètol vermell de «Xutar».
 */
export function retol(g: G, x: number, y: number, w: number, h: number, color: number, alfa = 1): void {
  const s = llavor(x, y, w) + 3.3;
  g.fillStyle(color, alfa); g.fillPoints(contornPintat(x, y, w, h, s) as any, true);
  const clar = to(color, 12);
  for (let k = 0; k < 3; k++) { const yy = y + h * (0.2 + 0.28 * k) + j(s, k + 500) * 2, x0 = x + 4 + (j(s, k + 600) + 1) * 6, x1 = x + w - 4 - (j(s, k + 700) + 1) * 10; g.fillStyle(clar, 0.16 * alfa); g.fillRect(x0, yy, x1 - x0, 1.6); }
}

/**
 * Panell de la tanca: fons de taulons foscos horitzontals (com la part de darrere de la tanca) amb un marc de fusta.
 * Ex.: `panellFusta(g, 6, 388, 130, 246)` → el panell del jugador al menú d'acció.
 */
export function panellFusta(g: G, x: number, y: number, w: number, h: number, alfa = 1): void {
  g.fillStyle(FUSTA.vora, 0.75 * alfa); g.fillRect(x + 1.5, y + 3, w, h);
  const ht = 23, n = Math.ceil(h / ht);
  for (let k = 0; k < n; k++) {
    const yy = y + k * ht, hh = Math.min(ht, y + h - yy), c = [FUSTA.fosca, 0x654528, 0x704d2e][k % 3];
    g.fillStyle(c, alfa); g.fillRect(x, yy, w, hh); vetes(g, x, yy, w, hh, c, llavor(x, yy, w));
    g.fillStyle(FUSTA.vora, 0.55 * alfa); g.fillRect(x, yy + hh - 1, w, 1);
  }
  g.lineStyle(3, FUSTA.vora, alfa); g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  g.lineStyle(1, 0xffffff, 0.1 * alfa); g.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
}

/**
 * Barra d'energia pintada: un solc a la fusta i una pinzellada de pintura (verda, ocre o vermella segons el nivell) amb la punta irregular.
 * Ex.: `solc(g, 20, 450, 100, 9, 0.8)`.
 */
export function solc(g: G, x: number, y: number, w: number, h: number, frac: number, color?: number): void {
  const f = clamp(frac, 0, 1), c = color ?? (f > 0.55 ? 0x4f9a3a : f > 0.28 ? 0xd09a2a : 0xc8312c), s = llavor(x, y, w);
  g.fillStyle(FUSTA.vora, 1); g.fillRoundedRect(x, y, w, h, Math.min(3, h / 2));
  g.fillStyle(0x000000, 0.25); g.fillRect(x + 1, y + 1, w - 2, 1.5);
  const fw = (w - 3) * f; if (fw < 1) return;
  const P: Pt[] = [{ x: x + 1.5, y: y + 1.5 }, { x: x + 1.5 + fw, y: y + 1.5 + j(s, 1) * 0.4 }, { x: x + 1.5 + fw + j(s, 2) * 1.5, y: y + h / 2 }, { x: x + 1.5 + fw - 1, y: y + h - 1.5 }, { x: x + 1.5, y: y + h - 1.5 }];
  g.fillStyle(c, 1); g.fillPoints(P as any, true);
  g.fillStyle(0xffffff, 0.18); g.fillRect(x + 2.5, y + 2, Math.max(0, fw - 3), 1);
}

/** Placa de número del marcador: planxa crema amb el cantell fosc (el número és un text a sobre). */
export function placa(g: G, x: number, y: number, w: number, h: number): void {
  g.fillStyle(FUSTA.vora, 1); g.fillRoundedRect(x, y + 2, w, h, 3);
  g.fillStyle(FUSTA.crema, 1); g.fillRoundedRect(x, y, w, h, 3);
  g.fillStyle(0xcfc6ae, 1); g.fillRect(x + 2, y + h - 3, w - 4, 2);
}

/** Vora de selecció: un requadre groc pintat al voltant del tauló triat. */
export function voraTriada(g: G, x: number, y: number, w: number, h: number, alfa = 1): void {
  g.lineStyle(2.5, FUSTA.groc, alfa); g.strokeRect(x - 2, y - 2, w + 4, h + 4);
}
