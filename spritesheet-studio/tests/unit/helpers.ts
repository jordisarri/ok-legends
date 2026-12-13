import { createRaster, Raster } from '../../src/lib/imaging/types';

type RGB = [number, number, number];
const BLACK: RGB = [0, 0, 0];

export interface Variant {
  /** Separació de les cames respecte de la posició base (px canònics). */
  legSpread: number;
  /** Mou les ratlles del tors: simula una part "quieta" que s'ha mogut. */
  stripeShift: number;
}

/** Personatge sintètic en coordenades canòniques (cx, cy). Retorna color o null (fons). */
export function characterColor(cx: number, cy: number, v: Variant): RGB | null {
  // Cap
  const hd = Math.hypot(cx - 256, cy - 110);
  if (hd <= 32) {
    if (hd > 29) return BLACK;
    if (cy < 100) return BLACK;
    if ((Math.abs(cx - 244) <= 3 || Math.abs(cx - 268) <= 3) && Math.abs(cy - 112) <= 3) return BLACK;
    if (cy >= 124 && cy <= 125 && cx >= 246 && cx <= 266) return BLACK;
    return [240, 200, 170];
  }
  // Tors
  if (cx >= 200 && cx <= 312 && cy >= 150 && cy <= 270) {
    const onEdge = cx < 203 || cx > 309 || cy < 153 || cy > 267;
    // Escletxa de 2 px que comunica el ribet blanc amb l'exterior.
    if (cy < 154 && cx >= 210 && cx <= 211) return [255, 255, 255];
    if (onEdge) return BLACK;
    if (cx >= 204 && cx <= 230 && cy >= 154 && cy <= 160) return [255, 255, 255];
    if (cx >= 250 && cx <= 258 && cy >= 190 && cy <= 235) return [255, 255, 255];
    for (const sy of [180, 210, 240]) {
      if (Math.abs(cy - (sy + v.stripeShift)) <= 1 && cx >= 214 && cx <= 296) return BLACK;
    }
    for (const sx of [222, 236, 276, 290]) {
      if (Math.abs(cx - sx) <= 1 && cy >= 170 && cy <= 262) return [120, 10, 10];
    }
    return [200, 30, 30];
  }
  // Cames i rodes
  const legs: [number, number][] = [[215 + v.legSpread, 245 + v.legSpread], [267 - v.legSpread, 297 - v.legSpread]];
  for (const [x0, x1] of legs) {
    if (cx >= x0 && cx <= x1 && cy >= 272 && cy <= 410) {
      if (cx < x0 + 3 || cx > x1 - 3 || cy > 407) return BLACK;
      return [40, 80, 200];
    }
    const wd = Math.hypot(cx - (x0 + x1) / 2, cy - 420);
    if (wd <= 10) return wd > 7 ? BLACK : [255, 255, 255];
  }
  return null;
}

export function drawCharacter(v: Variant, transform?: { scale: number; dx: number; dy: number }, size = 512): Raster {
  const r = createRaster(size, size);
  const t = transform ?? { scale: 1, dx: 0, dy: 0 };
  const c = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Inversa de: p' = c + s·(p − c) + d
      const cx = (x - c - t.dx) / t.scale + c;
      const cy = (y - c - t.dy) / t.scale + c;
      const col = characterColor(cx, cy, v);
      if (col) {
        const i = (y * size + x) * 4;
        r.data[i] = col[0]; r.data[i + 1] = col[1]; r.data[i + 2] = col[2];
      }
    }
  }
  return r;
}

export function alphaAt(r: Raster, x: number, y: number): number {
  return r.data[(y * r.width + x) * 4 + 3];
}
