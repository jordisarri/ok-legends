// Editor d'equips: nom, equipació titular (1a), suplent (2a) i color del porter de l'equip propi i del rival. Tot s'autodesa.
// Des d'aquí s'entra a l'editor de jugadors (JugadorsScene). Tot el text ve de src/i18n/ca.ts.
import * as Phaser from 'phaser';
import { W, H, COL, estilText, posaCamera } from '../ui/Estil';
import { T } from '../i18n/ca';
import { OPCIONS, nouPartit, triaEquipacions } from '../core/MatchEngine';
import { defecte, desa, equipDe, nomEquip, LIMITS } from '../core/ConfigEquip';
import { kitPropi } from '../data/equipament';
import { PALETA_EQUIP, PALETA_GUANTS, equipPorterTriat } from '../data/equipament';
import { spriteJugador, TEX } from '../ui/VectorArt';
import { ajustaSprite } from '../ui/Sprites';
import { FK } from '../ui/Fons';
import { state } from '../core/rt';
import { so } from '../ui/Sfx';
import { Focus, type Item } from '../ui/Focus';
import { enganxaPunter, taps, pressed, hit } from '../input';
import { escena } from '../escena';
import { dins, boto, mostres, filaMostres, textEn, posaInput, amagaInput, BTN_ENRERE, type Rect } from '../ui/Menus';

const TABS: Rect[] = [{ x: 24, y: 42, w: 150, h: 22 }, { x: 186, y: 42, w: 150, h: 22 }];
const SEGMENTS: Rect[] = [{ x: 12, y: 330, w: 108, h: 24 }, { x: 126, y: 330, w: 108, h: 24 }, { x: 240, y: 330, w: 108, h: 24 }];
const INPUT: Rect = { x: 70, y: 292, w: 220, h: 28 };
const BTN_JUG: Rect = { x: 50, y: 526, w: 260, h: 34 }, BTN_REST: Rect = { x: 50, y: 572, w: 260, h: 28 };
/** Segment del porter: samarreta, casc, guardes de les cames i guants (4 files, més juntes). */
const FILES_PORTER_Y = [376, 416, 456, 496], PECES_PORTER = ['keeper', 'casc', 'guardes', 'guants'] as const;
/** Segments titular i suplent: samarreta, pantalons, mitgetes i guants dels jugadors de camp (el color dels guants és de l'equip, igual a les dues equipacions). */
const PARTS = ['shirt', 'shorts', 'sock', 'guantsJug'] as const;

export class EquipsScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics;
  private foc = new Focus(); private tab = 0; private seg = 0; private input_!: HTMLInputElement; private ultim = '';
  private jug: Phaser.GameObjects.Sprite[] = [];
  private etiqs: Phaser.GameObjects.Text[] = []; private auto!: Phaser.GameObjects.Text; private confirma = 0;
  constructor() { super('equips'); }

  init(d: { equip?: number }): void { this.tab = d?.equip ?? 0; }
  create(): void {
    escena.nom = 'equips'; posaCamera(this.cameras.main, 0, 0, W, H, 0, 0); this.seg = 0; this.confirma = 0;
    this.cameras.main.setBackgroundColor(0x05060f);
    this.add.tileSprite(0, 70, W, 70, 'fons_paret').setOrigin(0).setTileScale(1 / FK, 1 / FK); this.add.tileSprite(0, 140, W, 40, 'fons_tanca').setOrigin(0).setTileScale(1 / FK, 1 / FK); this.add.tileSprite(0, 180, W, 100, 'fons_terra').setOrigin(0).setTileScale(1 / FK, 1 / FK);
    this.g = this.add.graphics();
    this.jug = [this.add.sprite(105, 268, '__DEFAULT'), this.add.sprite(255, 268, '__DEFAULT')];
    textEn(this, BTN_ENRERE, T.back, COL.blanc); this.add.text(W / 2, 21, T.eqTitol, estilText(10, COL.groc)).setOrigin(0.5);
    this.etiqs = [T.tabPropi, T.tabRival].map((t, i) => textEn(this, TABS[i], t.toUpperCase(), COL.blanc));
    [T.eqTitular, T.eqSuplent, T.eqPorter].forEach((t, i) => textEn(this, SEGMENTS[i], t, COL.blanc));
    PARTS.forEach((p, f) => this.etiqs.push(this.add.text(W / 2, FILES_PORTER_Y[f] - 10, T.kitPart[p], estilText(8, COL.blau)).setOrigin(0.5)));
    PECES_PORTER.forEach((p, f) => this.etiqs.push(this.add.text(W / 2, FILES_PORTER_Y[f] - 10, T.kitPart[p], estilText(8, COL.blau)).setOrigin(0.5)));
    this.auto = this.add.text(W / 2, 366, T.eqAuto, estilText(8, COL.gris)).setOrigin(0.5);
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
  /** Equipació que es mostra a la previsualització (la del segment triat). */
  private kitPrevi() {
    const c = this.cfg();
    if (this.seg === 1) return kitPropi({ ...c.colors, ...c.segona });
    const k = triaEquipacions(OPCIONS); return this.tab === 0 ? k.kit0 : k.kit1;
  }
  private refrescaPrevi(): void {
    nouPartit(); const t = state.teams[this.tab], kit = { ...this.kitPrevi() }; if (this.seg === 2) { const cc = this.cfg().colors; kit.keeper = cc.keeper; Object.assign(kit, equipPorterTriat(cc)); }
    const a = t.players[2], k = t.players[0];
    this.jug[0].setTexture(spriteJugador(this, a, kit, 'idle')); ajustaSprite(this, this.jug[0], spriteJugador(this, a, kit, 'idle'), 3.4, TEX);
    this.jug[1].setTexture(spriteJugador(this, k, kit, 'k_idle')); ajustaSprite(this, this.jug[1], spriteJugador(this, k, kit, 'k_idle'), 3.4, TEX);
  }
  private canvia(f: () => void): void { f(); if (this.tab === 1) OPCIONS.rival.editat = true; this.desa(); this.refrescaPrevi(); so('clic'); }
  private restableix(): void {
    const d = defecte();
    if (this.tab === 0) { Object.assign(OPCIONS, { name: d.name, colors: d.colors, segona: d.segona, jugadors: {} }); }
    else OPCIONS.rival = d.rival;
    this.carregaNom(); this.desa(); this.refrescaPrevi(); so('clic');
  }
  update(): void {
    // nom de l'equip (camp DOM): es desa a cada canvi
    if (this.input_.value !== this.ultim) { this.ultim = this.input_.value; this.cfg().name = this.ultim.trim().slice(0, LIMITS.nomEquip) || (this.tab === 0 ? T.nomPerDefecte : ''); if (this.tab === 1 && this.ultim.trim()) OPCIONS.rival.editat = true; this.desa(); }
    const files = 4;
    const mostresDe = (f: number) => filaMostres(PALETA_EQUIP.length, FILES_PORTER_Y[f]);
    const items: Item[] = [{ r: BTN_ENRERE }, ...TABS.map(r => ({ r })), ...SEGMENTS.map(r => ({ r })), { r: INPUT, act: () => this.input_.focus() }, ...[0, 1, 2, 3].flatMap(f => mostresDe(f).map(r => ({ r }))), { r: BTN_JUG }, { r: BTN_REST }];
    this.foc.update(items);   // teclat: fletxes per moure el focus, Enter per triar
    while (taps.length) {
      const p = taps.shift()!;
      if (dins(BTN_ENRERE, p)) { this.torna(); return; }
      const tt = TABS.findIndex(r => dins(r, p)); if (tt >= 0 && tt !== this.tab) { this.tab = tt; this.confirma = 0; this.carregaNom(); this.refrescaPrevi(); so('clic'); continue; }
      const sg = SEGMENTS.findIndex(r => dins(r, p)); if (sg >= 0 && sg !== this.seg) { this.seg = sg; this.refrescaPrevi(); so('clic'); continue; }
      let fet = false;
      for (let f = 0; f < files && !fet; f++) mostresDe(f).forEach((r, i) => { if (fet || !dins(r, p)) return; fet = true;
        const c = this.cfg(), col = (this.seg === 2 && f === 3 ? PALETA_GUANTS : PALETA_EQUIP)[i];
        this.canvia(() => { if (this.seg === 2) (c.colors as any)[PECES_PORTER[f]] = col; else if (f === 3) c.colors.guantsJug = col; else if (this.seg === 0) c.colors[PARTS[f] as 'shirt'] = col; else c.segona[PARTS[f] as 'shirt'] = col; }); });
      if (fet) continue;
      if (dins(BTN_JUG, p)) { so('clic'); hit.clear(); taps.length = 0; this.scene.start('jugadors', { equip: this.tab }); return; }
      if (dins(BTN_REST, p)) { if (this.confirma > 0) { this.confirma = 0; this.restableix(); } else this.confirma = 3; }
    }
    if (pressed('Escape')) { this.torna(); return; }
    hit.clear(); if (this.confirma > 0) this.confirma = Math.max(0, this.confirma - this.game.loop.delta / 1000);
    this.etiqs[this.etiqs.length - 1].setText(this.confirma > 0 ? T.segur : T.eqRestablir).setColor(this.confirma > 0 ? COL.roig : COL.gris);
    const g = this.g; g.clear(); boto(g, BTN_ENRERE, 0xffffff);
    TABS.forEach((r, i) => { boto(g, r, i === this.tab ? 0xffe14a : 0x5a6090, i === this.tab); this.etiqs[i].setColor(i === this.tab ? COL.groc : COL.gris); });
    SEGMENTS.forEach((r, i) => boto(g, r, i === this.seg ? 0xffe14a : 0x5a6090, i === this.seg));
    const c = this.cfg();
    for (let f = 0; f < files; f++) {
      const cols = this.seg === 2 ? (c.colors as any)[PECES_PORTER[f]] : f === 3 ? c.colors.guantsJug : this.seg === 0 ? c.colors[PARTS[f] as 'shirt'] : c.segona[PARTS[f] as 'shirt'];
      mostres(g, mostresDe(f), this.seg === 2 && f === 3 ? PALETA_GUANTS : PALETA_EQUIP, cols);
    }
    PARTS.forEach((_p, f) => this.etiqs[2 + f].setVisible(this.seg !== 2)); for (let q = 6; q < 10; q++) this.etiqs[q].setVisible(this.seg === 2);
    this.auto.setVisible(this.tab === 1 && !OPCIONS.rival.editat);
    boto(g, BTN_JUG, 0xffe14a); boto(g, BTN_REST, 0x5a6090);
    this.foc.dibuixa(items, g); posaInput(this.game.canvas, this.input_, INPUT);
  }
  private torna(): void { hit.clear(); taps.length = 0; this.scene.start('title'); }
}
