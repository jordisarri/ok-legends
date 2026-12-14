// Fons vectorials de la pista: paret del pavelló, tanca de fusta i parquet amb perspectiva suau.
// Es dibuixen amb Canvas 2D a doble resolució i es repeteixen en horitzontal. Llegeix la superfície i el
// pavelló de data/pistes.ts, de manera que canviar de pista és canviar de dades.
import * as Phaser from 'phaser';
import { PAVELLONS, PISTA_ACTUAL, SUPERFICIES } from '../data/pistes';
import { fonsPng } from './Sprites';
import { Z } from './Estil';

/** Resolució de les textures de fons respecte a la mida lògica. */
export const FK = Z;   // els fons es pinten a la mateixa densitat que el joc
/** Fotogrames del públic animat (pavello_0..3) i ordre en què s'alternen. */
export const FRAMES_PUBLIC = 4, CICLE_PUBLIC = [0, 1, 2, 3, 2, 1];

function crea(scene: Phaser.Scene, clau: string, w: number, h: number, dibuixa: (c: CanvasRenderingContext2D) => void): void {
  if (scene.textures.exists(clau)) scene.textures.remove(clau);
  const cv = document.createElement('canvas'); cv.width = w * FK; cv.height = h * FK;
  const c = cv.getContext('2d')!; c.scale(FK, FK); dibuixa(c); scene.textures.addCanvas(clau, cv);
}
const degradat = (c: CanvasRenderingContext2D, y0: number, y1: number, a: string, b: string): CanvasGradient => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };

/** (Re)genera els fons de la pista i el pavelló en ús. */
export function generaFons(scene: Phaser.Scene): void {
  const sup = SUPERFICIES[PISTA_ACTUAL.superficie], pav = PAVELLONS[PISTA_ACTUAL.pavello];
  // paret del fons: degradat suau amb una banda de rètols sobris (sense grades)
  crea(scene, 'fons_paret', 360, 130, c => {
    c.fillStyle = degradat(c, 0, 130, '#26325e', '#161d3c'); c.fillRect(0, 0, 360, 130);
    for (let i = 0; i < 4; i++) { const x = i * 90; c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(x + 6, 40, 78, 44); c.fillStyle = pav.retols[i % pav.retols.length]; c.globalAlpha = 0.5; c.fillRect(x + 6, 40, 78, 4); c.globalAlpha = 1; }
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, 108, 360, 22);
  });
  // tanca: panells de publicitat allargats i tots iguals (3 per períod de 360), fons gris i un rectangle pastel amb una ratlla més fosca
  crea(scene, 'fons_tanca', 360, 56, c => {
    const cols = sup.tanca.panells, pw = 120;
    c.fillStyle = '#9aa0a8'; c.fillRect(0, 0, 360, 56);
    for (let i = 0; i < 3; i++) {
      const x = i * pw, col = cols[i % cols.length];
      c.fillStyle = col; c.fillRect(x + 6, 14, pw - 12, 24);                  // rectangle pastel
      c.fillStyle = 'rgba(40,50,70,.3)'; c.fillRect(x + 14, 24, pw - 28, 4);   // ratlla més fosca
      c.fillStyle = 'rgba(60,66,76,.45)'; c.fillRect(x, 0, 1.5, 56);          // unió entre panells
    }
    c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(0, 0, 360, 3);           // vora superior clara
    c.fillStyle = 'rgba(40,46,56,.35)'; c.fillRect(0, 48, 360, 8);            // sòcol
  });
  // terra de parquet: llistons amb alternança suau i brillantor
  crea(scene, 'fons_terra', 360, 190, c => {
    c.fillStyle = degradat(c, 0, 190, sup.terra.a, sup.terra.b); c.fillRect(0, 0, 360, 190);
    for (let y = 0; y < 190; y += 24) { c.fillStyle = (y / 24) % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; c.fillRect(0, y, 360, 24); c.fillStyle = 'rgba(90,50,20,.22)'; c.fillRect(0, y, 360, 1); }
    for (let y = 0; y < 190; y += 24) for (let x = ((y / 24) % 2) * 45; x < 360; x += 90) { c.fillStyle = 'rgba(90,50,20,.18)'; c.fillRect(x, y, 1, 24); }
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, 0, 360, 3);
  });
  // línies de velocitat: NOMÉS per als xuts especials
  crea(scene, 'fons_linies', 360, 352, c => {
    c.fillStyle = degradat(c, 0, 352, '#0f1f6a', '#1a3fd0'); c.fillRect(0, 0, 360, 352);
    for (let i = 0; i < 46; i++) { const x = ((Math.sin(i * 12.9) * 43758.5) % 1 + 1) % 1 * 360; c.fillStyle = i % 3 ? 'rgba(255,255,255,.55)' : 'rgba(127,209,255,.7)'; c.fillRect(x, 0, 1 + (i % 4), 352); }
  });
  crea(scene, 'fons_color', 8, 8, c => { c.fillStyle = '#0a0f2c'; c.fillRect(0, 0, 8, 8); });
  // art final: la paret, la tanca i el parquet en PNG (si estan carregats), repetits en mirall perquè el desplaçament no mostri costures
  fonDePng(scene, 'fons_paret', 'pavello', 360, 130, [0, 60, 1024, 370]);
  // públic animat: 4 fotogrames del pavelló (la grada canvia, la resta és igual) que PanelSlot alterna cada mig segon
  for (let k = 0; k < FRAMES_PUBLIC; k++) fonDePng(scene, 'fons_paret' + k, 'pavello_' + k, 260, 130, [0, 0, 1600, 800]);
  if (scene.textures.exists('fons_paret0')) fonDePng(scene, 'fons_paret', 'pavello_0', 260, 130, [0, 0, 1600, 800]);
  fonDePng(scene, 'fons_terra', 'parquet', 360, 190, [0, 540, 1024, 484]);
  terraPla(scene);
}

/** Parquet pla (vist des de dalt) en mirall als dos eixos: 2048 x 2048 sense costures. PanelSlot el projecta en perspectiva fila a fila. */
function terraPla(scene: Phaser.Scene): void {
  const img = fonsPng(scene, 'parquet_pla'); if (!img) return;
  if (scene.textures.exists('fons_terra_pla')) scene.textures.remove('fons_terra_pla');
  // el PNG té una vora fosca d'1-2 px a l'esquerra i a la dreta: en repetir-lo en mirall es dobla i es veu una línia negra gruixuda a cada costura.
  // Es retalla un marge de VORA px per cada costat abans d'emmirallar, així les costures queden netes.
  const VORA = 3, n = img.width - 2 * VORA, cv = document.createElement('canvas'); cv.width = cv.height = n * 2;
  const c = cv.getContext('2d') as CanvasRenderingContext2D;
  for (const [fx, fy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { c.save(); c.translate(fx < 0 ? 2 * n : 0, fy < 0 ? 2 * n : 0); c.scale(fx, fy); c.drawImage(img, VORA, VORA, n, n, 0, 0, n, n); c.restore(); }
  scene.textures.addCanvas('fons_terra_pla', cv);
  // versió girada 90°: els llistons queden horitzontals (per al terra de franges horitzontals de l'aspecte «Tsubasa»)
  if (scene.textures.exists('fons_terra_h')) scene.textures.remove('fons_terra_h');
  const h = document.createElement('canvas'); h.width = h.height = cv.width; const hc = h.getContext('2d') as CanvasRenderingContext2D;
  hc.translate(h.width, 0); hc.rotate(Math.PI / 2); hc.drawImage(cv, 0, 0); scene.textures.addCanvas('fons_terra_h', h);
  // nivells reduïts a la meitat (mipmaps) perquè les files llunyanes, molt comprimides, no facin aliàsing
  let ant = cv;
  for (let l = 1; l <= 5; l++) {
    if (scene.textures.exists('fons_terra_pla' + l)) scene.textures.remove('fons_terra_pla' + l);
    const m = document.createElement('canvas'); m.width = m.height = ant.width / 2; const mc = m.getContext('2d') as CanvasRenderingContext2D;
    mc.imageSmoothingQuality = 'high'; mc.drawImage(ant, 0, 0, m.width, m.height); scene.textures.addCanvas('fons_terra_pla' + l, m); ant = m;
  }
}

/** Substitueix la textura `clau` per la zona `tall` del PNG `nom` escalada a w x h i repetida en mirall (2 períodes: normal + girada). */
function fonDePng(scene: Phaser.Scene, clau: string, nom: string, w: number, h: number, tall: [number, number, number, number], filtre?: string): void {
  const img = fonsPng(scene, nom); if (!img) return;
  if (scene.textures.exists(clau)) scene.textures.remove(clau);
  const cv = document.createElement('canvas'); cv.width = w * FK * 2; cv.height = h * FK;
  const c = cv.getContext('2d') as CanvasRenderingContext2D; if (filtre) c.filter = filtre;
  c.drawImage(img, tall[0], tall[1], tall[2], tall[3], 0, 0, w * FK, h * FK);
  c.save(); c.translate(w * FK * 2, 0); c.scale(-1, 1); c.drawImage(img, tall[0], tall[1], tall[2], tall[3], 0, 0, w * FK, h * FK); c.restore();
  scene.textures.addCanvas(clau, cv);
}
