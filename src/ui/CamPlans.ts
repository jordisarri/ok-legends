// Ajudes de càmera i de muntatge per als plans de les cinemàtiques (estil anime de Captain Tsubasa): línies de velocitat dirigides,
// línies radials d'impacte, vinyeta, barres de pantalla panoràmica inclinades, escombratge (whip pan), flaix de contrast i ralentiment
// (distorsió del temps dins d'un pla). Són funcions pures sobre un `Phaser.GameObjects.Graphics` (coordenades del visor + `o`, el desplaçament
// del visor): cap d'elles toca l'estat del joc ni el so. Referència: design/guia-art-vinyetes.md i docs/ok-legends/REFERENCIA_TSUBASA4.md.
import type * as Phaser from 'phaser';
import { W, TOP_H, hashN } from './Estil';
import { tune } from '../core/rt';

type G = Phaser.GameObjects.Graphics;
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

/** Aclareix (`k` > 0) o enfosqueix (`k` < 0) un color 0xRRGGBB. Ex.: `tint(0xc4141c, -0.4)` → un vermell molt fosc. */
export function tint(c: number, k: number): number {
  const f = (v: number): number => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
  return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
}

/**
 * Ralentí dins d'un pla: transforma el progrés `p` (0..1) perquè entre `a` i `b` el temps avanci a la fracció `k` (< 1) de la velocitat normal
 * i fora vagi una mica més de pressa (la durada total del pla no canvia). Ex.: `lent(0.5, 0.4, 0.8, 0.25)` avança poc dins del tram lent.
 */
export function lent(p: number, a: number, b: number, k: number): number {
  const w = b - a, fora = (1 - k * w) / (1 - w);   // velocitat fora del tram lent, perquè u(1) = 1
  if (p <= a) return p * fora;
  if (p <= b) return a * fora + (p - a) * k;
  return a * fora + w * k + (p - b) * fora;
}

/**
 * Línies de velocitat DIRIGIDES: ratlles afilades (triangles) paral·leles a l'angle `ang` (radians, direcció del moviment) que travessen tot el
 * visor i hi corren a velocitats diferents. Mai horitzontals per defecte: es passa l'angle real del moviment.
 * `o.cx/cy` desplaça el feix; `o.buit` deixa un radi sense línies (al voltant del subjecte).
 */
export function liniesDir(g: G, ox: number, ang: number, t: number, o: { n?: number; col?: number; cols?: number[]; a?: number; vel?: number; llarg?: number; gruix?: number; cx?: number; cy?: number; buit?: number; seed?: number } = {}): void {
  const n = o.n ?? 40, vel = o.vel ?? 900, llarg = o.llarg ?? 150, gr = o.gruix ?? 3.5, cx = o.cx ?? W / 2, cy = o.cy ?? TOP_H / 2, seed = o.seed ?? 0;
  const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, R = Math.hypot(W, TOP_H) * 0.75, T = R * 2 + llarg;
  for (let i = 0; i < n; i++) {
    const h1 = hashN(i * 3.3 + seed), h2 = hashN(i * 5.1 + seed), h3 = hashN(i * 7.7 + seed), h4 = hashN(i * 9.1 + seed);
    const lane = (h1 * 2 - 1) * R, along = ((((h2 * T - t * vel * (0.55 + h3 * 0.9)) % T) + T) % T) - T / 2;
    const len = llarg * (0.45 + h4 * 0.9), w = gr * (0.4 + h3 * 0.9);
    const hx = cx + dx * (along + len) + nx * lane, hy = cy + dy * (along + len) + ny * lane;   // cap
    const tx = cx + dx * along + nx * lane, ty = cy + dy * along + ny * lane;                   // cua
    if (o.buit && Math.hypot((hx + tx) / 2 - cx, (hy + ty) / 2 - cy) < o.buit) continue;
    const col = o.cols ? o.cols[i % o.cols.length] : (o.col ?? 0xffffff);
    g.fillStyle(col, (o.a ?? 0.6) * (0.5 + 0.5 * h4));
    g.fillTriangle(ox + tx, ty, ox + hx + nx * w / 2, hy + ny * w / 2, ox + hx - nx * w / 2, hy - ny * w / 2);   // afilada a la cua, ampla al cap
  }
}

/**
 * Línies radials d'impacte / concentració: espigues afilades que apunten cap al centre (`cx`,`cy`), amb un radi lliure `r0`. Es renoven a `fps`
 * fotogrames per segon (animació «a dos», com l'anime) i la mateixa llavor dona sempre el mateix dibuix.
 */
export function liniesRadials(g: G, ox: number, cx: number, cy: number, t: number, o: { n?: number; r0?: number; r1?: number; col?: number; a?: number; fps?: number; gruix?: number; seed?: number } = {}): void {
  const n = o.n ?? 36, r0 = o.r0 ?? 60, r1 = o.r1 ?? 420, fr = Math.floor(t * (o.fps ?? 12)), seed = o.seed ?? 0, gr = o.gruix ?? 0.07;
  for (let i = 0; i < n; i++) {
    const h = (k: number): number => hashN(i * 1.7 + fr * 13.1 * k + seed + k * 3.7);
    const a = (i / n) * Math.PI * 2 + h(1) * 0.12, ri = r0 * (1 + h(2) * 0.7), w = gr * (0.5 + h(3));
    g.fillStyle(o.col ?? 0xffffff, (o.a ?? 0.6) * (0.5 + 0.5 * h(4)));
    g.fillTriangle(ox + cx + Math.cos(a) * ri, cy + Math.sin(a) * ri, ox + cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1, ox + cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1);
  }
}

/** Vinyeta: les vores del visor s'enfosqueixen (`a` = opacitat màxima a la vora), per concentrar la mirada al centre. */
export function vinyeta(g: G, ox: number, a = 0.5, col = 0x000000): void {
  for (let i = 0; i < 7; i++) {
    const k = i / 7, m = 70 * (1 - k), al = a * Math.pow(1 - k, 1.6) / 4;
    g.fillStyle(col, al);
    g.fillRect(ox - 300, -300, W + 600, 300 + m); g.fillRect(ox - 300, TOP_H - m, W + 600, 300 + m);
    g.fillRect(ox - 300, -300, 300 + m, TOP_H + 600); g.fillRect(ox + W - m, -300, 300 + m, TOP_H + 600);
  }
}

/**
 * Barres negres de pantalla panoràmica amb la vora INCLINADA (la vinyeta és un paral·lelogram, no un rectangle): la barra de dalt baixa fins a `y0`
 * i la de baix puja fins a `y1`; `incl` (px de pujada per cada px d'ample, amb signe) en fixa la diagonal. Cal dibuixar-les a `gFront`.
 */
export function barresInclinades(g: G, ox: number, y0: number, y1: number, incl: number): void {
  const f = (y: number, x: number): number => y - incl * (x - W / 2);   // la vora és la recta y(x) = y - incl·(x - W/2)
  g.fillStyle(0x000000, 1);
  g.fillTriangle(ox - 300, -300, ox + W + 300, -300, ox + W + 300, f(y0, W + 300)); g.fillTriangle(ox - 300, -300, ox + W + 300, f(y0, W + 300), ox - 300, f(y0, -300));
  g.fillTriangle(ox - 300, TOP_H + 300, ox + W + 300, TOP_H + 300, ox + W + 300, f(y1, W + 300)); g.fillTriangle(ox - 300, TOP_H + 300, ox + W + 300, f(y1, W + 300), ox - 300, f(y1, -300));
}

/**
 * Escombratge (whip pan) a l'entrada d'un pla: durant `dur` (fracció del pla) ratlles horitzontals gruixudes i desdibuixades creuen el visor de
 * `dir` (+1 = de dreta a esquerra) i s'esvaeixen; la imatge «arriba» frenant. Cal dibuixar-lo a `gFront`.
 */
export function escombratge(g: G, ox: number, p: number, dir = 1, col = 0xffffff, dur = 0.22): void {
  if (tune.tall_cortina < 0.5) return;   // tall sec per defecte: sense escombratge d'entrada
  const k = 1 - clamp01(p / dur); if (k <= 0) return;
  const kk = k * k;
  for (let i = 0; i < 16; i++) {
    const y = hashN(i * 2.3) * TOP_H, h = 10 + hashN(i * 4.1) * 46, l = 260 + hashN(i * 6.7) * 380, x0 = (hashN(i * 1.9) * W - l / 2) + dir * kk * W * 1.1;
    g.fillStyle(i % 3 ? col : 0xffffff, 0.55 * kk * (0.5 + 0.5 * hashN(i * 8.8)));
    g.fillRect(ox + x0, y, l, h);
  }
  g.fillStyle(0xffffff, 0.35 * kk); g.fillRect(ox - 300, -300, W + 600, TOP_H + 600);
}

/** Flaix de contrast d'impacte: durant `k` (0..1, decreixent) la pantalla s'alterna entre blanc i negre fotograma a fotograma. Cal dibuixar-lo a `gFront`. */
export function flaixContrast(g: G, ox: number, k: number, t: number): void {
  if (k <= 0) return;
  g.fillStyle(Math.floor(t * 60) % 2 ? 0x000000 : 0xffffff, Math.min(0.8, k * 1.4)); g.fillRect(ox - 300, -300, W + 600, TOP_H + 600);
}

/**
 * Estela afilada d'una pilota (o d'un objecte) que ha recorregut el camí `pos(u)`: tira de triangles que s'estreny i s'esvaeix enrere.
 * `u` és el progrés actual (0..1), `llarg` quant de camí deixa enrere (en unitats de `u`), `amplada` el gruix a la pilota (px).
 */
export function estela(g: G, ox: number, pos: (u: number) => { x: number; y: number }, u: number, llarg: number, amplada: number, col: number, a = 0.7): void {
  const N = 14; let prev = pos(u);
  for (let j = 1; j <= N; j++) {
    const k = j / N, q = pos(Math.max(0, u - llarg * k)), w0 = amplada * (1 - (j - 1) / N), w1 = amplada * (1 - k);
    const dx = q.x - prev.x, dy = q.y - prev.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    g.fillStyle(col, a * (1 - k) * (1 - k * 0.5));
    g.fillTriangle(ox + prev.x + nx * w0 / 2, prev.y + ny * w0 / 2, ox + prev.x - nx * w0 / 2, prev.y - ny * w0 / 2, ox + q.x + nx * w1 / 2, q.y + ny * w1 / 2);
    g.fillTriangle(ox + prev.x - nx * w0 / 2, prev.y - ny * w0 / 2, ox + q.x - nx * w1 / 2, q.y - ny * w1 / 2, ox + q.x + nx * w1 / 2, q.y + ny * w1 / 2);
    prev = q;
  }
}

/** Camp de joc de les cares: ressort de l'entrada «a cop de zoom»: de 0 a 1 amb un petit sobrepàs i es queda a 1. */
export function copDeZoom(p: number, dur = 0.16): number {
  const k = clamp01(p / dur); return 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
}

/** Càmera d'un pla (la mateixa estructura que `Cam` de PanelSlot): gir en graus, ampliació i punt de mira respecte al centre del visor. */
export interface CamPla { roll: number; zoom: number; dx: number; dy: number }
