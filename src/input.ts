// Entrada: tecles per posició (event.code), tocs i arrossegament. Són els esdeveniments de la pàgina
// (no el connector de teclat de Phaser) perquè window.game.press() i una tecla real arribin igual.
import * as Phaser from 'phaser';
import { iniciaAudio } from './ui/Sfx';
import { Z } from './ui/Estil';

export const down = new Set<string>();
export const hit = new Set<string>();
export const taps: { x: number; y: number }[] = [];
export const ptr = { down: false, x: 0, y: 0 };
/** Clics nets: toc breu (< 350 ms) que gairebé no s'ha mogut (< 12 px lògics). Es registren en deixar anar el dit, i no inclouen els arrossegaments. */
export const clics: { x: number; y: number }[] = [];
const inici = { x: 0, y: 0, t: 0 };
/** Dit posat: on ha tocat (x0, y0) i on és ara (x, y). El joc el fa servir com a joystick virtual. */
export const joy = { actiu: false, x0: 0, y0: 0, x: 0, y: 0 };
/** Cert durant un pas després de prémer la tecla. */
export const pressed = (code: string): boolean => hit.has(code);

let enganxat = false;
/** Enganxa els esdeveniments de teclat de la pàgina (una sola vegada). */
export function enganxaTeclat(): void {
  if (enganxat) return; enganxat = true;
  addEventListener('keydown', e => {
    iniciaAudio();
    if ((e.target as HTMLElement)?.id === 'nomEquip' && e.code !== 'Enter') return; // escrivint el nom de l'equip
    if (!e.repeat) { down.add(e.code); hit.add(e.code); }
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  });
  addEventListener('keyup', e => down.delete(e.code));
  addEventListener('pointerup', () => iniciaAudio()); // el pointerdown d'un toc no compta com a gest d'àudio
  addEventListener('blur', () => { down.clear(); ptr.down = false; joy.actiu = false; });
}
/** Enganxa el punter (ratolí o tàctil) d'una escena de Phaser. */
export function enganxaPunter(scene: Phaser.Scene): void {
  scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => { iniciaAudio(); inici.x = p.x / Z; inici.y = p.y / Z; inici.t = performance.now(); joy.actiu = true; joy.x0 = joy.x = p.x / Z; joy.y0 = joy.y = p.y / Z; ptr.down = true; ptr.x = p.x / Z; ptr.y = p.y / Z; taps.push({ x: p.x / Z, y: p.y / Z }); });
  scene.input.on('pointermove', (p: Phaser.Input.Pointer) => { ptr.x = p.x / Z; ptr.y = p.y / Z; joy.x = ptr.x; joy.y = ptr.y; });
  scene.input.on('pointerup', (p: Phaser.Input.Pointer) => {
    ptr.down = false; joy.actiu = false;
    const x = p.x / Z, y = p.y / Z;
    if (Math.hypot(x - inici.x, y - inici.y) < 12 && performance.now() - inici.t < 350) clics.push({ x: inici.x, y: inici.y });
  });
}
