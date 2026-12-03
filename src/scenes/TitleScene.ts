// Títol: dos jugadors cara a cara i dues opcions: començar el partit o editar els equips (escena 'equips').
// El nom, les equipacions i els jugadors es trien a EquipsScene i JugadorsScene. Tot el text ve de src/i18n/ca.ts.
import * as Phaser from 'phaser';
import { W, H, COL, estilText, finestra, posaCamera } from '../ui/Estil';
import { T } from '../i18n/ca';
import { OPCIONS, nouPartit } from '../core/MatchEngine';
import { carrega, assigna } from '../core/ConfigEquip';
import { spriteJugador, TEX } from '../ui/VectorArt';
import { ajustaSprite } from '../ui/Sprites';
import { FK } from '../ui/Fons';
import { state } from '../core/rt';
import { so } from '../ui/Sfx';
import { enganxaPunter, taps, pressed, hit } from '../input';
import { escena } from '../escena';
import { dins, amagaInput, textEn, type Rect } from '../ui/Menus';

const BTN_INICI: Rect = { x: 50, y: 440, w: 260, h: 40 }, BTN_EQUIPS: Rect = { x: 50, y: 496, w: 260, h: 34 };

export class TitleScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics;
  private t = 0;
  private jug: Phaser.GameObjects.Sprite[] = [];
  constructor() { super('title'); }

  create(): void {
    escena.nom = 'title'; this.t = 0; posaCamera(this.cameras.main, 0, 0, W, H, 0, 0);
    assigna(OPCIONS, carrega(typeof localStorage === 'undefined' ? null : localStorage)); nouPartit(); // l'estat existeix des del títol (les comprovacions el llegeixen)
    amagaInput(document.getElementById('nomEquip') as HTMLInputElement);
    this.cameras.main.setBackgroundColor(0x05060f);
    this.add.tileSprite(0, 0, W, 130, 'fons_paret').setOrigin(0).setTileScale(1 / FK, 1 / FK);
    this.add.tileSprite(0, 130, W, 56, 'fons_tanca').setOrigin(0).setTileScale(1 / FK, 1 / FK); this.add.tileSprite(0, 186, W, 144, 'fons_terra').setOrigin(0).setTileScale(1 / FK, 1 / FK);
    const a = state.teams[0].players[2], b = state.teams[1].players[1];
    this.jug = [
      this.add.sprite(110, 322, spriteJugador(this, a, state.teams[0].kit, 'idle')),
      this.add.sprite(255, 322, spriteJugador(this, b, state.teams[1].kit, 'idle')).setFlipX(true),   // 'idle' té el cap en PNG (la 'defensa' el dibuixava en vector)
    ];
    this.jug.forEach(j => j.setDepth(5));                                                    // els jugadors per davant del logo
    ajustaSprite(this, this.jug[0], spriteJugador(this, a, state.teams[0].kit, 'idle'), 3.4, TEX); ajustaSprite(this, this.jug[1], spriteJugador(this, b, state.teams[1].kit, 'idle'), 3.4, TEX);
    this.g = this.add.graphics();
    if (this.textures.exists('png_fons_logo')) { const l = this.add.image(W / 2, 96, 'png_fons_logo'); l.setScale(250 / l.width).setDepth(1); }   // el logo va darrere els jugadors
    else this.add.text(W / 2, 64, T.title, estilText(16, COL.groc, { strokeThickness: 7 })).setOrigin(0.5).setScale(1.5);
    textEn(this, BTN_INICI, T.start, COL.blanc, 9); textEn(this, BTN_EQUIPS, T.menuEditaEquips, COL.blau, 8);
    enganxaPunter(this); taps.length = 0;
  }
  private comenca(): void { nouPartit(); so('xiulet'); hit.clear(); taps.length = 0; this.scene.start('match'); }
  update(_t: number, dtMs: number): void {
    this.t += dtMs / 1000;
    while (taps.length) {
      const p = taps.shift()!;
      if (dins(BTN_INICI, p)) { this.comenca(); return; }
      if (dins(BTN_EQUIPS, p)) { so('clic'); hit.clear(); taps.length = 0; this.scene.start('equips', { equip: 0 }); return; }
    }
    if (pressed('Enter')) { this.comenca(); return; }
    hit.clear();
    const g = this.g; g.clear();
    finestra(g, BTN_INICI.x, BTN_INICI.y, BTN_INICI.w, BTN_INICI.h, Math.floor(this.t * 5) % 2 ? 0xffe14a : 0xff5470);
    finestra(g, BTN_EQUIPS.x, BTN_EQUIPS.y, BTN_EQUIPS.w, BTN_EQUIPS.h, 0x7fd1ff);
  }
}
