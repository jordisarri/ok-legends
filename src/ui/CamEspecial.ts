// Xut especial (tècniques amb nom i xut potent) a l'estil Captain Tsubasa 3: càrrega d'energia a la pala, fotogrames d'impacte en blanc i negre,
// pilota ovalada amb estela incandescent, el defensa projectat pel ventall de pressió i l'estirada del porter a càmera lenta sobre fons fosc.
// Aquest mòdul només DIBUIXA (funcions sobre `Phaser.GameObjects.Graphics` i plans que reben el context de la vista): no toca l'estat del joc ni el so.
// Les ajudes gràfiques són pures; els plans (`plaCarrega`, `plaNoArribaEsp`, `plaPorterEsp`) es crida des de ui/TopCinematicView.ts només si `especial(d)`.
// Referència: docs/ok-legends/REFERENCIA_TSUBASA4.md i design/guia-art-vinyetes.md.
import type * as Phaser from 'phaser';
import { W, TOP_H, hashN, seg } from './Estil';
import { tune } from '../core/rt';
import { tint, lent, liniesDir, liniesRadials, vinyeta, escombratge, estela } from './CamPlans';
import { puntaEstic } from './Sprites';
import { spriteBola } from './VectorArt';
import type { PanelSlot } from './PanelSlot';

type G = Phaser.GameObjects.Graphics;
const ease = (t: number): number => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Colors de la pilota incandescent i de l'aura (de fora cap a dins: vermell, taronja, groc, blanc). */
export const FOC = [0xff2a10, 0xff8a1e, 0xffe14a, 0xffffff];
/** Fotogrames de l'impacte invertit (tune.impacte_inv_fotogrames: 2 o 3) i la seva durada total en ms (tune.impacte_inv_ms). */
export const fotogramesInvers = (): number => (tune.impacte_inv_fotogrames >= 3 ? 3 : 2);
export const FOTOGRAMA_S = (): number => tune.impacte_inv_ms / 1000 / fotogramesInvers();

/** Context que la vista passa als plans especials (així aquest mòdul no depèn de la classe, que és gran). */
export interface CtxEsp {
  S: PanelSlot; scene: Phaser.Scene; dir: number;
  N: (x: number) => number;
  tex: (n: string) => boolean;
  spx: (id: string, p: any, pose: string, x: number, yb: number, s: number, flip: boolean, o?: any) => any;
  spn: (id: string, p: any, pose: string, nx: number, yb: number, s: number, cara?: number, o?: any) => void;
  color: (jug: any, reserva: number) => number;
  fonsVel: (color: number, ang: number, v: number, o?: any) => void;
  posePorter: (tipus: 'base' | 'braç' | 'cama' | 'estic' | 'cos', cara: boolean) => string;
  contacte: (pose: string, s: number, mira: number) => { x: number; y: number };
  tipusParada: (d: any, alt: boolean) => 'braç' | 'cama' | 'estic' | 'cos';
  glint: () => string;
  bolaK: number;
}

// ---------------------------------------------------------------- ajudes gràfiques pures

/** Omple un polígon estrellat (respecte al seu centre) amb un ventall de triangles. */
function poli(g: G, pts: { x: number; y: number }[]): void {
  let cx = 0, cy = 0; for (const q of pts) { cx += q.x; cy += q.y; } cx /= pts.length; cy /= pts.length;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; g.fillTriangle(cx, cy, a.x, a.y, b.x, b.y); }
}

/** Polígon d'una el·lipse de semieixos `a` (cap a l'angle `ang`, radians) i `b`, centrada a (`x`,`y`). */
function ellipsePts(x: number, y: number, a: number, b: number, ang: number, n = 20): { x: number; y: number }[] {
  const ca = Math.cos(ang), sa = Math.sin(ang), r: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, ux = Math.cos(t) * a, uy = Math.sin(t) * b; r.push({ x: x + ux * ca - uy * sa, y: y + ux * sa + uy * ca }); }
  return r;
}

/** Aura de flames al voltant de (`cx`,`cy`): tres capes (colors `cols`, de fora cap a dins) de pues que es renoven a 14 fps; `k` 0..1 és la intensitat. */
export function aura(g: G, ox: number, cx: number, cy: number, r: number, t: number, k: number, cols: number[] = FOC): void {
  if (k <= 0) return;
  const fr = Math.floor(t * 14), n = 22;
  for (let l = 0; l < 3; l++) {
    const pts: { x: number; y: number }[] = [], rr = r * (1 - l * 0.24);
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2, h = hashN(i * 1.31 + fr * 7.7 + l * 3.1), rad = i % 2 ? rr * (0.55 + 0.15 * h) : rr * (1 + 0.4 * h) * (1 + 0.15 * Math.sin(a * 2 - Math.PI / 2));   // les flames pugen una mica
      pts.push({ x: ox + cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad * 1.1 - rr * 0.08 });
    }
    g.fillStyle(cols[l], (0.28 + 0.14 * l) * k); poli(g, pts);
  }
}

/** Espurnes: línies curtes i quadradets que corren cap a (`conv`) o des de (`cx`,`cy`) entre els radis `r0` i `r1`, a velocitat `vel` (cicles/s). */
export function espurnes(g: G, ox: number, cx: number, cy: number, t: number, o: { n?: number; r0?: number; r1?: number; conv?: boolean; vel?: number; a?: number; cols?: number[] } = {}): void {
  const n = o.n ?? 36, r0 = o.r0 ?? 20, r1 = o.r1 ?? 230, vel = o.vel ?? 1.2, cols = o.cols ?? [0xffffff, 0xffe14a, 0xff8a1e];
  for (let i = 0; i < n; i++) {
    const h1 = hashN(i * 2.1), h2 = hashN(i * 4.3), h3 = hashN(i * 6.7), ph = (((t * vel * (0.6 + h2) + h1) % 1) + 1) % 1, f = o.conv ? 1 - ph : ph;
    const a = h3 * Math.PI * 2 + i * 0.37, r = lerp(r0, r1, f * f * (o.conv ? 1 : 0.6) + (o.conv ? 0 : f * 0.4)), l = 8 + 22 * (1 - ph) * (0.4 + h2);
    const x = ox + cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.9, al = (o.a ?? 0.95) * Math.min(1, ph * 6) * (o.conv ? 1 : 1 - ph);
    g.lineStyle(2, cols[i % cols.length], al); g.lineBetween(x, y, x - Math.cos(a) * l * (o.conv ? -1 : 1), y - Math.sin(a) * l * 0.9 * (o.conv ? -1 : 1));
    g.fillStyle(0xffffff, al); g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
  }
}

/** Ones de distorsió: anells concèntrics ondulats que s'expandeixen des de (`cx`,`cy`), amb la vora que tremola (aire que es deforma per la calor/l'energia). */
export function ones(g: G, ox: number, cx: number, cy: number, t: number, k: number, col = 0xffffff, n = 4): void {
  if (k <= 0) return;
  for (let i = 0; i < n; i++) {
    const f = (t * 0.9 + i / n) % 1, r = 24 + f * 300;
    g.lineStyle(1 + 5 * (1 - f), i % 2 ? col : 0xffe14a, 0.7 * (1 - f) * k); g.beginPath();
    for (let j = 0; j <= 56; j++) { const a = (j / 56) * Math.PI * 2, rr = r * (1 + 0.05 * Math.sin(a * 7 + t * 16 + i * 2) + 0.03 * Math.sin(a * 13 - t * 23)); const x = ox + cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.9; if (j) g.lineTo(x, y); else g.moveTo(x, y); }
    g.strokePath();
  }
}

/** Calitja: línies horitzontals ondulades i translúcides que travessen tot el pla (l'aire que es distorsiona); `k` 0..1 és l'amplitud. */
export function calitja(g: G, ox: number, t: number, k: number, col = 0xffffff): void {
  if (k <= 0) return;
  for (let j = 0; j < 9; j++) {
    g.lineStyle(3 + (j % 2) * 2, col, 0.1 * k); g.beginPath();
    for (let x = -20; x <= W + 20; x += 14) { const y = 34 + j * 32 + Math.sin(x * 0.045 + t * 13 + j * 1.3) * (3 + 11 * k); if (x === -20) g.moveTo(ox + x, y); else g.lineTo(ox + x, y); }
    g.strokePath();
  }
}

/**
 * Fotograma d'impacte invertit: cobreix el pla de blanc i negre PURS (fotograma 0: blanc; 1: negre amb línies radials blanques i la pilota ovalada blanca;
 * 2: blanc amb línies negres i la pilota negra), a (`cx`,`cy`) i amb l'eix de la pilota a `ang` (radians). Cal dibuixar-lo a `gTop` (per sobre de sprites i textos).
 */
export function fotogramaInvers(g: G, ox: number, f: number, cx: number, cy: number, ang: number): void {
  const blanc = f !== 1;
  g.fillStyle(blanc ? 0xffffff : 0x000000, 1); g.fillRect(ox - 300, -300, W + 600, TOP_H + 600);
  if (f === 0) return;
  g.fillStyle(blanc ? 0x000000 : 0xffffff, 1);   // espigues pures (sense transparència): només dos tons
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + hashN(i * 1.9 + f * 7) * 0.15, w = (f === 1 ? 0.07 : 0.045) * (0.5 + hashN(i * 3.7 + f)), r0 = 70 + 40 * hashN(i + f * 3.3);
    g.fillTriangle(ox + cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, ox + cx + Math.cos(a - w) * 600, cy + Math.sin(a - w) * 600, ox + cx + Math.cos(a + w) * 600, cy + Math.sin(a + w) * 600);
  }
  poli(g, ellipsePts(ox + cx, cy, 80, 40, ang, 28));   // la pilota ovalada 2:1
}

/** Estela incandescent d'una pilota: capes de foc (vermell, taronja, groc i nucli blanc) que s'estrenyen enrere, amb brases que es desprenen. */
export function estelaFoc(g: G, ox: number, pos: (u: number) => { x: number; y: number }, u: number, llarg: number, w: number, t: number): void {
  estela(g, ox, pos, u, llarg, w * 2.0, FOC[0], 0.55); estela(g, ox, pos, u, llarg * 0.85, w * 1.3, FOC[1], 0.75);
  estela(g, ox, pos, u, llarg * 0.65, w * 0.75, FOC[2], 0.9); estela(g, ox, pos, u, llarg * 0.45, w * 0.35, FOC[3], 1);
  const fr = Math.floor(t * 20);
  for (let i = 0; i < 16; i++) {
    const k = hashN(i * 3.3 + fr * 0.7) * llarg, q = pos(Math.max(0, u - k)), dy = (hashN(i * 5.9 + fr) - 0.5) * w * 2.2 + k * 60, dx = (hashN(i * 8.1 + fr * 1.3) - 0.5) * w;
    g.fillStyle(i % 3 ? FOC[2] : FOC[1], 0.9 * (1 - k / llarg)); g.fillRect(Math.round(ox + q.x + dx), Math.round(q.y + dy), 3, 3);
  }
}

/** Ventall de pressió: con translúcid de línies i xevrons que surt de (`bx`,`by`) en la direcció `ang` (radians) i s'obre; `k` 0..1 és la intensitat. */
export function ventall(g: G, ox: number, bx: number, by: number, ang: number, k: number, t: number): void {
  if (k <= 0) return;
  const R = 300 * (0.4 + 0.6 * k), ob = 0.5;
  g.fillStyle(0xffffff, 0.16 * k); g.fillTriangle(ox + bx, by, ox + bx + Math.cos(ang - ob) * R, by + Math.sin(ang - ob) * R, ox + bx + Math.cos(ang + ob) * R, by + Math.sin(ang + ob) * R);
  for (let i = -6; i <= 6; i++) { const a = ang + i * 0.085, l = R * (0.7 + 0.3 * hashN(i * 2.2)); g.lineStyle(2 + (i % 2 ? 0 : 2), 0xffffff, 0.55 * k); g.lineBetween(ox + bx + Math.cos(a) * 40, by + Math.sin(a) * 40, ox + bx + Math.cos(a) * l, by + Math.sin(a) * l); }
  for (let c = 0; c < 3; c++) {
    const f = (t * 1.6 + c / 3) % 1, d = 60 + f * R, w = 0.5 + 0.1 * f; g.lineStyle(5 * (1 - f) + 1, 0xffffff, 0.7 * (1 - f) * k); g.beginPath();
    for (let j = -6; j <= 6; j++) { const a = ang + (j / 6) * w, x = ox + bx + Math.cos(a) * d, y = by + Math.sin(a) * d; if (j === -6) g.moveTo(x, y); else g.lineTo(x, y); }
    g.strokePath();
  }
}

/** Fons fosc amb degradat de velocitat: negre blavós, vores que s'encenen amb el color `col` i ratlles horitzontals que es fan més llargues i brillants cap a les vores. */
export function fonsDegradat(g: G, ox: number, t: number, col: number, dir: number, v = 1600): void {
  g.fillStyle(0x03040a, 1); g.fillRect(ox - 260, -260, W + 520, TOP_H + 520);
  const a = 0.62, c = tint(col, -0.25);
  g.fillGradientStyle(c, c, c, c, a, 0, a, 0); g.fillRect(ox, -10, 170, TOP_H + 20);
  g.fillGradientStyle(c, c, c, c, 0, a, 0, a); g.fillRect(ox + W - 170, -10, 170, TOP_H + 20);
  for (let i = 0; i < 34; i++) {
    const h1 = hashN(i * 1.7), h2 = hashN(i * 3.9), h3 = hashN(i * 6.1), y = 20 + h1 * (TOP_H - 40), l = 90 + h2 * 260, ample = W + 340;
    const x = ((((h3 * ample - dir * t * v * (0.5 + h2)) % ample) + ample) % ample) - 170, cen = Math.abs((x + l / 2) - W / 2) / (W / 2);   // més viu a les vores
    g.lineStyle(1.5 + h2 * 2, 0xffffff, Math.min(0.55, 0.05 + 0.5 * cen * cen)); g.lineBetween(ox + x, y, ox + x + l, y);
  }
}

/** Pilota ovalada (squash & stretch 12:6 en el sentit del moviment, `ang` en graus) amb halo calent; `s` és l'escala de la pilota rodona equivalent. */
export function bolaOvalada(cx: CtxEsp, id: string, x: number, y: number, s: number, ang: number, z = 900): void {
  const S = cx.S, g = S.gFront, o = S.ox, r = 4.5 * s * cx.bolaK, ar = ang * Math.PI / 180;
  g.fillStyle(FOC[1], 0.28); poli(g, ellipsePts(o + x, y, r * 2.6, r * 1.5, ar));
  g.fillStyle(FOC[2], 0.35); poli(g, ellipsePts(o + x, y, r * 1.9, r * 1.05, ar));
  S.sprite(id, spriteBola(cx.scene), undefined, x, y, { ox: 0.5, oy: 0.5, sx: s * cx.bolaK * 1.2, sy: s * cx.bolaK * 0.6, z, angle: ang });   // 12 x 6: allargada pel sentit del moviment
}

// ---------------------------------------------------------------- plans

/**
 * Pla de CÀRREGA D'ENERGIA: primer pla de la pala de l'estic sobre fons fosc just abans del cop. Aura de flames i espurnes que convergeixen a la pala,
 * ones i calitja (distorsió de l'aire) i el cos en DOBLE IMATGE (una còpia vermella desfasada que vibra). L'energia puja fins al final del pla.
 */
export function plaCarrega(cx: CtxEsp, c: any, p: number): void {
  const d = c.d, att = d.att, S = cx.S, g = S.gBack, gF = S.gFront, o = S.ox, e = ease(p), col = cx.color(att, 0xc4141c);
  const tt = cx.scene.time.now / 1000, nom = cx.tex('anim_xut_lat_03') ? 'anim_xut_lat_03' : cx.tex('anim_xut_lat_04') ? 'anim_xut_lat_04' : 'xut_pala_carrega';
  S.fons('color', { color: 0x04050c }); g.fillStyle(0x04050c, 1); g.fillRect(o - 40, -40, W + 80, TOP_H + 80);
  const TX = cx.N(205) + 6 * Math.sin(tt * 60) * e, TY = 205, s = lerp(9, 11.5, e), q = puntaEstic(nom, 1), flip = cx.dir === -1;   // la punta de la pala al centre del pla
  const px = (flip ? -1 : 1) * q.x * s, py = q.y * s;
  const R = lerp(60, 190, e);
  aura(g, o, TX, TY, R, tt, 0.5 + 0.5 * e);
  liniesRadials(g, o, TX, TY, tt, { n: 30, r0: 70, r1: 480, col: tint(col, 0.35), a: 0.45 * e, gruix: 0.05, seed: 2 });
  const sprites = (id: string, dx: number, dy: number, tn: number | null, z: number, al: number): void => {   // el cos, vist de perfil i molt gran, amb la pala a (TX,TY)
    cx.spx(id, att, nom, TX - px + dx, TY - py + dy, s, flip, { z, alpha: al, tint: tn ?? undefined });
  };
  sprites('att2', 7 * Math.sin(tt * 38) * e + 6, 3 * Math.cos(tt * 31) * e, 0xff4a2a, 40, 0.5 * e);     // doble imatge: la còpia vermella desfasada
  sprites('att', 0, 0, null, 50, 1);
  g.fillStyle(0xfff3b0, 0.35 * e); g.fillCircle(o + TX + 2, TY + 6, R * 0.32); g.fillStyle(0xffffff, 0.7 * e); g.fillCircle(o + TX + 2, TY + 6, R * 0.12);   // la pala s'encén
  cx.S.sprite('bola', spriteBola(cx.scene), undefined, TX + (flip ? -10 : 10), TY + 4, { ox: 0.5, oy: 0.5, s: 5 * cx.bolaK * (1 + 0.1 * Math.sin(tt * 50)), z: 55 });   // la pilota espera a la pala
  const gl = seg(p, 0.45, 0.9); if (gl > 0 && gl < 1) S.sprite('lluentor', cx.glint(), undefined, TX, TY, { ox: 0.5, oy: 0.5, s: 5 * Math.sin(gl * Math.PI), z: 60, angle: gl * 90 });
  calitja(gF, o, tt, e, 0xffffff);
  ones(gF, o, TX, TY, tt, 0.4 + 0.6 * e);
  espurnes(gF, o, TX, TY, tt, { n: 40, r0: 18, r1: 260, conv: true, vel: 1.4 });
  espurnes(gF, o, TX, TY, tt, { n: 24, r0: 20, r1: 190, vel: 2.2, a: 0.8 * e });
  liniesDir(gF, o, -0.2 * cx.dir, tt, { n: 10, col: 0xff3a1a, a: 0.3, vel: 2600, llarg: 260, gruix: 2, seed: 5 });
  escombratge(gF, o, p, cx.dir, col, 0.18); vinyeta(gF, o, 0.5);
  if (p > 0.9) { gF.fillStyle(0xffffff, 0.5 * seg(p, 0.9, 1)); gF.fillRect(o - 300, -300, W + 600, TOP_H + 600); }   // l'energia esclata just abans del cop
}

/**
 * Fotogrames d'impacte invertits (blanc i negre purs) d'un moment clau: gol, parada, entrada o bloqueig guanyats amb contundència i xut especial.
 * `clau` identifica el moment dins la jugada (cada un es dispara una sola vegada); `t0` és el primer cop que es crida. Dura `tune.impacte_inv_ms` ms
 * en total (2 o 3 fotogrames). Torna cert si ha dibuixat un fotograma. Es dibuixa a `gTop`, per sobre de tot el quadre.
 */
export function impacteInvers(cx: CtxEsp, c: any, x: number, y: number, ang: number, clau = 'ins'): boolean {
  const f = c.fx || (c.fx = {}), kt = 't0Inv_' + clau; if (f[kt] == null) f[kt] = cx.scene.time.now;
  const n = fotogramesInvers(), k = Math.floor((cx.scene.time.now - f[kt]) / 1000 / FOTOGRAMA_S());
  if (k >= n) return false;
  fotogramaInvers(cx.S.gTop, cx.S.ox, n === 3 ? k : k + 1, x, y, ang); return true;   // 2 fotogrames: negre amb espigues i blanc amb espigues
}

/**
 * Pla del defensa de camp que no hi arriba en un xut especial: la pilota passa com un llamp i el VENTALL DE PRESSIÓ el projecta enrere, girant per l'aire,
 * sobre línies de velocitat i amb esquitxos de polsegueta. Acaba estès a terra.
 */
export function plaNoArribaEsp(cx: CtxEsp, c: any, p: number): void {
  const q = c.d.noArriba, S = cx.S, gF = S.gFront, o = S.ox, t = cx.scene.time.now / 1000, d = cx.dir;
  cx.fonsVel(cx.color(c.d.att, 0xc4141c), -0.2 * d, 1600);
  const bx = cx.N(lerp(-40, 330, seg(p, 0.05, 0.5))), by = 232, bola = seg(p, 0.05, 0.5), vola = seg(p, 0.3, 0.9), e = ease(vola);
  const X = lerp(150, 345, e), Y = 336 - 112 * Math.sin(Math.PI * vola) * (0.7 + 0.3 * (1 - vola)) + 28 * vola * vola, cau = vola >= 0.97;
  cx.spn('rival', q, cau ? 'cau' : vola > 0.04 ? 'entrada' : 'defensa', X, cau ? 342 : Y, 4.8, 1, { fixa: true, angle: cau ? 0 : lerp(0, -78, e) * d });
  if (vola > 0 && vola < 0.8) {   // polsegueta i esquitxos al darrere
    for (let i = 0; i < 7; i++) { const h = hashN(i * 4.1), f = (vola * 1.2 + h) % 1; gF.fillStyle(0xffffff, 0.5 * (1 - f)); gF.fillCircle(o + cx.N(X - 30 * d * f - i * 6), Y + 10 + h * 26, 4 + 8 * f); }
  }
  ventall(gF, o, bx - (d === 1 ? 0 : 0), by, d === 1 ? 0 : Math.PI, bola > 0 && p < 0.75 ? seg(p, 0.05, 0.3) * (1 - seg(p, 0.55, 0.75)) : 0, t);
  liniesDir(gF, o, 0.05 * d, t, { n: 18, a: 0.5, vel: 2600, llarg: 300, gruix: 2.6, seed: 7 });
  if (p > 0.28 && p < 0.34) { gF.fillStyle(0xffffff, 0.55 * (1 - (p - 0.28) / 0.06)); gF.fillRect(o - 300, -300, W + 600, TOP_H + 600); }
  bolaOvalada(cx, 'bola', bx, by, 2.8, d === 1 ? 0 : 180);
  const g = S.gBack; estelaFoc(gF, o, u => ({ x: cx.N(lerp(-40, 330, u)), y: by }), bola, 0.7, 14, t); void g;
  escombratge(gF, o, p, d, 0xffffff, 0.2); vinyeta(gF, o, 0.35);
}

/**
 * Estirada del porter a CÀMERA LENTA sobre fons fosc amb degradat de velocitat: el porter es llança de perfil, el temps s'alenteix quan la pilota
 * (ovalada, amb estela de foc) arriba al guant; si és gol, la pilota li passa just per davant dels dits; si és parada, hi xoca amb un esclat.
 */
export function plaPorterEsp(cx: CtxEsp, c: any, p: number): void {
  const d = c.d, q = d.def; if (!q) return;
  const S = cx.S, gF = S.gFront, o = S.ox, t = cx.scene.time.now / 1000, dr = cx.dir, goal = d.res === 'goal' || d.res === 'anul';
  const u = lent(p, 0.42, 0.9, 0.16), e = ease(u);
  fonsDegradat(S.gBack, o, t, cx.color(q, 0x1a4fc4), dr, lerp(1900, 450, seg(p, 0.35, 0.8)));   // el fons també s'alenteix
  const alt = typeof d.alcada === 'number' ? d.alcada >= 0.5 : true, tipus = goal ? (alt ? 'braç' : 'cama') : cx.tipusParada(d, alt);
  const pose = cx.posePorter(tipus, false), base = cx.posePorter('base', false), ks = 4.2, sal = ease(seg(u, 0.04, 0.8));
  // l'estirada: el porter (mira cap a -x) es llança cap a la pilota girant el cos fins a quedar gairebé horitzontal; el guant arriba al punt G
  const G = { x: 80, y: alt ? 190 : 262 }, aF = -64 * Math.PI / 180, aN = aF * sal, ct = cx.contacte(pose, ks, -1);
  const rx = (a: number): number => ct.x * Math.cos(a) - ct.y * Math.sin(a), ry = (a: number): number => ct.x * Math.sin(a) + ct.y * Math.cos(a);
  const KX = lerp(262, G.x - rx(aF), sal), KY = lerp(322, G.y - ry(aF), sal);
  cx.spn('por', q, sal > 0.1 ? pose : base, KX, KY, ks, -1, { fixa: true, angle: aN * 180 / Math.PI * dr });
  const GX = KX + rx(aN), GY = KY + ry(aN);   // on és el guant ara
  // la pilota (ovalada, cap al guant): si és gol, passa just per sobre dels dits i continua
  const fi = goal ? 1.5 : 1, tx = G.x + (goal ? -8 : 0), ty = G.y + (goal ? (alt ? -120 : 100) : 0), pos = (k: number): { x: number; y: number } => ({ x: cx.N(lerp(-50, tx, k)), y: lerp(G.y + 30, ty, k) });
  const k = Math.min(fi, seg(u, 0.1, 1) * fi), b = pos(Math.min(1, k)), bx2 = goal && k > 1 ? cx.N(tx - (k - 1) * 240) : b.x, by2 = goal && k > 1 ? ty + (alt ? -1 : 1) * (k - 1) * 30 : b.y;
  const a2 = pos(Math.min(1, k + 0.03)), ang = Math.atan2(a2.y - b.y, a2.x - b.x) * 180 / Math.PI;
  estelaFoc(gF, o, pos, Math.min(1, k), 0.7, 12, t);
  bolaOvalada(cx, 'bola', bx2, by2, 3.4 + 2 * seg(u, 0.3, 0.9), goal && k > 1 ? ang * 0.4 : ang);
  if (!goal && k >= 1) {   // parada: esclat al guant
    const f = seg(u, 0.75, 1); liniesRadials(gF, o, cx.N(G.x), G.y, t, { n: 24, r0: 20, r1: 150, col: 0xffffff, a: 0.9 * (1 - f * 0.6), gruix: 0.07 });
    gF.lineStyle(4, 0xffe14a, 0.9 * (1 - f)); gF.strokeCircle(o + cx.N(G.x), G.y, 14 + 70 * f);
  }
  vinyeta(gF, o, 0.3 + 0.35 * seg(p, 0.4, 0.9)); escombratge(gF, o, p, -dr, 0xffffff, 0.16);
}

/** Per a les proves: durada total (s) d'un impacte invertit. */
export const duradaInvers = (): number => FOTOGRAMA_S() * fotogramesInvers();
