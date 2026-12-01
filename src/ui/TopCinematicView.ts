// Meitat superior (55%): el visor del partit. Composició tranquil·la, com Captain Tsubasa: una vista
// lateral de la pista amb els jugadors que són a prop (sense grades). Les jugades es conten en BEATS
// molt lents: cada beat té una frase del narrador (ui/Guio.ts) i una imatge amb animació mínima
// (cames en córrer, la pilota, el camp que passa). El xutador i el porter mai surten junts.
// Els efectes (línies de velocitat, flaix) només hi són als xuts especials i als gols.
import * as Phaser from 'phaser';
import { W, TOP_H, COL, seg, rebot } from './Estil';
import { state, tune } from '../core/rt';
import { ACT } from '../data/accions';
import { T } from '../i18n/ca';
import { PanelSlot } from './PanelSlot';
import { Juice } from './Juice';
import { spriteJugador, spriteBola } from './VectorArt';
import { so } from './Sfx';

const S_M = 26;                                        // píxels per metre a la vista lateral
const FOCUS_X = 180;                                   // la bola/portador queda al centre
const YB = (xm: number) => 236 + (xm / 20) * 84;       // línia de terra segons la profunditat (amplada de la pista)
const ESC = (xm: number) => 1.7 + (xm / 20) * 0.45;    // més a prop de la càmera = una mica més gran
const OBJ_XUT: Record<string, [number, number]> = { x_ras: [-52, -8], x_cullera: [52, -70], x_slap: [0, -40], xut_forcat: [0, -20], x_pati: [0, -12] };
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
    this.S.sprite(id, spriteJugador(this.scene, p, this.kit(p), pose), undefined, x, yb, { ox: pose === 'cau' || pose === 'esquena' ? 0.5 : 0.42, oy: pose === 'cau' ? 1 : 0.93, s, flip, z: o.z ?? yb, alpha: o.alpha });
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
    // com a Captain Tsubasa: no es veu tothom, només 1 o 2 jugadors de cada equip (els més propers a la bola) i els porters a prop
    const visibles = new Set<any>();
    for (const t of [0, 1]) state.players.filter((p: any) => p.team === t && !p.keeper && !p.out && !p.bench).sort((a: any, b2: any) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(b2.x - b.x, b2.y - b.y)).slice(0, 2).forEach((p: any) => visibles.add(p));
    for (const p of state.players) {
      if (p.out || p.bench || (!p.keeper && !visibles.has(p))) continue;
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
    for (const gl of [3, 37]) { const x = X(gl); if (x > -60 && x < W + 60) this.marc(x, 62, 44); }
  }
  private marc(x: number, w: number, h: number): void {
    const g = this.S.gBack, o = this.S.ox, yb = YB(10);
    g.fillStyle(0xffffff, 0.12); g.fillRect(o + x - w / 2, yb - h, w, h); g.lineStyle(1, 0xffffff, 0.3);
    for (let i = 0; i <= w; i += 6) g.lineBetween(o + x - w / 2 + i, yb - h, o + x - w / 2 + i, yb);
    for (let j = 0; j <= h; j += 6) g.lineBetween(o + x - w / 2, yb - h + j, o + x + w / 2, yb - h + j);
    g.lineStyle(3, 0xff7a2a, 1); g.lineBetween(o + x - w / 2, yb, o + x - w / 2, yb - h); g.lineBetween(o + x - w / 2, yb - h, o + x + w / 2, yb - h); g.lineBetween(o + x + w / 2, yb - h, o + x + w / 2, yb);
  }

  // ---------------------------------------------------------------- decisió: l'escena del duel (sense cares)
  private duel(): void {
    const d = state.duel, S = this.S; S.fons('pista', { scroll: 0 });
    if (d.def && !d.def.keeper) { // atacant de perfil al fons i defensa d'esquena en primer pla (com Captain Tsubasa)
      this.sp('att', d.att, 'idle', 118, 262, 2.4, true); this.bola(118 - 54, 258, 2.4);
      this.sp('def', d.def, 'esquena', 250, 352, 3.6, false, { z: 800 });
    } else { // xut: només el xutador i la porteria al fons (el porter no surt a la mateixa escena)
      this.sp('att', d.att, 'idle', 110, 318, 3.2); this.bola(110 + 70, 314, 2.6); this.marc(280, 96, 66);
    }
  }

  // ---------------------------------------------------------------- cinemàtiques per beats
  private cine(c: any): void {
    if (c.kind === 'goal') return this.cineGol(c);
    if (c.kind === 'banner') return this.cineBanner(c);
    const B = tune.beat_s, b = Math.min(c.nBeats - 1, c.beat), p = Math.min(1, c.bt / B);
    this.sons(c, b);
    if (c.kind === 'dribble') this.cineRegat(c, b, p); else if (c.kind === 'pass') this.cinePassada(c, b, p); else this.cineXut(c, b, p);
  }
  private especial(d: any): boolean { const A = ACT[d.atkAct]; return !!A.sig || (A.base || d.atkAct) === 'x_slap'; }

  private cineRegat(c: any, b: number, p: number): void {
    const d = c.d, att = d.att, def = d.def, win = d.win && !d.foul, S = this.S, yb = 300, s = 2.7;
    if (b === 2 && this.especial(d)) S.fons('linies', { scroll: Math.floor(state.t * 12) * 53 }); else S.fons('pista', { scroll: -state.t * 30 });
    if (b === 0) { // avança amb la pilota
      this.sp('att', att, this.cadencia(4), lerp(40, 150, p), yb, s); this.bola(lerp(40, 150, p) + 56, yb - 4, 2.4);
      if (def) this.sp('def', def, 'idle', 310, yb, s * 0.85, true);
    } else if (b === 1) { // el defensa li surt a l'encontre
      this.sp('att', att, this.cadencia(4), lerp(150, 175, p), yb, s); this.bola(lerp(150, 175, p) + 56, yb - 4, 2.4);
      if (def) this.sp('def', def, this.cadencia(4), lerp(310, 250, p), yb, s * (0.85 + 0.15 * p), true);
    } else if (b === 2) { // l'atacant fa la jugada
      this.sp('att', att, p > 0.3 ? 'driblat' : 'idle', 175, yb, s); this.bola(175 + 58 + Math.sin(p * 9) * 7, yb - 4, 2.4);
      if (def) this.sp('def', def, 'defensa', 250, yb, s, true);
    } else if (d.foul) { // falta
      this.sp('att', att, 'cau', 175, yb, s * 0.95); if (def) this.sp('def', def, 'defensa', 250, yb, s, true); this.bola(215, yb - 4, 2.4);
    } else if (d.res === 'embolicada') { // s'embolica: els dos s'hi barallen i la bola queda entre els estics
      this.sp('att', att, 'defensa', 190, yb, s); if (def) this.sp('def', def, 'defensa', 240, yb, s, true); this.bola(215 + Math.sin(p * 14) * 3, yb + 2, 2.4);
    } else if (win) { // el deixa enrere
      this.sp('att', att, p < 0.9 ? this.cadencia(4) : 'idle', lerp(175, 310, p), yb + 6, s); this.bola(lerp(175, 310, p) + 56, yb + 2, 2.4);
      if (def) this.sp('def', def, p > 0.25 ? 'cau' : 'defensa', 250, yb, s * 0.95, true);
    } else { // el defensa li roba la pilota
      this.sp('att', att, p > 0.2 ? 'cau' : 'driblat', 175, yb, s * 0.95);
      if (def) { this.sp('def', def, p > 0.3 ? this.cadencia(4) : 'defensa', lerp(250, 190, seg(p, 0.3, 1)), yb + 6, s, true); this.bola(lerp(250, 190, seg(p, 0.3, 1)) - 56, yb + 2, 2.4); }
    }
  }

  private cinePassada(c: any, b: number, p: number): void {
    const d = c.d, att = d.att, tg = d.target, def = d.def, A = ACT[d.atkAct], ok = !d.foul && (d.win || !def), S = this.S, s = 2.3, ypas = 300, yrec = 280, ydef = 312;
    S.fons('pista', { scroll: b === 2 ? -state.t * 30 : 0 });
    this.sp('att', att, b === 0 ? 'idle' : (b === 1 ? (p < 0.5 ? 'carrega' : 'copeja') : 'idle'), 80, ypas, s);
    if (tg) this.sp('tg', tg, b === 0 ? this.cadencia(3) : (b === 2 && ok ? this.cadencia(3) : 'idle'), b === 0 ? lerp(335, 295, p) : (b === 2 ? lerp(295, 285, p) : 290), yrec, s * 0.9, true);
    if (def) this.sp('def', def, b === 2 && !ok ? this.cadencia(3) : 'defensa', b === 2 ? lerp(205, ok ? 195 : 215, p) : (b === 3 ? (ok ? 195 : 215) : 205), ydef, s, true);
    let bx = 80 + 54, by = ypas - 4;
    if (b === 2) {
      if (A.bank) { if (p < 0.5) { bx = lerp(134, 215, p * 2); by = lerp(ypas - 4, 192, p * 2); } else { bx = lerp(215, 288, (p - 0.5) * 2); by = lerp(192, yrec - 4, (p - 0.5) * 2); } }
      else { bx = lerp(134, ok ? 288 : 214, p); by = lerp(ypas - 4, ok ? yrec - 4 : ydef - 4, p) - (d.atkAct === 'p_aixecada' ? 36 : 0) * Math.sin(p * Math.PI); } // només l'aixecada fa arc; la resta va arran de terra
    } else if (b === 3) { bx = ok ? 288 : 214; by = (ok ? yrec : ydef) - 4; }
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
  private cineXut(c: any, b: number, p: number): void {
    const d = c.d, att = d.att, A = ACT[d.atkAct], base = A.base || d.atkAct, S = this.S, esp = this.especial(d), erra = d.res === 'goal' || d.res === 'anul', fora = d.res === 'fora';
    const tgPla = OBJ_XUT[base] || [0, -40], tg: [number, number] = fora ? [tgPla[0] >= 0 ? 150 : -150, -80] : tgPla; // fora: passa de llarg del marc
    if (b === 0) { // s'enfila cap a porteria (la porteria al fons, buida)
      S.fons('pista', { scroll: -state.t * 40 }); this.marc(330, 70, 48);
      this.sp('att', att, this.cadencia(4), lerp(40, 160, p), 312, 3.0); this.bola(lerp(40, 160, p) + 62, 308, 2.6);
    } else if (b === 1) { // el xut (línies de velocitat només als xuts especials)
      if (esp) S.fons('linies', { scroll: Math.floor(state.t * 12) * 53 }); else S.fons('pista', { scroll: 0 });
      this.sp('att', att, p < 0.5 ? 'carrega' : 'copeja', 160, 318, 3.5); this.bola(160 + (p < 0.5 ? 60 : 82), 314, 3);
      if (esp && p > 0.5 && p < 0.58) { S.gFront.fillStyle(0xffffff, 0.55); S.gFront.fillRect(S.ox, 0, W, TOP_H); }
    } else if (b === 2) { // la pilota viatja cap a porteria (cap porter a l'escena)
      S.fons('pista', { scroll: 0 }); this.marc(300, 90, 62);
      this.sp('att', att, 'copeja', 70, 318, 3.0);
      this.bola(lerp(150, 300 + tg[0] * 0.3, p), lerp(304, 250 + tg[1] * 0.3, p) - 50 * Math.sin(p * Math.PI) * (base === 'x_cullera' ? 1 : 0.3), 2.4 - 0.6 * p);
    } else if (b === 3) { // el porter, sol, reacciona
      S.fons('pista', { scroll: 0 }); this.goalPla(null); this.porter(c, p, 180);
      this.bola(lerp(10, 180 + tg[0], p), lerp(300, 225 + tg[1] * 0.8, p) - 40 * Math.sin(p * Math.PI) * (base === 'x_cullera' ? 1 : 0.2), 2 + p);
    } else { // resultat: xarxa, parada, rebot o pal
      S.fons('pista', { scroll: 0 });
      this.goalPla(erra ? { t: p, x: 180 + tg[0], y: 225 + tg[1] * 0.8 } : null); this.porter(c, 1, 180);
      let bx = 180 + tg[0], by = 225 + tg[1] * 0.8 + 6;
      if (fora) { const k = seg(p, 0.1, 1); bx = lerp(180 + tg[0], tg[0] > 0 ? 250 : 110, k); by = lerp(225 + tg[1] * 0.8, 296, k) - 70 * Math.sin(k * Math.PI); if (k > 0 && k < 0.15) { S.gFront.lineStyle(3, 0xffffff, 1 - k / 0.15); S.gFront.strokeCircle(S.ox + 180 + tg[0], 160, 14); } }
      else if (erra) by += 40 * p;
      else if (d.pal) { const k = seg(p, 0, 0.5), r = seg(p, 0.5, 1); bx = r > 0 ? lerp(60, 140, r) : lerp(180 + tg[0], 60, k); by = r > 0 ? lerp(210, 295, r) - 40 * Math.sin(r * Math.PI) : lerp(225 + tg[1] * 0.8, 210, k); if (r > 0) { S.gFront.lineStyle(3, 0xffffff, 1 - r); S.gFront.strokeCircle(S.ox + 60, 210, 6 + r * 18); } }
      else if (d.res === 'rebound') { bx = lerp(180 + tg[0], 40, p); by = lerp(225 + tg[1] * 0.8, 290, p) - 60 * Math.sin(p * Math.PI); }
      else { bx = 214; by = 236; }
      this.bola(bx, by, 3);
    }
  }
  /** Postura del porter segons la seva resposta: estirada, bloqueig de guardes, sortida o desviació. */
  private porter(c: any, u: number, x: number): void {
    const d = c.d, def = d.def; if (!def) return;
    const base = d.defAct ? (ACT[d.defAct].base || d.defAct) : 'k_bloca', erra = d.res === 'goal' || d.res === 'anul', xut = ACT[d.atkAct].base || d.atkAct;
    const tgx = (OBJ_XUT[xut] || [0, 0])[0], cap = erra ? (tgx > 0 ? -1 : 1) : (tgx > 0 ? 1 : -1);
    if (d.res === 'fora') this.sp('por', def, 'k_idle', x, 304, 3.2);
    else if (base === 'k_desvia') this.sp('por', def, u > 0.25 ? 'k_dive' : 'k_idle', x + cap * 60 * u, 300 - 20 * u, 3.2, cap < 0);
    else this.sp('por', def, u > 0.3 ? (xut === 'x_cullera' ? 'k_atrapa' : 'k_guardes') : 'k_idle', x, 304, 3.2);
  }

  private cineGol(c: any): void {
    const S = this.S, t = c.t, sc = c.scorer; S.fons('pista', { scroll: 0 });
    if (sc) this.sp('sc', sc, 'celebra', 180, 322, 3.6);
    S.text('gol', T.res.goal, W / 2, 70, 16, COL.groc, { z: 4000, s: rebot(seg(t, 0, 0.35)) * 1.4 });
    S.text('eq', state.teams[c.team].name.toUpperCase().slice(0, 18), W / 2, 100, 8, COL.blanc, { z: 4000 });
  }
  private cineBanner(c: any): void {
    const S = this.S, t = c.t, Bn = T.banner[c.clau], yb = 300, s = 2.7, jugs = c.jugs as any[] | undefined;
    if (jugs) { // bully: la pista, els dos jugadors cara a cara i la bola entre els estics
      const [a, r] = jugs, guanya = c.guanya;
      S.fons('pista', { scroll: 0 });
      this.sp('att', a, guanya === a ? 'idle' : 'defensa', 150, yb, s); this.sp('def', r, guanya === r ? 'idle' : 'defensa', 270, yb, s, true);
      const bx = guanya ? (guanya === a ? 150 + 56 : 270 - 56) : 210 + Math.sin(t * 16) * 3;
      this.bola(bx, yb + 2, 2.4);
    } else S.fons('color', { color: 0x0a0f2c });
    const y0 = jugs ? 40 : 130;
    S.gFront.fillStyle(parseInt(c.color.replace('#', ''), 16) || 0xffffff, 0.9); S.gFront.fillRect(S.ox, y0, W, 70);
    S.text('tit', Bn.t, W / 2, y0 + 35, 16, COL.blanc, { z: 4000, s: Math.min(1, 15 / Math.max(15, Bn.t.length)) * rebot(seg(t, 0, 0.3)) });
  }

  /** Sons per beat; l'efecte visual només hi és als xuts especials i als gols. */
  private sons(c: any, b: number): void {
    const f = c.fx || (c.fx = {}), d = c.d, J = this.juice, k = 'b' + b; if (f[k]) return; f[k] = 1;
    const shot = c.kind === 'shot', clau = shot ? 2 : (c.kind === 'dribble' ? 2 : 1);
    if (b === clau) { so('xoc'); if (this.especial(d)) { J.tremola(3); J.flaixa(0xffffff, 0.3); } }
    else if (b > 0) so('whoosh');
    if (b === (shot ? 4 : 3)) {
      if (d.foul) so('xiulet'); else if (d.res === 'goal') so('estrelles'); else if (d.res === 'anul') so('buzzer');
      else if (d.pal) so('fusta'); else if (d.res === 'save' || d.res === 'rebound') so('parada'); else if (d.win) so('ding'); else so('baix');
    }
  }
}
