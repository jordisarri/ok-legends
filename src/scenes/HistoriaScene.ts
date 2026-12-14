// Mapa del torneig (mode història): els 8 capítols amb les estrelles del rival, CONTINUAR al moment següent,
// les converses opcionals dels jugadors i tornar a jugar un partit ja guanyat. El progrés és a core/HistoriaSessio.ts.
import * as Phaser from 'phaser';
import { W, H, COL, estilText, finestra, posaCamera } from '../ui/Estil';
import { T } from '../i18n/ca';
import { escena } from '../escena';
import { Focus } from '../ui/Focus';
import { so } from '../ui/Sfx';
import { taps, pressed, hit, enganxaPunter } from '../input';
import { dins, textEn, BTN_ENRERE, type Rect } from '../ui/Menus';
import { sessio, continua } from '../core/HistoriaSessio';
import { HISTORIA, escenaActual, capitolDe, conversaVista, type Progres } from '../core/Historia';
import { TEAMS } from '../data/equips';

/** Porta el jugador al que toca ara: l'escena del moment o el partit. */
export function vesAlMoment(s: Phaser.Scene, p: Progres): void {
  const id = escenaActual(p);
  hit.clear(); taps.length = 0;
  if (id) s.scene.start('escena', { id }); else if (p.moment === 'partit') s.scene.start('match', { historia: true }); else s.scene.start('historia');
}

const FILA = (i: number): Rect => ({ x: 20, y: 52 + i * 46, w: 320, h: 40 });
const CONV = (i: number): Rect => ({ x: 20 + i * 64, y: 476, w: 60, h: 40 });
const CONTINUAR: Rect = { x: 50, y: 540, w: 260, h: 48 };

export class HistoriaScene extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics; private foc = new Focus();
  private items: { r: Rect; act: () => void }[] = []; private etiq: Phaser.GameObjects.Text[] = [];
  constructor() { super('historia'); }

  create(): void {
    escena.nom = 'historia'; posaCamera(this.cameras.main, 0, 0, W, H, 0, 0); this.cameras.main.setBackgroundColor(0x05060f);
    if (!sessio.progres) continua();
    this.g = this.add.graphics(); enganxaPunter(this); taps.length = 0; this.foc = new Focus(); this.construeix();
  }
  private construeix(): void {
    this.etiq.forEach(t => t.destroy()); this.etiq = []; this.items = [];
    const p = sessio.progres; if (!p) { this.scene.start('title'); return; }
    const put = (r: Rect, txt: string, col: string, px: number, ox = 0.5, dx = 0) =>
      this.etiq.push(this.add.text(r.x + (ox === 0.5 ? r.w / 2 : ox === 0 ? 10 + dx : r.w - 10), r.y + r.h / 2, txt, estilText(px, col)).setOrigin(ox, 0.5));
    this.etiq.push(this.add.text(W / 2, 30, T.historia.titol, estilText(12, COL.groc)).setOrigin(0.5));
    const actual = capitolDe(p);
    HISTORIA.capitols.forEach((c, i) => {
      const r = FILA(i), guanyat = p.guanyats.includes(c.num), esActual = c.num === p.capitol && !p.acabada;
      const col = guanyat ? COL.verd : esActual ? COL.groc : COL.gris;
      this.etiq.push(this.add.text(r.x + 10, r.y + 13, `${c.num}. ${c.titol.toUpperCase()}`, estilText(7, col)).setOrigin(0, 0.5));
      this.etiq.push(this.add.text(r.x + 10, r.y + 29, TEAMS[c.rival].name, estilText(5, COL.gris)).setOrigin(0, 0.5));
      this.etiq.push(this.add.text(r.x + r.w - 10, r.y + 13, '*'.repeat(c.estrelles), estilText(8, COL.groc)).setOrigin(1, 0.5));
      if (guanyat) { this.etiq.push(this.add.text(r.x + r.w - 10, r.y + 29, T.historia.rejuga, estilText(5, COL.blau)).setOrigin(1, 0.5)); this.items.push({ r, act: () => this.rejuga(c.num) }); }
    });
    if (p.moment === 'nit' && !p.acabada) {                       // converses opcionals: entre «després» i «nit», una vegada cada una
      this.etiq.push(this.add.text(W / 2, 462, T.historia.converses, estilText(6, COL.gris)).setOrigin(0.5));
      actual.converses.forEach((id, i) => {
        const r = CONV(i), nom = id.split('.')[1], vista = conversaVista(p, id);
        this.etiq.push(textEn(this, r, T.historia.jugadors[nom] ?? nom.toUpperCase(), vista ? COL.gris : COL.blanc, 5));
        if (!vista) this.items.push({ r, act: () => { so('clic'); hit.clear(); taps.length = 0; this.scene.start('escena', { id, conversa: true }); } });
      });
    }
    this.items.unshift({ r: CONTINUAR, act: () => { so('clic'); vesAlMoment(this, p); } });   // el focus del teclat comença a CONTINUAR
    this.items.push({ r: BTN_ENRERE, act: () => { so('clic'); hit.clear(); taps.length = 0; this.scene.start('title'); } });
    this.etiq.push(textEn(this, BTN_ENRERE, T.back, COL.blanc, 6), textEn(this, CONTINUAR, p.acabada ? T.historia.acabada : T.historia.continuar, COL.blanc, 9));
  }
  /** Torna a jugar un partit ja guanyat: no canvia el progrés. */
  private rejuga(num: number): void { so('clic'); hit.clear(); taps.length = 0; this.scene.start('match', { historia: true, capitol: num }); }

  update(): void {
    this.foc.update(this.items);
    if (pressed('Escape')) { this.scene.start('title'); return; }
    while (taps.length) {
      const t = taps.shift()!, it = this.items.find(i => dins(i.r, t));
      if (it) { taps.length = 0; it.act(); return; }
    }
    hit.clear();
    const g = this.g, p = sessio.progres; g.clear(); if (!p) return;
    HISTORIA.capitols.forEach((c, i) => finestra(g, FILA(i).x, FILA(i).y, FILA(i).w, FILA(i).h, p.guanyats.includes(c.num) ? 0x4ee07a : c.num === p.capitol && !p.acabada ? 0xffe14a : 0x5a6078));
    this.items.forEach(it => { if (it.r !== BTN_ENRERE && it.r.y > 470) finestra(g, it.r.x, it.r.y, it.r.w, it.r.h, it.r === CONTINUAR ? 0xffe14a : 0x7fd1ff); });
    finestra(g, BTN_ENRERE.x, BTN_ENRERE.y, BTN_ENRERE.w, BTN_ENRERE.h, 0x7fd1ff);
    this.foc.dibuixa(this.items, g);
  }
}
