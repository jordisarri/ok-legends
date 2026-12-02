// Recolorat de l'equipació dels sprites d'art final (PNG generats amb l'equipació en COLORS CLAU).
// Els sprites es generen amb la samarreta en magenta pur, els pantalons en cian pur, les mitgetes en groc pur i
// (només al porter) la samarreta en verd pur; aquí cada color clau es canvia pel color triat pel jugador conservant
// les ombres (cel shading a 2 tons: el to d'ombra és el mateix color una mica més fosc). Veure docs/ok-legends/PROMPTS_SPRITES.md §2.
// És una funció pura sobre els píxels (sense Phaser), així es pot provar sense navegador.

/** Colors triats (`#rrggbb`) per a cada peça. `keeper` és la samarreta del porter. */
export interface ColorsEquip { shirt: string; shorts: string; sock: string; keeper?: string }

/** Peça i finestra de to (graus, 0-360) del seu color clau. */
const CLAUS: { peca: keyof ColorsEquip; to: number; fin: number }[] = [
  { peca: 'shirt', to: 300, fin: 40 },   // magenta #FF00FF (el generador d'imatges el tira cap a 315°: finestra més ampla)
  { peca: 'shorts', to: 180, fin: 22 },  // cian #00FFFF
  { peca: 'sock', to: 60, fin: 22 },     // groc #FFFF00
  { peca: 'keeper', to: 120, fin: 22 },  // verd #00FF00
];
/** Els guants dels PNG són blau marí (to ~205-225°, saturació ~0,6, valor 0,2-0,45): sempre es mostren NEGRES, tot i el color de l'equipació. */
const GUANT_TO_MIN = 200, GUANT_TO_MAX = 235, GUANT_SAT_MIN = 0.35, GUANT_VAL_MIN = 0.12, GUANT_VAL_MAX = 0.65, GUANT_FOSCOR = 0.4;
const SAT_MIN = 0.45;           // els píxels poc saturats (pell, fusta, blanc, negre) no es toquen
const VAL_MIN = 0.25;

const rgb = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** To (0-360), saturació i valor (0-1) d'un color RGB 0-255. */
export function hsv(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d > 0) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, mx === 0 ? 0 : d / mx, mx / 255];
}

/**
 * Recolora in situ un buffer RGBA (p. ex. `ImageData.data`): cada píxel prou saturat i amb el to d'un color clau passa a ser el
 * color triat multiplicat pel seu valor (el to d'ombra és més fosc, l'àrea base queda del color exacte). Els vorets suavitzats
 * (anti-aliasing) es barregen amb el color original segons com de a prop són del color clau.
 *
 * Ús: `recolorEquip(ctx.getImageData(0, 0, w, h).data, { shirt: '#2d6cdf', shorts: '#f4f1ea', sock: '#f2c200' })`.
 */
export function recolorEquip(px: Uint8ClampedArray, colors: ColorsEquip): void {
  const dest = CLAUS.map(c => ({ to: c.to, fin: c.fin, rgb: colors[c.peca] ? rgb(colors[c.peca] as string) : null }));
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const [h, s, v] = hsv(px[i], px[i + 1], px[i + 2]);
    if (h >= GUANT_TO_MIN && h <= GUANT_TO_MAX && s >= GUANT_SAT_MIN && v >= GUANT_VAL_MIN && v <= GUANT_VAL_MAX) { // guants blau marí del PNG → negres, conservant les ombres
      const g = Math.round(v * 255 * GUANT_FOSCOR); px[i] = px[i + 1] = px[i + 2] = g; continue;
    }
    if (s < SAT_MIN || v < VAL_MIN) continue;
    for (const c of dest) {
      if (!c.rgb) continue;
      const dif = Math.min(Math.abs(h - c.to), 360 - Math.abs(h - c.to));
      if (dif > c.fin) continue;
      const w = Math.min(1, (1 - dif / c.fin) / 0.35) * Math.min(1, (s - SAT_MIN) / 0.2 + 0.4); // 1 a la major part de la finestra, baixa només als vorets
      for (let k = 0; k < 3; k++) px[i + k] = Math.round(px[i + k] * (1 - w) + c.rgb[k] * v * w);
      break;
    }
  }
}
