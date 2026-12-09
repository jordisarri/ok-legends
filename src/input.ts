// Entrada: tecles per posició (event.code), tocs i arrossegament. Són els esdeveniments de la pàgina
// (no el connector de teclat de Phaser) perquè window.game.press() i una tecla real arribin igual.
import * as Phaser from 'phaser';
import { iniciaAudio } from './ui/Sfx';
import { Z } from './ui/Estil';

export const down = new Set<string>();
export const hit = new Set<string>();
export const taps: { x: number; y: number }[] = [];
export const ptr = { down: false, x: 0, y: 0 };
/** Clics nets: toc breu (< 450 ms) que gairebé no s'ha mogut (< 16 px lògics), o el toc d'un segon dit mentre un altre patina. Es registren en deixar anar el dit (el segon dit, en tocar), i no inclouen els arrossegaments. */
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
    if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault();
  });
  addEventListener('keyup', e => down.delete(e.code));
  addEventListener('pointerup', () => iniciaAudio()); // el pointerdown d'un toc no compta com a gest d'àudio
  addEventListener('blur', () => { down.clear(); ptr.down = false; joy.actiu = false; ditJoy = -1; });
}
/** Dit que mana el joystick (id del punter de Phaser): un segon dit mentre patines és un clic d'acció, no mou el joystick. */
let ditJoy = -1;
/** Un toc ja ha estat gastat per un menú o una cinemàtica: l'alçada d'aquell mateix toc no ha de comptar com a clic d'acció (reobriria el menú en tancar-lo). */
let sup = false;
export function suprimeClic(): void { clics.length = 0; sup = true; }
/** Enganxa el punter (ratolí o tàctil) d'una escena de Phaser. */
export function enganxaPunter(scene: Phaser.Scene): void {
  scene.input.addPointer(2);   // fins a tres punters: un dit patina i un altre toca per actuar
  scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
    iniciaAudio(); const x = p.x / Z, y = p.y / Z; sup = false;
    taps.push({ x, y });
    if (joy.actiu && ditJoy !== p.id) { clics.push({ x, y }); return; }   // ja hi ha un dit patinant: aquest toc és l'acció, a qualsevol lloc de la pantalla
    ditJoy = p.id; inici.x = x; inici.y = y; inici.t = performance.now(); joy.actiu = true; joy.x0 = joy.x = x; joy.y0 = joy.y = y; ptr.down = true; ptr.x = x; ptr.y = y;
  });
  scene.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (p.id !== ditJoy) return; ptr.x = p.x / Z; ptr.y = p.y / Z; joy.x = ptr.x; joy.y = ptr.y; });
  scene.input.on('pointerup', (p: Phaser.Input.Pointer) => {
    if (p.id !== ditJoy) return;   // el segon dit en alçar-se no atura el joystick
    ditJoy = -1; ptr.down = false; joy.actiu = false;
    if (sup) { sup = false; return; }
    const x = p.x / Z, y = p.y / Z;
    if (Math.hypot(x - inici.x, y - inici.y) < 16 && performance.now() - inici.t < 450) clics.push({ x: inici.x, y: inici.y });
  });
}
