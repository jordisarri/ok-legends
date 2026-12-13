// Editor d'equips: nom de l'equip propi i del rival (les equipacions són fixes, les de cada equip). Tot s'autodesa.
// Des d'aquí s'entra a l'editor de jugadors (JugadorsScene). Tot el text ve de src/i18n/ca.ts.
import * as Phaser from 'phaser';
import { W, H, COL, estilText, posaCamera } from '../ui/Estil';
import { T } from '../i18n/ca';
import { OPCIONS, nouPartit } from '../core/MatchEngine';
import { defecte, desa, equipDe, nomEquip, LIMITS } from '../core/ConfigEquip';
import { spriteJugador, TEX } from '../ui/VectorArt';
import { ajustaSprite } from '../ui/Sprites';
import { FK } from '../ui/Fons';
import { state } from '../core/rt';
import { so } from '../ui/Sfx';
import { Focus, type Item } from '../ui/Focus';
import { enganxaPunter, taps, pressed, hit } from '../input';
import { escena } from '../escena';
import { dins, boto, textEn, posaInput, amagaInput, BTN_ENRERE, type Rect } from '../ui/Menus';

const TABS: Rect[] = [{ x: 24, y: 42, w: 150, h: 22 }, { x: 186, y: 42, w: 150, h: 22 }];
const INPUT: Rect = { x: 70, y: 292, w: 220, h: 28 };
const BTN_JUG: Rect = { x: 50, y: 346, w: 260, h: 34 }, BTN_REST: Rect = { x: 50, y: 396, w: 260, h: 28 };
export class EquipsScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics;
  private foc = new Focus(); private tab = 0; private input_!: HTMLInputElement; private ultim = '';
  private jug: Phaser.GameObjects.Sprite[] = [];
  private etiqs: Phaser.GameObjects.Text[] = []; private confirma = 0;
  constructor() { super('equips'); }

  init(d: { equip?: number }): void { this.tab = d?.equip ?? 0; }
  create(): void {
    escena.nom = 'equips'; posaCamera(this.cameras.main, 0, 0, W, H, 0, 0); this.confirma = 0;
    this.cameras.main.setBackgroundColor(0x05060f);
    this.add.tileSprite(0, 70, W, 70, 'fons_paret').setOrigin(0).setTileScale(1 / FK, 1 / FK); this.add.tileSprite(0, 140, W, 40, 'fons_tanca').setOrigin(0).setTileScale(1 / FK, 1 / FK); this.add.tileSprite(0, 180, W, 100, 'fons_terra').setOrigin(0).setTileScale(1 / FK, 1 / FK);
    this.g = this.add.graphics();
    this.jug = [this.add.sprite(105, 268, '__DEFAULT'), this.add.sprite(255, 268, '__DEFAULT')];
    textEn(this, BTN_ENRERE, T.back, COL.blanc); this.add.text(W / 2, 21, T.eqTitol, estilText(10, COL.groc)).setOrigin(0.5);
    this.etiqs = [T.tabPropi, T.tabRival].map((t, i) => textEn(this, TABS[i], t.toUpperCase(), COL.blanc));
    textEn(this, BTN_JUG, T.eqEditaJug, COL.blanc, 9); this.etiqs.push(textEn(this, BTN_REST, T.eqRestablir, COL.gris));
    this.input_ = document.getElementById('nomEquip') as HTMLInputElement; this.input_.maxLength = LIMITS.nomEquip; this.carregaNom();
    this.events.once('shutdown', () => amagaInput(this.input_));
    enganxaPunter(this); taps.length = 0; this.refrescaPrevi();
  }
  private cfg() { return equipDe(OPCIONS, this.tab); }
  private carregaNom(): void {
    const n = this.cfg().name; this.input_.value = n === T.nomPerDefecte && this.tab === 0 ? '' : n; this.ultim = this.input_.value; this.input_.placeholder = nomEquip(defecte(), this.tab);
  }
  private desa(): void { desa(typeof localStorage === 'undefined' ? null : localStorage, OPCIONS); }
  private refrescaPrevi(): void {
    nouPartit(); const t = state.teams[this.tab], kit = t.kit;
    const a = t.players[2], k = t.players[0];
    this.jug[0].setTexture(spriteJugador(this, a, kit, 'idle')); ajustaSprite(this, this.jug[0], spriteJugador(this, a, kit, 'idle'), 3.4, TEX);
    this.jug[1].setTexture(spriteJugador(this, k, kit, 'k_idle')); ajustaSprite(this, this.jug[1], spriteJugador(this, k, kit, 'k_idle'), 3.4, TEX);
  }
  private restableix(): void {
    const d = defecte();
    if (this.tab === 0) { Object.assign(OPCIONS, { name: d.name, jugadors: {} }); }
    else OPCIONS.rival = d.rival;
    this.carregaNom(); this.desa(); this.refrescaPrevi(); so('clic');
  }
  update(): void {
    // nom de l'equip (camp DOM): es desa a cada canvi
    if (this.input_.value !== this.ultim) { this.ultim = this.input_.value; this.cfg().name = this.ultim.trim().slice(0, LIMITS.nomEquip) || (this.tab === 0 ? T.nomPerDefecte : ''); this.desa(); }
    const items: Item[] = [{ r: BTN_ENRERE }, ...TABS.map(r => ({ r })), { r: INPUT, act: () => this.input_.focus() }, { r: BTN_JUG }, { r: BTN_REST }];
    this.foc.update(items);   // teclat: fletxes per moure el focus, Enter per triar
    while (taps.length) {
      const p = taps.shift()!;
      if (dins(BTN_ENRERE, p)) { this.torna(); return; }
      const tt = TABS.findIndex(r => dins(r, p)); if (tt >= 0 && tt !== this.tab) { this.tab = tt; this.confirma = 0; this.carregaNom(); this.refrescaPrevi(); so('clic'); continue; }
      if (dins(BTN_JUG, p)) { so('clic'); hit.clear(); taps.length = 0; this.scene.start('jugadors', { equip: this.tab }); return; }
      if (dins(BTN_REST, p)) { if (this.confirma > 0) { this.confirma = 0; this.restableix(); } else this.confirma = 3; }
    }
    if (pressed('Escape')) { this.torna(); return; }
    hit.clear(); if (this.confirma > 0) this.confirma = Math.max(0, this.confirma - this.game.loop.delta / 1000);
    this.etiqs[this.etiqs.length - 1].setText(this.confirma > 0 ? T.segur : T.eqRestablir).setColor(this.confirma > 0 ? COL.roig : COL.gris);
    const g = this.g; g.clear(); boto(g, BTN_ENRERE, 0xffffff);
    TABS.forEach((r, i) => { boto(g, r, i === this.tab ? 0xffe14a : 0x5a6090, i === this.tab); this.etiqs[i].setColor(i === this.tab ? COL.groc : COL.gris); });
    boto(g, BTN_JUG, 0xffe14a); boto(g, BTN_REST, 0x5a6090);
    this.foc.dibuixa(items, g); posaInput(this.game.canvas, this.input_, INPUT);
  }
  private torna(): void { hit.clear(); taps.length = 0; this.scene.start('title'); }
}
