// Títol: dos jugadors cara a cara, nom de l'equip editable (per defecte HC Alpicat), equipació
// titular o suplent i botó per començar. Tot el text ve de src/i18n/ca.ts.
import * as Phaser from 'phaser';
import { W, H, COL, estilText, finestra, rebot, seg, posaCamera } from '../ui/Estil';
import { T } from '../i18n/ca';
import { OPCIONS, nouPartit } from '../core/MatchEngine';
import { KITS } from '../data/equipament';
import { spriteJugador, TEX } from '../ui/VectorArt';
import { FK } from '../ui/Fons';
import { state } from '../core/rt';
import { PanelSlot } from '../ui/PanelSlot';
import { so } from '../ui/Sfx';
import { enganxaPunter, taps, pressed, hit } from '../input';
import { escena } from '../escena';

const BTN_KIT = { x: 70, y: 436, w: 220, h: 30 }, BTN_INI = { x: 50, y: 484, w: 260, h: 44 };
const dins = (b: any, p: { x: number; y: number }) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

export class TitleScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics;
  private t = 0;
  private kitTxt!: Phaser.GameObjects.Text;
  private tit!: Phaser.GameObjects.Text;
  private fons!: Phaser.GameObjects.TileSprite;
  private jug: Phaser.GameObjects.Sprite[] = [];
  private input_!: HTMLInputElement;
  private premut: Record<string, number> = {};
  constructor() { super('title'); }

  create(): void {
    escena.nom = 'title'; this.t = 0; posaCamera(this.cameras.main, 0, 0, W, H, 0, 0);
    nouPartit(); // l'estat existeix des del títol (les comprovacions el llegeixen)
    this.cameras.main.setBackgroundColor(0x05060f);
    this.fons = this.add.tileSprite(0, 0, W, 130, 'fons_paret').setOrigin(0).setTileScale(1 / FK, 1 / FK);
    this.add.tileSprite(0, 130, W, 56, 'fons_tanca').setOrigin(0).setTileScale(1 / FK, 1 / FK); this.add.tileSprite(0, 186, W, 144, 'fons_terra').setOrigin(0).setTileScale(1 / FK, 1 / FK);
    const a = state.teams[0].players[2], b = state.teams[1].players[1];
    this.jug = [
      this.add.sprite(110, 322, spriteJugador(this, a, state.teams[0].kit, 'idle')).setOrigin(0.42, 0.93).setScale(3.4 / TEX),
      this.add.sprite(255, 322, spriteJugador(this, b, state.teams[1].kit, 'defensa')).setOrigin(0.42, 0.93).setScale(3.4 / TEX).setFlipX(true),
    ];
    this.add.rectangle(0, 330, W, H - 330, 0x070a24).setOrigin(0).setDepth(-1).setVisible(false);
    this.g = this.add.graphics();
    this.tit = this.add.text(W / 2, 64, T.title, estilText(16, COL.groc, { strokeThickness: 7 })).setOrigin(0.5).setScale(1.5);
    this.add.text(W / 2, 112, T.subtitle.toUpperCase(), estilText(8, COL.blanc)).setOrigin(0.5);
    this.add.text(W / 2, 366, T.teamName.toUpperCase(), estilText(8, COL.blau)).setOrigin(0.5);
    this.kitTxt = this.add.text(W / 2, 451, '', estilText(8, COL.blanc)).setOrigin(0.5);
    this.add.text(W / 2, 506, T.start, estilText(8, COL.blanc)).setOrigin(0.5);
    T.controls.forEach((s: string, i: number) => this.add.text(W / 2, 544 + i * 16, s, estilText(8, COL.gris)).setOrigin(0.5));
    this.add.text(W / 2, 604, T.startKey, estilText(8, COL.groc)).setOrigin(0.5);
    this.input_ = document.getElementById('nomEquip') as HTMLInputElement; this.input_.style.display = 'block';
    enganxaPunter(this);
  }
  private comenca(): void {
    OPCIONS.name = this.input_.value.trim() || T.nomPerDefecte; this.input_.style.display = 'none'; this.input_.blur();
    nouPartit(); so('xiulet'); hit.clear(); taps.length = 0; this.scene.start('match');
  }
  update(_t: number, dtMs: number): void {
    const dt = dtMs / 1000; this.t += dt; 
    for (const k in this.premut) this.premut[k] = Math.max(0, this.premut[k] - dt * 6);
    while (taps.length) {
      const p = taps.shift()!;
      if (dins(BTN_KIT, p)) { OPCIONS.kit = OPCIONS.kit === 'home' ? 'away' : 'home'; this.premut.kit = 1; so('clic'); }
      else if (dins(BTN_INI, p)) { this.premut.ini = 1; this.comenca(); return; }
    }
    if (pressed('Enter')) { this.comenca(); return; }
    
     hit.clear();
    const kit = OPCIONS.kit === 'away' ? KITS.away : KITS.home;
    this.kitTxt.setText(`${T.kit}: ${(OPCIONS.kit === 'away' ? T.kitAway : T.kitHome).toUpperCase()}`);
    const g = this.g; g.clear();
    for (const [id, b, ac] of [['kit', BTN_KIT, 0x4a63e7], ['ini', BTN_INI, 0xff5470]] as any[]) { const dy = (this.premut[id] || 0) > 0.4 ? 1 : 0; finestra(g, b.x, b.y + dy, b.w, b.h, id === 'ini' && Math.floor(this.t * 5) % 2 ? 0xffe14a : ac); }
    g.fillStyle(parseInt(kit.shirt.slice(1), 16), 1); g.fillRect(78, 442, 12, 18); g.fillStyle(parseInt(kit.shorts.slice(1), 16), 1); g.fillRect(78, 456, 12, 6);
    // el camp del nom és un <input> HTML damunt del llenç
    const r = this.game.canvas.getBoundingClientRect(), k = r.width / W;
    Object.assign(this.input_.style, { display: 'block', left: `${r.left + 70 * k}px`, top: `${r.top + 380 * k}px`, width: `${220 * k}px`, height: `${40 * k}px`, fontSize: `${14 * k}px`, fontFamily: 'Rajdhani', fontWeight: '700' });
  }
}
