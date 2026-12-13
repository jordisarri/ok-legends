// Personatges en vectors esquemàtics, estil manga esportiu: línies netes, colors plans, contorn
// fosc i ulls grans. Es dibuixen amb Canvas 2D a ALTA resolució (TEX vegades la mida lògica) i es
// converteixen en textures; així es veuen nítids a qualsevol pantalla. Cada jugador es dibuixa amb un
// esquelet de punts (genoll, peu, colze, mà) segons la postura. Hoquei patins real: genolleres,
// guants, estic de fusta corbat i patins de QUATRE rodes (de perfil se'n veuen dues). La bola és
// SEMPRE negra. Els mitjons de l'Alpicat són negres (data/equipament.ts).
import * as Phaser from 'phaser';
import { nomPng, texturaEquip, texturaCap } from './Sprites';
import { aspecteJugador, aspectePorter } from './Cares';
import { texturaAlpicat } from './ArtAlpicat';
import { texturaComodi } from './ArtComodins';

/** Factor de resolució de les textures respecte a la mida lògica (les mides de sprite es divideixen per això). */
export const TEX = 4;
const OUT = '#14121f';

type P2 = [number, number];
interface Paleta { shirt: string; trim: string; shorts: string; sock: string; skin: string; hair: string; keeper: string }
function paleta(kit: any, p: any): Paleta {
  const rival = p.team === 1;
  return { shirt: kit.shirt, trim: kit.trim, shorts: kit.shorts, sock: kit.sock, skin: p.skin || '#f0c8a0', hair: p.role === 'ALA_ESQUERRE' ? (rival ? '#cfd4e6' : '#6a3a22') : '#2a1a14', keeper: kit.keeper };
}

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
function patins(c: CanvasRenderingContext2D, x: number, y: number): void { // bota, placa i dues rodes visibles de perfil (patí de 4 rodes) i fre
  rr(c, x - 3.4, y - 4.6, 7.4, 4.8, 1.4, '#22222e'); rr(c, x + 2.4, y - 3.4, 3, 3.4, 1.2, '#22222e');
  rr(c, x - 4.6, y + 0.2, 10.4, 1.3, 0.6, '#9aa0bd');
  cercle(c, x - 2.6, y + 2.6, 1.9, '#f4f4f8'); cercle(c, x + 3, y + 2.6, 1.9, '#f4f4f8');
  rr(c, x + 5.2, y - 1.4, 2.2, 2, 0.8, '#ff8a3d');
}
function genollera(c: CanvasRenderingContext2D, x: number, y: number): void { rr(c, x - 2.8, y - 2.8, 5.6, 5.8, 1.8, '#22222e'); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x - 1.6, y - 1.8, 2.4, 0.8); }
function guant(c: CanvasRenderingContext2D, x: number, y: number, r = 2): void { cercle(c, x, y, r, '#22222e'); }
/** Cap de perfil mirant a la dreta: cara, cabell per rol i ull gran de manga. */
function cap(c: CanvasRenderingContext2D, pal: Paleta, rol: string, hx: number, hy: number): void {
  cercle(c, hx, hy, 5.2, pal.skin);
  if (rol === 'PORTER') { // casc blanc amb reixa metàl·lica
    c.beginPath(); c.arc(hx, hy - 0.5, 6, Math.PI * 0.95, Math.PI * 2.05); c.closePath(); c.fillStyle = '#f4f4f8'; c.fill(); c.lineWidth = 0.9; c.strokeStyle = OUT; c.stroke();
    c.strokeStyle = '#9aa0bd'; c.lineWidth = 0.7; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(hx + 0.5 + i * 2.2, hy - 1); c.lineTo(hx + 0.5 + i * 2.2, hy + 5); c.stroke(); }
    c.beginPath(); c.moveTo(hx - 1, hy + 2); c.lineTo(hx + 5.4, hy + 2); c.stroke();
  } else {
    c.beginPath(); c.moveTo(hx - 5.4, hy + 0.5); c.quadraticCurveTo(hx - 5.6, hy - 6.4, hx, hy - 6); c.quadraticCurveTo(hx + 5.4, hy - 6, hx + 5.2, hy - 2); // cabell de dalt
    c.quadraticCurveTo(hx + 1, hy - 2.2, hx - 2.6, hy - 2.6);
    c.lineTo(hx - 5.4, hy + 0.5); c.fillStyle = pal.hair; c.fill(); c.lineWidth = 0.8; c.strokeStyle = OUT; c.stroke();
    { c.beginPath(); c.moveTo(hx + 2.6, hy - 5.6); c.lineTo(hx + 4.4, hy - 8); c.lineTo(hx + 0.6, hy - 6); c.moveTo(hx - 1.8, hy - 6); c.lineTo(hx - 0.8, hy - 8.6); c.lineTo(hx - 3.8, hy - 5.2); c.fillStyle = pal.hair; c.fill(); }
  }
  c.beginPath(); c.ellipse(hx + 2.6, hy - 0.2, 1.5, 2, 0, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 0.5; c.strokeStyle = OUT; c.stroke();  // ull de manga
  c.beginPath(); c.ellipse(hx + 2.9, hy, 0.9, 1.5, 0, 0, Math.PI * 2); c.fillStyle = '#1b1530'; c.fill(); cercle(c, hx + 3.2, hy - 0.6, 0.4, '#fff', false);
  seg(c, [hx + 0.8, hy - 2.6], [hx + 4.2, hy - 2.2], 0.7, OUT);                                               // cella decidida
}

// ---------------------------------------------------------------- jugador de camp, de perfil
export type PoseLateral = 'idle' | 'corre0' | 'corre1' | 'corre2' | 'corre3' | 'carrega' | 'copeja' | 'driblat' | 'celebra' | 'defensa' | 'cau';
function lateral(pal: Paleta, rol: string, pose: PoseLateral): HTMLCanvasElement {
  const { cv, c } = llenç(pose === 'cau' ? 56 : 52, pose === 'cau' ? 52 : 56);
  const cc = pose === 'cau' ? llenç(52, 56) : null, g = cc ? cc.c : c;
  let hip: P2 = [22, 33], sh: P2 = [24, 20], head: P2 = [26, 12], kF: P2 = [27, 42], fF: P2 = [28, 50], kB: P2 = [19, 42], fB: P2 = [16, 50];
  let hB: P2 = [28, 28], hF: P2 = [33, 31], tip: P2 | null = [44, 50];
  const fa = pose.startsWith('corre') ? Number(pose[5]) : -1;
  if (fa >= 0) { // córrer: cames alternades i braços amb el balanceig contrari
    const ph = fa * Math.PI / 2, bob = fa % 2 ? -1 : 0, s = Math.sin(ph), co = Math.cos(ph);
    hip = [22, 33 + bob]; sh = [25, 20 + bob]; head = [27, 12 + bob];
    fF = [28 + 10 * s, 50 - Math.max(0, co) * 4]; fB = [28 - 10 * s, 50 - Math.max(0, -co) * 4];
    kF = [(hip[0] + fF[0]) / 2 + 4, (hip[1] + fF[1]) / 2 - 1]; kB = [(hip[0] + fB[0]) / 2 + 2, (hip[1] + fB[1]) / 2 - 1];
    hB = [29 + 2 * s, 27 + bob]; hF = [33 - 2 * s, 30 + bob]; tip = [43, 50];
  } else if (pose === 'carrega') { sh = [21, 20]; head = [22, 12]; kF = [28, 42]; fF = [31, 50]; kB = [18, 42]; fB = [13, 50]; hB = [17, 23]; hF = [19, 28]; tip = [5, 30]; }
  else if (pose === 'copeja') { sh = [28, 21]; head = [31, 14]; hip = [22, 34]; kF = [30, 42]; fF = [34, 50]; kB = [16, 42]; fB = [10, 47]; hB = [33, 27]; hF = [36, 31]; tip = [47, 49]; }
  else if (pose === 'driblat') { hip = [22, 35]; sh = [25, 22]; head = [27, 14]; kF = [29, 43]; fF = [31, 50]; kB = [18, 43]; fB = [14, 50]; hB = [29, 30]; hF = [33, 34]; tip = [41, 51]; }
  else if (pose === 'defensa' || pose === 'cau') { hip = [22, 35]; sh = [24, 22]; head = [26, 14]; hB = [38, 25]; hF = [10, 26]; tip = [44, 50]; kF = [28, 43]; fF = [31, 50]; kB = [17, 43]; fB = [13, 50]; }
  else if (pose === 'celebra') { hip = [22, 32]; sh = [24, 19]; head = [25, 11]; kF = [24, 42]; fF = [26, 50]; kB = [20, 42]; fB = [19, 50]; hB = [30, 5]; hF = [18, 5]; tip = null; }
  const eB: P2 = [(sh[0] + hB[0]) / 2 - 1, (sh[1] + hB[1]) / 2 + 3], eF: P2 = [(sh[0] + hF[0]) / 2 - 1, (sh[1] + hF[1]) / 2 + 3], shS: P2 = [sh[0], sh[1] + 3];
  const cama = (k: P2, f: P2) => { seg(g, hip, k, 4.8, pal.shorts); seg(g, k, [f[0], f[1] - 3], 3.8, pal.sock); genollera(g, k[0], k[1]); patins(g, f[0], f[1]); };
  cama(kB, fB);
  seg(g, shS, eB, 3.6, pal.shirt); seg(g, eB, hB, 3, pal.skin);
  if (tip) { // estic de fusta corbat
    seg(g, hB, tip, 2.1, '#c8924a'); g.beginPath(); g.moveTo(tip[0], tip[1]); g.quadraticCurveTo(tip[0] + 4.4, tip[1] + 1, tip[0] + 5.6, tip[1] - 2.4); g.strokeStyle = OUT; g.lineWidth = 3.4; g.stroke(); g.strokeStyle = '#c8924a'; g.lineWidth = 1.9; g.stroke();
  }
  seg(g, hip, sh, 10.4, pal.shirt); rr(g, hip[0] - 4.8, hip[1] - 1.5, 9.6, 5.2, 1.6, pal.shorts);
  seg(g, [sh[0] - 3.6, sh[1] + 6], [sh[0] + 3.6, sh[1] + 6], 1.2, pal.trim);                                    // franja de la samarreta
  g.beginPath(); g.moveTo(sh[0] - 1.6, sh[1] - 1); g.lineTo(sh[0] + 3, sh[1] - 1); g.lineTo(sh[0] + 0.8, sh[1] + 3); g.closePath(); g.fillStyle = pal.trim; g.fill();
  cama(kF, fF);
  cap(g, pal, rol, head[0], head[1]);
  seg(g, shS, eF, 3.6, pal.shirt); seg(g, eF, hF, 3, pal.skin); guant(g, hF[0], hF[1]); guant(g, hB[0], hB[1]);
  if (cc) { c.translate(56 / 2, 52 / 2); c.rotate(-Math.PI / 2); c.drawImage(cc.cv, -26, -28, 52, 56); } // estès a terra: gir de 90°
  return cv;
}

// ---------------------------------------------------------------- defensa d'esquena (primer pla)
/** Jugador d'esquena. `estic` 0 = sense (defensa amb els braços oberts), 1 = estic baix (xutador armant), 2 = estic endavant (xut fet). */
function esquena(pal: Paleta, rol: string, numero: number, bracos: number, estic = 0): HTMLCanvasElement {
  const { cv, c } = llenç(estic ? 64 : 52, 56); if (estic) c.translate(6, 0);
  for (const sx of [-1, 1]) { // cames, genolleres i patins vistos de darrere
    const x = 26 + sx * 6; seg(c, [26 + sx * 3, 33], [x, 42], 4.8, pal.shorts); seg(c, [x, 42], [x, 47], 3.8, pal.sock); genollera(c, x, 42);
    rr(c, x - 3.4, 45, 6.8, 4.6, 1.4, '#22222e'); rr(c, x - 3.8, 49.4, 7.6, 1.2, 0.6, '#9aa0bd'); cercle(c, x - 1.6, 51.4, 1.4, '#f4f4f8'); cercle(c, x + 1.8, 51.4, 1.4, '#f4f4f8');
  }
  c.beginPath(); c.moveTo(18, 33); c.lineTo(34, 33); c.lineTo(37, 18); c.lineTo(15, 18); c.closePath(); c.fillStyle = pal.shirt; c.fill(); c.lineWidth = 0.9; c.strokeStyle = OUT; c.stroke();
  rr(c, 17.6, 30.6, 16.8, 2.4, 0.8, pal.trim, false); rr(c, 19, 33, 14, 5, 1.6, pal.shorts);
  c.fillStyle = pal.trim; c.font = 'bold 10px Rajdhani, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(numero), 26, 25.5);
  for (const sx of [-1, 1]) { // braços oberts per bloquejar
    const sh: P2 = [26 + sx * 9, 20], ma: P2 = [26 + sx * (13 + 10 * bracos), 22 + (1 - bracos) * 10 - bracos * 4];
    seg(c, sh, [(sh[0] + ma[0]) / 2, (sh[1] + ma[1]) / 2 - 1], 3.6, pal.shirt); seg(c, [(sh[0] + ma[0]) / 2, (sh[1] + ma[1]) / 2 - 1], ma, 3, pal.skin); guant(c, ma[0], ma[1], 2.3);
  }
  if (estic) { // estic de fusta corbat, a la mà dreta, vist d'esquena
    const m: P2 = [26 + (13 + 10 * bracos), 22 + (1 - bracos) * 10 - bracos * 4], tip: P2 = estic === 1 ? [m[0] + 3, 53] : [m[0] + 13, 41];
    seg(c, m, tip, 2.2, '#c8924a'); c.beginPath(); c.moveTo(tip[0], tip[1]); c.quadraticCurveTo(tip[0] + 4, tip[1] + 1, tip[0] + 6, tip[1] - 2.6); c.strokeStyle = OUT; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = '#c8924a'; c.lineWidth = 1.9; c.stroke();
    guant(c, m[0], m[1], 2.3);
  }
  rr(c, 23.4, 14.6, 5.2, 4.4, 1, pal.skin, false);
  c.beginPath(); c.ellipse(26, 11, 6.2, 6.6, 0, 0, Math.PI * 2); c.fillStyle = rol === 'PORTER' ? '#f4f4f8' : pal.hair; c.fill(); c.lineWidth = 0.9; c.strokeStyle = OUT; c.stroke();
  cercle(c, 19.6, 11.6, 1.5, pal.skin); cercle(c, 32.4, 11.6, 1.5, pal.skin);
  if (rol === 'ALA_ESQUERRE') seg(c, [26, 14], [26, 22], 3.4, pal.hair);
  return cv;
}

// ---------------------------------------------------------------- porter, de perfil
export type PosePorter = 'k_idle' | 'k_atrapa' | 'k_guardes' | 'k_dive';
function porter(pal: Paleta, rol: string, pose: PosePorter): HTMLCanvasElement {
  const { cv, c } = llenç(64, 56), j = pal.keeper;
  const camal = (x: number, y: number, w: number, h: number) => { rr(c, x, y, w, h, 1.6, '#f4f4f8'); c.strokeStyle = '#b9bfd6'; c.lineWidth = 0.7; for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(x + 0.8, y + (h / 3) * i); c.lineTo(x + w - 0.8, y + (h / 3) * i); c.stroke(); } };
  if (pose === 'k_dive') { // estirada: cos horitzontal amb el guant estès
    camal(2, 31, 13, 7); camal(2, 40, 13, 7); patins(c, 3, 36); patins(c, 3, 45);
    rr(c, 14, 33, 22, 10, 3, j); rr(c, 14, 33, 22, 2.4, 1, pal.trim, false); rr(c, 20, 40, 10, 4, 1.4, pal.shorts);
    cap(c, pal, 'PORTER', 42, 36); seg(c, [36, 36], [52, 34], 3.4, j); rr(c, 50, 29, 10, 10, 3, '#f4f4f8'); seg(c, [10, 50], [54, 50], 2, '#c8924a');
  } else if (pose === 'k_guardes') { // de genolls amb les cuixeres planes
    camal(8, 43, 20, 6.4); camal(30, 43, 18, 6.4);
    rr(c, 18, 22, 14, 21, 3, j); rr(c, 18, 22, 14, 2.4, 1, pal.trim, false); rr(c, 18, 36, 14, 6, 1.4, pal.shorts);
    cap(c, pal, 'PORTER', 26, 15); seg(c, [31, 28], [41, 32], 3.4, j); rr(c, 38, 27, 10, 10, 3, '#f4f4f8'); seg(c, [18, 28], [10, 34], 3.4, j); rr(c, 3, 31, 10, 9, 3, '#b9bfd6'); seg(c, [6, 51], [50, 51], 2, '#c8924a');
  } else { // plantat o amb el guant d'agafar alt
    const alt = pose === 'k_atrapa';
    camal(14, 36, 8, 14); camal(26, 36, 8, 14); patins(c, 18, 51); patins(c, 30, 51);
    rr(c, 16, 20, 16, 17, 3, j); rr(c, 16, 20, 16, 2.4, 1, pal.trim, false); rr(c, 18, 32, 12, 5, 1.4, pal.shorts);
    cap(c, pal, 'PORTER', 25, 13);
    seg(c, [31, 24], [alt ? 38 : 40, alt ? 10 : 30], 3.4, j); rr(c, alt ? 33 : 37, alt ? 1 : 25, 10, 10, 3, '#f4f4f8');
    seg(c, [16, 25], [10, 34], 3.4, j); rr(c, 3, 32, 10, 10, 3, '#b9bfd6'); seg(c, [8, 40], [22, 51], 2, '#c8924a');
  }
  void rol; return cv;
}

// ---------------------------------------------------------------- porter de cara (vista des de darrere del xutador)
/** Porter vist de front: cuixeres blanques, samarreta, casc amb reixa i guants grans. `amunt` = braços aixecats per parar alt. */
function porterDavant(pal: Paleta, amunt: boolean): HTMLCanvasElement {
  const { cv, c } = llenç(64, 56), j = pal.keeper;
  for (const x of [22, 34]) { rr(c, x, 34, 8, 16, 2, '#f4f4f8'); c.strokeStyle = '#b9bfd6'; c.lineWidth = 0.7; for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(x + 0.8, 34 + i * 5.3); c.lineTo(x + 7.2, 34 + i * 5.3); c.stroke(); } rr(c, x - 1, 49.5, 10, 4, 1.4, '#22222e'); cercle(c, x + 1.6, 54, 1.4, '#f4f4f8'); cercle(c, x + 6.4, 54, 1.4, '#f4f4f8'); }
  rr(c, 19, 17, 26, 20, 4, j); rr(c, 19, 17, 26, 2.6, 1, pal.trim, false); rr(c, 20, 32, 24, 6, 1.6, pal.shorts); seg(c, [32, 20], [32, 33], 1.2, pal.trim);
  const maL: P2 = amunt ? [10, 5] : [6, 33], maR: P2 = amunt ? [54, 5] : [58, 33];
  seg(c, [20, 21], [(20 + maL[0]) / 2, (21 + maL[1]) / 2 - 1], 3.6, j); seg(c, [(20 + maL[0]) / 2, (21 + maL[1]) / 2 - 1], maL, 3.2, j);
  seg(c, [44, 21], [(44 + maR[0]) / 2, (21 + maR[1]) / 2 - 1], 3.6, j); seg(c, [(44 + maR[0]) / 2, (21 + maR[1]) / 2 - 1], maR, 3.2, j);
  rr(c, maL[0] - 5, maL[1] - 5, 10, 10, 3, '#b9bfd6'); rr(c, maR[0] - 5, maR[1] - 5, 10, 10, 3, '#f4f4f8');
  cercle(c, 32, 12, 7, '#f4f4f8'); c.beginPath(); c.arc(32, 13, 4.8, 0, Math.PI * 2); c.fillStyle = pal.skin; c.fill(); // casc blanc amb cara
  c.strokeStyle = '#9aa0bd'; c.lineWidth = 0.7; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(32 + i * 2, 9); c.lineTo(32 + i * 2, 18); c.stroke(); } c.beginPath(); c.moveTo(27, 13.4); c.lineTo(37, 13.4); c.stroke();
  for (const x of [29.6, 34.4]) { c.beginPath(); c.ellipse(x, 12.4, 1.1, 1.5, 0, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.arc(x, 12.6, 0.6, 0, Math.PI * 2); c.fillStyle = '#1b1530'; c.fill(); }
  seg(c, [10, 55], [54, 55], 1.6, '#c8924a');
  return cv;
}

// ---------------------------------------------------------------- àrbitre (només com a retrat quan xiula, mai a la pista)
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
/** Clau de la textura segons els colors de l'equipació (cada combinació de colors té les seves textures). */
const quinKit = (kit: any): string => `${kit.shirt}${kit.shorts}${kit.sock}${kit.trim}${kit.keeper}${kit.casc || ''}${kit.guardes || ''}${kit.guants || ''}${kit.guantsJug || ''}`.replace(/#/g, '');

/** Colors de cabell per donar a cada jugador una cara pròpia (a més dels 4 pentinats): com més varietat, millor. */
const CABELLS = ['#17110d', '#3a2414', '#6a4322', '#b98a45', '#8a3a1c', '#2b2b2b', '#5a3a28'];
/** El kit de l'equip amb el cabell i la pell propis del jugador (si l'usuari no ha triat un color de cabell per a tot l'equip). */
function kitPersonal(p: any, kit: any): any {
  if (p.keeper) return kit;
  const h = Math.abs(((p.id ?? 0) * 2654435761) | 0), propi = p.team === 0 && kit.hair;
  return { ...kit, hair: propi ? kit.hair : CABELLS[h % CABELLS.length], skin: undefined };   // pell: la del dibuix (recolorar-la feia taques)
}
/** Clau de la textura d'un jugador (camp o porter) en una postura; es dibuixa la primera vegada. */
export function spriteJugador(scene: Phaser.Scene, p: any, kit: any, pose: string): string {
  const alp = texturaAlpicat(scene, p, kit, pose) ?? texturaComodi(scene, p, kit, pose); if (alp) return alp;   // art propi de l'Alpicat (vista de joc, equipació titular)
  if (!p.keeper) { const cap = texturaCap(scene, pose, kitPersonal(p, kit), aspecteJugador(p)); if (cap) return cap; }   // poses manga completes (cabell i barba dins del dibuix, color per jugador)
  const png = nomPng(pose); if (png && scene.textures.exists('png_' + png)) return texturaEquip(scene, png, kitPersonal(p, kit), p.keeper ? undefined : aspecteJugador(p), p.keeper ? aspectePorter(p) : undefined);   // el cos és el mateix per a tothom; només canvia el cap // art final; els vectors són de reserva
  const base = `v${p.id}${quinKit(kit)}_${pose}`;
  if (pose === 'esquena') return crea(scene, base + p.number, () => esquena(paleta(kit, p), p.role, p.number, 1));
  if (pose.startsWith('esq_xut')) return crea(scene, base + p.number, () => esquena(paleta(kit, p), p.role, p.number, 0.2, pose === 'esq_xut1' ? 2 : 1)); // xutador d'esquena
  if (pose.startsWith('kf')) return crea(scene, base, () => porterDavant(paleta(kit, p), pose === 'kf1'));                                              // porter de cara
  if (pose.startsWith('k_')) return crea(scene, base, () => porter(paleta(kit, p), p.role, pose as PosePorter));
  return crea(scene, base, () => lateral(paleta(kit, p), p.role, pose as PoseLateral));
}
export const spriteArbitre = (scene: Phaser.Scene, xiula: boolean): string => crea(scene, xiula ? 'arb_xiula' : 'arb_tanca', () => arbitre(xiula));
export const spriteBola = (scene: Phaser.Scene): string => crea(scene, 'bola_v', bola);
export const spriteNarrador = (scene: Phaser.Scene, boca: boolean, emo: Emocio = 'neutre'): string => crea(scene, `narr_${emo}_${boca ? 'boca' : 'tanca'}`, () => narrador(boca, emo));
