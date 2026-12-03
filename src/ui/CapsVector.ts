// Constructor de cares: un cap BUIT (pell, orelles, ulls, celles, nas i boca) igual per a tothom, dibuixat en vectors, sobre el qual se superposen
// els cabells i la barba. Cada jugador només desa quin tipus de cabells i de barba té (data/cares.json); aquest mòdul no depèn de Phaser, així
// el fan servir el joc (ui/Sprites.ts) i l'editor (cares.html). Veure docs/ok-legends/CAPS.md.
//
// Espai local: l'origen és el centre del crani, 1 unitat ≈ 1 % de l'amplada del cabell dels PNG de cos (data/caps.json); el crani fa ~84 d'ample.
// Vistes: `tq` (tres quarts, mira a la dreta), `front` (de cara) i `esq` (d'esquena).

export type Vista = 'tq' | 'front' | 'esq';
/** Paràmetres d'un tipus de cabells (tots editables a l'editor). */
export interface Cabell {
  nom: string;
  calb?: boolean;      // sense cabells
  png?: string;        // nom de la capa PNG (assets/art/cares/<pose>/cabell_<png>.png); sense, el cabell és calb o només té vector
  vol: number;         // volum de la massa de cabells sobre el crani (1 = rapat)
  fil: number;         // alçada de la línia de la cabellera al front (-46 alt … -10 baix)
  serrell: number;     // 0..1: llargada del serrell que cau pel front
  puntes: number;      // nombre de punxes al contorn
  llargPuntes: number; // 0..1: llargada de les punxes
  costat: number;      // 0..1: llargada de les patilles i els cabells de les orelles
  darrere: number;     // 0..1: llargada del cabell per darrere (nuca i coll)
  cresta?: boolean;    // cresta central (mohawk)
  rull?: boolean;      // contorn de rínxols
  cua?: boolean;       // cua de cavall
}
/** Paràmetres d'un tipus de barba. */
export interface Barba {
  nom: string;
  res?: boolean;       // sense barba
  png?: string;        // nom de la capa PNG (barba_<png>.png)
  gruix: number;       // gruix de la barba a la mandíbula (0..1)
  llarg: number;       // llargada cap avall de la barba al mentó (0..1)
  bigoti: boolean;
  perilla: boolean;
  galtes: number;      // 0..1: quant puja per les galtes
}
/** Aspecte d'un jugador: els tipus de cabells i de barba i el color dels cabells. */
export interface Aspecte { cabell: Cabell; barba: Barba; color: string; pell?: string; samarreta?: string }

export const PELL = '#f8b068', PELL_OMBRA = '#df8a4a', CONTORN = '#1a0d09';

const fosca = (hex: string, k: number): string => {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * k))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
type Ctx = CanvasRenderingContext2D;
type P = [number, number];

/** Traça un camí de corbes de Bézier a partir d'una llista d'ordres compactes: ['M',x,y] | ['C',x1,y1,x2,y2,x,y] | ['L',x,y] | ['Z']. */
function cami(c: Ctx, o: (string | number)[][]): void {
  c.beginPath();
  for (const s of o) { if (s[0] === 'M') c.moveTo(s[1] as number, s[2] as number); else if (s[0] === 'L') c.lineTo(s[1] as number, s[2] as number); else if (s[0] === 'C') c.bezierCurveTo(s[1] as number, s[2] as number, s[3] as number, s[4] as number, s[5] as number, s[6] as number); else c.closePath(); }
}
const omple = (c: Ctx, col: string, w = 2.6): void => { c.fillStyle = col; c.fill(); c.lineWidth = w; c.strokeStyle = CONTORN; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };

/** Desplaçament i escala horitzontal de la cara (trets) segons la vista: a tres quarts la cara es gira a la dreta i s'escurça. */
const cara = (v: Vista): { fx: number; sx: number } => v === 'tq' ? { fx: 13, sx: 0.78 } : { fx: 0, sx: 1 };

/** Cap buit: coll, orelles, crani, ulls, celles, nas i boca. */
function capBuit(c: Ctx, v: Vista, pell: string, samarreta?: string): void {
  const om = fosca(pell, 0.82), { fx, sx } = cara(v), X = (x: number): number => fx + x * sx;
  // coll i coll de la samarreta: la vora de la samarreta del cos sense cap queda esquinçada; un coll rodó la tapa (amb el color de la samarreta)
  cami(c, [['M', -15, 22], ['L', -15, 44], ['C', -10, 56, 10, 56, 15, 44], ['L', 15, 22], ['Z']]); omple(c, pell);
  cami(c, [['M', -15, 34], ['C', -6, 42, 8, 42, 15, 34], ['L', 15, 22], ['L', -15, 22], ['Z']]); c.fillStyle = om; c.fill();
  if (samarreta) { cami(c, [['M', -24, 40], ['C', -14, 62, 14, 62, 24, 40], ['L', 30, 52], ['C', 16, 82, -16, 82, -30, 52], ['Z']]); omple(c, samarreta, 2.4); }   // coll rodó de la samarreta (tapa la vora esquinçada del cos)
  // orelles
  const orella = (x: number, y: number, w: number): void => { cami(c, [['M', x, y - 11], ['C', x + w, y - 12, x + w, y + 10, x, y + 11], ['C', x - w * 0.6, y + 6, x - w * 0.6, y - 6, x, y - 11], ['Z']]); omple(c, pell, 2.2); c.strokeStyle = om; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + w * 0.1, y - 5); c.quadraticCurveTo(x + w * 0.5, y, x + w * 0.1, y + 5); c.stroke(); };
  if (v === 'tq') orella(-38, 6, -9); else if (v === 'front') { orella(-41, 6, -9); orella(41, 6, 9); }
  // crani
  if (v === 'tq') cami(c, [['M', -42, -6], ['C', -42, -38, -14, -48, 12, -46], ['C', 36, -44, 46, -26, 45, -4], ['C', 45, 16, 38, 33, 24, 44], ['C', 14, 50, -6, 48, -17, 40], ['C', -34, 28, -42, 14, -42, -6], ['Z']]);
  else cami(c, [['M', 0, -48], ['C', 27, -48, 41, -30, 41, -6], ['C', 41, 18, 26, 38, 9, 49], ['C', 4, 53, -4, 53, -9, 49], ['C', -26, 38, -41, 18, -41, -6], ['C', -41, -30, -27, -48, 0, -48], ['Z']]);
  omple(c, pell, 2.8);
  if (v === 'esq') { orella(40, 6, 9); return; }
  // ombra sota el serrell i sota la barbeta (cel shading)
  c.save(); c.clip(); c.fillStyle = om; c.globalAlpha = 0.9; c.beginPath(); c.ellipse(fx, 52, 36, 12, 0, 0, Math.PI * 2); c.fill(); c.restore();
  // ulls: blanc, iris, pupil·la i punt de llum; parpella superior gruixuda
  const ull = (x: number, y: number, r: number, mirall = false): void => {
    const s = mirall ? -1 : 1;
    cami(c, [['M', x - 9 * r * s, y + 1], ['C', x - 5 * r * s, y - 6 * r, x + 5 * r * s, y - 6 * r, x + 9 * r * s, y + 1], ['C', x + 5 * r * s, y + 6 * r, x - 5 * r * s, y + 6 * r, x - 9 * r * s, y + 1], ['Z']]); omple(c, '#ffffff', 1.4);
    c.save(); c.clip(); c.fillStyle = '#3b2515'; c.beginPath(); c.ellipse(x + 1 * s, y + 0.5, 4.6 * r, 5.6 * r, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#120a06'; c.beginPath(); c.ellipse(x + 1 * s, y + 0.8, 2.4 * r, 3.4 * r, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x - 1 * s, y - 2 * r, 1.4 * r, 0, Math.PI * 2); c.fill(); c.restore();
    c.strokeStyle = CONTORN; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - 9.5 * r * s, y + 1); c.quadraticCurveTo(x, y - 8 * r, x + 9.5 * r * s, y + 0.5); c.stroke();
  };
  const brow = (x1: number, y1: number, x2: number, y2: number): void => { c.strokeStyle = CONTORN; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 3, x2, y2); c.stroke(); };
  if (v === 'front') {
    ull(-17, 4, 1.18); ull(17, 4, 1.18, true); brow(-27, -9, -8, -6); brow(8, -6, 27, -9);   // celles serioses, inclinades cap al nas
  } else {
    ull(X(-17), 4, 1.25 * sx + 0.2); ull(X(17), 4, 1.2 * sx + 0.1, true); brow(X(-29), -8, X(-8), -6); brow(X(8), -6, X(29), -10);
  }
  // nas i boca
  c.strokeStyle = om; c.lineWidth = 2.2; c.beginPath(); c.moveTo(X(0), 8); c.quadraticCurveTo(X(4), 20, X(-1), 22); c.stroke();
  c.strokeStyle = CONTORN; c.lineWidth = 2; c.beginPath(); c.moveTo(X(-3), 24); c.quadraticCurveTo(X(0), 25.5, X(3), 24); c.stroke();
  c.strokeStyle = CONTORN; c.lineWidth = 2.4; c.beginPath(); c.moveTo(X(-9), 33); c.quadraticCurveTo(X(0), 36, X(9), 33); c.stroke();
}

/** Punts del contorn superior del crani (de l'esquerra a la dreta) escalats pel volum; `n` punts. */
function contorn(vol: number, n: number, v: Vista): P[] {
  const o: P[] = [], a = v === 'tq' ? 1 : 1;
  for (let i = 0; i <= n; i++) { const t = Math.PI + (Math.PI * i) / n; o.push([Math.cos(t) * 45 * vol * a, -4 + Math.sin(t) * 50 * vol]); }
  return o;
}
const punt = (p: P, k: number): P => [p[0] * k, -4 + (p[1] + 4) * k];

/** Cabells: massa del darrere (sota el cap) i massa davantera (sobre el cap, amb fil de cabellera, serrell i punxes). */
function cabells(c: Ctx, v: Vista, h: Cabell, color: string, capa: 'darrere' | 'davant'): void {
  if (h.calb) return;
  const om = fosca(color, 0.66), llum = fosca(color, 1.35), { fx } = cara(v);
  const rr = (x: number): number => x;
  if (capa === 'darrere') { // cabell per darrere i cua: es veu darrere del crani a tres quarts i a la vista d'esquena (i les ponts laterals de cara)
    const baix = 20 + h.darrere * 56;
    if (h.darrere > 0.12 || h.cua || h.rull) {
      if (v === 'tq') cami(c, [['M', -22, -30], ['C', -52 - h.darrere * 10, -24, -52 - h.darrere * 8, 0, -46 - h.darrere * 6, baix], ['L', -10, baix + 4], ['L', -10, -10], ['Z']]);
      else if (v === 'esq') cami(c, [['M', -44, -20], ['C', -52, 0, -50, baix - 10, -34, baix], ['L', 34, baix], ['C', 50, baix - 10, 52, 0, 44, -20], ['Z']]);
      else cami(c, [['M', -44, -20], ['C', -52, 0, -50 - h.darrere * 8, baix - 10, -40 - h.darrere * 6, baix], ['L', 40 + h.darrere * 6, baix], ['C', 50 + h.darrere * 8, baix - 10, 52, 0, 44, -20], ['Z']]);
      omple(c, om, 2.6);
    }
    if (h.cua) { // cua de cavall: un manyoc que surt de darrere
      const sx = v === 'tq' ? -1 : v === 'esq' ? 1 : 1; c.save(); c.translate(sx * 40, -20); cami(c, [['M', 0, 0], ['C', sx * 20, -6, sx * 34, 18, sx * 22, 54], ['C', sx * 12, 40, sx * 4, 24, 0, 12], ['Z']]); omple(c, color, 2.6); c.restore();
    }
    return;
  }
  const vol = h.vol, n = Math.max(14, h.puntes * 2 + 2);
  let pts: P[] = contorn(vol, h.rull ? 16 : n, v);
  if (h.cresta) { // cresta (mohawk): una banda de cabells al llarg del cap amb punxes; els costats rapats
    const alt = 14 + h.llargPuntes * 22, np = Math.max(3, Math.round(h.puntes || 5));
    c.beginPath();
    if (v === 'front' || v === 'esq') { // banda vertical al mig del cap
      const base = v === 'front' ? -12 : 26, top = -46 - alt;
      c.moveTo(-14, base);
      for (let i = 0; i <= np; i++) { const x = -14 + (28 * i) / np; c.lineTo(x, top + (i % 2 ? 10 : 0) - (i === Math.floor(np / 2) ? 6 : 0)); }
      c.lineTo(14, base); c.closePath();
    } else { // a tres quarts, la cresta recorre el cap de davant (dreta) a darrere (esquerra), seguint el contorn del crani
      const ext: P[] = [], int: P[] = [], t0 = 1.78 * Math.PI, t1 = 1.1 * Math.PI;
      for (let i = 0; i <= np * 2; i++) { const t = t0 + (t1 - t0) * (i / (np * 2)), r = 1 + (alt / 50) * (i % 2 ? 0.5 : 1); ext.push([Math.cos(t) * 45 * r, -4 + Math.sin(t) * 50 * r]); int.push([Math.cos(t) * 45 * 0.8, -4 + Math.sin(t) * 50 * 0.8]); }
      c.moveTo(ext[0][0], ext[0][1]); for (const q of ext) c.lineTo(q[0], q[1]); for (let i = int.length - 1; i >= 0; i--) c.lineTo(int[i][0], int[i][1]); c.closePath();
    }
    omple(c, color, 2.8); c.save(); c.clip(); c.fillStyle = llum; c.globalAlpha = 0.35; c.fillRect(-40, -110, 80, 22); c.restore();
    return;
  }
  const tall = (p: P, i: number): P => {   // punxes o rínxols sobre el contorn
    if (h.rull) { const k = 1 + 0.22 + (i % 2 ? 0.14 : -0.04); return punt(p, vol * k / vol); }
    if (h.puntes > 0 && i > 0 && i < pts.length - 1) { const pic = i % 2 === 1 ? 1 + h.llargPuntes * 0.55 : 1; return punt(p, pic); }
    return p;
  };
  const cont = pts.map(tall);
  c.beginPath(); c.moveTo(cont[0][0], cont[0][1] + 8);
  if (h.rull) { for (let i = 1; i < cont.length; i++) c.quadraticCurveTo(cont[i - 1][0] * 1.08, cont[i - 1][1] * 1.02 - 3, cont[i][0], cont[i][1]); }
  else for (let i = 0; i < cont.length; i++) c.lineTo(cont[i][0], cont[i][1]);
  // fil de la cabellera i serrell: de la dreta cap a l'esquerra per sota
  const fy = h.fil, dx = v === 'tq' ? 10 : 0;
  c.lineTo(cont[cont.length - 1][0] - 2, cont[cont.length - 1][1] + 10 + h.costat * 22);
  const ser = h.serrell * 30;
  c.lineTo(36 * (v === 'tq' ? 1 : 0.9) + dx * 0.4, fy + 6 + h.costat * 14);
  if (ser > 3) { // serrell: mitges llunes que baixen pel front
    c.lineTo(32 + dx * 0.4, fy + ser * 0.35); c.quadraticCurveTo(22 + dx, fy + ser, 12 + dx, fy + ser * 0.45); c.quadraticCurveTo(4 + dx, fy + ser * 1.0, -6 + dx, fy + ser * 0.4);
    c.quadraticCurveTo(-14 + dx, fy + ser * 0.9, -24 + dx * 0.4, fy + ser * 0.35); c.lineTo(-34, fy + 4);
  } else { c.quadraticCurveTo(10 + dx * 0.4, fy - 4, -34, fy + 4); }
  c.lineTo(-38 * (v === 'tq' ? 1 : 0.95), fy + 6 + h.costat * 16);
  c.lineTo(cont[0][0], cont[0][1] + 10 + h.costat * 22);
  c.closePath(); omple(c, color, 2.8);
  // reflex (cel shading): una banda clara a dalt i ombra a sota el serrell
  c.save(); c.clip(); c.fillStyle = llum; c.globalAlpha = 0.35; c.beginPath(); c.ellipse(-8 + dx * 0.3, -44 * vol, 24, 7, -0.2, 0, Math.PI * 2); c.fill(); c.globalAlpha = 0.5; c.fillStyle = om; c.beginPath(); c.ellipse(0, fy + 8, 44, 8, 0, 0, Math.PI * 2); c.fill(); c.restore();
  void fx; void rr;
}

/** Barba: sobre la cara, davant dels trets. */
function barba(c: Ctx, v: Vista, b: Barba, color: string): void {
  if (b.res || v === 'esq') return;
  const { fx, sx } = cara(v), X = (x: number): number => fx + x * sx, om = fosca(color, 0.66), g = b.gruix, ll = b.llarg;
  if (g > 0.05) { // pell de barba: banda per la mandíbula, més alta com més galtes
    const alt = 6 + (1 - b.galtes) * 10, baix = 44 + ll * 22;
    const L = v === 'tq' ? -40 : -41, R = v === 'tq' ? 44 : 41;   // la mandíbula segueix el crani; els trets (X) es desplacen a tres quarts
    cami(c, [['M', L, alt - 4], ['C', L, 30, X(-26), baix, X(0), baix + 4], ['C', X(26), baix, R, 30, R, alt - 4], ['L', R - 8 - g * 8, alt + 8 + g * 8],
      ['C', X(34 - g * 6), 22, X(22), 28 + (1 - g) * 6, X(12), 29], ['C', X(4), 27, X(-4), 27, X(-12), 29], ['C', X(-22), 28 + (1 - g) * 6, X(-34 + g * 6), 22, L + 8 + g * 8, alt + 8 + g * 8], ['Z']]);
    omple(c, color, 2.6); c.save(); c.clip(); c.fillStyle = om; c.globalAlpha = 0.5; c.beginPath(); c.ellipse(X(0), baix, 36, 8, 0, 0, Math.PI * 2); c.fill(); c.restore();
  }
  if (b.bigoti) { cami(c, [['M', X(-13), 25], ['C', X(-6), 20, X(-2), 22, X(0), 24], ['C', X(2), 22, X(6), 20, X(13), 25], ['C', X(8), 30, X(2), 28, X(0), 27], ['C', X(-2), 28, X(-8), 30, X(-13), 25], ['Z']]); omple(c, color, 2.2); }
  if (b.perilla) { cami(c, [['M', X(-6), 38], ['C', X(-4), 36, X(4), 36, X(6), 38], ['L', X(5), 48 + ll * 12], ['C', X(2), 52 + ll * 12, X(-2), 52 + ll * 12, X(-5), 48 + ll * 12], ['Z']]); omple(c, color, 2.2); }
}

/** Dibuixa el cap complet d'un jugador (cabells del darrere, cap buit, barba i cabells del davant) en l'espai local, centre del crani a (0,0). */
export function dibuixaCap(c: Ctx, vista: Vista, a: Aspecte): void {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  cabells(c, vista, a.cabell, a.color, 'darrere');
  capBuit(c, vista, a.pell || PELL, a.samarreta);
  barba(c, vista, a.barba, a.color);
  cabells(c, vista, a.cabell, a.color, 'davant');
  c.restore();
}

import caps from '../../data/caps.json';
/** Mida del cap respecte a l'amplada del cabell del PNG original (data/caps.json): el crani local fa ~94 d'ample. */
const ESCALA_CAP = 94, DESPL_Y = 6;
/** Posa el cap vectorial d'un jugador en una pose del cos (espai de píxels del PNG de 512): centre, mida i rotació de data/caps.json. Retorna false si la pose no té cap. */
export function posaCap(c: CanvasRenderingContext2D, pose: string, a: Aspecte): boolean {
  const d = (caps.poses as Record<string, { v: Vista; x: number; y: number; w: number; a: number }>)[pose]; if (!d) return false;
  const k = d.w / ESCALA_CAP; c.save(); c.translate(d.x, d.y + DESPL_Y * k); c.rotate((d.a * Math.PI) / 180); c.scale(k, k); dibuixaCap(c, d.v, a); c.restore(); return true;
}
