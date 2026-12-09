// Editor de jugadors d'un equip: nom, dorsal (0-99, únic dins l'equip), cabells, barba, color de cabell i color de pell. Tot s'autodesa.
// El porter té nom, dorsal, color de cabell (els que surten del casc) i color de pell (la cara); no té pentinat ni barba. L'expressió de la cara és la mateixa per a tothom. Tot el text ve de src/i18n/ca.ts.
import * as Phaser from 'phaser';
import { W, H, COL, estilText, posaCamera } from '../ui/Estil';
import { T } from '../i18n/ca';
import { OPCIONS, nouPartit } from '../core/MatchEngine';
import { desa, equipDe, nomJugador, dorsalDe, dorsalRepetit, LIMITS, type JugCfg } from '../core/ConfigEquip';
import { TEAMS } from '../data/equips';
import cares from '../../data/cares.json';
import { spriteJugador, TEX } from '../ui/VectorArt';
import { ajustaSprite } from '../ui/Sprites';
import { aspecteJugador } from '../ui/Cares';
import { FK } from '../ui/Fons';
import { state } from '../core/rt';
import { so } from '../ui/Sfx';
import { Focus, type Item } from '../ui/Focus';
import { enganxaPunter, taps, pressed, hit } from '../input';
import { escena } from '../escena';
import { dins, boto, mostres, filaMostres, textEn, posaInput, amagaInput, BTN_ENRERE, type Rect } from '../ui/Menus';

const CARTES: Rect[] = Array.from({ length: 5 }, (_, i) => ({ x: 12 + i * 68, y: 42, w: 64, h: 38 }));
const VISTES = ['idle', 'patina_cam_00', 'esquena'];
const FLETXA_E: Rect = { x: 12, y: 180, w: 36, h: 36 }, FLETXA_D: Rect = { x: 312, y: 180, w: 36, h: 36 };
const INPUT: Rect = { x: 70, y: 298, w: 220, h: 28 };
const DORSAL = { m10: { x: 84, y: 350, w: 40, h: 28 }, m1: { x: 128, y: 350, w: 34, h: 28 }, p1: { x: 228, y: 350, w: 34, h: 28 }, p10: { x: 266, y: 350, w: 40, h: 28 } };
const SEL = { cabell: [{ x: 20, y: 404, w: 40, h: 28 }, { x: 300, y: 404, w: 40, h: 28 }], barba: [{ x: 20, y: 452, w: 40, h: 28 }, { x: 300, y: 452, w: 40, h: 28 }] };
const BTN_REST: Rect = { x: 50, y: 600, w: 260, h: 28 };

export class JugadorsScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics;
  private foc = new Focus(); private eq = 0; private sel = 1; private vista = 0; private input_!: HTMLInputElement; private ultim = ''; private confirma = 0;
  private spr!: Phaser.GameObjects.Sprite;
  private txt: Record<string, Phaser.GameObjects.Text> = {}; private cartesTxt: Phaser.GameObjects.Text[] = [];
  constructor() { super('jugadors'); }

  init(d: { equip?: number }): void { this.eq = d?.equip ?? 0; this.sel = 1; this.vista = 0; this.confirma = 0; }
  create(): void {
    escena.nom = 'jugadors'; posaCamera(this.cameras.main, 0, 0, W, H, 0, 0);
    this.cameras.main.setBackgroundColor(0x05060f);
    this.add.tileSprite(0, 86, W, 60, 'fons_paret').setOrigin(0).setTileScale(1 / FK, 1 / FK); this.add.tileSprite(0, 146, W, 30, 'fons_tanca').setOrigin(0).setTileScale(1 / FK, 1 / FK); this.add.tileSprite(0, 176, W, 106, 'fons_terra').setOrigin(0).setTileScale(1 / FK, 1 / FK);
    this.g = this.add.graphics(); this.spr = this.add.sprite(W / 2, 266, '__DEFAULT');
    textEn(this, BTN_ENRERE, T.back, COL.blanc); this.txt.titol = this.add.text(W / 2, 21, '', estilText(9, COL.groc)).setOrigin(0.5);
    this.cartesTxt = CARTES.map(r => textEn(this, r, '', COL.blanc, 7));
    textEn(this, FLETXA_E, '<', COL.blanc, 10); textEn(this, FLETXA_D, '>', COL.blanc, 10);
    const et = (k: string, x: number, y: number, s: string, c: string = COL.blau) => { this.txt[k] = this.add.text(x, y, s, estilText(8, c)).setOrigin(0.5); };
    et('nomL', W / 2, 289, T.jugNom); et('dorsalL', W / 2, 340, T.jugDorsal); et('cabL', W / 2, 392, T.jugCabells); et('barL', W / 2, 440, T.jugBarba); et('colL', W / 2, 490, T.jugColorCabell); et('pelL', W / 2, 544, T.jugPell);
    et('dorsal', 195, 364, '', COL.groc); et('cab', W / 2, 418, '', COL.blanc); et('bar', W / 2, 466, '', COL.blanc);
    textEn(this, DORSAL.m10, '-10'); textEn(this, DORSAL.m1, '-'); textEn(this, DORSAL.p1, '+'); textEn(this, DORSAL.p10, '+10');
    [SEL.cabell, SEL.barba].forEach(([a, b]) => { textEn(this, a, '<'); textEn(this, b, '>'); });
    this.txt.rest = textEn(this, BTN_REST, T.jugRestablir, COL.gris);
    this.input_ = document.getElementById('nomEquip') as HTMLInputElement; this.input_.maxLength = LIMITS.nomJugador;
    this.events.once('shutdown', () => amagaInput(this.input_));
    enganxaPunter(this); taps.length = 0; this.carregaJugador();
  }
  private porter(): boolean { return this.sel === 0; }
  private cfg(): JugCfg { const j = equipDe(OPCIONS, this.eq).jugadors; return j[this.sel] ?? (j[this.sel] = {}); }
  private desa(): void { const j = equipDe(OPCIONS, this.eq).jugadors; if (j[this.sel] && !Object.keys(j[this.sel]).length) delete j[this.sel]; desa(typeof localStorage === 'undefined' ? null : localStorage, OPCIONS); }
  private carregaJugador(): void { this.input_.value = nomJugador(OPCIONS, this.eq, this.sel); this.ultim = this.input_.value; this.refresca(); }
  /** Torna a muntar el jugador amb els canvis i en refresca el dibuix. */
  private refresca(): void {
    nouPartit(); const p = state.teams[this.eq].players[this.sel], pose = this.porter() ? 'k_idle' : VISTES[this.vista];
    const t = spriteJugador(this, p, state.teams[this.eq].kit, pose); this.spr.setTexture(t); ajustaSprite(this, this.spr, t, 3.5, TEX);
  }
  private canvia(f: () => void): void { f(); this.desa(); this.refresca(); so('clic'); }
  /** Salta al dorsal lliure més proper en la direcció `d` (els repetits dins l'equip es salten). */
  private movDorsal(d: number): void {
    let v = dorsalDe(OPCIONS, this.eq, this.sel);
    for (let n = 0; n <= LIMITS.dorsalMax; n++) { v += d; if (v < LIMITS.dorsalMin || v > LIMITS.dorsalMax) return; if (dorsalRepetit(OPCIONS, this.eq, v, this.sel) < 0) { this.canvia(() => { this.cfg().dorsal = v; }); return; } }
  }
  private indexs(): { cabell: number; barba: number; color: number; pell: number } {
    const p = state.teams[this.eq].players[this.sel];
    if (this.porter()) { const l = (p as any).look ?? {}; return { cabell: 0, barba: 0, color: l.color ?? -1, pell: l.pell ?? -1 }; }   // porter: sense tria, queda l'art original (res marcat)
    const a = aspecteJugador(p).clau.split('-').map(Number); return { cabell: a[0], barba: a[1], color: a[2], pell: a[3] };
  }
  update(): void {
    if (this.input_.value !== this.ultim) { this.ultim = this.input_.value; const v = this.ultim.trim(); if (v) { this.cfg().nom = v.slice(0, LIMITS.nomJugador); } else delete this.cfg().nom; this.desa(); }
    const ix = this.indexs(), colors = cares.colors, pells = cares.pells;
    const mc = filaMostres(colors.length, 504), mp = filaMostres(pells.length, 556);
    const items: Item[] = [{ r: BTN_ENRERE }, ...CARTES.map(r => ({ r })), ...(this.porter() ? [] : [{ r: FLETXA_E }, { r: FLETXA_D }]), { r: INPUT, act: () => this.input_.focus() }, ...Object.values(DORSAL).map(r => ({ r })),
      ...(this.porter() ? [] : [...SEL.cabell, ...SEL.barba].map(r => ({ r }))), ...mc.map(r => ({ r })), ...mp.map(r => ({ r })), { r: BTN_REST }];
    this.foc.update(items);   // teclat: fletxes per moure el focus, Enter per triar
    while (taps.length) {
      const p = taps.shift()!;
      if (dins(BTN_ENRERE, p)) { this.torna(); return; }
      const c = CARTES.findIndex(r => dins(r, p)); if (c >= 0 && c !== this.sel) { this.sel = c; this.carregaJugador(); so('clic'); continue; }
      if (!this.porter() && dins(FLETXA_E, p)) { this.vista = (this.vista + VISTES.length - 1) % VISTES.length; this.refresca(); so('clic'); continue; }
      if (!this.porter() && dins(FLETXA_D, p)) { this.vista = (this.vista + 1) % VISTES.length; this.refresca(); so('clic'); continue; }
      if (dins(DORSAL.m10, p)) this.movDorsal(-10); else if (dins(DORSAL.m1, p)) this.movDorsal(-1); else if (dins(DORSAL.p1, p)) this.movDorsal(1); else if (dins(DORSAL.p10, p)) this.movDorsal(10);
      else if (dins(BTN_REST, p)) { if (this.confirma > 0) { this.confirma = 0; delete equipDe(OPCIONS, this.eq).jugadors[this.sel]; this.desa(); this.carregaJugador(); so('clic'); } else this.confirma = 3; }
      else {
        const n = cares.cabells.length, m = cares.barbes.length, pj = !this.porter();   // el porter no té pentinat ni barba
        if (pj && dins(SEL.cabell[0], p)) this.canvia(() => { this.cfg().cabell = (ix.cabell + n - 1) % n; }); else if (pj && dins(SEL.cabell[1], p)) this.canvia(() => { this.cfg().cabell = (ix.cabell + 1) % n; });
        else if (pj && dins(SEL.barba[0], p)) this.canvia(() => { this.cfg().barba = (ix.barba + m - 1) % m; }); else if (pj && dins(SEL.barba[1], p)) this.canvia(() => { this.cfg().barba = (ix.barba + 1) % m; });
        else { const i = mc.findIndex(r => dins(r, p)); if (i >= 0) this.canvia(() => { this.cfg().color = i; }); const k = mp.findIndex(r => dins(r, p)); if (k >= 0) this.canvia(() => { this.cfg().pell = k; }); }
      }
    }
    if (pressed('Escape')) { this.torna(); return; }
    hit.clear(); if (this.confirma > 0) this.confirma = Math.max(0, this.confirma - this.game.loop.delta / 1000);
    const q = this.indexs(), g = this.g, por = this.porter(); g.clear();
    boto(g, BTN_ENRERE, 0xffffff);
    this.txt.titol.setText(`${T.jugTitol} · ${equipDe(OPCIONS, this.eq).name || (this.eq === 0 ? T.nomPerDefecte : TEAMS.olimpic.name)}`.toUpperCase());
    CARTES.forEach((r, i) => { boto(g, r, i === this.sel ? 0xffe14a : 0x5a6090, i === this.sel); this.cartesTxt[i].setText(`${dorsalDe(OPCIONS, this.eq, i)}\n${nomJugador(OPCIONS, this.eq, i)}`).setColor(i === this.sel ? COL.groc : COL.blanc); });
    if (!por) { boto(g, FLETXA_E, 0x7fd1ff); boto(g, FLETXA_D, 0x7fd1ff); }
    [FLETXA_E, FLETXA_D].forEach((_r, i) => void i);
    Object.values(DORSAL).forEach(r => boto(g, r, 0x7fd1ff));
    this.txt.dorsal.setText(String(dorsalDe(OPCIONS, this.eq, this.sel)));
    for (const k of ['cabL', 'barL', 'cab', 'bar']) this.txt[k].setVisible(!por);
    for (const k of ['colL', 'pelL']) this.txt[k].setVisible(true);
    if (!por) {
      [...SEL.cabell, ...SEL.barba].forEach(r => boto(g, r, 0x7fd1ff));
      this.txt.cab.setText(cares.cabells[q.cabell].nom); this.txt.bar.setText(cares.barbes[q.barba].nom);
    }
    mostres(g, mc, colors, colors[q.color]); mostres(g, mp, pells, pells[q.pell]);   // color de cabell i de pell: també per al porter
    boto(g, BTN_REST, 0x5a6090); this.txt.rest.setText(this.confirma > 0 ? T.segur : T.jugRestablir).setColor(this.confirma > 0 ? COL.roig : COL.gris);
    this.foc.dibuixa(items, g); posaInput(this.game.canvas, this.input_, INPUT);
  }
  private torna(): void { hit.clear(); taps.length = 0; this.scene.start('equips', { equip: this.eq }); }
}
