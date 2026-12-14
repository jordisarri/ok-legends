// Estil visual comú, «la tanca del pavelló» (ui/Fusta.ts): Zen Kurenaido (escrita a pinzell fi) per als textos i
// Dela Gothic One (rètols de sèrie japonesa dels 80) per als títols; panells de taulons de fusta, botons com a rètols pintats
// a mà i barres com a solcs amb pintura. La mida lògica és 360 x 640 (vertical 9:16) però es renderitza al doble (Z = 2)
// perquè els vectors i els textos siguin nítids en qualsevol pantalla.
import * as Phaser from 'phaser';
import { TSUBASA } from '../look';
import { FUSTA, PINTURA, TINTA, panellFusta, taulo, retol, solc, voraTriada, pinturaDe } from './Fusta';

export const W = 360, H = 640, TOP_H = 352;
/**
 * Marge de seguretat: cap text ni opció tocable s'acosta a les vores de la pantalla més que això
 * (es tallen amb les cantonades arrodonides i les barres del mòbil, o es toquen sense voler amb el dit).
 * Lateral: MARGE per banda. Inferior: H - MARGE_BAIX.
 */
export const MARGE = 22, MARGE_BAIX = 22;
/** La part de dalt (0..TOP_H) és només per a l'acció. Sota hi ha una franja petita de marcador (BARRA_Y..BAIX_Y) i després els textos, el menú i el mapa. */
export const BARRA_Y = 352, BAIX_Y = 388;
/** Zona segura de la meitat inferior (menú, narrador, mapa i botons): x de MARGE a W - MARGE, y fins a H - MARGE_BAIX. */
export const SEGUR = { x: MARGE, w: W - 2 * MARGE, y1: H - MARGE_BAIX };
/**
 * Factor de supermostreig: el joc es renderitza a Z vegades la mida lògica (360 x 640). Es tria segons els píxels reals que
 * ocupa a la pantalla: 2 a l'ordinador i 3 als mòbils (densitat 2-3), perquè el navegador no hagi d'estirar el llenç i el text
 * no surti borrós. Sense navegador (proves), 2.
 */
export const Z = escalaRender();
function escalaRender(): number {
  if (typeof window === 'undefined') return 2;
  const pantalla = (window.devicePixelRatio || 1) * Math.min(window.innerWidth / 360, window.innerHeight / 640);
  return Math.max(2, Math.min(3, Math.ceil(pantalla - 0.05)));
}
export const FONT_UI = 'Zen Kurenaido', FONT_TITOL = 'Dela Gothic One';
/** Mida mínima (px lògics) del text de Zen Kurenaido: és una lletra de traç fi i per sota d'això no es llegeix al mòbil. */
export const TEXT_MIN = 12;
/** Interlineat extra (px) dels textos de diàleg i narrador: la Zen Kurenaido ja porta molt d'aire entre línies; així 3 línies caben al quadre de baix (84 px). */
export const INTERLINIA = -3;
export const COL = { blanc: '#fbf6ea', groc: '#ffd23f', roig: '#ff7a5c', blau: '#a9d4ff', verd: '#a6e07a', gris: '#d6c6a6', negre: '#2a1d12', or: '#ffcf33' };   // tons càlids, llegibles sobre fusta fosca
export const COLOR_CAT: Record<string, number> = { DRIBBLE: 0x35c4ff, PASS: 0x5ee08a, SHOOT: 0xff6b3d, DEFENSE: 0xffd23f, GOALKEEPER: 0xff9ff3, '': 0x9aa3c7 };

/** Col·loca una càmera: rectangle a la pantalla (en coordenades lògiques) i zona del món que mostra. */
export function posaCamera(cam: Phaser.Cameras.Scene2D.Camera, vx: number, vy: number, vw: number, vh: number, wx: number, wy: number): void {
  cam.setViewport(vx * Z, vy * Z, vw * Z, vh * Z); cam.setZoom(Z); cam.setScroll(wx + vw / 2 - (vw * Z) / 2, wy + vh / 2 - (vh * Z) / 2);   // Phaser centra el zoom al mig del viewport (en píxels del llenç)
}

/**
 * Estil de text. `mida` segueix l'escala històrica (8 = text petit, 16 = títol): 8 → 13 px de
 * Zen Kurenaido; 16 o més → Dela Gothic One (més ampla: escala 1,3). Tots amb contorn de fusta fosca i una ombra curta, com la pintura.
 */
export function estilText(mida = 8, color: string = COL.blanc, extra: any = {}): Phaser.Types.GameObjects.Text.TextStyle {
  const titol = mida >= 16, px = titol ? Math.round(mida * 1.3) : Math.max(TEXT_MIN, Math.round(mida * 1.6));
  return { fontFamily: titol ? FONT_TITOL : FONT_UI, fontStyle: 'normal', fontSize: `${px}px`, color, stroke: TINTA.vora, strokeThickness: titol ? 4 : 3, resolution: Z, shadow: { offsetX: 1, offsetY: 1.5, color: '#1a110a', blur: 0, fill: true, stroke: true }, ...extra } as any;
}

export const clampN = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const seg = (t: number, a: number, b: number): number => clampN((t - a) / (b - a), 0, 1);
export const suau = (t: number): number => t * t * (3 - 2 * t);
export const surt = (t: number): number => 1 - Math.pow(1 - t, 3);
/** Entrada amb rebot (overshoot) per als cartells. */
export const rebot = (t: number): number => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const hashN = (n: number): number => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ------------------------------------------------------------------ sistema visual (manga esportiu)
// Un sol joc de peces per a tota la UI: panells amb cantonades tallades, vora d'accent + filet blanc, ombra dura,
// franges inclinades, barres amb degradat i icones vectorials per categoria. Cap peça té lògica de joc.
/** Paleta numèrica (la versió en text és COL). */
export const PAL = {
  fons: 0x04060f, fons2: 0x101a42, tinta: '#05070f',
  blanc: 0xffffff, groc: 0xffe14a, taronja: 0xff8a1f, roig: 0xff4d5e, verd: 0x4ee07a, blau: 0x35c4ff, gris: 0x8890c0, grisFosc: 0x232a55, apagat: 0x6f77a0,
};
/** Barreja de dos colors (t de 0 a 1). */
export function barreja(a: number, b: number, t: number): number {
  const k = clampN(t, 0, 1), r = ((a >> 16) & 255) * (1 - k) + ((b >> 16) & 255) * k, gg = ((a >> 8) & 255) * (1 - k) + ((b >> 8) & 255) * k, bb = (a & 255) * (1 - k) + (b & 255) * k;
  return (Math.round(r) << 16) | (Math.round(gg) << 8) | Math.round(bb);
}
export const cssDe = (n: number): string => '#' + n.toString(16).padStart(6, '0');
/** Estil de text de la UI: Zen Kurenaido a `px` píxels exactes, contorn de fusta fosca proporcional i ombra curta. */
export function estilUI(px: number, color: string = COL.blanc, extra: any = {}): Phaser.Types.GameObjects.Text.TextStyle {
  px = Math.max(TEXT_MIN, px);
  return { fontFamily: FONT_UI, fontStyle: 'normal', fontSize: `${px}px`, color, stroke: TINTA.vora, strokeThickness: Math.max(2, Math.round(px / 6)), resolution: Z, shadow: { offsetX: 0.8, offsetY: 1.2, color: '#1a110a', blur: 0, fill: true, stroke: true }, ...extra } as any;
}
/** Cantonades tallades en diagonal: [dalt-esquerra, dalt-dreta, baix-dreta, baix-esquerra]. */
export type Cantonades = [number, number, number, number];
type Pt = { x: number; y: number };
/** Omple un polígon tancat (punts {x, y}). */
export const fp = (g: Phaser.GameObjects.Graphics, pts: Pt[], tanca = true): void => { g.fillPoints(pts as any, tanca); };
/** Traça el contorn d'un polígon (tancat per defecte). */
export const sp = (g: Phaser.GameObjects.Graphics, pts: Pt[], tanca = true): void => { g.strokePoints(pts as any, tanca); };
/** Contorn d'un rectangle amb les cantonades tallades. */
export function contorn(x: number, y: number, w: number, h: number, c: Cantonades): Pt[] {
  const [tl, tr, br, bl] = c;
  return [{ x: x + tl, y }, { x: x + w - tr, y }, { x: x + w, y: y + tr }, { x: x + w, y: y + h - br }, { x: x + w - br, y: y + h }, { x: x + bl, y: y + h }, { x, y: y + h - bl }, { x, y: y + tl }];
}
const menys = (c: Cantonades, d: number): Cantonades => c.map(v => Math.max(0, v - d)) as Cantonades;
/** Omple un rectangle de cantonades tallades amb un degradat vertical (franges de 3 px; les cantonades, polígons plans). */
export function ompleTallat(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, c: Cantonades, dalt: number, baix: number, alfa = 1): void {
  const [tl, tr, br, bl] = c, ct = Math.max(tl, tr), cb = Math.max(br, bl), col = (yy: number) => barreja(dalt, baix, (yy - y) / h);
  if (ct > 0) { g.fillStyle(col(y + ct / 2), alfa); fp(g, [{ x, y: y + ct }, { x, y: y + tl }, { x: x + tl, y }, { x: x + w - tr, y }, { x: x + w, y: y + tr }, { x: x + w, y: y + ct }], true); }
  if (cb > 0) { g.fillStyle(col(y + h - cb / 2), alfa); fp(g, [{ x, y: y + h - cb }, { x: x + w, y: y + h - cb }, { x: x + w, y: y + h - br }, { x: x + w - br, y: y + h }, { x: x + bl, y: y + h }, { x, y: y + h - bl }], true); }
  const y0 = y + ct, y1 = y + h - cb, n = Math.max(1, Math.ceil((y1 - y0) / 3)), pas = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { g.fillStyle(col(y0 + (i + 0.5) * pas), alfa); g.fillRect(x, y0 + i * pas, w, pas + 0.5); }
}
export interface OpcPanell { accent?: number; cut?: number; dalt?: number; baix?: number; alfa?: number; ombra?: boolean; filet?: boolean }
/** Panell de la UI: taulons de fusta fosca amb marc (ui/Fusta.ts). Les opcions de l'aspecte antic (accent, tall, degradat) s'ignoren. */
export function panellTallat(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, o: OpcPanell = {}): void {
  if (TSUBASA) { panellFusta(g, x, y, w, h, o.alfa ?? 1); return; }
  const cut = o.cut ?? 8, c: Cantonades = [cut, cut * 0.35, cut, cut * 0.35], acc = o.accent ?? PAL.blanc;
  if (o.ombra !== false) { g.fillStyle(0x000000, 0.5); fp(g, contorn(x + 1.5, y + 3, w, h, c), true); }
  ompleTallat(g, x, y, w, h, c, o.dalt ?? 0x141f4c, o.baix ?? 0x04060f, o.alfa ?? 0.97);
  g.lineStyle(2.5, acc, 1); sp(g, contorn(x + 1.25, y + 1.25, w - 2.5, h - 2.5, menys(c, 0.6)), true);
  if (o.filet !== false) { g.lineStyle(1, 0xffffff, 0.2); sp(g, contorn(x + 4.5, y + 4.5, w - 9, h - 9, menys(c, 3)), true); }
}
/** Franja inclinada (paral·lelogram) de color pla: capçaleres, etiquetes, fila seleccionada. `inc` = desplaçament horitzontal de la inclinació. */
export function franja(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, col: number, alfa = 1, inc = 6): void {
  g.fillStyle(col, alfa); fp(g, [{ x: x + inc, y }, { x: x + w, y }, { x: x + w - inc, y: y + h }, { x, y: y + h }], true);
}
/** Franja inclinada amb degradat horitzontal (de `a` a `b`), en talls de 3 px. */
export function franjaDegradat(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, a: number, b: number, alfa = 1, inc = 6): void {
  const n = Math.max(1, Math.ceil((w - inc) / 3)), pas = (w - inc) / n;
  for (let i = 0; i < n; i++) { const xi = x + i * pas; g.fillStyle(barreja(a, b, (i + 0.5) / n), alfa); fp(g, [{ x: xi + inc, y }, { x: xi + inc + pas + 0.6, y }, { x: xi + pas + 0.6, y: y + h }, { x: xi, y: y + h }], true); }
}
/** Panell esportiu de tota la UI (portada, equips, narrador, menús): cantonades tallades i vora d'accent. */
export function finestra(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, accent = 0xffffff): void {
  if (TSUBASA) { panellTallat(g, x, y, w, h, { accent, cut: Math.min(8, h / 4) }); return; }
  g.fillStyle(0x000000, 0.35); g.fillRoundedRect(x + 1, y + 3, w, h, 8);
  g.fillGradientStyle(0x1b2a63, 0x1b2a63, 0x0a1030, 0x0a1030, 0.96); g.fillRoundedRect(x, y, w, h, 8);
  g.fillStyle(0xffffff, 0.07); g.fillRoundedRect(x + 2, y + 2, w - 4, Math.min(16, h / 3), { tl: 6, tr: 6, bl: 0, br: 0 });
  g.lineStyle(2, accent, 1); g.strokeRoundedRect(x + 0.5, y + 0.5, w - 1, h - 1, 8);
  g.fillStyle(accent, 1); g.fillTriangle(x + 1, y + 1, x + 22, y + 1, x + 1, y + 12);                       // accent de manga a la cantonada
}

export type EstatBoto = 'normal' | 'premut' | 'desactivat' | 'seleccionat';
/**
 * Botó gran tàctil amb cantonades tallades i quatre estats: normal (vora d'accent), premut (s'enfonsa 2 px i s'il·lumina),
 * desactivat (apagat, vora grisa) i seleccionat (degradat d'accent i vora blanca). Retorna el desplaçament vertical aplicat.
 */
export function botoTallat(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, accent: number, estat: EstatBoto = 'normal'): number {
  if (TSUBASA) return botoFusta(g, x, y, w, h, accent, estat);
  const dy = estat === 'premut' ? 2 : 0, cut = Math.min(8, h / 3.5), c: Cantonades = [cut, cut * 0.35, cut, cut * 0.35];
  if (estat !== 'premut') { g.fillStyle(0x000000, 0.5); fp(g, contorn(x + 1, y + 3, w, h, c), true); }
  const dalt = estat === 'seleccionat' ? barreja(accent, 0xffffff, 0.25) : estat === 'premut' ? barreja(0x141f4c, accent, 0.45) : estat === 'desactivat' ? 0x161b36 : 0x1a2658;
  const baix = estat === 'seleccionat' ? barreja(accent, 0x000000, 0.35) : estat === 'premut' ? barreja(0x04060f, accent, 0.25) : estat === 'desactivat' ? 0x0a0d1e : 0x070b20;
  ompleTallat(g, x, y + dy, w, h, c, dalt, baix, 1);
  g.lineStyle(2.5, estat === 'desactivat' ? PAL.grisFosc : estat === 'seleccionat' ? 0xffffff : accent, 1); sp(g, contorn(x + 1.25, y + dy + 1.25, w - 2.5, h - 2.5, menys(c, 0.6)), true);
  if (estat !== 'desactivat') { g.fillStyle(0xffffff, estat === 'premut' ? 0.05 : 0.12); fp(g, [{ x: x + cut + 2, y: y + dy + 3 }, { x: x + w - 6, y: y + dy + 3 }, { x: x + w - 10, y: y + dy + h * 0.42 }, { x: x + 6, y: y + dy + h * 0.42 }], true); }
  return dy;
}

/**
 * Botó de la tanca: un tauló amb un rètol pintat del color de la categoria. Triat: vora groga i pintura més viva; premut: s'enfonsa 2 px;
 * desactivat: la pintura gairebé esborrada. Retorna el desplaçament vertical aplicat.
 */
export function botoFusta(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, accent: number, estat: EstatBoto = 'normal'): number {
  const dy = estat === 'premut' ? 2 : 0, pint = pinturaDe(accent, COLOR_CAT);
  taulo(g, x, y + dy, w, h, FUSTA.clara, { ombra: estat !== 'premut' });
  const viva = estat === 'seleccionat' || estat === 'premut' ? barreja(pint, 0xffffff, 0.1) : pint;
  retol(g, x + 4, y + dy + 4, w - 8, h - 8, viva, estat === 'desactivat' ? 0.3 : 1);
  if (estat === 'seleccionat') voraTriada(g, x, y + dy, w, h);
  return dy;
}
/** Pintura de rètol per a un color d'accent (exportada per a les pantalles que pinten text sobre un rètol). */
export const pinturaRetol = (accent: number): number => pinturaDe(accent, COLOR_CAT);
export { PINTURA, FUSTA, TINTA };

/** Barra d'energia: ranura inclinada fosca, degradat horitzontal (verd, taronja o vermell segons el nivell), brillantor i marques cada 25 %. */
export function barra(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, frac: number): void {
  if (TSUBASA) { solc(g, x, y, w, h, frac); return; }
  const f = clampN(frac, 0, 1), inc = h * 0.45, cl = f > 0.55 ? [0x1f9d52, 0x7dff9a] : f > 0.28 ? [0xd9780f, 0xffd23f] : [0xb0182f, 0xff6a78];
  g.fillStyle(0x000000, 0.55); franja(g, x + 1, y + 2, w, h, 0x000000, 0.55, inc);
  franja(g, x, y, w, h, 0xffffff, 0.9, inc); franja(g, x + 1.2, y + 1.2, w - 2.4, h - 2.4, 0x141a3d, 1, inc);
  const iw = w - 4, fw = iw * f;
  if (fw > 1) {
    franjaDegradat(g, x + 2, y + 2, fw, h - 4, cl[0], cl[1], 1, inc * 0.8);
    const gl = Math.max(1.5, (h - 4) * 0.3);   // brillantor superior
    g.fillStyle(0xffffff, 0.3); fp(g, [{ x: x + 2 + inc * 0.8 + 1, y: y + 2.2 }, { x: x + 2 + Math.max(fw - 1, inc), y: y + 2.2 }, { x: x + 2 + Math.max(fw - 1, inc) - 1, y: y + 2.2 + gl }, { x: x + 2 + inc * 0.8, y: y + 2.2 + gl }], true);
  }
  g.lineStyle(1, 0x000000, 0.4); for (const m of [0.25, 0.5, 0.75]) g.lineBetween(x + inc * 0.5 + iw * m, y + 2, x + inc * 0.5 + iw * m - inc * 0.6, y + h - 2);
}
/** Barra d'energia amb el cost d'una acció: el tros que es gastarà (cap a la dreta del que quedarà) batega en blanc, o tota la barra en vermell si no n'hi ha prou. */
export function barraCost(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, actual: number, max: number, cost: number, temps: number): void {
  const f = clampN(actual / Math.max(1, max), 0, 1);
  barra(g, x, y, w, h, f);
  if (cost <= 0) return;
  if (TSUBASA) { // el tros que es gastarà batega en crema; si no n'hi ha prou, tota la pintura batega en vermell
    const iw = w - 3, fd = clampN((actual - cost) / Math.max(1, max), 0, 1), x0 = x + 1.5 + iw * fd, x1 = x + 1.5 + iw * f, pols = 0.35 + 0.3 * Math.sin(temps * 9);
    if (actual >= cost) { if (x1 - x0 > 1) { g.fillStyle(FUSTA.crema, pols); g.fillRect(x0, y + 1.5, x1 - x0, h - 3); } }
    else { g.fillStyle(0xc8312c, pols); g.fillRect(x + 1.5, y + 1.5, iw, h - 3); }
    return;
  }
  const inc = h * 0.45, iw = w - 4, fd = clampN((actual - cost) / Math.max(1, max), 0, 1), x0 = x + 2 + iw * fd, x1 = x + 2 + iw * f, pols = 0.4 + 0.35 * Math.sin(temps * 9);
  if (actual >= cost) { if (x1 - x0 > 1) { g.fillStyle(0xffffff, pols); fp(g, [{ x: x0 + inc * 0.8, y: y + 2 }, { x: x1 + inc * 0.8, y: y + 2 }, { x: x1, y: y + h - 2 }, { x: x0, y: y + h - 2 }], true); } }
  else { g.fillStyle(PAL.roig, pols); fp(g, [{ x: x + 2 + inc * 0.8, y: y + 2 }, { x: x + 2 + iw + inc * 0.8, y: y + 2 }, { x: x + 2 + iw, y: y + h - 2 }, { x: x + 2, y: y + h - 2 }], true); }
}

/** Icona vectorial de la categoria d'una jugada (cx, cy = centre; r = mig costat): regat, passada, xut, defensa, porter o neutra. */
export function iconaCat(g: Phaser.GameObjects.Graphics, cat: string, cx: number, cy: number, r: number, col: number): void {
  g.fillStyle(col, 1); g.lineStyle(Math.max(1.6, r * 0.2), col, 1);
  const s = r / 8;
  if (cat === 'DRIBBLE') { // fletxa en S: esquiva
    g.beginPath(); g.moveTo(cx - 6 * s, cy + 5 * s); g.lineTo(cx - 1 * s, cy + 5 * s); g.lineTo(cx + 1 * s, cy - 4 * s); g.lineTo(cx + 3 * s, cy - 4 * s); g.strokePath();
    g.fillTriangle(cx + 2 * s, cy - 8 * s, cx + 8 * s, cy - 4 * s, cx + 2 * s, cy); g.fillCircle(cx - 6 * s, cy + 5 * s, 1.6 * s);
  } else if (cat === 'PASS') { // fletxa amb estela
    g.lineBetween(cx - 8 * s, cy - 3 * s, cx - 2 * s, cy - 3 * s); g.lineBetween(cx - 8 * s, cy + 3 * s, cx - 2 * s, cy + 3 * s);
    g.fillTriangle(cx - 1 * s, cy - 6 * s, cx + 8 * s, cy, cx - 1 * s, cy + 6 * s);
  } else if (cat === 'SHOOT') { // pilota amb línies de velocitat
    g.fillCircle(cx + 3 * s, cy, 5 * s); g.lineBetween(cx - 8 * s, cy - 4 * s, cx - 3 * s, cy - 4 * s); g.lineBetween(cx - 8 * s, cy, cx - 4 * s, cy); g.lineBetween(cx - 8 * s, cy + 4 * s, cx - 3 * s, cy + 4 * s);
  } else if (cat === 'DEFENSE') { // escut
    fp(g, [{ x: cx - 6 * s, y: cy - 7 * s }, { x: cx + 6 * s, y: cy - 7 * s }, { x: cx + 6 * s, y: cy + 1 * s }, { x: cx, y: cy + 8 * s }, { x: cx - 6 * s, y: cy + 1 * s }], true);
  } else if (cat === 'GOALKEEPER') { // guant: palmell i quatre dits
    g.fillRoundedRect(cx - 6 * s, cy - 1 * s, 12 * s, 8 * s, 2 * s);
    for (let i = 0; i < 4; i++) g.fillRoundedRect(cx - 6 * s + i * 3.2 * s, cy - 8 * s + (i === 0 || i === 3 ? 2 * s : 0), 2.6 * s, 8 * s, 1.2 * s);
  } else { // neutra: «enrere / continua»
    g.fillTriangle(cx + 3 * s, cy - 6 * s, cx + 3 * s, cy + 6 * s, cx - 5 * s, cy); g.fillRect(cx + 3 * s, cy - 6 * s, 2.4 * s, 12 * s);
  }
}
