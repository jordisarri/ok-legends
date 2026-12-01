// Meitat superior (55%): el visor del partit. Composició tranquil·la, com Captain Tsubasa: una vista
// lateral de la pista amb els jugadors que són a prop (sense grades) i, a les jugades, talls
// d'escena simples: el xutador en un pla, el porter en un altre (mai junts), el defensa d'esquena
// en primer pla quan cal decidir. Només es mouen les cames i els braços en córrer. Els efectes
// (línies de velocitat, flaix) són només per als xuts especials i els gols.
import * as Phaser from 'phaser';
import { W, TOP_H, COL, seg, rebot } from './Estil';
import { state } from '../core/rt';
import { ACT } from '../data/accions';
import { T } from '../i18n/ca';
import { PanelSlot } from './PanelSlot';
import { Juice } from './Juice';
import { spriteJugador, spriteBola } from './VectorArt';
import { so } from './Sfx';

const S_M = 26;                                        // píxels per metre a la vista lateral
const FOCUS_X = 180;                                   // la bola/portador queda al centre
const YB = (xm: number) => 236 + (xm / 20) * 84;       // línia de terra segons la profunditat (amplada de la pista)
const ESC = (xm: number) => 1.7 + (xm / 20) * 0.45;     // més a prop de la càmera = una mica més gran
const OBJ_XUT: Record<string, [number, number]> = { x_pala: [-52, -8], x_cullera: [52, -70], x_fuetada: [0, -40], x_revers: [-30, -40], x_pati: [0, -12] };
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export class TopCinematicView {
  readonly S: PanelSlot;
  juice!: Juice;
  constructor(private scene: Phaser.Scene, juice: Juice | null) {
    this.S = new PanelSlot(scene, 0); if (juice) this.juice = juice;
    this.S.rect(0, 0, W, TOP_H);
  }

  private kit(p: any): any { return state.teams[p.team].kit; }
  /** Dibuixa un jugador a la vista (x i terra en píxels de la pantalla). */
  private sp(id: string, p: any, pose: string, x: number, yb: number, s: number, flip = false, o: any = {}): void {
    this.S.sprite(id, spriteJugador(this.scene, p, this.kit(p), pose), undefined, x, yb, { ox: pose === 'cau' ? 0.5 : (pose === 'esquena' ? 0.5 : 0.42), oy: pose === 'cau' ? 1 : 0.93, s, flip, z: o.z ?? yb, alpha: o.alpha });
  }
  private bola(x: number, y: number, s = 2, z = 900): void { this.S.sprite('bola', spriteBola(this.scene), undefined, x, y, { ox: 0.5, oy: 1, s, z }); }
  private cadencia(vel: number): string { return 'corre' + (Math.floor(state.t * (5 + vel * 1.6)) % 4); }

  actualitza(): void {
    const S = this.S, off = this.juice?.off ?? { x: 0, y: 0 };
    S.comenca();
    if (state.mode === 'CINEMATICA' && state.cine) this.cine(state.cine);
    else if (state.mode === 'DUEL' && state.duel && state.duel.att) this.duel();
    else this.patinatge();
    S.mou(off.x, off.y);
  }

  // ---------------------------------------------------------------- patinatge: l'escena del partit
  private patinatge(): void {
    const S = this.S, b = state.ball;
    let c = b.carrier; if (!c) { let bd = 1e9; for (const p of state.players) { if (p.out || p.bench) continue; const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < bd) { bd = d; c = p; } } }
    const focus = c ? c.y : b.y;
    const X = (ym: number) => FOCUS_X + (focus - ym) * S_M;
    S.fons('pista', { scroll: -(focus * S_M) });
    this.porteries(X);
    for (const p of state.players) {
      if (p.out || p.bench) continue;
      const x = X(p.y); if (x < -50 || x > W + 50) continue;
      const vel = Math.hypot(p.vx, p.vy), dreta = p.vy < -0.35 ? true : p.vy > 0.35 ? false : p.team === 0;
      const pose = p.keeper ? 'k_idle' : p.stun > 0 ? 'cau' : (vel > 0.7 ? this.cadencia(vel) : 'idle');
      this.sp('j' + p.id, p, pose, Math.round(x), YB(p.x), ESC(p.x), p.keeper ? p.team === 1 : !dreta);
    }
    const px = X(b.y), by = YB(b.x);
    if (b.carrier) { const k = b.carrier, dir = k.keeper ? 0 : (k.vy > 0.35 ? -1 : 1); this.bola(Math.round(px) + dir * 44, by - 3, 2); }
    else this.bola(Math.round(px), by - 3, 2);
  }
  /** Porteries quan són a la vista (de front: marc blanc amb xarxa). */
  private porteries(X: (ym: number) => number): void {
    const g = this.S.gBack, o = this.S.ox;
    for (const gl of [3, 37]) {
      const x = X(gl); if (x < -60 || x > W + 60) continue;
      const yb = YB(10), w = 62, h = 44;
      g.fillStyle(0xffffff, 0.12); g.fillRect(o + x - w / 2, yb - h, w, h); g.lineStyle(1, 0xffffff, 0.3);
      for (let i = 0; i <= w; i += 6) g.lineBetween(o + x - w / 2 + i, yb - h, o + x - w / 2 + i, yb);
      for (let j = 0; j <= h; j += 6) g.lineBetween(o + x - w / 2, yb - h + j, o + x + w / 2, yb - h + j);
      g.lineStyle(3, 0xff7a2a, 1); g.lineBetween(o + x - w / 2, yb, o + x - w / 2, yb - h); g.lineBetween(o + x - w / 2, yb - h, o + x + w / 2, yb - h); g.lineBetween(o + x + w / 2, yb - h, o + x + w / 2, yb);
    }
  }

  // ---------------------------------------------------------------- decisió: l'escena del duel (sense cares)
  private duel(): void {
    const d = state.duel, S = this.S; S.fons('pista', { scroll: 0 });
    if (d.def && !d.def.keeper) { // atacant de perfil al fons i defensa d'esquena en primer pla (com Captain Tsubasa)
      this.sp('att', d.att, 'idle', 118, 262, 2.4, true);
      this.bola(118 - 54, 258, 2.4);
      this.sp('def', d.def, 'esquena', 250, 352, 3.6, false, { z: 800 });
    } else { // xut: només el xutador i la porteria al fons (el porter no surt a la mateixa escena)
      const g = S.gBack, o = S.ox; g.fillStyle(0xffffff, 0.12); g.fillRect(o + 232, 200, 96, 66); g.lineStyle(4, 0xff7a2a, 1);
      g.lineBetween(o + 232, 266, o + 232, 200); g.lineBetween(o + 232, 200, o + 328, 200); g.lineBetween(o + 328, 200, o + 328, 266);
      this.sp('att', d.att, 'idle', 110, 318, 3.2); this.bola(110 + 70, 314, 2.6);
    }
  }

  // ---------------------------------------------------------------- cinemàtiques
  private cine(c: any): void {
    if (c.kind === 'goal') return this.cineGol(c);
    if (c.kind === 'banner') return this.cineBanner(c);
    this.sons(c);
    if (c.kind === 'dribble') this.cineRegat(c); else if (c.kind === 'pass') this.cinePassada(c); else this.cineXut(c);
    this.resultat(c);
  }
  private especial(d: any): boolean { const A = ACT[d.atkAct]; return !!A.sig || (A.base || d.atkAct) === 'x_fuetada'; }
  /** Text del resultat petit a dalt (res de lletres gegants). */
  private resultat(c: any): void {
    const d = c.d, t = c.t; if (t < 2.0) return;
    const txt = (T.res[d.clauRes] || '').toUpperCase(), bo = (d.win && !d.foul) || d.clauRes === 'goal';
    this.S.text('res', txt, W / 2, 60, 8, d.clauRes === 'anul' || d.foul ? COL.or : (bo ? COL.verd : COL.roig), { z: 4000, s: 1.4 * rebot(seg(t, 2.0, 2.25)) });
    if (d.card) this.S.text('card', T.cartes[d.card], W / 2, 84, 8, d.card === 'red' ? COL.roig : COL.blau, { z: 4000 });
  }

  private cineRegat(c: any): void {
    const d = c.d, t = c.t, att = d.att, def = d.def, win = d.win, S = this.S;
    if (this.especial(d) && t < 1.0) S.fons('linies', { scroll: Math.floor(t * 12) * 53 }); else S.fons('pista', { scroll: 0 });
    const yb = 300, s = 3;
    if (t < 1.0) { // dos jugadors cara a cara: l'atacant arrenca el regat
      this.sp('att', att, t > 0.5 ? 'driblat' : 'idle', 120, yb, s); this.bola(120 + 62, yb - 4, 3);
      if (def) this.sp('def', def, 'defensa', 250, yb, s, true);
    } else if (win) { // l'atacant passa pel costat i el defensa cau
      const k = seg(t, 1.0, 2.4);
      this.sp('att', att, k < 1 ? this.cadencia(4) : 'idle', lerp(120, 300, k), yb + 8, s);
      this.bola(lerp(120, 300, k) + 62, yb + 4, 3);
      if (def) this.sp('def', def, t > 1.5 ? 'cau' : 'defensa', 250, yb, t > 1.5 ? s * 0.95 : s, true);
    } else { // el defensa roba la bola i l'atacant cau
      const k = seg(t, 1.2, 2.6);
      this.sp('att', att, t > 1.3 ? 'cau' : 'driblat', 120, yb, t > 1.3 ? s * 0.95 : s);
      if (def) { this.sp('def', def, k > 0 ? this.cadencia(4) : 'defensa', lerp(250, 160, k), yb + 8, s, true); this.bola(lerp(250, 160, k) - 62, yb + 4, 3); }
    }
  }

  private cinePassada(c: any): void {
    const d = c.d, t = c.t, att = d.att, tg = d.target, def = d.def, A = ACT[d.atkAct], ok = d.win || !def, S = this.S;
    S.fons('pista', { scroll: 0 });
    const s = 2.3, ypas = 300, yrec = 276, ydef = 312, u = seg(t, 1.0, 2.1);
    this.sp('att', att, t < 0.6 ? 'idle' : (t < 1.0 ? 'carrega' : 'copeja'), 80, ypas, s);
    if (tg) this.sp('tg', tg, u > 0 && u < 1 ? this.cadencia(3) : 'idle', lerp(300, 290, u), yrec, s * 0.9, true);
    if (def) this.sp('def', def, u > 0 && u < 1 && !ok ? this.cadencia(3) : 'defensa', lerp(200, ok ? 190 : 210, u), ydef, s, true);
    let bx = 130, by = ypas - 4;
    if (t >= 1.0) {
      if (A.bank) { if (u < 0.5) { bx = lerp(130, 215, u * 2); by = lerp(ypas - 4, 192, u * 2); } else { bx = lerp(215, 290, (u - 0.5) * 2); by = lerp(192, yrec - 4, (u - 0.5) * 2); } }
      else { bx = lerp(130, ok ? 290 : 205, u); by = lerp(ypas - 4, ok ? yrec - 4 : ydef - 4, u) - 36 * Math.sin(u * Math.PI); }
    }
    this.bola(bx, by, 2);
  }

  private goalPla(rip: { t: number; x: number; y: number } | null): void {
    const g = this.S.gBack, o = this.S.ox, x0 = 60, x1 = 300, top = 150, yb = 300;
    g.fillStyle(0xffffff, 0.12); g.fillRect(o + x0, top, x1 - x0, yb - top); g.lineStyle(1, 0xffffff, 0.35);
    for (let x = x0; x <= x1; x += 12) g.lineBetween(o + x, top, o + x, yb);
    for (let y = top; y <= yb; y += 12) g.lineBetween(o + x0, y, o + x1, y);
    if (rip && rip.t > 0) { g.lineStyle(2, 0xffffff, 1 - rip.t); g.strokeCircle(o + rip.x, rip.y, 6 + rip.t * 40); }
    g.lineStyle(6, 0x14121f, 1); g.lineBetween(o + x0, yb, o + x0, top); g.lineBetween(o + x0, top, o + x1, top); g.lineBetween(o + x1, top, o + x1, yb);
    g.lineStyle(3, 0xff7a2a, 1); g.lineBetween(o + x0, yb, o + x0, top); g.lineBetween(o + x0, top, o + x1, top); g.lineBetween(o + x1, top, o + x1, yb);
  }
  private cineXut(c: any): void {
    const d = c.d, t = c.t, att = d.att, A = ACT[d.atkAct], base = A.base || d.atkAct, tg = OBJ_XUT[base] || [0, -40], S = this.S, esp = this.especial(d);
    const erra = d.res === 'goal' || d.res === 'anul';
    if (t < 1.0) { // pla 1: el xutador, sol
      if (esp) S.fons('linies', { scroll: Math.floor(t * 12) * 53 }); else S.fons('pista', { scroll: 0 });
      this.sp('att', att, t < 0.5 ? 'carrega' : 'copeja', 150, 318, 3.5); this.bola(150 + (t < 0.5 ? 60 : 80), 314, 3);
      if (esp && t > 0.5 && t < 0.62) { S.gFront.fillStyle(0xffffff, 0.6); S.gFront.fillRect(S.ox, 0, W, TOP_H); }
    } else if (t < 2.05) { // pla 2: la porteria i el porter, sols; la bola arriba
      S.fons('pista', { scroll: 0 }); this.goalPla(null);
      const u = seg(t, 1.0, 1.9), bx = 180 + tg[0], by = 225 + tg[1] * 0.8;
      this.porter(c, u, 180);
      this.bola(lerp(10, bx, u), lerp(300, by, u) - 40 * Math.sin(u * Math.PI) * (base === 'x_cullera' ? 1 : 0.2), 2 + u);
    } else { // pla 3: resultat: xarxa, parada o rebot
      S.fons('pista', { scroll: 0 }); const k = seg(t, 2.05, 2.8);
      this.goalPla(erra ? { t: k, x: 180 + tg[0], y: 225 + tg[1] * 0.8 } : null);
      this.porter(c, 1, 180);
      let bx = 180 + tg[0], by = 225 + tg[1] * 0.8 + 6;
      if (erra) by += 40 * k; else if (d.res === 'rebound') { bx = lerp(180 + tg[0], 40, k); by = lerp(225 + tg[1] * 0.8, 290, k) - 60 * Math.sin(k * Math.PI); } else { bx = 214; by = 236; }
      this.bola(bx, by, 3);
    }
  }
  /** Postura del porter segons la seva resposta: estirada, bloqueig de guardes, sortida o desviació. */
  private porter(c: any, u: number, x: number): void {
    const d = c.d, def = d.def; if (!def) return;
    const base = d.defAct ? (ACT[d.defAct].base || d.defAct) : 'k_angle', erra = d.res === 'goal' || d.res === 'anul';
    const tgx = (OBJ_XUT[ACT[d.atkAct].base || d.atkAct] || [0, 0])[0], cap = erra ? (tgx > 0 ? -1 : 1) : (tgx > 0 ? 1 : -1);
    if (base === 'k_guant') this.sp('por', def, u > 0.25 ? 'k_dive' : 'k_idle', x + cap * 60 * u, 300 - 20 * u, 3.2, cap < 0);
    else if (base === 'k_guardes') this.sp('por', def, u > 0.3 ? 'k_guardes' : 'k_idle', x, 304, 3.2);
    else if (base === 'k_angle') this.sp('por', def, u > 0.3 ? 'k_atrapa' : 'k_idle', x - 20 * u, 304, 3.2);
    else this.sp('por', def, 'k_idle', x, 304, 3.2, Math.sin(u * 3) > 0);
  }

  private cineGol(c: any): void {
    const S = this.S, t = c.t, sc = c.scorer; S.fons('pista', { scroll: 0 });
    if (sc) this.sp('sc', sc, 'celebra', 180, 322, 3.6);
    S.text('gol', T.res.goal, W / 2, 70, 16, COL.groc, { z: 4000, s: rebot(seg(t, 0, 0.35)) * 1.4 });
    S.text('eq', state.teams[c.team].name.toUpperCase().slice(0, 18), W / 2, 100, 8, COL.blanc, { z: 4000 });
  }
  private cineBanner(c: any): void {
    const S = this.S, t = c.t, Bn = T.banner[c.clau]; S.fons('color', { color: 0x0a0f2c });
    S.gFront.fillStyle(parseInt(c.color.replace('#', ''), 16) || 0xffffff, 0.9); S.gFront.fillRect(S.ox, 130, W, 70);
    S.text('tit', Bn.t, W / 2, 165, 16, COL.blanc, { z: 4000, s: Math.min(1, 15 / Math.max(15, Bn.t.length)) * rebot(seg(t, 0, 0.3)) });
  }

  /** Sons de la jugada sincronitzats; l'efecte visual només hi és als xuts especials i als gols. */
  private sons(c: any): void {
    const f = c.fx || (c.fx = {}), d = c.d, t = c.t, J = this.juice;
    if (t > 0.05 && !f.a) { f.a = 1; so('whoosh'); }
    if (t > 1.0 && !f.b) { f.b = 1; so('xoc'); if (this.especial(d)) { J.tremola(3); J.flaixa(0xffffff, 0.35); } }
    if (t > 2.0 && !f.c) {
      f.c = 1;
      if (d.foul) so('xiulet'); else if (d.res === 'goal') so('estrelles'); else if (d.res === 'anul') so('buzzer');
      else if (d.res === 'save' || d.res === 'rebound') so('parada'); else if (d.win) so('ding'); else so('baix');
    }
  }
}
