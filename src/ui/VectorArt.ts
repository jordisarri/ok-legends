// Textures dels personatges: els jugadors són l'art nou (ArtAlpicat.ts i ArtComodins.ts); l'àrbitre, el comentarista i la bola es
// dibuixen en vectors amb Canvas 2D a ALTA resolució (TEX vegades la mida lògica), nítids a qualsevol pantalla. La bola és SEMPRE negra.
// Els jugadors en vectors i en PNG antics són a arxiu/codi-antic i arxiu/art-antic.
import * as Phaser from 'phaser';
import { texturaAlpicat } from './ArtAlpicat';
import { texturaComodi } from './ArtComodins';

/** Factor de resolució de les textures respecte a la mida lògica (les mides de sprite es divideixen per això). */
export const TEX = 4;
const OUT = '#14121f';

type P2 = [number, number];
function llenç(w: number, h: number): { cv: HTMLCanvasElement; c: CanvasRenderingContext2D } {
  const cv = document.createElement('canvas'); cv.width = w * TEX; cv.height = h * TEX;
  const c = cv.getContext('2d')!; c.scale(TEX, TEX); c.lineCap = 'round'; c.lineJoin = 'round'; return { cv, c };
}
/** Traç gruixut amb contorn fosc (la base de tot el dibuix esquemàtic). */
function seg(c: CanvasRenderingContext2D, a: P2, b: P2, th: number, col: string): void {
  c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]);
  c.strokeStyle = OUT; c.lineWidth = th + 1.5; c.stroke(); c.strokeStyle = col; c.lineWidth = th; c.stroke();
}
function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, contorn = true): void {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (contorn) { c.lineWidth = 0.9; c.strokeStyle = OUT; c.stroke(); }
}
function cercle(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, contorn = true): void {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); if (contorn) { c.lineWidth = 0.9; c.strokeStyle = OUT; c.stroke(); }
}

// ---------------------------------------------------------------- peces comunes
function arbitre(boca: boolean): HTMLCanvasElement {
  const { cv, c } = llenç(32, 40);
  rr(c, 3, 25, 26, 15, 4, '#1b1b26'); rr(c, 3, 29.4, 26, 2, 0, '#ffe14a', false); rr(c, 3, 34.4, 26, 2, 0, '#ffe14a', false);
  c.beginPath(); c.moveTo(12, 25); c.lineTo(16, 32); c.lineTo(20, 25); c.closePath(); c.fillStyle = '#f4f4f8'; c.fill(); c.lineWidth = 0.8; c.strokeStyle = OUT; c.stroke();
  cercle(c, 16, 14, 9.4, '#e0b690'); c.beginPath(); c.arc(16, 11, 9.6, Math.PI, Math.PI * 2); c.fillStyle = '#1b1b26'; c.fill(); rr(c, 5.5, 9.6, 21, 2, 1, '#1b1b26', false);
  for (const x of [11.6, 20.4]) { cercle(c, x, 14.6, 3, 'rgba(255,255,255,.9)'); cercle(c, x, 14.8, 1, '#14121f', false); }
  seg(c, [9.4, 10.6], [13.6, 11.4], 0.9, OUT); seg(c, [22.6, 10.6], [18.4, 11.4], 0.9, OUT);                       // celles serioses
  if (boca) { cercle(c, 16, 20, 2.2, '#7a1230'); rr(c, 17.4, 18.6, 8.4, 3.6, 1.6, '#c9ced8'); cercle(c, 25.2, 20.4, 1.6, '#9aa0bd'); seg(c, [28, 17], [30.6, 15.4], 0.8, '#ffe14a'); seg(c, [28.4, 20.4], [31, 20.4], 0.8, '#ffe14a'); seg(c, [28, 23.8], [30.6, 25.4], 0.8, '#ffe14a'); }
  else { seg(c, [13.6, 20.6], [18.4, 20.6], 0.9, '#8a3a2a'); seg(c, [16, 25], [20, 31], 0.7, '#9aa0bd'); cercle(c, 20, 31.4, 1.5, '#c9ced8'); }
  return cv;
}

// ---------------------------------------------------------------- narrador i bola
/** Expressions del locutor: neutre, sorprès (ulls grans, cella alta), tens (suor, cella baixa) i eufòric (braços amunt, ulls feliços). */
export type Emocio = 'neutre' | 'sorpres' | 'tens' | 'euforic';
function narrador(boca: boolean, emo: Emocio = 'neutre'): HTMLCanvasElement {
  const { cv, c } = llenç(32, 40);
  if (emo === 'euforic') { for (const sx of [1, -1]) { const x0 = 16 + sx * 10; seg(c, [x0, 30], [16 + sx * 13, 17], 2.6, '#c2142f'); cercle(c, 16 + sx * 13, 15.4, 2.2, '#f0c8a0'); } } // braços alçats
  rr(c, 3, 25, 26, 15, 4, '#c2142f'); c.beginPath(); c.moveTo(12, 25); c.lineTo(16, 33); c.lineTo(20, 25); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 0.8; c.strokeStyle = OUT; c.stroke();
  seg(c, [16, 28], [16, 36], 1.4, '#14121f');
  if (emo !== 'euforic') { seg(c, [26, 30], [26, 22], 2, '#9aa0bd'); cercle(c, 26, 20.4, 2.4, '#22222e'); }                // micròfon
  cercle(c, 16, 14, 9.4, '#f0c8a0'); c.beginPath(); c.arc(16, 11, 9.6, Math.PI, Math.PI * 2); c.fillStyle = '#14121f'; c.fill();
  if (emo === 'euforic') { for (const x of [11.6, 20.4]) { c.beginPath(); c.arc(x, 15.2, 2.4, Math.PI * 1.1, Math.PI * 1.9); c.lineWidth = 1.1; c.strokeStyle = OUT; c.stroke(); } }  // ulls ^ ^
  else { const r = emo === 'sorpres' ? 4.2 : 3.4; for (const x of [11.6, 20.4]) { cercle(c, x, 14.4, r, 'rgba(255,255,255,.9)'); cercle(c, x, 14.6, emo === 'sorpres' ? 0.8 : 1, '#14121f', false); } }
  if (emo === 'sorpres') { seg(c, [9, 8.6], [13.6, 7.8], 0.9, OUT); seg(c, [22.8, 8.6], [18.4, 7.8], 0.9, OUT); }
  else if (emo === 'tens') { seg(c, [9, 9.6], [13.6, 11.4], 0.9, OUT); seg(c, [23, 9.6], [18.4, 11.4], 0.9, OUT); cercle(c, 6.4, 12, 1.1, '#7fd1ff'); cercle(c, 25.6, 17, 1, '#7fd1ff'); cercle(c, 7, 17.6, 0.8, '#7fd1ff'); }
  else seg(c, [15, 14.4], [17, 14.4], 0.8, OUT);
  if (emo === 'euforic') { c.beginPath(); c.arc(16, 19, 3.6, 0.1, Math.PI - 0.1); c.fillStyle = '#7a1230'; c.fill(); c.lineWidth = 0.8; c.strokeStyle = OUT; c.stroke(); }
  else if (emo === 'sorpres') { c.beginPath(); c.ellipse(16, 20.8, 2.2, boca ? 2.6 : 2.2, 0, 0, Math.PI * 2); c.fillStyle = '#7a1230'; c.fill(); }
  else if (emo === 'tens') { c.beginPath(); c.moveTo(13, 21.6); c.quadraticCurveTo(14.5, 19.6, 16, 21.6); c.quadraticCurveTo(17.5, 23.6, 19, 21.4); c.lineWidth = 0.9; c.strokeStyle = '#8a3a2a'; c.stroke(); if (boca) { c.beginPath(); c.ellipse(16, 22, 2, 1.4, 0, 0, Math.PI * 2); c.fillStyle = '#7a1230'; c.fill(); } }
  else if (boca) { c.beginPath(); c.ellipse(16, 20.4, 2.8, 2, 0, 0, Math.PI * 2); c.fillStyle = '#7a1230'; c.fill(); } else seg(c, [13.6, 20.6], [18.4, 20.6], 0.9, '#8a3a2a');
  return cv;
}
function bola(): HTMLCanvasElement { // la bola d'hoquei és SEMPRE negra; sense contorn blanc: el contrast el dona la il·luminació (degradat, llum de vora i reflex)
  const { cv, c } = llenç(9, 9);
  const g = c.createRadialGradient(3.4, 3.1, 0.3, 4.6, 4.7, 4.4); g.addColorStop(0, '#4a4c5e'); g.addColorStop(0.35, '#1d1e28'); g.addColorStop(1, '#050508');
  c.beginPath(); c.arc(4.5, 4.5, 4.1, 0, Math.PI * 2); c.fillStyle = g; c.fill();
  c.beginPath(); c.arc(4.5, 4.5, 3.8, Math.PI * 0.05, Math.PI * 0.75); c.strokeStyle = 'rgba(120,130,170,.45)'; c.lineWidth = 0.6; c.stroke();   // llum de vora a la part baixa (rebot del terra)
  c.beginPath(); c.ellipse(3.3, 3.0, 1.1, 0.7, -0.6, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();                              // reflex
  return cv;
}

// ---------------------------------------------------------------- textures amb memòria cau
function crea(scene: Phaser.Scene, clau: string, f: () => HTMLCanvasElement): string {
  if (!scene.textures.exists(clau)) scene.textures.addCanvas(clau, f());
  return clau;
}
/**
 * Clau de la textura d'un jugador (camp o porter) en una postura: l'art nou de l'Alpicat o del comodí que li correspon. Una postura
 * sense fotograma propi fa servir la de base (patinar o la guàrdia del porter).
 */
export function spriteJugador(scene: Phaser.Scene, p: any, kit: any, pose: string): string {
  const tex = (q: string): string | null => texturaAlpicat(scene, p, kit, q) ?? texturaComodi(scene, p, kit, q);
  return tex(pose) ?? tex(p.keeper ? 'k_idle' : 'idle') ?? '__DEFAULT';
}
export const spriteArbitre = (scene: Phaser.Scene, xiula: boolean): string => crea(scene, xiula ? 'arb_xiula' : 'arb_tanca', () => arbitre(xiula));
export const spriteBola = (scene: Phaser.Scene): string => crea(scene, 'bola_v', bola);
export const spriteNarrador = (scene: Phaser.Scene, boca: boolean, emo: Emocio = 'neutre'): string => crea(scene, `narr_${emo}_${boca ? 'boca' : 'tanca'}`, () => narrador(boca, emo));
