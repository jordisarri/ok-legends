// Entrada: tecles per posició (event.code), tocs i arrossegament. Són els esdeveniments de la pàgina
// (no el connector de teclat de Phaser) perquè window.game.press() i una tecla real arribin igual.
import * as Phaser from 'phaser';
import { iniciaAudio } from './ui/Sfx';

export const down = new Set<string>();
export const hit = new Set<string>();
export const taps: { x: number; y: number }[] = [];
export const ptr = { down: false, x: 0, y: 0 };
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
  addEventListener('blur', () => { down.clear(); ptr.down = false; });
}
/** Enganxa el punter (ratolí o tàctil) d'una escena de Phaser. */
export function enganxaPunter(scene: Phaser.Scene): void {
  scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => { iniciaAudio(); ptr.down = true; ptr.x = p.x; ptr.y = p.y; taps.push({ x: p.x, y: p.y }); });
  scene.input.on('pointermove', (p: Phaser.Input.Pointer) => { ptr.x = p.x; ptr.y = p.y; });
  scene.input.on('pointerup', () => { ptr.down = false; });
}
