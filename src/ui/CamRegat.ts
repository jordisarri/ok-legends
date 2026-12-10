// Recursos de càmera d'anime per als plans del regat i de la resposta del defensor (estil Captain Tsubasa): línies de velocitat dirigides,
// línies de concentració que s'estrenyen o s'obren, panells partits en diagonal, tall diagonal amb vora blanca, vinyeta, rellotge dilatat
// (ràpid, congelació, càmera lenta) i raigs giratoris. Són funcions soltes que només dibuixen sobre els gràfics del visor (`gBack` darrere
// dels sprites, `gFront` a sobre); la vista decideix quan i on. Cap text, cap so, cap estat del joc.
//
// Convenció: les X dels panells i dels tallers són «normalitzades» (l'atac cap a +x) i es mirallitzen amb `dir` (-1 = ataca el rival cap a l'esquerra).
import { W, TOP_H, hashN } from './Estil';
import * as Phaser from 'phaser';
import type { PanelSlot } from './PanelSlot';
import { tune } from '../core/rt';

/** Suavitzat clàssic (0..1 → 0..1, sortida i arribada suaus). */
export const suavitza = (t: number): number => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
/** Interpolació lineal. */
export const mescla = (a: number, b: number, t: number): number => a + (b - a) * t;
/** X normalitzada → X de pantalla. */
export const xDir = (dir: number, x: number): number => (dir === 1 ? x : W - x);
/** Angle (radians) normalitzat → angle de pantalla (el mirall inverteix el component horitzontal). */
export const angDir = (dir: number, a: number): number => (dir === 1 ? a : Math.PI - a);
/** Barreja dos colors 0xRRGGBB (t = 0 → a, t = 1 → b). */
export function mesclaColor(a: number, b: number, t: number): number {
  const k = Math.min(1, Math.max(0, t)), r = (a >> 16) & 255, g = (a >> 8) & 255, bl = a & 255, r2 = (b >> 16) & 255, g2 = (b >> 8) & 255, b2 = b & 255;
  return (Math.round(mescla(r, r2, k)) << 16) | (Math.round(mescla(g, g2, k)) << 8) | Math.round(mescla(bl, b2, k));
}

/**
 * Rellotge dilatat d'un moment clau: va de pressa fins a `ini`, es queda quasi quiet entre `ini` i `fi` (la congelació de l'impacte) i després avança
 * a càmera lenta fins al final. Torna un progrés 0..1 que sempre puja i acaba a 1; `mig` és la part de la jugada que es fa abans de la congelació.
 */
export function dilata(p: number, ini = 0.3, fi = 0.42, mig = 0.5): number {
  if (p <= ini) return mig * (0.5 * (p / ini) + 0.5 * suavitza(p / ini));
  if (p <= fi) return mig + 0.02 * ((p - ini) / (fi - ini));
  const k = (p - fi) / (1 - fi); return mig + 0.02 + (1 - mig - 0.02) * (k * 0.35 + suavitza(k) * 0.65);
}

/**
 * Línies de velocitat DIRIGIDES: ratlles paral·leles a l'angle `ang` (radians de pantalla) que travessen tot el quadre (no només horitzontals).
 * `vel` px/s, `n` línies, `llarg` llargada mitjana; `a` opacitat. Es mouen cap a la direcció `ang`; `sem` canvia la distribució.
 */
export function liniesDir(g: Phaser.GameObjects.Graphics, o: number, ang: number, n: number, t: number, col: number, a: number, vel = 900, llarg = 150, sem = 0): void {
  const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, L = 760, T = 900, cx = o + W / 2, cy = TOP_H / 2;
  for (let i = 0; i < n; i++) {
    const h1 = hashN(i * 3.7 + sem), h2 = hashN(i * 5.9 + sem + 1), h3 = hashN(i * 8.3 + sem + 2);
    const perp = (h1 - 0.5) * L, along = ((((h2 * T + t * vel * (0.55 + h3)) % T) + T) % T) - T / 2, len = llarg * (0.4 + h3 * 1.1);
    const x0 = cx + dx * along + nx * perp, y0 = cy + dy * along + ny * perp;
    g.lineStyle(1 + Math.floor(h1 * 3), col, a * (0.4 + 0.6 * h2)); g.lineBetween(x0 - dx * len, y0 - dy * len, x0, y0);
  }
}

/**
 * Línies de concentració de manga al voltant de (`cx`, `cy`) (coordenades del visor). `conv` 0..1: 0 = surten del centre cap enfora, 1 = s'estrenyen cap al
 * centre. `r0` radi buit al mig. Es refresquen a 12 fps com un anime a dos.
 */
export function radials(g: Phaser.GameObjects.Graphics, o: number, cx: number, cy: number, n: number, r0: number, t: number, col: number, a: number, conv = 0, r1 = 460): void {
  const fr = Math.floor(t * 12);
  for (let i = 0; i < n; i++) {
    const h = (k: number): number => hashN(i * 7.13 + fr * 3.31 * k + k);
    const ang = (i / n) * Math.PI * 2 + h(1) * 0.12, ra = r0 * (1 + h(2) * 0.5 + conv * 0.8), rb = mescla(r1, r0 * 2.2, conv * (0.35 + 0.4 * h(3)));
    g.lineStyle(1 + Math.floor(h(4) * 3), col, a * (0.4 + 0.6 * h(5)));
    g.lineBetween(o + cx + Math.cos(ang) * ra, cy + Math.sin(ang) * ra, o + cx + Math.cos(ang) * rb, cy + Math.sin(ang) * rb);
  }
}

/** Polígon ple (punts en coordenades del visor, ja amb `o` sumat per qui el crida) triangulat en ventall. */
function poligon(g: Phaser.GameObjects.Graphics, pts: number[][]): void {
  for (let i = 1; i + 1 < pts.length; i++) g.fillTriangle(pts[0][0], pts[0][1], pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
}

/**
 * Pantalla partida per una DIAGONAL (la imatge de l'encontre cara a cara): el panell de l'atacant (a l'esquerra normalitzada) i el del defensor
 * (a la dreta). `xs` és on la diagonal creua la meitat del quadre, `pen` el seu pendent (px d'x per px d'y: positiu = la línia s'inclina com «/»),
 * `offA`/`offB` el desplaçament lateral de cada panell (per fer-los entrar des de fora). Torna la funció x(y) de la vora, ja a pantalla, per dibuixar-hi la brillantor.
 */
export function panellsDiagonals(S: PanelSlot, dir: number, xs: number, pen: number, offA: number, offB: number, colA: number, colB: number): (y: number) => number {
  const g = S.gBack, o = S.ox, y0 = -40, y1 = TOP_H + 40, xl = (y: number): number => xs + (TOP_H / 2 - y) * pen, X = (x: number): number => o + xDir(dir, x);
  g.fillStyle(colA, 1); poligon(g, [[X(-500 + offA), y0], [X(xl(y0) + offA), y0], [X(xl(y1) + offA), y1], [X(-500 + offA), y1]]);
  g.fillStyle(colB, 1); poligon(g, [[X(xl(y0) + offB), y0], [X(900 + offB), y0], [X(900 + offB), y1], [X(xl(y1) + offB), y1]]);
  return (y: number): number => X(xl(y));
}

/** Vora brillant d'una diagonal: línia blanca gruixuda amb halo i un llampec que la recorre (`k` 0..1, posició del llampec). */
export function vora(S: PanelSlot, x: (y: number) => number, a: number, k: number, col = 0xffffff): void {
  const g = S.gFront, y0 = -20, y1 = TOP_H + 20;
  g.lineStyle(16, col, 0.18 * a); g.lineBetween(x(y0), y0, x(y1), y1);
  g.lineStyle(7, col, 0.95 * a); g.lineBetween(x(y0), y0, x(y1), y1);
  const ya = mescla(y0, y1, k - 0.12), yb = mescla(y0, y1, k + 0.02); g.lineStyle(13, 0xffffff, a); g.lineBetween(x(ya), ya, x(yb), yb);
}

/**
 * Tall de transició (només els primers instants d'un pla): una cortina diagonal amb vora blanca que se'n va. `k` va de 1 (tot cobert) a 0 (res);
 * `sentit` +1 la retira cap a la dreta de la pantalla, -1 cap a l'esquerra. Dibuixa a sobre dels sprites.
 */
export function tallEntrada(S: PanelSlot, k: number, sentit: number, col = 0x07091c): void {
  if (k <= 0) return;
  const g = S.gFront, o = S.ox, y0 = -40, y1 = TOP_H + 40, pen = 0.42 * sentit;
  const base = sentit > 0 ? mescla(-120, W + 260, 1 - k) : mescla(W + 120, -260, 1 - k);
  const xb = (y: number): number => base - (y - TOP_H / 2) * pen;
  g.fillStyle(col, 1);
  if (sentit > 0) poligon(g, [[o + xb(y0), y0], [o + W + 600, y0], [o + W + 600, y1], [o + xb(y1), y1]]);
  else poligon(g, [[o - 600, y0], [o + xb(y0), y0], [o + xb(y1), y1], [o - 600, y1]]);
  g.lineStyle(9, 0xffffff, 0.95); g.lineBetween(o + xb(y0), y0, o + xb(y1), y1);
}

/**
 * Tall de transició entre plans. Per defecte és un TALL SEC: `tune.tall_buit_fot` fotogrames (0-2) de buit fosc (i, si `tall_flaix` > 0, de flaix blanc) i ja està.
 * Amb `tall_cortina` = 1 torna la cortina diagonal suau d'abans. `elapsed` són els segons des de l'inici del pla.
 */
export function tallPla(S: PanelSlot, elapsed: number, sentit: number): void {
  if (tune.tall_cortina >= 0.5) { tallEntrada(S, 1 - Math.min(1, elapsed / 0.13), sentit); return; }
  const n = Math.round(tune.tall_buit_fot);
  if (!(n > 0) || elapsed >= n / 60) return;
  const g = S.gFront, o = S.ox;
  g.fillStyle(0x07091c, 1); g.fillRect(o - 300, -300, W + 600, TOP_H + 600);
  if (tune.tall_flaix > 0) { g.fillStyle(0xffffff, tune.tall_flaix); g.fillRect(o - 300, -300, W + 600, TOP_H + 600); }
}

/** Vinyeta fosca a les vores (`a` 0..1): estreny el quadre cap al centre. */
export function vinyeta(S: PanelSlot, a: number, col = 0x000000): void {
  const g = S.gFront, o = S.ox;
  for (let i = 0; i < 7; i++) {
    const m = 8 + i * 17, al = a * (0.5 - i * 0.07); if (al <= 0) continue;
    g.fillStyle(col, al); g.fillRect(o, 0, m * 0.55, TOP_H); g.fillRect(o + W - m * 0.55, 0, m * 0.55, TOP_H); g.fillRect(o, 0, W, m * 0.45); g.fillRect(o, TOP_H - m * 0.45, W, m * 0.45);
  }
}

/** Raigs de colors que giren al voltant de (`cx`, `cy`): fons d'especial (un ventall de falques alternades). */
export function raigs(g: Phaser.GameObjects.Graphics, o: number, cx: number, cy: number, n: number, ang0: number, cols: number[], a: number): void {
  const R = 620;
  for (let i = 0; i < n; i++) {
    const a0 = ang0 + (i / n) * Math.PI * 2, a1 = a0 + (Math.PI * 2) / n * 0.5;
    g.fillStyle(cols[i % cols.length], a);
    g.fillTriangle(o + cx, cy, o + cx + Math.cos(a0) * R, cy + Math.sin(a0) * R, o + cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
  }
}

/** Estrella de quatre puntes (espurna) a (x, y) del visor, radi `r`, a sobre de tot. */
export function espurna(g: Phaser.GameObjects.Graphics, o: number, x: number, y: number, r: number, col = 0xffffff, a = 1): void {
  if (r <= 0) return;
  g.lineStyle(3, col, a); g.lineBetween(o + x - r, y, o + x + r, y); g.lineBetween(o + x, y - r, o + x, y + r);
  g.lineStyle(2, col, a * 0.8); g.lineBetween(o + x - r * 0.55, y - r * 0.55, o + x + r * 0.55, y + r * 0.55); g.lineBetween(o + x - r * 0.55, y + r * 0.55, o + x + r * 0.55, y - r * 0.55);
  g.fillStyle(col, a); g.fillCircle(o + x, y, Math.max(1.5, r * 0.14));
}

/** Paral·lelogram ple (cantonada `x`,`y`, mida `w`×`h`, inclinació `sk` px) en coordenades del visor sense `o`; per als requadres de cara en diagonal. */
export function paralelogram(g: Phaser.GameObjects.Graphics, o: number, x: number, y: number, w: number, h: number, sk: number, col: number, a = 1, vora = 0): void {
  const P = [[o + x + sk, y], [o + x + w + sk, y], [o + x + w, y + h], [o + x, y + h]];
  if (vora > 0) { g.fillStyle(0xffffff, a); poligon(g, [[P[0][0] - vora, P[0][1] - vora], [P[1][0] + vora, P[1][1] - vora], [P[2][0] + vora, P[2][1] + vora], [P[3][0] - vora, P[3][1] + vora]]); }
  g.fillStyle(col, a); poligon(g, P);
}
