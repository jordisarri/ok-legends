// Meitat inferior en patinatge, simplificada: un MAPA gran en horitzontal (com la vista de dalt: l'equip
// de l'usuari ataca cap a la dreta), el nom i l'energia del jugador que controles, el botó d'ACCIÓ i la
// pausa. Cada fitxa porta el número del jugador. Tocar o arrossegar pel mapa mou el jugador cap a aquell punt.
import * as Phaser from 'phaser';
import { TSUBASA } from '../look';
import { COL, MARGE, BAIX_Y, estilText, finestra, barra } from './Estil';
import { state, tune } from '../core/rt';
import { rivalProper, dist, jugadorsPista } from '../core/MatchEngine';
import { T } from '../i18n/ca';
import { SUPERFICIES, PISTA_ACTUAL } from '../data/pistes';

/** Mapa: 7,7 píxels per metre; la seva vora (4 px) queda dins la zona segura (a MARGE de les vores); la pista de 40 m va d'esquerra (la teva porteria) a dreta (la del rival). */
export const RADAR = { x: MARGE + 4, y: BAIX_Y + 2, w: 308, h: 154, k: 7.7 };
/** Posició de la pista (x = amplada 0..20, y = llargada 0..40) al mapa: l'atac de l'usuari (y → 0) va cap a la dreta. */
export const ptRadar = (x: number, y: number) => ({ x: RADAR.x + (40 - y) * RADAR.k, y: RADAR.y + x * RADAR.k });
export const metresDeRadar = (px: number, py: number) => ({ x: (py - RADAR.y) / RADAR.k, y: 40 - (px - RADAR.x) / RADAR.k });
export const dinsRadar = (px: number, py: number) => px >= RADAR.x - 4 && px <= RADAR.x + RADAR.w + 4 && py >= RADAR.y - 4 && py <= RADAR.y + RADAR.h + 4;
export const BOTONS = {
  act: { id: 'act', x: 166, y: 546, w: 354 - 166, h: 56 },
  pau: { id: 'pau', x: 166, y: 606, w: 354 - 166, h: 28 },
};
export const BOTO_ENRERE = { id: 'enrere', x: 354 - 78, y: 604, w: 78, h: 30 };
export const dinsBoto = (b: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
export const proximaFalta = (f: number): number => (f < tune.free_hit_from ? tune.free_hit_from : tune.free_hit_from + Math.ceil((f - tune.free_hit_from + 1) / tune.free_hit_every) * tune.free_hit_every);
const hexN = (s: string): number => parseInt(s.replace('#', ''), 16);

export class BottomRadarView {
  private g: Phaser.GameObjects.Graphics;
  private txt = new Map<string, Phaser.GameObjects.Text>();
  private visible = true;
  private nums = new Map<number, Phaser.GameObjects.Text>();
  private press: Record<string, number> = {};

  constructor(private scene: Phaser.Scene) { this.g = scene.add.graphics().setDepth(50); }

  premBoto(id: string): void { this.press[id] = 1; }
  mostra(v: boolean): void { this.visible = v; this.g.setVisible(v); if (!v) this.amagaTextos(); }
  amagaTextos(numeros = true): void { for (const t of this.txt.values()) t.setVisible(false); if (numeros) for (const t of this.nums.values()) t.setVisible(false); }
  /** Número del jugador al centre de la seva fitxa del mapa (blanc o fosc segons el color de la samarreta, perquè es llegeixi sempre). */
  private numero(p: any, x: number, y: number, fons: string): void {
    let t = this.nums.get(p.id);
    if (!t) { t = this.scene.add.text(0, 0, '', estilText(8, COL.blanc, { strokeThickness: 0 })).setOrigin(0.5).setDepth(60); this.nums.set(p.id, t); }
    const c = hexN(fons), clar = 0.299 * ((c >> 16) & 255) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255) > 150;
    t.setText(String(p.number)).setColor(clar ? '#14121f' : '#ffffff').setPosition(x, y + 0.5).setVisible(true);
  }

  private t(id: string, x: number, y: number, s: string, mida = 8, col: string = COL.blanc, ox = 0, oy = 0.5): void {
    let o = this.txt.get(id);
    if (!o) { o = this.scene.add.text(0, 0, '', estilText(mida, col)).setDepth(60); this.txt.set(id, o); }
    if ((o as any)._k !== s + col) { o.setText(s); o.setColor(col); (o as any)._k = s + col; }
    o.setPosition(x, y).setOrigin(ox, oy).setVisible(s !== '');
  }
  private boto(b: { id: string; x: number; y: number; w: number; h: number }, accent: number, pols: boolean): void {
    const dy = (this.press[b.id] || 0) > 0.4 ? 1 : 0;
    finestra(this.g, b.x, b.y + dy, b.w, b.h, pols && Math.floor(state.t * 6) % 2 ? 0xffe14a : accent);
  }

  /** Dibuixa el mapa i els controls (cada fotograma). */
  dibuixa(atenua = 0): void {
    if (!this.visible) return;
    const g = this.g; g.clear();
    for (const k in this.press) this.press[k] = Math.max(0, this.press[k] - 0.1);
    g.fillStyle(TSUBASA ? 0x000000 : 0x070a24, 1); g.fillRect(0, 352, 360, 288);
    const sup = SUPERFICIES[PISTA_ACTUAL.superficie], { x, y, w, h, k } = RADAR;
    // pista en horitzontal: tanca, parquet i marques oficials (mig, cercle, àrees 9 x 5,40, punts 5,40 / 7,40)
    g.fillStyle(0x000000, 0.4); g.fillRoundedRect(x - 3, y - 1, w + 6, h + 8, 18);
    g.fillStyle(hexN(sup.tanca.fusta), 1); g.fillRoundedRect(x - 4, y - 4, w + 8, h + 8, 3 * k + 4);   // cantonades arrodonides de 3 m (World Skate, art. 1)
    g.fillStyle(hexN(sup.terra.a), 1); g.fillRoundedRect(x, y, w, h, 3 * k);
    g.fillStyle(hexN(sup.terra.b), 0.55); for (let i = 3; i < 37; i += 2) g.fillRect(x + i * k, y + 6, k, h - 12);
    // marques oficials d'hoquei patins (World Skate, art. 2 «Rink markings»): mig, cercle central de 3 m radi + punt, àrea de penal de 9 x 5,40 m
    // des de la tanca del fons, línia de gol de 1,70 m a 3 m del fons amb la semicircumferència del porter, punt de penal a 5,40 m i de lliure directe a 7,40 m del centre de la línia de gol
    g.lineStyle(1.5, 0xffffff, 0.95);
    g.lineBetween(x + w / 2, y, x + w / 2, y + h); g.strokeCircle(x + w / 2, y + h / 2, 3 * k); g.fillStyle(0xffffff, 1); g.fillCircle(x + w / 2, y + h / 2, 2);
    for (const dreta of [false, true]) {
      const gx = x + (dreta ? 37 : 3) * k, s = dreta ? -1 : 1, cy = y + 10 * k, fons = dreta ? x + w : x;
      g.strokeRect(dreta ? fons - 5.4 * k : fons, y + 5.5 * k, 5.4 * k, 9 * k);                                  // àrea de penal (des de la tanca del fons)
      g.lineBetween(gx, cy - 0.85 * k, gx, cy + 0.85 * k);                                                       // línia de gol: només entre els dos pals
      g.beginPath(); g.arc(gx, cy, 0.85 * k, dreta ? Math.PI / 2 : -Math.PI / 2, dreta ? Math.PI * 1.5 : Math.PI / 2); g.strokePath();   // zona de protecció del porter
      g.fillStyle(0xffffff, 1); g.fillCircle(gx + s * 5.4 * k, cy, 2); g.fillCircle(gx + s * 7.4 * k, cy, 2);
      g.fillStyle(dreta ? 0xff4d5e : 0x58a8ff, 0.9); g.fillRoundedRect(dreta ? gx : gx - 0.9 * k, y + (10 - 0.85) * k, 0.9 * k, 1.7 * k, 1.5);
    }
    const b = state.ball, c = b.carrier;
    if (c && !c.keeper && state.mode === 'PATINATGE') { // zona d'enfrontament i avís de perill
      const q = ptRadar(c.x, c.y), o = rivalProper(c), prop = o ? dist(o, c) : 99, pe = prop < tune.duel_radius * 2.4;
      g.lineStyle(1.5, pe ? (Math.floor(state.t * 8) % 2 ? 0xff5050 : 0xffd23f) : 0xffffff, pe ? 1 : 0.35); g.strokeCircle(q.x, q.y, tune.duel_radius * k);
    }
    if (state.target && state.ctrl) { const q = ptRadar(state.target.x, state.target.y), r = 5 + (Math.floor(state.t * 6) % 2) * 2; g.lineStyle(2, 0x35c4ff, 1); g.strokeCircle(q.x, q.y, r); g.lineBetween(q.x - r - 3, q.y, q.x + r + 3, q.y); g.lineBetween(q.x, q.y - r - 3, q.x, q.y + r + 3); }
    if (!b.carrier && b.recv) { const a = ptRadar(b.x, b.y), z = ptRadar(b.recv.x, b.recv.y); g.lineStyle(2, 0x5ee08a, 0.9); g.lineBetween(a.x, a.y, z.x, z.y); }
    // jugadors: fitxes rodones del color de l'equip (el porter, més clar); el que controles té un anell blau i una fletxa
    for (const p of state.players) {
      if (p.out || p.bench) { this.nums.get(p.id)?.setVisible(false); continue; }
      const q = ptRadar(p.x, p.y), kit = state.teams[p.team].kit, ctl = p === state.ctrl && state.mode === 'PATINATGE';
      if (ctl) { g.lineStyle(2.5, 0x35c4ff, 1); g.strokeCircle(q.x, q.y, 12 + (Math.floor(state.t * 6) % 2)); g.fillStyle(0x35c4ff, 1); g.fillTriangle(q.x, q.y - 15, q.x - 5, q.y - 22, q.x + 5, q.y - 22); }
      g.fillStyle(0x000000, 0.4); g.fillCircle(q.x + 1, q.y + 2, 8.5);
      const colFitxa = p.keeper ? kit.keeper : kit.shirt;
      g.fillStyle(hexN(colFitxa), 1); g.fillCircle(q.x, q.y, 8.5); g.lineStyle(2, 0xffffff, 1); g.strokeCircle(q.x, q.y, 8.5); this.numero(p, q.x, q.y, colFitxa);
      if (p.stun > 0 && Math.floor(state.t * 10) % 2) { g.fillStyle(0xffe14a, 1); g.fillCircle(q.x - 4, q.y - 12, 1.6); g.fillCircle(q.x + 4, q.y - 12, 1.6); }
    }
    const pb = ptRadar(b.x, b.y); g.fillStyle(0x000000, 1); g.fillCircle(pb.x, pb.y, 4.4); g.fillStyle(0xffffff, 0.5); g.fillCircle(pb.x - 1.2, pb.y - 1.2, 1.1);
    if (atenua > 0) { g.fillStyle(0x070a24, atenua); g.fillRect(0, 352, 360, 288); }
    const el = state.eligeixCompany;
    if (el) { // elecció del company de la passada: els companys s'il·luminen al mapa i es trien tocant-los
      this.amagaTextos(false); // en triar el company els números es veuen
      for (const p of jugadorsPista(el.d.att.team)) {
        if (p === el.d.att) continue;
        const q = ptRadar(p.x, p.y), o = rivalProper(p), marcat = !!o && dist(o, p) < 3, r = 15 + (Math.floor(state.t * 6) % 2) * 2;
        g.lineStyle(3, marcat ? 0xffb43b : 0x5ee08a, 1); g.strokeCircle(q.x, q.y, r); g.fillStyle(marcat ? 0xffb43b : 0x5ee08a, 0.25); g.fillCircle(q.x, q.y, r);
      }
      const a = ptRadar(el.d.att.x, el.d.att.y); g.lineStyle(2, 0xffffff, 0.9); g.strokeCircle(a.x, a.y, 13);
      finestra(g, 6, 546, 348, 88, 0x5ee08a);
      this.t('hint', 138, 570, T.triaCompany, 9, COL.verd, 0.5); this.t('hintC', 138, 598, 'verd = lliure · taronja = marcat', 7, COL.gris, 0.5);
      finestra(g, BOTO_ENRERE.x, BOTO_ENRERE.y, BOTO_ENRERE.w, BOTO_ENRERE.h, 0x8890c0); this.t('enrere', BOTO_ENRERE.x + BOTO_ENRERE.w / 2, BOTO_ENRERE.y + 15, 'ENRERE', 7, COL.blanc, 0.5);
      return;
    }
    if (state.mode !== 'PATINATGE') { this.amagaTextos(false); return; }   // els números de les fitxes es veuen sempre; només s'amaguen els textos dels controls

    // controls: jugador (només el nom i l'energia), botó d'acció gran i pausa
    const cc = state.ctrl, tm0 = state.teams[0], tm1 = state.teams[1];
    finestra(g, 6, 546, 156, 88, cc ? hexN(tm0.kit.shirt) : 0xffffff);
    if (cc) {
      this.t('cNom', MARGE + 10, 562, cc.name.toUpperCase().slice(0, 11), 9, COL.groc); this.t('cEn', MARGE + 10, 581, T.energy.toUpperCase(), 7, COL.blau);
      barra(g, MARGE + 10, 591, 120, 9, cc.stamina / cc.maxStamina);
      const f0 = tm0.fouls, f1 = tm1.fouls; this.t('fal', MARGE + 10, 608, `${T.fouls.toLowerCase()} ${f0}/${proximaFalta(f0)} · ${f1}/${proximaFalta(f1)}`, 7, COL.gris);
    }
    const teva = state.ball.carrier === cc && cc && rivalProper(cc) && dist(rivalProper(cc), cc) < 5, rival = c && c.team === 1 && cc && dist(c, cc) < 5;
    this.boto(BOTONS.act, 0xff5470, !!(teva || rival)); this.t('act', BOTONS.act.x + BOTONS.act.w / 2, BOTONS.act.y + 28, T.action, 11, COL.blanc, 0.5);
    this.boto(BOTONS.pau, 0x8890c0, false); this.t('pau', BOTONS.pau.x + BOTONS.pau.w / 2, BOTONS.pau.y + 13, T.pause, 7, COL.gris, 0.5);
  }
}
