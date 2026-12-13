// Cabells i barbes en PNG (assets/art/cares/<pose>/): cap calb dins del cos de la pose + una capa de cabell i una de barba, generades en verd
// pla (#00FF00, amb ombres verd fosc) perquè es puguin tenyir per codi substituint el to i conservant la saturació i el valor (l'ombrejat).
// Mòdul sense Phaser: treballa amb canvas. Les poses que no tenen capes (encara) es dibuixen amb el cap vectorial (CapsVector.ts).
import cares from '../../data/cares.json';

/** Fitxers de capes: `cares_<pose>_<fitxer>` (p. ex. `cares_idle_base`, `cares_idle_cabell_rapat`, `cares_idle_barba_curta`). */
const FITXERS = import.meta.glob('../../assets/art/cares/*/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** URL de cada capa per clau de textura. */
export const URLS_CAPES: Record<string, string> = {};
for (const [cami, url] of Object.entries(FITXERS)) { const p = cami.split('/'); URLS_CAPES[`cares_${p[p.length - 2]}_${p[p.length - 1].replace('.png', '')}`] = url; }

const CAPES = cares.capes as Record<string, { cap: number[] }>;
/** La pose (nom de PNG) té art de cap en PNG (cap calb base + capes)? */
export const teCapesPng = (nom: string): boolean => !!CAPES[nom] && `cares_${nom}_base` in URLS_CAPES;
/** Caixa del cap [y0, y1, x0, x1] (px de 512) d'una pose amb capes. */
export const caixaCap = (nom: string): number[] => CAPES[nom].cap;

const rgb = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function hsv(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
  if (d > 0) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, mx === 0 ? 0 : d / mx, mx / 255];
}
function aRgb(h: number, s: number, v: number): [number, number, number] {
  const i = Math.floor(h * 6) % 6, f = h * 6 - Math.floor(h * 6), p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  const c = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i]; return [c[0] * 255, c[1] * 255, c[2] * 255];
}

/** Tenyeix una capa verda amb el color `hex`: es canvia el to i la saturació i es manté l'ombrejat (valor relatiu al verd pla, que és ~0,95). */
export function tintaCapa(capa: CanvasImageSource & { width: number; height: number }, hex: string): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = capa.width; cv.height = capa.height;
  const c = cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D; c.drawImage(capa, 0, 0);
  const im = c.getImageData(0, 0, cv.width, cv.height), px = im.data, [h, s, v] = hsv(...rgb(hex));
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const [, ps, pv] = hsv(px[i], px[i + 1], px[i + 2]);
    const [r, g, b] = aRgb(h, Math.min(1, ps * s / 0.9), Math.min(1, pv * v / 0.95));
    px[i] = r; px[i + 1] = g; px[i + 2] = b;
  }
  c.putImageData(im, 0, 0); return cv;
}

/** Canvia la pell (to 15-40°, saturada) del cap a l'interior de la caixa `[y0,y1,x0,x1]`, conservant les ombres. És un canvi només al cap i al coll. */
export function tintaPell(c: CanvasRenderingContext2D, caixa: number[], hex: string): void {
  const [y0, y1, x0, x1] = caixa, w = x1 - x0, h = y1 - y0 + 60, im = c.getImageData(x0, y0, w, h), px = im.data, [r0, g0, b0] = rgb(hex);
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const [ph, ps, pv] = hsv(px[i], px[i + 1], px[i + 2]);
    if (ph * 360 < 15 || ph * 360 > 40 || ps < 0.3 || pv < 0.5) continue;   // només pell: no toca contorn, ulls ni dents
    const f = pv / 0.98; px[i] = Math.min(255, r0 * f); px[i + 1] = Math.min(255, g0 * f); px[i + 2] = Math.min(255, b0 * f);
  }
  c.putImageData(im, x0, y0);
}
