import { PartId, Rect } from './types';

/**
 * Transformació de semblança (afí parcial: escala + rotació + translació, 4 graus de llibertat):
 *   x' = a·x − b·y + tx
 *   y' = b·x + a·y + ty
 */
export interface Similarity {
  a: number;
  b: number;
  tx: number;
  ty: number;
}

export interface Point {
  x: number;
  y: number;
}

export const IDENTITY: Similarity = { a: 1, b: 0, tx: 0, ty: 0 };

export function applySimilarity(m: Similarity, p: Point): Point {
  return { x: m.a * p.x - m.b * p.y + m.tx, y: m.b * p.x + m.a * p.y + m.ty };
}

export function similarityScale(m: Similarity): number {
  return Math.hypot(m.a, m.b);
}

export function similarityRotationDeg(m: Similarity): number {
  return (Math.atan2(m.b, m.a) * 180) / Math.PI;
}

/** Ajust per mínims quadrats de la semblança que porta `src` a `dst` (mínim 2 parelles). */
export function fitSimilarity(src: Point[], dst: Point[]): Similarity | null {
  const n = src.length;
  if (n < 2 || dst.length !== n) return null;
  let sx = 0, sy = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    sx += src[i].x; sy += src[i].y; dx += dst[i].x; dy += dst[i].y;
  }
  sx /= n; sy /= n; dx /= n; dy /= n;
  let num1 = 0, num2 = 0, den = 0;
  for (let i = 0; i < n; i++) {
    const u = src[i].x - sx, v = src[i].y - sy;
    const u2 = dst[i].x - dx, v2 = dst[i].y - dy;
    num1 += u * u2 + v * v2;
    num2 += u * v2 - v * u2;
    den += u * u + v * v;
  }
  if (den < 1e-9) return null;
  const a = num1 / den;
  const b = num2 / den;
  return { a, b, tx: dx - (a * sx - b * sy), ty: dy - (b * sx + a * sy) };
}

/** Generador pseudoaleatori amb llavor: l'alineació surt igual cada vegada. */
export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export interface RansacOptions {
  iterations?: number;
  /** Distància màxima (px) perquè una parella compti com a coincident. */
  threshold?: number;
  /** Escala admesa: un fotograma editat no ha de canviar de mida. */
  minScale?: number;
  maxScale?: number;
  seed?: number;
}

export interface RansacResult {
  model: Similarity;
  inliers: boolean[];
  inlierCount: number;
}

function residual(m: Similarity, s: Point, d: Point): number {
  const p = applySimilarity(m, s);
  return Math.hypot(p.x - d.x, p.y - d.y);
}

/** RANSAC sobre parelles de punts per trobar la semblança dominant (el cos que s'ha quedat quiet). */
export function ransacSimilarity(src: Point[], dst: Point[], opts: RansacOptions = {}): RansacResult | null {
  const n = src.length;
  if (n < 3) return null;
  const iterations = opts.iterations ?? 2000;
  const threshold = opts.threshold ?? 2.5;
  const minScale = opts.minScale ?? 0.85;
  const maxScale = opts.maxScale ?? 1.18;
  const rand = mulberry32(opts.seed ?? 1);

  let best: Similarity | null = null;
  let bestCount = 0;
  for (let it = 0; it < iterations; it++) {
    const i = Math.floor(rand() * n);
    let j = Math.floor(rand() * n);
    if (i === j) continue;
    if (Math.hypot(src[i].x - src[j].x, src[i].y - src[j].y) < 12) continue;
    const m = fitSimilarity([src[i], src[j]], [dst[i], dst[j]]);
    if (!m) continue;
    const sc = similarityScale(m);
    if (sc < minScale || sc > maxScale) continue;
    let count = 0;
    for (let k = 0; k < n; k++) if (residual(m, src[k], dst[k]) <= threshold) count++;
    if (count > bestCount) {
      bestCount = count;
      best = m;
    }
  }
  if (!best || bestCount < 3) return null;

  // Afina amb totes les parelles coincidents i torna a comptar.
  let model = best;
  for (let round = 0; round < 3; round++) {
    const s: Point[] = [], d: Point[] = [];
    for (let k = 0; k < n; k++) if (residual(model, src[k], dst[k]) <= threshold) { s.push(src[k]); d.push(dst[k]); }
    const refined = fitSimilarity(s, d);
    if (!refined) break;
    model = refined;
  }
  const inliers = src.map((p, k) => residual(model, p, dst[k]) <= threshold);
  return { model, inliers, inlierCount: inliers.filter(Boolean).length };
}

const POPCOUNT = (() => {
  const t = new Uint8Array(256);
  for (let i = 0; i < 256; i++) { let c = 0, v = i; while (v) { c += v & 1; v >>= 1; } t[i] = c; }
  return t;
})();

function hamming(a: Uint8Array, ia: number, b: Uint8Array, ib: number, bytes: number): number {
  let d = 0;
  for (let k = 0; k < bytes; k++) d += POPCOUNT[a[ia + k] ^ b[ib + k]];
  return d;
}

export interface Match {
  a: number;
  b: number;
  distance: number;
}

/**
 * Coincidències entre dos conjunts de descriptors binaris (ORB, 32 bytes):
 * prova de ràtio de Lowe + comprovació mútua perquè hi hagi pocs falsos positius.
 */
export function matchDescriptors(da: Uint8Array, na: number, db: Uint8Array, nb: number, bytes = 32, ratio = 0.8): Match[] {
  if (na === 0 || nb < 2) return [];
  const bestForA = new Int32Array(na).fill(-1);
  const bestDistA = new Int32Array(na);
  const okRatio = new Uint8Array(na);
  for (let i = 0; i < na; i++) {
    let b1 = 1e9, b2 = 1e9, j1 = -1;
    for (let j = 0; j < nb; j++) {
      const d = hamming(da, i * bytes, db, j * bytes, bytes);
      if (d < b1) { b2 = b1; b1 = d; j1 = j; } else if (d < b2) { b2 = d; }
    }
    bestForA[i] = j1;
    bestDistA[i] = b1;
    okRatio[i] = b1 < ratio * b2 ? 1 : 0;
  }
  const bestForB = new Int32Array(nb).fill(-1);
  const bestDistB = new Int32Array(nb).fill(1e9);
  for (let j = 0; j < nb; j++) {
    for (let i = 0; i < na; i++) {
      const d = hamming(da, i * bytes, db, j * bytes, bytes);
      if (d < bestDistB[j]) { bestDistB[j] = d; bestForB[j] = i; }
    }
  }
  const out: Match[] = [];
  for (let i = 0; i < na; i++) {
    const j = bestForA[i];
    if (j >= 0 && okRatio[i] && bestForB[j] === i) out.push({ a: i, b: j, distance: bestDistA[i] });
  }
  return out;
}

/** Quadre que envolta el personatge, a partir dels píxels que no són fons blanc. */
export function inkBounds(data: Uint8ClampedArray, width: number, height: number, whiteThreshold = 240): Rect | null {
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i + 3] < 128) continue;
      if (data[i] < whiteThreshold || data[i + 1] < whiteThreshold || data[i + 2] < whiteThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/**
 * Franges verticals aproximades de cada part dins del quadre del personatge (fraccions de l'alçada).
 * Heurística de proporcions Tsubasa (8-8,5 caps, cames de mig cos): cap a dalt, tronc i braços fins
 * a la cintura, cames de la cintura cap avall. Les franges no es solapen amb les cames per no marcar
 * com a "moviment indegut" el que és justament el que ha de canviar.
 * L'estic i la pilota no tenen posició fixa: no tenen franja i només es controlen a través de les altres.
 */
const BANDS: Record<PartId, [number, number] | null> = {
  head: [0, 0.18],
  torso: [0.18, 0.5],
  arms: [0.18, 0.5],
  legs: [0.5, 1],
  ball: null,
  stick: null,
};

export function fixedZoneRects(bounds: Rect, fixed: PartId[], margin = 0): Rect[] {
  const rects: Rect[] = [];
  for (const p of fixed) {
    const band = BANDS[p];
    if (!band) continue;
    const y0 = bounds.y + band[0] * bounds.h - margin;
    const y1 = bounds.y + band[1] * bounds.h + margin;
    rects.push({ x: bounds.x - margin, y: y0, w: bounds.w + 2 * margin, h: y1 - y0 });
  }
  return rects;
}

/** Màscara 0/255 amb la unió dels rectangles (retallada a la imatge). */
export function rectsToMask(width: number, height: number, rects: Rect[]): Uint8Array {
  const mask = new Uint8Array(width * height);
  for (const r of rects) {
    const x0 = Math.max(0, Math.floor(r.x)), x1 = Math.min(width, Math.ceil(r.x + r.w));
    const y0 = Math.max(0, Math.floor(r.y)), y1 = Math.min(height, Math.ceil(r.y + r.h));
    for (let y = y0; y < y1; y++) mask.fill(255, y * width + x0, y * width + x1);
  }
  return mask;
}
