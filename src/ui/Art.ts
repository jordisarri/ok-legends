// Art del joc: pixel art 16 bits estil Captain Tsubasa generat amb AutoSprite (assets/art/).
// Aquest mòdul carrega les fulles d'animació (graelles de 256 x 256) i les imatges fixes, i en treu el
// fons blanc de les que no tenen transparència (retrats i poses). Veure assets/provenance.yaml.
import * as Phaser from 'phaser';

const URLS = import.meta.glob('../../assets/art/**/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** Imatges fixes (no són animacions): s'hi aplica el buidat de fons blanc. */
const FIXES = ['base', 'portrait', 'esquena'];
/** Fotogrames per fulla; per defecte 12. */
const NOMBRE: Record<string, number> = { parla: 8 };
/** Fotogrames per segon de cada animació quan es reprodueix en bucle. */
const FPS: Record<string, number> = { idle: 6, patina: 12, parla: 8, celebra: 10, estirada: 14, guardes: 10, atrapa: 10, xut: 14, ganxo: 14, cau: 10 };

/** Origen dels peus dins de la cel·la de 256 x 256 (el jugador mira a la dreta). */
export const ORIGEN = { x: 0.42, y: 0.94 };
export const CEL = 256;

interface Fitxer { pers: string; nom: string; url: string }
const FITXERS: Fitxer[] = Object.entries(URLS).map(([p, url]) => {
  const m = p.match(/art\/([^/]+)\/([^/]+)\.png$/)!;
  return { pers: m[1], nom: m[2], url };
});

export const clauAnim = (pers: string, nom: string): string => `${pers}_${nom}`;
export const nFrames = (nom: string): number => NOMBRE[nom] ?? 12;
export const fpsAnim = (nom: string): number => FPS[nom] ?? 10;
export const hiHa = (pers: string, nom: string): boolean => FITXERS.some(f => f.pers === pers && f.nom === nom);

/** Carrega totes les fulles i imatges d'art. */
export function precarrega(scene: Phaser.Scene): void {
  for (const f of FITXERS) {
    if (FIXES.includes(f.nom)) scene.load.image(clauAnim(f.pers, f.nom), f.url);
    else scene.load.spritesheet(clauAnim(f.pers, f.nom), f.url, { frameWidth: CEL, frameHeight: CEL, endFrame: nFrames(f.nom) - 1 });
  }
}

/** Treu el blanc que toca la vora d'una imatge (inundació des dels costats): conserva el blanc de dins. */
function treuFonsBlanc(scene: Phaser.Scene, clau: string): void {
  const src = scene.textures.get(clau).getSourceImage() as HTMLImageElement;
  const w = src.width, h = src.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d', { willReadFrequently: true })!; c.drawImage(src, 0, 0);
  const d = c.getImageData(0, 0, w, h), px = d.data, vist = new Uint8Array(w * h), pila: number[] = [];
  const blanc = (i: number) => px[i * 4] > 236 && px[i * 4 + 1] > 236 && px[i * 4 + 2] > 236;
  const empeny = (x: number, y: number) => { const i = y * w + x; if (!vist[i] && blanc(i)) { vist[i] = 1; pila.push(i); } };
  for (let x = 0; x < w; x++) { empeny(x, 0); empeny(x, h - 1); }
  for (let y = 0; y < h; y++) { empeny(0, y); empeny(w - 1, y); }
  while (pila.length) {
    const i = pila.pop()!, x = i % w, y = (i / w) | 0; px[i * 4 + 3] = 0;
    if (x > 0) empeny(x - 1, y); if (x < w - 1) empeny(x + 1, y); if (y > 0) empeny(x, y - 1); if (y < h - 1) empeny(x, y + 1);
  }
  c.putImageData(d, 0, 0);
  scene.textures.remove(clau); scene.textures.addCanvas(clau, cv);
  // versió de 128 x 128: una mostra cada 8 píxels (el pixel art generat va en una graella de 8 px),
  // perquè es pugui ampliar amb factors enters sense que el píxel quedi irregular
  const gv = document.createElement('canvas'); gv.width = 128; gv.height = 128;
  const gc = gv.getContext('2d')!, go = gc.createImageData(128, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const a = ((j * 8 + 4) * w + (i * 8 + 4)) * 4, b = (j * 128 + i) * 4; go.data[b] = px[a]; go.data[b + 1] = px[a + 1]; go.data[b + 2] = px[a + 2]; go.data[b + 3] = px[a + 3]; }
  gc.putImageData(go, 0, 0); scene.textures.addCanvas(clau + '_g', gv);
}
/** Prepara les textures un cop carregades. */
export function postProcessa(scene: Phaser.Scene): void {
  for (const f of FITXERS) if (FIXES.includes(f.nom)) treuFonsBlanc(scene, clauAnim(f.pers, f.nom));
}
