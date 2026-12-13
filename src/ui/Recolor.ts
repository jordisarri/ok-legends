// Recolorat de l'equipació dels sprites d'art final (PNG generats amb l'equipació en COLORS CLAU).
// Els sprites es generen amb la samarreta en magenta pur, els pantalons en cian pur, les mitgetes en groc pur i
// (només al porter) la samarreta en verd pur; aquí cada color clau es canvia pel color triat pel jugador conservant
// les ombres (cel shading a 2 tons: el to d'ombra és el mateix color una mica més fosc). Veure docs/ok-legends/PROMPTS_SPRITES.md §2.
// És una funció pura sobre els píxels (sense Phaser), així es pot provar sense navegador.

/** Colors triats (`#rrggbb`) per a cada peça. `keeper` és la samarreta del porter; `hair` i `skin` (opcionals) canvien el cabell i la pell de tot l'equip. */
export interface ColorsEquip { shirt: string; shorts: string; sock: string; keeper?: string; hair?: string; skin?: string; gloves?: string; /** Fracció de dalt de la silueta on es busca el cabell (per defecte CABELL_ZONA; els retrats en fan servir més). */ zonaCabell?: number }

/** Peça i finestra de to (graus, 0-360) del seu color clau. */
const CLAUS: { peca: keyof ColorsEquip; to: number; fin: number }[] = [
  { peca: 'shirt', to: 300, fin: 40 },   // magenta #FF00FF (el generador d'imatges el tira cap a 315°: finestra més ampla)
  { peca: 'shorts', to: 180, fin: 22 },  // cian #00FFFF
  { peca: 'sock', to: 60, fin: 22 },     // groc #FFFF00
  { peca: 'keeper', to: 120, fin: 22 },  // verd #00FF00
];
/** Els guants dels PNG són blau marí (to ~205-225°, saturació ~0,6, valor 0,2-0,45): sempre es mostren NEGRES, tot i el color de l'equipació. */
const GUANT_TO_MIN = 200, GUANT_TO_MAX = 235, GUANT_SAT_MIN = 0.35, GUANT_VAL_MIN = 0.12, GUANT_VAL_MAX = 0.65, GUANT_FOSCOR = 0.4, GUANT_VAL_BASE = 0.34;   // GUANT_VAL_BASE: valor mitjà del blau marí (= color triat exacte)
/** Cabell: marró molt fosc dels PNG (to 10-40°, saturació 0,2-0,55, valor 0,10-0,42; el contorn, de valor < 0,10, no es toca). Pell: to 22-34° (la fusta de l'estic és de ~38°). */
const CABELL = { toMin: 10, toMax: 40, satMin: 0.2, satMax: 0.55, valMin: 0.1, valMax: 0.42, valBase: 0.2 };
/** Fracció superior de l'alçada de la silueta on es busca el cabell. */
const CABELL_ZONA = 0.25;
const PELL = { toMin: 22, toMax: 34, satMin: 0.38, valMin: 0.5, valBase: 0.98 };
/**
 * El canvi de pell està desactivat: els PNG estan quantitzats (paleta de 256 colors) i la pell, les seves ombres i la fusta de l'estic
 * comparteixen tons; recolorar-la per llindars deixava la pell i l'estic plens de taques (píxels canviats i no canviats barrejats).
 */
const PELL_ACTIVA = false;
const SAT_MIN = 0.45;           // els píxels poc saturats (pell, fusta, blanc, negre) no es toquen
const VAL_MIN = 0.25;

/** Terra de valor: un color d'equipació gairebé negre es puja fins a ~#282828 perquè es continuï llegint l'ombrejat i les cames. */
const TERRA_FOSC = 40;
const rgb = (h: string): [number, number, number] => {
  const c: [number, number, number] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  return Math.max(...c) < 60 ? (c.map(x => Math.round(TERRA_FOSC + x * (255 - TERRA_FOSC) / 255)) as [number, number, number]) : c;
};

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
  const gloves = colors.gloves ? rgb(colors.gloves) : null, cabell = colors.hair ? rgb(colors.hair) : null, pell = colors.skin ? rgb(colors.skin) : null;
  // el cabell té el mateix color que les ombres de genolleres i patins: només es recolora al quart superior de la silueta (el cap)
  let cabellFins = -1;
  if (cabell) {
    const ample = Math.round(Math.sqrt(px.length / 4)); let dalt = -1, baix = -1;
    for (let i = 3; i < px.length; i += 4) if (px[i] > 0) { const fila = Math.floor(i / 4 / ample); if (dalt < 0) dalt = fila; baix = fila; }
    if (dalt >= 0) cabellFins = (dalt + (baix - dalt) * (colors.zonaCabell ?? CABELL_ZONA)) * ample * 4;
  }
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const [h, s, v] = hsv(px[i], px[i + 1], px[i + 2]);
    if (h >= GUANT_TO_MIN && h <= GUANT_TO_MAX && s >= GUANT_SAT_MIN && v >= GUANT_VAL_MIN && v <= GUANT_VAL_MAX) { // guants blau marí del PNG → negres, conservant les ombres
      if (gloves) { const f = Math.min(1.25, Math.max(0.45, v / GUANT_VAL_BASE)); for (let k = 0; k < 3; k++) px[i + k] = Math.min(255, Math.round(gloves[k] * f)); continue; }   // guants del color triat, amb les ombres
      const g = Math.round(v * 255 * GUANT_FOSCOR); px[i] = px[i + 1] = px[i + 2] = g; continue;
    }
    if (v >= 0.4 && s >= 0.72 && (h >= 345 || h <= 10)) { // genolleres vermelles de l'art manga_cap → negres (conservant les ombres)
      const g = Math.round(v * 255 * 0.3); px[i] = px[i + 1] = px[i + 2] = g; continue;
    }
    if (v >= 0.3 && s >= 0.9 && h >= 14 && h <= 28) { // patins taronges de l'art manga_cap → negres (la pell i l'estic són menys saturats)
      const g = Math.round(v * 255 * 0.26); px[i] = px[i + 1] = px[i + 2] = g; continue;
    }
    if (h >= 220 && h <= 260 && s >= 0.8 && v >= 0.3) { // guants de l'art manga: blau pur (to ~240°, saturació ~1) → color triat, conservant les ombres
      const gl = gloves || rgb('#15151c'), f = Math.min(1.1, Math.max(0.35, v / 0.9)); for (let k = 0; k < 3; k++) px[i + k] = Math.min(255, Math.round(gl[k] * f)); continue;
    }
    if (cabell && i < cabellFins && h >= CABELL.toMin && h <= CABELL.toMax && s >= CABELL.satMin && s <= CABELL.satMax && v >= CABELL.valMin && v <= CABELL.valMax) { // cabell de l'equip, amb les seves ombres
      const f = Math.min(1.1, Math.max(0.4, v / CABELL.valBase)); for (let k = 0; k < 3; k++) px[i + k] = Math.min(255, Math.round(cabell[k] * f)); continue;
    }
    if (pell && PELL_ACTIVA && h >= PELL.toMin && h <= PELL.toMax && s >= PELL.satMin && v >= PELL.valMin) { // pell de l'equip, amb les seves ombres
      const f = v / PELL.valBase; for (let k = 0; k < 3; k++) px[i + k] = Math.min(255, Math.round(pell[k] * f)); continue;
    }
    const ombraMitja = (v < VAL_MIN && v >= 0.05 && s >= 0.5 && h >= 50 && h <= 85) || (v >= VAL_MIN && s >= 0.45 && h >= 37 && h < 50 && (v < 0.5 || (s >= 0.85 && h >= 39)));   // + el to d'ombra del groc (~40-45°, ombra mitjana o groc fosc saturat) que queda fora de la finestra   // ombra fosca de les mitgetes (groc oliva): si no es recolora queda groguenca amb mitgetes negres
    if (s < SAT_MIN || (v < VAL_MIN && !ombraMitja)) continue;
    for (const c of dest) {
      if (!c.rgb || (ombraMitja && c.to !== 60)) continue;
      const dif = ombraMitja ? 0 : Math.min(Math.abs(h - c.to), 360 - Math.abs(h - c.to));
      if (dif > c.fin) continue;
      const w = Math.min(1, (1 - dif / c.fin) / 0.35) * Math.min(1, (s - SAT_MIN) / 0.2 + 0.4); // 1 a la major part de la finestra, baixa només als vorets
      for (let k = 0; k < 3; k++) px[i + k] = Math.round(px[i + k] * (1 - w) + c.rgb[k] * v * w);
      break;
    }
  }
}
