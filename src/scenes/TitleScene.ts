// Títol: portada il·lustrada amb el logo a dalt i dues opcions a baix: començar el partit o editar els equips (escena 'equips').
// El nom, les equipacions i els jugadors es trien a EquipsScene i JugadorsScene. Tot el text ve de src/i18n/ca.ts.
import * as Phaser from 'phaser';
import { W, H, COL, estilText, finestra, posaCamera } from '../ui/Estil';
import { T } from '../i18n/ca';
import { OPCIONS, nouPartit } from '../core/MatchEngine';
import { carrega, assigna } from '../core/ConfigEquip';
import { so } from '../ui/Sfx';
import { Focus } from '../ui/Focus';
import { enganxaPunter, taps, pressed, hit } from '../input';
import { escena } from '../escena';
import { dins, amagaInput, textEn, type Rect } from '../ui/Menus';

const BTN_INICI: Rect = { x: 50, y: 440, w: 260, h: 40 }, BTN_EQUIPS: Rect = { x: 50, y: 496, w: 260, h: 34 };

const ITEMS = [{ r: BTN_INICI }, { r: BTN_EQUIPS }];
export class TitleScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics;
  private t = 0; private foc = new Focus();
  constructor() { super('title'); }

  create(): void {
    escena.nom = 'title'; this.t = 0; posaCamera(this.cameras.main, 0, 0, W, H, 0, 0);
    assigna(OPCIONS, carrega(typeof localStorage === 'undefined' ? null : localStorage)); nouPartit(); // l'estat existeix des del títol (les comprovacions el llegeixen)
    amagaInput(document.getElementById('nomEquip') as HTMLInputElement);
    this.cameras.main.setBackgroundColor(0x05060f);
    // portada il·lustrada (9:16): jugador, porter i rival ja hi són dibuixats; el logo va a dalt i el menú a baix, sobre degradats foscos que els fan llegibles
    if (this.textures.exists('png_fons_portada')) {
      const im = this.add.image(W / 2, H / 2, 'png_fons_portada'); im.setScale(Math.max(W / im.width, H / im.height)).setDepth(0);
      const v = this.add.graphics().setDepth(0.5);
      for (let i = 0; i < 40; i++) { v.fillStyle(0x05060f, 0.55 * (1 - i / 40)); v.fillRect(0, i * 4, W, 4); }          // ombra suau a dalt per al logo
      for (let i = 0; i < 60; i++) { v.fillStyle(0x05060f, 0.78 * (i / 60) ** 1.5); v.fillRect(0, 400 + i * 4, W, 4); }   // i més forta a baix per al menú
    }
    this.g = this.add.graphics();
    if (this.textures.exists('png_fons_logo')) { const l = this.add.image(W / 2, 96, 'png_fons_logo'); l.setScale(250 / l.width).setDepth(1); }   // el logo va darrere els jugadors
    else this.add.text(W / 2, 64, T.title, estilText(16, COL.groc, { strokeThickness: 7 })).setOrigin(0.5).setScale(1.5);
    textEn(this, BTN_INICI, T.start, COL.blanc, 9); textEn(this, BTN_EQUIPS, T.menuEditaEquips, COL.blau, 8);
    enganxaPunter(this); taps.length = 0;
  }
  private comenca(): void { nouPartit(); so('xiulet'); hit.clear(); taps.length = 0; this.scene.start('match'); }
  update(_t: number, dtMs: number): void {
    this.t += dtMs / 1000; this.foc.update(ITEMS);   // teclat: fletxes + Enter
    while (taps.length) {
      const p = taps.shift()!;
      if (dins(BTN_INICI, p)) { this.comenca(); return; }
      if (dins(BTN_EQUIPS, p)) { so('clic'); hit.clear(); taps.length = 0; this.scene.start('equips', { equip: 0 }); return; }
    }
    hit.clear();
    const g = this.g; g.clear();
    finestra(g, BTN_INICI.x, BTN_INICI.y, BTN_INICI.w, BTN_INICI.h, Math.floor(this.t * 5) % 2 ? 0xffe14a : 0xff5470);
    finestra(g, BTN_EQUIPS.x, BTN_EQUIPS.y, BTN_EQUIPS.w, BTN_EQUIPS.h, 0x7fd1ff);
    this.foc.dibuixa(ITEMS, g);
  }
}
