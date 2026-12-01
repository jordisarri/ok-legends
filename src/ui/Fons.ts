// Fons i textures senzilles generades en píxels (rectangles, sense suavitzat). Llegeix la
// superfície i el pavelló de data/pistes.ts, de manera que canviar de pista és canviar de dades.
import * as Phaser from 'phaser';
import { PAVELLONS, PISTA_ACTUAL, SUPERFICIES } from '../data/pistes';

function crea(scene: Phaser.Scene, clau: string, w: number, h: number, dibuixa: (c: CanvasRenderingContext2D) => void): void {
  if (scene.textures.exists(clau)) scene.textures.remove(clau);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d')!; c.imageSmoothingEnabled = false; dibuixa(c);
  scene.textures.addCanvas(clau, cv);
}
const rc = (c: CanvasRenderingContext2D, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const h1 = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** (Re)genera els fons de la pista i el pavelló en ús. */
export function generaFons(scene: Phaser.Scene): void {
  const sup = SUPERFICIES[PISTA_ACTUAL.superficie], pav = PAVELLONS[PISTA_ACTUAL.pavello];
  // paret del pavelló amb rètols (sense grades: no tenen importància)
  crea(scene, 'fons_paret', 360, 130, c => {
    rc(c, pav.paret, 0, 0, 360, 130); rc(c, '#10162e', 0, 0, 360, 14);
    for (let i = 0; i < 6; i++) { const x = i * 60; rc(c, pav.retols[i % pav.retols.length], x + 3, 40, 54, 44); rc(c, '#ffffff', x + 9, 50, 28, 4); rc(c, '#ffffff', x + 9, 60, 40, 3); rc(c, '#ffffff', x + 9, 68, 20, 3); }
    rc(c, '#0c1226', 0, 112, 360, 18);
  });
  crea(scene, 'fons_tanca', 360, 56, c => {
    rc(c, sup.tanca.fusta, 0, 0, 360, 56); rc(c, sup.tanca.vora, 0, 0, 360, 6); rc(c, sup.tanca.placa, 0, 46, 360, 10);
    for (let x = 0; x < 360; x += 72) { rc(c, '#3a2210', x, 6, 2, 40); rc(c, 'rgba(255,255,255,.16)', x + 8, 16, 34, 4); }
  });
  crea(scene, 'fons_terra', 360, 190, c => {
    rc(c, sup.terra.a, 0, 0, 360, 190);
    for (let y = 0; y < 190; y += 16) { rc(c, (y / 16) % 2 ? sup.terra.b : sup.terra.a, 0, y, 360, 16); rc(c, sup.terra.junta, 0, y, 360, 1); }
    for (let y = 0; y < 190; y += 16) for (let x = ((y / 16) % 2) * 20; x < 360; x += 40) rc(c, sup.terra.junta, x, y, 1, 16);
  });
  // línies verticals blaves de velocitat (com el xut de Captain Tsubasa a NES)
  crea(scene, 'fons_linies', 360, 352, c => {
    rc(c, '#10206a', 0, 0, 360, 352);
    for (let i = 0; i < 90; i++) { const x = Math.floor(h1(i) * 360), w = 1 + Math.floor(h1(i + 90) * 5); rc(c, ['#2f6bff', '#7fd1ff', '#ffffff', '#1a3fd0'][i % 4], x, 0, w, 352); }
  });
  // raigs radials (impacte / primer pla)
  crea(scene, 'fons_radial', 560, 560, c => {
    rc(c, '#ffe14a', 0, 0, 560, 560); c.fillStyle = '#ff9a3d';
    for (let i = 0; i < 28; i++) { const a0 = i / 28 * Math.PI * 2, a1 = a0 + Math.PI / 28; c.beginPath(); c.moveTo(280, 280); c.lineTo(280 + Math.cos(a0) * 600, 280 + Math.sin(a0) * 600); c.lineTo(280 + Math.cos(a1) * 600, 280 + Math.sin(a1) * 600); c.closePath(); c.fill(); }
  });
  // bola de 16 x 16
  crea(scene, 'bola', 16, 16, c => {
    rc(c, '#14121f', 4, 0, 8, 16); rc(c, '#14121f', 0, 4, 16, 8); rc(c, '#14121f', 2, 2, 12, 12);
    rc(c, '#2d2d42', 4, 4, 8, 8); rc(c, '#6a6a88', 5, 10, 5, 1); rc(c, '#6a6a88', 10, 6, 1, 4); rc(c, '#ffffff', 4, 4, 3, 2);
  });
  crea(scene, 'pixel', 2, 2, c => rc(c, '#ffffff', 0, 0, 2, 2));
}
