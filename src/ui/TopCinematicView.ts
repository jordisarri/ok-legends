// Meitat superior (55%): el visor cinemàtic. Segueix la composició de Captain Tsubasa: en patinatge,
// una vista lateral amb el portador i un o dos rivals (sense grades); en un duel i en les jugades,
// plans de manga partits en quadres: el xutador en un quadre, el porter en un altre (mai junts),
// defenses d'esquena grans en primer pla, cares en primer pla, línies de velocitat i impactes.
import * as Phaser from 'phaser';
import { W, TOP_H, COL, estilText, seg, suau, surt, rebot, hashN } from './Estil';
import { state } from '../core/rt';
import { ACT } from '../data/accions';
import { T } from '../i18n/ca';
import { avant } from '../core/types';
import { jugadorsPista } from '../core/MatchEngine';
import { PanelSlot } from './PanelSlot';
import { clauAnim, nFrames } from './Art';
import { Juice } from './Juice';
import { so } from './Sfx';

const SOL = 300;                              // línia de terra dels peus als quadres amb pista
const OBJ_XUT: Record<string, [number, number]> = { x_pala: [150, 286], x_cullera: [322, 172], x_fuetada: [236, 226], x_revers: [170, 232], x_pati: [236, 280] };
const RECT = (x: number, y: number, w: number, h: number): number[] => [x, y, w, h];

export class TopCinematicView {
  readonly slots: PanelSlot[];
  constructor(private scene: Phaser.Scene, private juice: Juice) { this.slots = [0, 1, 2, 3].map(i => new PanelSlot(scene, i)); }

  /** Quin personatge d'art correspon a un jugador del nucli. */
  private pers(p: any): string { return p.keeper ? 'porter' : (p.team === 0 ? 'alpicat' : 'rival'); }
  private tint(p: any): number | undefined { return p.keeper && p.team === 1 ? 0x9fe0ff : undefined; }
  private fr(nom: string, p01: number): number { return Math.min(nFrames(nom) - 1, Math.max(0, Math.floor(p01 * nFrames(nom)))); }
  /** Dibuixa un jugador (sprite d'animació) en un quadre. */
  private fig(S: PanelSlot, id: string, p: any, nom: string, frame: number, x: number, y: number, o: any = {}): any {
    const clau = clauAnim(this.pers(p), nom);
    if (!this.scene.textures.exists(clau)) return null;
    return S.sprite(id, clau, frame, x, y, { tint: this.tint(p), ...o });
  }
  private retrat(S: PanelSlot, id: string, p: any, x: number, y: number, o: any = {}): void {
    const clau = this.pers(p) + '_portrait_g';
    if (this.scene.textures.exists(clau)) S.imatge(id, clau, x, y, { tint: this.tint(p), ...o });
  }
  private esquena(S: PanelSlot, id: string, p: any, x: number, y: number, o: any = {}): void {
    let clau = (p.team === 0 ? 'alpicat' : 'rival') + '_esquena_g';
    if (!this.scene.textures.exists(clau)) clau = 'rival_esquena_g';
    if (this.scene.textures.exists(clau)) S.imatge(id, clau, x, y, { oy: 1, ...o });
  }
  private layout(rs: number[][]): void {
    this.slots.forEach((S, i) => { if (rs[i]) S.rect(rs[i][0], rs[i][1], rs[i][2], rs[i][3]); else S.amaga(); S.comenca(); });
  }
  /** Línies de velocitat horitzontals o radials que parpellegen a 12 fps. */
  private velocitat(S: PanelSlot, intensitat: number, col = 0xffffff): void {
    const g = S.gFront, fr = Math.floor(state.t * 12);
    g.fillStyle(col, 0.8);
    for (let i = 0; i < 14 * intensitat; i++) { const y = hashN(i * 3.1 + fr) * S.h, x = hashN(i * 7.7 + fr * 2) * S.w, l = 30 + hashN(i + fr) * 110; g.fillRect(S.ox + Math.round(x), Math.round(y), Math.round(l), 1 + (i % 2)); }
  }
  private text(S: PanelSlot, id: string, s: string, x: number, y: number, mida: number, col: string, o: any = {}): void { S.text(id, s, x, y, mida, col, o); }

  /** Dibuixa el visor segons el mode del partit. */
  actualitza(): void {
    const off = this.juice.off, z = 1 + this.juice.zoom;
    if (state.mode === 'CINEMATICA' && state.cine) this.cine(state.cine);
    else if (state.mode === 'DUEL' && state.duel && state.duel.att) this.duel();
    else this.patinatge();
    for (const S of this.slots) S.mou(off.x, off.y, z);
  }

  // ---------------------------------------------------------------- patinatge: un sol quadre
  private patinatge(): void {
    this.layout([RECT(0, 0, W, TOP_H)]);
    const S = this.slots[0], b = state.ball;
    let c = b.carrier; if (!c) { let bd = 1e9; for (const p of state.players) { if (p.out || p.bench) continue; const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < bd) { bd = d; c = p; } } }
    if (!c) return;
    const vel = Math.hypot(c.vx, c.vy), eq = c.team, fa = avant(eq);
    S.fons('pista', { scroll: state.scroll });
    // com a Tsubasa: només el portador i els rivals que són a prop (un o dos), mai tot l'equip
    const rivals = jugadorsPista(1 - eq).map((p: any) => ({ p, rel: (p.y - c.y) * fa, lat: p.x - c.x })).filter((o: any) => o.rel > -4 && o.rel < 9).sort((a: any, b2: any) => a.rel - b2.rel).slice(0, 2);
    rivals.forEach((o: any, i: number) => {
      const x = 215 + Math.max(0, o.rel) * 16, esc = 0.8 - Math.abs(o.lat) * 0.012;
      this.fig(S, 'riv' + i, o.p, 'patina', Math.floor(state.t * (6 + vel * 2)) % 12, Math.min(330, x), SOL - 22 - Math.abs(o.lat) * 1.5, { s: Math.max(0.55, esc), flip: o.rel > 0.5 });
    });
    const cadencia = 4 + vel * 3.2;
    if (vel > 0.8) this.fig(S, 'car', c, 'patina', Math.floor(state.t * cadencia) % 12, 100, SOL + Math.sin(state.t * 14) * 1, { s: 0.95 });
    else this.fig(S, 'car', c, 'idle', Math.floor(state.t * 6) % 12, 100, SOL, { s: 0.95 });
    if (b.carrier) S.imatge('bola', 'bola', 168 + Math.sin(state.t * 13) * 2, SOL - 6 - Math.abs(Math.sin(state.t * 8)) * 3, { s: 1.5, z: 12 });
    if (vel > 2.5) this.velocitat(S, Math.min(1, (vel - 2.5) / 3), 0xffffff);
    this.text(S, 'pos', `${T.possession}: ${state.teams[eq].name}`.toUpperCase().slice(0, 28), 180, 338, 8, COL.blanc, { z: 300 });
  }

  // ---------------------------------------------------------------- duel: cara a cara
  private duel(): void {
    const d = state.duel; this.layout([RECT(0, 0, 178, TOP_H), RECT(182, 0, 178, TOP_H)]);
    const [A, B] = this.slots, t = state.t, intro = state.introT > 0;
    A.fons('radial', { rot: t * 0.3 }); B.fons('linies', { scroll: Math.floor(t * 12) * 41 });
    this.retrat(A, 'rA', d.att, 89 + (intro ? (state.introT * 40) : 0), 208, { s: 1.4 + (intro ? 0.2 : 0) });
    if (d.def) this.retrat(B, 'rB', d.def, 89 - (intro ? (state.introT * 40) : 0), 208, { s: 1.4, flip: true });
    this.text(A, 'nA', d.att.name.toUpperCase(), 89, 62, 8, COL.groc, { z: 300 });
    if (d.def) this.text(B, 'nB', d.def.name.toUpperCase(), 89, 62, 8, COL.groc, { z: 300 });
    this.text(B, 'vs', 'VS', -4, 176, 16, COL.roig, { z: 400, s: rebot(Math.min(1, t * 3 % 1 + 0.3)) });
  }

  // ---------------------------------------------------------------- cinemàtiques
  private cine(c: any): void {
    if (c.kind === 'goal') return this.cineGol(c);
    if (c.kind === 'banner') return this.cineBanner(c);
    this.disparadors(c);
    if (c.kind === 'dribble') this.cineRegat(c); else if (c.kind === 'pass') this.cinePassada(c); else this.cineXut(c);
  }
  private nomJugada(d: any): string { return ACT[d.atkAct].name.toUpperCase(); }
  /** Cartell de resultat gran i amb rebot al quadre. */
  private resultat(S: PanelSlot, d: any, t: number, y: number): void {
    const txt = (T.res[d.clauRes] || '').toUpperCase(), guany = d.win && !d.foul || d.clauRes === 'goal', col = d.clauRes === 'anul' || d.foul ? COL.or : (guany ? COL.verd : COL.roig);
    this.text(S, 'res', txt, S.w / 2, y, txt.length > 16 ? 8 : 16, col, { z: 500, s: rebot(seg(t, 1.9, 2.2)), estil: { strokeThickness: 6 } });
    if (d.card) this.text(S, 'card', T.cartes[d.card], S.w / 2, y + 26, 8, d.card === 'red' ? COL.roig : COL.blau, { z: 500, s: rebot(seg(t, 2.3, 2.6)) });
  }

  private cineRegat(c: any): void {
    const d = c.d, t = c.t, att = d.att, def = d.def, A = ACT[d.atkAct], win = d.win;
    const onomat = T.ono[A.cat] || T.ono.DRIBBLE, ono = onomat[Math.floor(hashN(att.id + d.vatk) * onomat.length)];
    if (t < 0.9) { // 1) càrrega: un sol quadre amb línies blaves de velocitat
      this.layout([RECT(0, 0, W, TOP_H)]); const S = this.slots[0];
      S.fons('linies', { scroll: Math.floor(t * 14) * 53 });
      this.fig(S, 'att', att, 'ganxo', this.fr('ganxo', seg(t, 0, 0.9) * 0.55), 150, 330, { s: 1.35 });
      this.text(S, 'nom', this.nomJugada(d), 180, 58, 8, COL.groc, { z: 300 });
    } else if (t < 1.7) { // 2) xoc: cara de l'atacant, defensa d'esquena i impacte
      this.layout([RECT(0, 0, 178, TOP_H), RECT(182, 0, 178, 174), RECT(182, 178, 178, 174)]);
      const [A1, B1, C1] = this.slots, k = seg(t, 0.9, 1.7);
      A1.fons('radial', { rot: t * 1.2 }); this.retrat(A1, 'cara', att, 89, 210, { s: 1.5 + 0.2 * k });
      B1.fons('pista', { scroll: 0 }); if (def) this.esquena(B1, 'def', def, 90 + Math.sin(t * 30) * 2, 170, { s: 1.25 });
      C1.fons('color', { color: 0x14121f }); this.velocitat(C1, 1, 0xffe14a);
      this.text(C1, 'ono', ono, 90, 80, 16, COL.groc, { z: 500, angle: -8, s: rebot(seg(t, 0.95, 1.2)) * (1 - seg(t, 1.5, 1.7)) });
      this.text(C1, 'vs', `${Math.round(d.vatk)} - ${Math.round(d.vdef)}`, 90, 130, 16, COL.blanc, { z: 500, s: rebot(seg(t, 1.1, 1.4)) });
    } else if (t < 2.9) { // 3) resultat de l'acció en un quadre ample i el cartell a sota
      this.layout([RECT(0, 0, W, 210), RECT(0, 214, W, 138)]);
      const [S1, S2] = this.slots, k = suau(seg(t, 1.7, 2.9));
      S1.fons('pista', { scroll: t * 80 }); S2.fons('radial', { rot: t });
      if (win) {
        for (let i = 3; i >= 1; i--) this.fig(S1, 'gh' + i, att, 'ganxo', this.fr('ganxo', 0.9), 70 + 230 * k - i * 28, 200, { s: 0.68, alpha: 0.22 });
        this.fig(S1, 'att', att, 'ganxo', this.fr('ganxo', 0.9), 70 + 230 * k, 200, { s: 0.68 });
        if (def) this.fig(S1, 'def', def, 'cau', this.fr('cau', k), 230, 200, { s: 0.68, flip: true });
      } else {
        this.fig(S1, 'att', att, 'cau', this.fr('cau', k), 110, 200, { s: 0.68 });
        if (def) this.fig(S1, 'def', def, 'patina', Math.floor(t * 10) % 12, 250 - 60 * k, 200, { s: 0.68, flip: true });
      }
      this.resultat(S2, d, t, 69);
    } else { // 4) pla final
      this.layout([RECT(0, 0, W, TOP_H)]); const S = this.slots[0];
      S.fons('pista', { scroll: 0 });
      this.fig(S, 'att', win ? att : (def || att), win ? 'celebra' : 'patina', Math.floor(t * 8) % 12, 180, SOL, { s: 1.2, flip: !win });
      this.resultat(S, d, 2.2, 60);
    }
  }

  private cinePassada(c: any): void {
    const d = c.d, t = c.t, att = d.att, tg = d.target, def = d.def, A = ACT[d.atkAct], ok = d.win || !def;
    if (t < 0.9) {
      this.layout([RECT(0, 0, W, TOP_H)]); const S = this.slots[0];
      S.fons('linies', { scroll: Math.floor(t * 14) * 53 });
      this.fig(S, 'att', att, 'xut', this.fr('xut', seg(t, 0, 0.9) * 0.7), 160, 330, { s: 1.3 });
      this.text(S, 'nom', this.nomJugada(d), 180, 58, 8, COL.groc, { z: 300 });
    } else if (t < 2.1) { // la bola viatja: quadre ample de pista i, a sota, qui la rep o l'intercepta
      this.layout([RECT(0, 0, W, 200), RECT(0, 204, 178, 148), RECT(182, 204, 178, 148)]);
      const [S1, S2, S3] = this.slots, u = seg(t, 0.95, 1.9);
      S1.fons('pista', { scroll: t * 60 });
      let bx = 40 + 280 * u, by = SOL - 118 - 40 * Math.sin(u * Math.PI);
      if (A.bank) { if (u < 0.5) { bx = 40 + 140 * (u * 2); by = SOL - 118 - (u * 2) * 90; } else { bx = 180 + 140 * ((u - 0.5) * 2); by = SOL - 208 + ((u - 0.5) * 2) * 90; } }
      else if (!ok) bx = 40 + 190 * u;
      for (let i = 1; i <= 5; i++) S1.gFront.fillStyle(0xffffff, 0.5 - i * 0.08), S1.gFront.fillRect(S1.ox + Math.round(bx) - i * 14, Math.round(by) - 1, 10, 3);
      S1.imatge('bola', 'bola', bx, by, { s: 2, z: 20 });
      this.fig(S1, 'att', att, 'xut', this.fr('xut', 0.9), 60, SOL - 80, { s: 0.7 });
      S2.fons('radial', { rot: t }); if (tg) this.fig(S2, 'tg', tg, 'idle', Math.floor(t * 6) % 12, 90, 320, { s: 0.95 });
      S3.fons('pista', { scroll: 0 }); if (def) this.esquena(S3, 'def', def, 90, 150, { s: 1.0, angle: 6 * Math.sin(t * 9) });
    } else {
      this.layout([RECT(0, 0, W, 214), RECT(0, 218, W, 134)]); const [S1, S2] = this.slots;
      S1.fons('pista', { scroll: 0 }); S2.fons('radial', { rot: t });
      const quin = ok ? tg : def;
      if (quin) this.fig(S1, 'qui', quin, ok ? 'celebra' : 'patina', Math.floor(t * 8) % 12, 180, 206, { s: 0.8, flip: !ok });
      this.resultat(S2, d, t, 66);
    }
  }

  private porteria(S: PanelSlot, rip: { t: number; x: number; y: number } | null): void {
    const g = S.gBack, o = S.ox, x0 = 120, x1 = 340, top = 150;
    g.fillStyle(0xffffff, 0.12); g.fillRect(o + x0, top, x1 - x0, SOL - top); g.lineStyle(1, 0xffffff, 0.4);
    for (let x = x0; x <= x1; x += 10) g.lineBetween(o + x, top, o + x, SOL); for (let y = top; y <= SOL; y += 10) g.lineBetween(o + x0, y, o + x1, y);
    if (rip && rip.t > 0) { g.lineStyle(2, 0xffffff, 1 - rip.t); g.strokeCircle(o + rip.x, rip.y, 8 + rip.t * 60); }
    g.lineStyle(7, 0x14121f, 1); g.lineBetween(o + x0, SOL, o + x0, top); g.lineBetween(o + x0, top, o + x1, top); g.lineBetween(o + x1, top, o + x1, SOL);
    g.lineStyle(4, 0xff7a2a, 1); g.lineBetween(o + x0, SOL, o + x0, top); g.lineBetween(o + x0, top, o + x1, top); g.lineBetween(o + x1, top, o + x1, SOL);
  }

  private cineXut(c: any): void {
    const d = c.d, t = c.t, att = d.att, def = d.def, A = ACT[d.atkAct], base = A.base || d.atkAct, tg = OBJ_XUT[base] || [236, 240], D = d.defAct ? ACT[d.defAct] : null;
    const onomat = T.ono.SHOOT, ono = onomat[Math.floor(hashN(att.id + d.vatk) * onomat.length)];
    if (t < 0.8) { // 1) el xutador, sol, amb línies blaves
      this.layout([RECT(0, 0, W, TOP_H)]); const S = this.slots[0];
      S.fons('linies', { scroll: Math.floor(t * 14) * 53 });
      this.fig(S, 'att', att, 'xut', this.fr('xut', seg(t, 0, 0.8) * 0.5), 150, 336, { s: 1.5 });
      this.text(S, 'nom', this.nomJugada(d), 180, 58, 8, COL.groc, { z: 300 });
    } else if (t < 1.25) { // 2) cara del xutador i la bola disparada (quadres separats)
      this.layout([RECT(0, 0, 178, TOP_H), RECT(182, 0, 178, TOP_H)]); const [A1, B1] = this.slots, k = seg(t, 0.8, 1.25);
      A1.fons('radial', { rot: t * 1.4 }); this.retrat(A1, 'cara', att, 89, 214, { s: 1.6 });
      B1.fons('linies', { scroll: Math.floor(t * 20) * 71 }); this.velocitat(B1, 1);
      B1.imatge('bola', 'bola', 20 + 150 * k, 176, { s: 3 + 3 * k, z: 20 });
      this.text(B1, 'ono', ono, 89, 90, 16, COL.groc, { z: 500, angle: -8, s: rebot(seg(t, 0.85, 1.05)) });
    } else if (t < 2.05) { // 3) el porter, sol, a la seva porteria; la bola s'acosta
      this.layout([RECT(0, 0, W, TOP_H)]); const S = this.slots[0], u = seg(t, 1.25, 2.0);
      S.fons('pista', { scroll: 0 }); this.porteria(S, null);
      this.porterPosa(S, c, t, u, tg);
      S.imatge('bola', 'bola', lerpN(300, tg[0], u), lerpN(300, tg[1], u), { s: 1 + u * 1.5, z: 30 });
      this.text(S, 'nom', D ? D.name.toUpperCase() : '', 180, 58, 8, COL.blau, { z: 300 });
    } else { // 4) resultat: xarxa, parada o rebot
      this.layout([RECT(0, 0, W, 214), RECT(0, 218, W, 134)]); const [S1, S2] = this.slots, k = seg(t, 2.05, 2.7);
      S1.fons('pista', { scroll: 0 }); S2.fons('radial', { rot: t });
      this.porteria(S1, d.res === 'goal' || d.res === 'anul' ? { t: k, x: tg[0], y: tg[1] * 0.7 } : null);
      this.porterPosa(S1, c, t, 1, tg, 0.7);
      let bx = tg[0], by = tg[1] * 0.7 + 8;
      if (d.res === 'goal' || d.res === 'anul') by += 30 * k; else if (d.res === 'rebound') { bx = lerpN(tg[0], 70, k); by = lerpN(tg[1] * 0.7, 190, k) - 60 * Math.sin(k * Math.PI); } else { bx = 214; by = 150; }
      S1.imatge('bola', 'bola', bx, by, { s: 1.6, z: 30 });
      this.resultat(S2, d, t, 66);
    }
  }
  /** Postura del porter segons la seva resposta: estirada, bloqueig de guardes, sortida o desviació. */
  private porterPosa(S: PanelSlot, c: any, t: number, u: number, tg: [number, number], esc = 1): void {
    const d = c.d, def = d.def; if (!def) return;
    const base = d.defAct ? (ACT[d.defAct].base || d.defAct) : 'k_angle', erra = d.res === 'goal' || d.res === 'anul';
    const cap = (erra ? (tg[0] > 230 ? -1 : 1) : (tg[0] > 230 ? 1 : -1)) as number, s = 0.8 * esc;
    if (base === 'k_guant') this.fig(S, 'por', def, 'estirada', this.fr('estirada', u), 230 + cap * 50 * u, SOL - 30 * u * (1 - 0 * cap), { s, flip: cap < 0 });
    else if (base === 'k_guardes') this.fig(S, 'por', def, 'guardes', this.fr('guardes', u), 230, SOL, { s });
    else if (base === 'k_angle') this.fig(S, 'por', def, 'atrapa', this.fr('atrapa', u), 230 - 40 * u, SOL, { s: s * (1 + 0.1 * u) });
    else this.fig(S, 'por', def, 'idle', Math.floor(t * 8) % 12, 230, SOL, { s, angle: Math.sin(u * 3) * 14 });
  }

  private cineGol(c: any): void {
    const t = c.t, sc = c.scorer; this.layout([RECT(0, 0, 178, TOP_H), RECT(182, 0, 178, TOP_H)]);
    const [A, B] = this.slots, f = Math.floor(t * 10) % 2;
    A.fons('radial', { rot: t * 0.8 }); B.fons('color', { color: f ? 0xd7263d : 0x2d6cdf });
    if (sc) { this.fig(A, 'sc', sc, 'celebra', Math.floor(t * 10) % 12, 89, 330, { s: 1.35 }); this.retrat(B, 'cara', sc, 89, 215, { s: 1.5 }); }
    this.text(B, 'gol', T.res.goal, 89, 70, 16, COL.groc, { z: 500, s: rebot(seg(t, 0, 0.35)) * (1 + 0.05 * Math.sin(t * 16)) });
  }
  private cineBanner(c: any): void {
    const t = c.t, Bn = T.banner[c.clau]; this.layout([RECT(0, 0, W, TOP_H)]); const S = this.slots[0];
    S.fons('linies', { scroll: Math.floor(t * 12) * 47 });
    S.gFront.fillStyle(parseInt(c.color.replace('#', ''), 16) || 0xffffff, 0.92); S.gFront.fillRect(S.ox, 120, W, 100);
    this.text(S, 'tit', Bn.t, 180, 150, Bn.t.length > 12 ? 16 : 16, COL.blanc, { z: 500, s: Math.min(1, 12 / Math.max(12, Bn.t.length)) * rebot(seg(t, 0, 0.3)), estil: { strokeThickness: 6 } });
  }

  /** Efectes sincronitzats amb la línia de temps de la cinemàtica (una sola vegada cada un). */
  private disparadors(c: any): void {
    const f = c.fx || (c.fx = {}), d = c.d, t = c.t, J = this.juice;
    if (t > 0.05 && !f.a) { f.a = 1; so('whoosh'); J.zoom = 0.03; }
    const tXoc = c.kind === 'shot' ? 0.8 : 0.9;
    if (t > tXoc && !f.b) { f.b = 1; J.fotogramaImpacte(); J.tremola(9); J.congela(0.1); so('xoc'); J.vibra(35); J.flaixa(0xffffff, 0.5); J.esclat(180, 150, 26, { cols: [0xffe14a, 0xffffff, 0xff8a3d], vmin: 80, vmax: 260, vida: 0.5, g: 100 }); J.anell(180, 150, 0xffffff, 90, 5); }
    if (t > 1.9 && !f.c) {
      f.c = 1; const guany = d.win && !d.foul;
      if (d.foul) { so('xiulet'); J.flaixa(0xffd23f, 0.4); J.tremola(6); }
      else if (d.res === 'goal') { so('estrelles'); J.esclat(250, 120, 30, { forma: 'estrella', cols: [0xffe14a, 0xffffff], vmin: 60, vmax: 200, vida: 0.9, g: 0, mida: 3 }); J.tremola(9); }
      else if (d.res === 'anul') { so('buzzer'); J.tremola(6); }
      else if (d.res === 'save' || d.res === 'rebound') { so('parada'); J.esclat(230, 150, 18, { col: 0xffe9a8, vmin: 60, vmax: 170, vida: 0.4, g: 120 }); J.tremola(7); }
      else if (guany) { so('ding'); J.esclat(200, 120, 22, { forma: 'estrella', cols: [0xffe14a, 0xffffff, 0x7dff9a], vmin: 60, vmax: 200, vida: 0.8, g: 0, mida: 3 }); }
      else { so('baix'); J.esclat(120, 190, 12, { forma: 'pols', col: 0xffffff, vmin: 20, vmax: 80, vida: 0.7, g: -12 }); }
    }
  }
}
const lerpN = (a: number, b: number, t: number): number => a + (b - a) * t;
