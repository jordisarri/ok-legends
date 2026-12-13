/**
 * Punta de l'estic (on el joc posa la bola) detectada sobre un fotograma transparent:
 * píxels de color fusta (més groguencs que la pell) → component gran → extrem del segment
 * més allunyat del cos (el centre del tronc). Retorna null si no hi ha prou fusta.
 */
import { Raster } from '../src/lib/imaging/types';

export function isWood(r: number, g: number, b: number): boolean {
  const rg = r - g, gb = g - b;
  return r >= 140 && r <= 240 && rg >= 8 && rg <= 55 && gb >= 28 && gb <= 90 && gb >= rg;
}

export function stickTip(img: Raster): { x: number; y: number; px: number } | null {
  const { width: w, height: h, data } = img;
  const mask = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    if (data[i + 3] > 128 && isWood(data[i], data[i + 1], data[i + 2])) mask[p] = 1;
  }
  // Components 8-connexos; es tria el més gran (l'estic sol ser una peça llarga).
  const lab = new Int32Array(w * h);
  let best: number[] = [];
  let id = 0;
  for (let p = 0; p < w * h; p++) {
    if (!mask[p] || lab[p]) continue;
    id++;
    const comp: number[] = [], st = [p];
    lab[p] = id;
    while (st.length) {
      const q = st.pop()!;
      comp.push(q);
      const x = q % w, y = (q - x) / w;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const n = ny * w + nx;
          if (mask[n] && !lab[n]) { lab[n] = id; st.push(n); }
        }
    }
    if (comp.length > best.length) best = comp;
  }
  // Les mans tallen l'estic en trossos: s'hi afegeixen els altres trossos llargs.
  if (best.length < 40) return null;
  // Centre del cos: centre del requadre opac.
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let p = 0; p < w * h; p++) if (data[p * 4 + 3] > 128) { const x = p % w, y = (p - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const cx = (x0 + x1) / 2, cy = y0 + (y1 - y0) * 0.4;
  let far = best[0], fd = -1;
  for (const q of best) {
    const x = q % w, y = (q - x) / w, d = (x - cx) ** 2 + (y - cy) ** 2;
    if (d > fd) { fd = d; far = q; }
  }
  // La punta: mitjana dels píxels de fusta a prop de l'extrem (més estable que un sol píxel).
  const fx = far % w, fy = (far - fx) / w, R = Math.max(4, Math.round(w / 64));
  let sx = 0, sy = 0, n = 0;
  for (const q of best) { const x = q % w, y = (q - x) / w; if ((x - fx) ** 2 + (y - fy) ** 2 <= R * R) { sx += x; sy += y; n++; } }
  return { x: sx / n, y: sy / n, px: best.length };
}
