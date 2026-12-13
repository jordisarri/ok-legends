import { Raster } from './types';

export interface DiffResult {
  /** Píxels de tinta (no fons) de la zona fixa que han canviat respecte de la base. */
  changedPixels: number;
  /** Píxels de tinta de la zona fixa (base o derivat): el denominador. */
  inkPixels: number;
  /** changedPixels / inkPixels, de 0 a 1. */
  changedRatio: number;
  /** Mapa de calor: la base esvaïda amb els canvis en vermell i la zona fixa tenyida de blau. */
  heat: Raster;
}

function compositeWhite(r: Raster, i: number): [number, number, number] {
  const a = r.data[i + 3] / 255;
  return [r.data[i] * a + 255 * (1 - a), r.data[i + 1] * a + 255 * (1 - a), r.data[i + 2] * a + 255 * (1 - a)];
}

/**
 * Compara dos fotogrames sobre la zona que havia de quedar quieta.
 * Un píxel del derivat no compta com a canvi si cada canal cau dins del rang (mínim..màxim) dels
 * 9 píxels veïns de la base, ±`tolerance`: així ni un desplaçament d'un píxel ni la vora suavitzada
 * que deixa la deformació (barreja de dos colors veïns) es marquen com a moviment.
 */
export function diffOnZone(base: Raster, derived: Raster, zone: Uint8Array | null, tolerance = 40): DiffResult {
  const { width: w, height: h } = base;
  if (derived.width !== w || derived.height !== h) throw new Error('diffOnZone: mides diferents');
  const heat = new Uint8ClampedArray(w * h * 4);
  // Base i derivat aplanats sobre blanc, un cop.
  const flat = (r: Raster) => {
    const out = new Uint8Array(w * h * 3);
    for (let p = 0, i = 0, o = 0; p < w * h; p++, i += 4, o += 3) {
      const [a, b, c] = compositeWhite(r, i);
      out[o] = a; out[o + 1] = b; out[o + 2] = c;
    }
    return out;
  };
  const B = flat(base), D = flat(derived);
  let changed = 0, ink = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x, i = p * 4, o = p * 3;
      const fade = (v: number) => 255 - (255 - v) * 0.35;
      heat[i] = fade(B[o]);
      heat[i + 1] = fade(B[o + 1]);
      heat[i + 2] = fade(B[o + 2]);
      heat[i + 3] = 255;
      if (zone && zone[p] === 0) continue;
      // Tint blau molt suau de la zona fixa.
      heat[i] *= 0.92;
      heat[i + 1] *= 0.96;
      const baseInk = B[o] < 235 || B[o + 1] < 235 || B[o + 2] < 235;
      const derInk = D[o] < 235 || D[o + 1] < 235 || D[o + 2] < 235;
      if (!baseInk && !derInk) continue;
      ink++;
      let dist = 0;
      for (let c = 0; c < 3; c++) {
        let lo = 255, hi = 0;
        for (let oy = -1; oy <= 1; oy++) {
          const yy = y + oy;
          if (yy < 0 || yy >= h) continue;
          for (let ox = -1; ox <= 1; ox++) {
            const xx = x + ox;
            if (xx < 0 || xx >= w) continue;
            const v = B[(yy * w + xx) * 3 + c];
            if (v < lo) lo = v;
            if (v > hi) hi = v;
          }
        }
        const v = D[o + c];
        const d = v < lo ? lo - v : v > hi ? v - hi : 0;
        if (d > dist) dist = d;
      }
      if (dist > tolerance) {
        changed++;
        heat[i] = 235;
        heat[i + 1] = 40;
        heat[i + 2] = 40;
      }
    }
  }
  return { changedPixels: changed, inkPixels: ink, changedRatio: ink ? changed / ink : 0, heat: { data: heat, width: w, height: h } };
}
