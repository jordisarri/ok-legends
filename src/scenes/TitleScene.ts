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
import { hiHaDesat, continua, novaPartida, saltaACapitol } from '../core/HistoriaSessio';
import { vesAlMoment } from './HistoriaScene';

/** Pantalles del menú: principal, mode història (continuar / nova partida) i partit amistós (vs CPU / vs un altre jugador). Els modes que encara no existeixen es veuen apagats amb «AVIAT». */
type Pant = 'principal' | 'historia' | 'amistos';
interface Op { text: string; color: number; accio?: () => void; off?: boolean }
const fila = (i: number, h = 40): Rect => ({ x: 50, y: 424 + i * (h + 14), w: 260, h });

export class TitleScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics;
  private t = 0; private foc = new Focus(); private pant: Pant = 'principal'; private ops: Op[] = []; private items: { r: Rect }[] = []; private segurNova = false; private etiq: Phaser.GameObjects.Text[] = [];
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
    this.g = this.add.graphics().setDepth(2);
    if (this.textures.exists('png_fons_logo')) { const l = this.add.image(W / 2, 96, 'png_fons_logo'); l.setScale(250 / l.width).setDepth(1); }   // el logo va darrere els jugadors
    else this.add.text(W / 2, 64, T.title, estilText(16, COL.groc, { strokeThickness: 7 })).setOrigin(0.5).setScale(1.5);
    // només desenvolupament: ?historia=cap3 salta al capítol 3 (els anteriors, guanyats)
    const salt = import.meta.env.DEV ? /^cap([1-8])$/.exec(new URLSearchParams(location.search).get('historia') ?? '') : null;
    const veure = import.meta.env.DEV ? new URLSearchParams(location.search).get('escena') : null;   // només desenvolupament: ?escena=cap1.cami obre aquesta escena
    if (veure) { this.scene.start('escena', { id: veure, conversa: true }); return; }
    if (salt) { vesAlMoment(this, saltaACapitol(+salt[1])); return; }
    this.segurNova = false; this.pant = 'principal'; this.etiq = []; this.mostra('principal');
    enganxaPunter(this); taps.length = 0;
  }
  /** Canvia de pantalla del menú: refà els botons i les etiquetes. */
  private mostra(p: Pant): void {
    this.pant = p; this.etiq.forEach(x => x.destroy()); this.etiq = [];
    const aviat = (text: string): Op => ({ text, color: 0x5a6078, off: true });
    this.ops = p === 'principal'
      ? [{ text: T.menuHistoria, color: 0xffe14a, accio: () => this.mostra('historia') }, { text: T.menuAmistos, color: 0xff5470, accio: () => this.mostra('amistos') }, { text: T.menuPersonalitza, color: 0x7fd1ff, accio: () => { so('clic'); hit.clear(); taps.length = 0; this.scene.start('equips', { equip: 0 }); } }]
      : p === 'historia'
        ? [hiHaDesat() ? { text: T.menuContinuar, color: 0xffe14a, accio: () => this.continuaHistoria() } : aviat(T.menuContinuar),
          { text: this.segurNova ? T.historia.segurNova : T.menuNovaPartida, color: 0xff5470, accio: () => this.novaHistoria() }, { text: T.back, color: 0x7fd1ff, accio: () => this.mostra('principal') }]
        : [{ text: T.menuVsCpu, color: 0xff5470, accio: () => this.comenca() }, aviat(T.menuVsJugador), { text: T.back, color: 0x7fd1ff, accio: () => this.mostra('principal') }];
    const rs = this.ops.map((_, i) => fila(i, i === 0 ? 40 : 40)); this.items = rs.map(r => ({ r }));
    this.ops.forEach((o, i) => {
      this.etiq.push(textEn(this, rs[i], o.text, o.off ? COL.gris : COL.blanc, i === 0 && p === 'principal' ? 9 : 8).setDepth(3));
      if (o.off && p !== 'historia') this.etiq.push(this.add.text(rs[i].x + rs[i].w - 10, rs[i].y + rs[i].h / 2, T.menuAviat, estilText(6, COL.gris)).setOrigin(1, 0.5).setDepth(3));
    });
    this.foc = new Focus(p === 'historia' && !hiHaDesat() ? 1 : 0);   // sense partida desada, el focus comença a NOVA PARTIDA (CONTINUAR no val)
  }
  /** CONTINUAR: porta al mapa del torneig amb la partida desada. */
  private continuaHistoria(): void { if (continua()) { so('clic'); hit.clear(); taps.length = 0; this.scene.start('historia'); } }
  /** NOVA PARTIDA: si ja n'hi ha una de desada, cal tocar dues vegades (s'esborrarà). */
  private novaHistoria(): void {
    if (hiHaDesat() && !this.segurNova) { this.segurNova = true; this.mostra('historia'); return; }
    this.segurNova = false; so('clic'); vesAlMoment(this, novaPartida());
  }
  private comenca(): void { nouPartit(); so('xiulet'); hit.clear(); taps.length = 0; this.scene.start('match'); }
  update(_t: number, dtMs: number): void {
    this.t += dtMs / 1000; this.foc.update(this.items);   // teclat: fletxes + Enter
    if (this.pant !== 'principal' && pressed('Escape')) { so('clic'); this.mostra('principal'); return; }
    while (taps.length) {
      const p = taps.shift()!;
      const k = this.items.findIndex(it => dins(it.r, p)); if (k < 0) continue;
      const o = this.ops[k]; if (o.off) { so('clic'); continue; }
      so('clic'); hit.clear(); o.accio?.(); taps.length = 0; return;   // sense hit.clear() un sol Enter activava també el primer botó de la pantalla següent
    }
    hit.clear();
    const g = this.g; g.clear();
    this.ops.forEach((o, i) => finestra(g, this.items[i].r.x, this.items[i].r.y, this.items[i].r.w, this.items[i].r.h, o.off ? 0x5a6078 : i === 0 && Math.floor(this.t * 5) % 2 ? 0xffe14a : o.color));
    this.foc.dibuixa(this.items, g);
  }
}
