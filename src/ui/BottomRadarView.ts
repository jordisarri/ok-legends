// Meitat inferior en patinatge: un MAPA gran en horitzontal (com la vista de dalt: l'equip de l'usuari ataca cap a
// la dreta) i, sota, el quadre del jugador que controles (dorsal, nom, energia amb degradat). Cada fitxa porta el
// número del jugador. Tocar o arrossegar pel mapa mou el jugador cap a aquell punt; un toc net és ACCIÓ.
// També dibuixa l'elecció de company de la passada (anells verds lliures, taronja amb triangle si el rival el marca).
import * as Phaser from 'phaser';
import { TSUBASA } from '../look';
import { panellFusta } from './Fusta';
import { COL, TEXT_MIN, MARGE, BAIX_Y, estilText, estilUI, finestra, barra, botoTallat, franja } from './Estil';
import { state, tune } from '../core/rt';
import { rivalProper, dist, jugadorsPista } from '../core/MatchEngine';
import { rivalTallaPassada, companysEleccio } from '../core/consultes';
import { ACT } from '../data/accions';
import { accioPossible } from '../core/MenuModels';
import { T } from '../i18n/ca';
import { SUPERFICIES, PISTA_ACTUAL } from '../data/pistes';
import { ptr } from '../input';

/** Mapa: 7,7 píxels per metre; la seva vora (4 px) queda dins la zona segura (a MARGE de les vores); la pista de 40 m va d'esquerra (la teva porteria) a dreta (la del rival). */
export const RADAR = { x: MARGE + 4, y: BAIX_Y + 2, w: 308, h: 154, k: 7.7 };
/** Posició de la pista (x = amplada 0..20, y = llargada 0..40) al mapa: l'atac de l'usuari (y → 0) va cap a la dreta. */
export const ptRadar = (x: number, y: number) => ({ x: RADAR.x + (40 - y) * RADAR.k, y: RADAR.y + x * RADAR.k });
export const metresDeRadar = (px: number, py: number) => ({ x: (py - RADAR.y) / RADAR.k, y: 40 - (px - RADAR.x) / RADAR.k });
export const dinsRadar = (px: number, py: number) => px >= RADAR.x - 4 && px <= RADAR.x + RADAR.w + 4 && py >= RADAR.y - 4 && py <= RADAR.y + RADAR.h + 4;
/** Botó «Enrere» de l'elecció de company: gran (98 x 46) i dins la zona tàctil còmoda del quadre inferior. */
export const BOTO_ENRERE = { id: 'enrere', x: 246, y: 568, w: 98, h: 46 };
export const dinsBoto = (b: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
export const proximaFalta = (f: number): number => (f < tune.free_hit_from ? tune.free_hit_from : tune.free_hit_from + Math.ceil((f - tune.free_hit_from + 1) / tune.free_hit_every) * tune.free_hit_every);
const hexN = (s: string): number => parseInt(s.replace('#', ''), 16);
const clarCol = (c: number): boolean => 0.299 * ((c >> 16) & 255) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255) > 150;

export class BottomRadarView {
  private g: Phaser.GameObjects.Graphics;
  private txt = new Map<string, Phaser.GameObjects.Text>();
  private visible = true;
  private nums = new Map<number, Phaser.GameObjects.Text>();
  private press: Record<string, number> = {};
  private entra = 1;   // 0..1: entrada suau (fosa) cada cop que el mapa torna a ser visible

  constructor(private scene: Phaser.Scene) { this.g = scene.add.graphics().setDepth(50); }

  premBoto(id: string): void { this.press[id] = 1; }
  mostra(v: boolean): void { if (v && !this.visible) this.entra = 0; this.visible = v; this.g.setVisible(v); if (!v) this.amagaTextos(); }
  amagaTextos(numeros = true): void { for (const t of this.txt.values()) t.setVisible(false); if (numeros) for (const t of this.nums.values()) t.setVisible(false); }
  /** Número del jugador al centre de la seva fitxa del mapa (blanc o fosc segons el color de la samarreta, perquè es llegeixi sempre). */
  private numero(p: any, x: number, y: number, fons: string): void {
    let t = this.nums.get(p.id);
    if (!t) { t = this.scene.add.text(0, 0, '', estilText(8, COL.blanc, { strokeThickness: 0 })).setOrigin(0.5).setDepth(60); this.nums.set(p.id, t); }
    t.setText(String(p.number)).setColor(clarCol(hexN(fons)) ? '#14121f' : '#ffffff').setPosition(x, y + 0.5).setVisible(true).setAlpha(this.entra);
  }

  /** Text amb nom: es crea un cop i es reposiciona (mida en píxels exactes, Rajdhani negreta). */
  private t(id: string, x: number, y: number, s: string, px = 12, col: string = COL.blanc, ox = 0, oy = 0.5): void {
    let o = this.txt.get(id);
    if (!o) { o = this.scene.add.text(0, 0, '', estilUI(px, col)).setDepth(60); this.txt.set(id, o); }
    px = Math.max(TEXT_MIN, px);   // mai per sota de la mida mínima llegible al mòbil
    if ((o as any)._k !== s + col + px) { o.setText(s); o.setColor(col); o.setFontSize(px); (o as any)._k = s + col + px; }
    o.setPosition(x, y).setOrigin(ox, oy).setVisible(s !== '').setAlpha(this.entra);
  }

  /** Pista: tanca, parquet, zones i marques oficials. */
  private pista(g: Phaser.GameObjects.Graphics): void {
    const sup = SUPERFICIES[PISTA_ACTUAL.superficie], { x, y, w, h, k } = RADAR;
    g.fillStyle(0x000000, 0.45); g.fillRoundedRect(x - 3, y - 1, w + 6, h + 8, 18);
    g.fillStyle(hexN(sup.tanca.color), 1); g.fillRoundedRect(x - 4, y - 4, w + 8, h + 8, 3 * k + 4);   // cantonades arrodonides de 3 m (World Skate, art. 1)
    g.lineStyle(1.5, 0xffffff, 0.85); g.strokeRoundedRect(x - 4, y - 4, w + 8, h + 8, 3 * k + 4);
    g.fillStyle(hexN(sup.terra.a), 1); g.fillRoundedRect(x, y, w, h, 3 * k);
    g.fillStyle(hexN(sup.terra.b), 0.55); for (let i = 3; i < 37; i += 2) g.fillRect(x + i * k, y + 6, k, h - 12);
    // zones: terç defensiu en blau tènue i terç d'atac en vermell tènue; àrees de penal ressaltades
    g.fillStyle(0x2d6cdf, 0.1); g.fillRect(x + 3 * k, y + 2, 11.3 * k, h - 4); g.fillStyle(0xd7263d, 0.1); g.fillRect(x + 25.7 * k, y + 2, 11.3 * k, h - 4);
    for (const dreta of [false, true]) { const gx = x + (dreta ? 37 : 3) * k; g.fillStyle(dreta ? 0xd7263d : 0x2d6cdf, 0.16); g.fillRect(dreta ? gx - 5.4 * k : gx, y + 5.5 * k, 5.4 * k, 9 * k); }
    // marques oficials d'hoquei patins (World Skate, art. 2 «Rink markings»): mig, cercle central de 3 m radi + punt, àrea de penal de 9 x 5,40 m
    // des de la línia de gol (a 3 m del fons) amb la semicircumferència del porter, punt de penal a 5,40 m i de lliure directe a 7,40 m del centre de la línia de gol
    g.lineStyle(1.5, 0xffffff, 0.92);
    g.lineBetween(x + w / 2, y, x + w / 2, y + h); g.strokeCircle(x + w / 2, y + h / 2, 3 * k); g.fillStyle(0xffffff, 1); g.fillCircle(x + w / 2, y + h / 2, 2);
    for (const dreta of [false, true]) {
      const gx = x + (dreta ? 37 : 3) * k, s = dreta ? -1 : 1, cy = y + 10 * k;
      g.strokeRect(dreta ? gx - 5.4 * k : gx, y + 5.5 * k, 5.4 * k, 9 * k);                                      // àrea de penal: 9 m d'ample, 5,40 m des de la línia de gol (a 3 m de la tanca)
      g.beginPath(); g.arc(gx, cy, 1.7 * k, dreta ? Math.PI / 2 : -Math.PI / 2, dreta ? Math.PI * 1.5 : Math.PI / 2); g.strokePath();   // zona de protecció del porter (semicercle dins l'àrea)
      g.fillStyle(0xffffff, 1); g.fillCircle(gx + s * 5.4 * k, cy, 2); g.fillCircle(gx + s * 7.4 * k, cy, 2);
      // porteria: bloc de color amb xarxa
      const px = dreta ? gx : gx - 0.9 * k, py = y + (10 - 0.85) * k, pw = 0.9 * k, ph = 1.7 * k;
      g.fillStyle(dreta ? 0xff4d5e : 0x58a8ff, 1); g.fillRoundedRect(px, py, pw, ph, 1.5); g.lineStyle(1, 0xffffff, 0.9); g.strokeRoundedRect(px, py, pw, ph, 1.5);
      g.lineStyle(1, 0xffffff, 0.45); for (let i = 1; i < 4; i++) g.lineBetween(px + 1, py + (ph * i) / 4, px + pw - 1, py + (ph * i) / 4);
      g.lineStyle(1.5, 0xffffff, 0.92);
    }
  }

  /** Fitxa d'un jugador: ombra, anell blanc, color de l'equip, reflex i número. */
  private fitxa(g: Phaser.GameObjects.Graphics, p: any, ctl: boolean): void {
    const q = ptRadar(p.x, p.y), kit = state.teams[p.team].kit, col = p.keeper ? kit.keeper : kit.shirt;
    if (ctl) { const pul = Math.floor(state.t * 6) % 2; g.fillStyle(0x35c4ff, 0.18); g.fillCircle(q.x, q.y, 14 + pul); g.lineStyle(2.5, 0x35c4ff, 1); g.strokeCircle(q.x, q.y, 12 + pul); }
    g.fillStyle(0x000000, 0.4); g.fillCircle(q.x + 1, q.y + 2.2, 8.7);
    g.fillStyle(0xffffff, 1); g.fillCircle(q.x, q.y, 9);
    g.fillStyle(hexN(col), 1); g.fillCircle(q.x, q.y, 7.4);
    g.fillStyle(0xffffff, 0.22); g.fillCircle(q.x - 2, q.y - 2.6, 3.6);   // reflex
    g.lineStyle(1, 0x000000, 0.35); g.strokeCircle(q.x, q.y, 7.4);
    this.numero(p, q.x, q.y, col);
    if (p.stun > 0 && Math.floor(state.t * 10) % 2) { g.fillStyle(0xffe14a, 1); g.fillCircle(q.x - 4, q.y - 13, 1.6); g.fillCircle(q.x + 4, q.y - 13, 1.6); }
  }

  /** Dibuixa el mapa i els controls (cada fotograma). */
  dibuixa(atenua = 0): void {
    if (!this.visible) return;
    const g = this.g; g.clear(); this.amagaTextos(false);
    this.entra = Math.min(1, this.entra + 0.12); g.setAlpha(this.entra);
    for (const k in this.press) this.press[k] = Math.max(0, this.press[k] - 0.1);
    if (TSUBASA) panellFusta(g, 0, 352, 360, 288);   // la tanca del pavelló (ui/Fusta.ts)
    else { g.fillGradientStyle(0x0a1030, 0x0a1030, 0x000000, 0x000000, 1); g.fillRect(0, 352, 360, 288); }
    const { k } = RADAR;
    this.pista(g);
    const b = state.ball, c = b.carrier;
    if (c && !c.keeper && state.mode === 'PATINATGE') { // zona d'enfrontament i avís de perill
      const q = ptRadar(c.x, c.y), o = rivalProper(c), prop = o ? dist(o, c) : 99, pe = prop < tune.duel_radius * 2.4, cc = pe ? (Math.floor(state.t * 8) % 2 ? 0xff5050 : 0xffd23f) : 0xffffff;
      if (pe) { g.fillStyle(cc, 0.12); g.fillCircle(q.x, q.y, tune.duel_radius * k); }
      g.lineStyle(1.5, cc, pe ? 1 : 0.35); g.strokeCircle(q.x, q.y, tune.duel_radius * k);
    }
    if (state.target && state.ctrl) { // punta de fletxa que indica la direcció cap a on patina el jugador (al voltant de la fitxa)
      const q0 = ptRadar(state.ctrl.x, state.ctrl.y), q1 = ptRadar(state.target.x, state.target.y), dx = q1.x - q0.x, dy = q1.y - q0.y, d = Math.hypot(dx, dy);
      if (d > 1) {
        const ux = dx / d, uy = dy / d, nx = -uy, ny = ux, pul = (Math.floor(state.t * 6) % 2) * 2, bx = q0.x + ux * (17 + pul), by = q0.y + uy * (17 + pul);
        g.fillStyle(0x35c4ff, 1); g.lineStyle(1.5, 0xffffff, 1);
        g.fillTriangle(bx + ux * 9, by + uy * 9, bx - ux * 3 + nx * 7, by - uy * 3 + ny * 7, bx - ux * 3 - nx * 7, by - uy * 3 - ny * 7);
      }
    }
    if (!b.carrier && b.recv) { const a = ptRadar(b.x, b.y), z = ptRadar(b.recv.x, b.recv.y); g.lineStyle(2.5, 0x5ee08a, 0.9); g.lineBetween(a.x, a.y, z.x, z.y); }
    // jugadors: fitxes rodones del color de l'equip (el porter, el seu color); el que controles té un anell blau i una fletxa
    for (const p of state.players) {
      if (p.out || p.bench) { this.nums.get(p.id)?.setVisible(false); continue; }
      this.fitxa(g, p, p === state.ctrl && state.mode === 'PATINATGE');
    }
    const pb = ptRadar(b.x, b.y); g.fillStyle(0x000000, 0.35); g.fillCircle(pb.x + 1, pb.y + 2, 4.6); g.fillStyle(0xffffff, 1); g.fillCircle(pb.x, pb.y, 5); g.fillStyle(0x000000, 1); g.fillCircle(pb.x, pb.y, 3.8); g.fillStyle(0xffffff, 0.55); g.fillCircle(pb.x - 1.2, pb.y - 1.2, 1.1);
    if (atenua > 0) { g.fillStyle(0x070a24, atenua); g.fillRect(0, 352, 360, 288); }
    const el = state.eligeixCompany;
    if (el) { this.companys(g, el); return; }
    if (state.mode !== 'PATINATGE') { this.amagaTextos(false); return; }   // els números de les fitxes es veuen sempre; només s'amaguen els textos dels controls
    this.quadreJugador(g);
  }

  /** Elecció del company de la passada: els companys s'il·luminen al mapa; verd = camí lliure, taronja amb triangle = un rival el pot tallar. */
  private companys(g: Phaser.GameObjects.Graphics, el: any): void {
    const a0 = ptRadar(el.d.att.x, el.d.att.y);
    const paret = !!ACT[el.id].wall;
    for (const p of companysEleccio(el.d.att, paret)) {
      const q = ptRadar(p.x, p.y), marcat = !paret && !!rivalTallaPassada(el.d.att, p, tune.intercepta_radi), r = 15 + (Math.floor(state.t * 6) % 2) * 2, col = marcat ? 0xffb43b : 0x5ee08a;   // taronja: un rival és a la línia de passada i la pot tallar; verd: camí net
      g.lineStyle(2.5, col, 0.6); g.lineBetween(a0.x, a0.y, q.x, q.y);
      g.fillStyle(col, 0.25); g.fillCircle(q.x, q.y, r); g.lineStyle(3, col, 1); g.strokeCircle(q.x, q.y, r);
      if (marcat) { // forma, no només color: triangle d'avís al damunt
        g.fillStyle(0xffb43b, 1); g.fillTriangle(q.x, q.y - r - 11, q.x - 6, q.y - r - 1, q.x + 6, q.y - r - 1); g.lineStyle(1, 0x14121f, 1); g.strokeTriangle(q.x, q.y - r - 11, q.x - 6, q.y - r - 1, q.x + 6, q.y - r - 1);
        g.fillStyle(0x14121f, 1); g.fillRect(q.x - 0.7, q.y - r - 8, 1.4, 3.6); g.fillRect(q.x - 0.7, q.y - r - 3.6, 1.4, 1.4);
      }
      if (p === el.sel) { g.lineStyle(4, 0xffffff, 1); g.strokeCircle(q.x, q.y, r + 6); }   // el company triat amb el teclat
    }
    g.lineStyle(2, 0xffffff, 0.9); g.strokeCircle(a0.x, a0.y, 13);
    // quadre inferior: instrucció, llegenda amb formes i botó Enrere gran
    finestra(g, 6, 546, 348, 88, 0x5ee08a);
    this.t('hint', MARGE + 2, 565, T.triaCompany, 15, COL.verd, 0, 0.5);
    g.lineStyle(3, 0x5ee08a, 1); g.strokeCircle(MARGE + 8, 589, 6); g.fillStyle(0x5ee08a, 0.3); g.fillCircle(MARGE + 8, 589, 6);
    this.t('hintL', MARGE + 20, 589, 'lliure', 11, COL.verd, 0, 0.5);
    g.fillStyle(0xffb43b, 1); g.fillTriangle(MARGE + 78, 582, MARGE + 71, 595, MARGE + 85, 595); g.fillStyle(0x14121f, 1); g.fillRect(MARGE + 77.3, 586, 1.4, 4.5);
    this.t('hintM', MARGE + 92, 589, 'marcat', 11, COL.groc, 0, 0.5);
    this.t('hintC', MARGE + 2, 609, 'fletxes + Enter', 9, COL.gris, 0, 0.5);
    const B = BOTO_ENRERE, premut = ptr.down && dinsBoto(B, ptr.x, ptr.y), dy = botoTallat(g, B.x, B.y, B.w, B.h, 0x8890c0, premut ? 'premut' : 'normal');
    iconaFletxa(g, B.x + 20, B.y + B.h / 2 + dy);
    this.t('enrere', B.x + 62, B.y + B.h / 2 + dy, T.back.replace('<', '').trim().toUpperCase(), 15, COL.blanc, 0.5);
  }

  /** Quadre del jugador que controles: dorsal en etiqueta inclinada del color de l'equip, nom gran i energia amb degradat. */
  private quadreJugador(g: Phaser.GameObjects.Graphics): void {
    const cc = state.ctrl, kit = hexN(state.teams[0].kit.shirt);
    finestra(g, 6, 546, 348, 88, cc ? kit : 0xffffff);
    if (!cc) return;
    // etiqueta del dorsal
    franja(g, MARGE - 2, 556, 48, 30, 0xffffff, 1, 8); franja(g, MARGE - 0.5, 557.5, 45, 27, kit, 1, 7);
    this.t('cNum', MARGE + 22, 571.5, String(cc.number), 22, clarCol(kit) ? '#14121f' : '#ffffff', 0.5, 0.5);
    (this.txt.get('cNum') as any)?.setStroke(clarCol(kit) ? '#ffffff' : '#05070f', 2);
    this.t('cNom', MARGE + 56, 571, cc.name.toUpperCase().slice(0, 16), 20, COL.groc, 0, 0.5);
    // indicador de pilota: bola amb anell que batega quan es pot actuar (tocar = acció)
    if (state.ball.carrier === cc) {
      const bx = 328, by = 571, pul = 0.5 + 0.5 * Math.sin(state.t * 6);
      g.lineStyle(2, 0xffe14a, 0.35 + 0.55 * pul); g.strokeCircle(bx, by, 11 + 2 * pul); g.fillStyle(0xffffff, 1); g.fillCircle(bx, by, 7.5); g.fillStyle(0x000000, 1); g.fillCircle(bx, by, 6.2); g.fillStyle(0xffffff, 0.55); g.fillCircle(bx - 2, by - 2, 1.5);
    }
    this.t('cEn', MARGE + 2, 598, T.energy.toUpperCase(), 11, COL.blau, 0, 0.5);
    this.t('cVal', 338, 598, `${Math.round(cc.stamina)} / ${Math.round(cc.maxStamina)}`, 11, COL.blanc, 1, 0.5);
    barra(g, MARGE, 607, 316, 15, cc.stamina / cc.maxStamina);
  }
}

/** Fletxa cap a l'esquerra (icona del botó Enrere). */
function iconaFletxa(g: Phaser.GameObjects.Graphics, cx: number, cy: number): void {
  g.fillStyle(0xffffff, 1); g.fillTriangle(cx - 7, cy, cx + 3, cy - 8, cx + 3, cy + 8); g.fillRect(cx + 1, cy - 3, 8, 6);
}
