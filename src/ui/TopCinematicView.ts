// Meitat superior (55%): el visor del partit. En joc, una vista lateral de la pista amb els jugadors
// que són a prop (sense grades). Les jugades es conten en BEATS: cada beat té una frase del narrador
// (ui/Guio.ts) i una imatge amb càmera d'anime (gir, ampliació, primers plans i perspectiva forçada:
// el que és a prop és enorme i el que és lluny, minúscul), mai de front o de perfil pla.
//
// Regles de composició (totes les jugades):
//  - DIRECCIÓ: l'equip de l'usuari ataca cap a la dreta (com al radar) i el rival cap a l'esquerra. Cada
//    escena es dibuixa en coordenades «normalitzades» (l'atac sempre cap a +x) i es mirallitza si
//    ataca el rival (N(), spn(), camN()). Qui ataca mira cap a l'atac, qui defensa mira cap a la seva porteria.
//  - INTERCEPCIÓ: el defensa que talla una passada és exactament a la trajectòria de la pilota; si la
//    passada arriba, és fora del carril.
//  - XUT: l'escena del xutador no mostra mai la porteria; la pilota en surt volant i un únic tall porta a
//    la porteria amb el porter. La pilota en vol avança sola (core/Beats.ts): la narració no l'atura.
// Els efectes (línies de velocitat, flaix) només hi són als xuts especials i als gols.
import * as Phaser from 'phaser';
import { TSUBASA } from '../look';
import { W, TOP_H, COL, FONT_TITOL, seg, rebot, suau } from './Estil';
import { state, tune } from '../core/rt';
import { jugadorsPista, dist } from '../core/MatchEngine';
import { ACT } from '../data/accions';
import { T } from '../i18n/ca';
import { PanelSlot } from './PanelSlot';
import { Juice } from './Juice';
import { spriteJugador, spriteBola } from './VectorArt';
import { so } from './Sfx';
import { puntaEstic, NUM_ESQUENA, PX } from './Sprites';
import { beatPla, finalAuto } from '../core/Beats';
import { PAD } from './PanelSlot';

const S_M = 26;                                        // píxels per metre a la vista lateral
const FOCUS_X = 180;                                   // la bola/portador queda al centre
const YB = (xm: number) => 236 + (xm / 20) * 84;       // línia de terra segons la profunditat (amplada de la pista)
/**
 * Mida d'un jugador segons la línia on té els peus (perspectiva única per a totes les escenes): més avall = més a prop = més gran.
 * Així la proporció amb la tanca de fusta (que no canvia) és sempre la mateixa i el jugador és més alt que la valla; el dramatisme
 * es fa amb el zoom de la càmera, no canviant la mida del jugador. A y = 190 (peus al peu de la tanca) fa 2,0; a y = 322, 3,4.
 */
const ESC_Y = (yb: number): number => (TSUBASA ? 0.0092 : 0.01056) * yb;   // a l'aspecte Tsubasa el jugador és de mida mitjana (~45 % de l'escenari)
const OBJ_XUT: Record<string, [number, number]> = { x_ras: [-52, -8], x_cullera: [52, -70], x_slap: [0, -40], xut_forcat: [0, -20], x_pati: [0, -12] };
/** Porteria en projecció oblíqua (vista de tres quarts): boca davanter x0..x1, travesser `top`, terra `yb`, fons desplaçat `DEP`. */
const POR = { x0: 60, x1: 270, top: 140, yb: 316, cx: 165 };
const DEP: [number, number] = [48, -30];
/** Mida de la pilota respecte a l'escala que reben les escenes: una pilota de tennis, ~7 % de l'alçada d'un jugador (abans 14 %). */
const BOLA_K = 0.42;
/** Proporcions reals: porteria 170 cm d'ample x 105 cm d'alt x 110 cm de fons; jugador i porter ~175 cm. El porter és, doncs, 1,67 cops l'alçada de la boca de la porteria. */
export const PORTERIA_CM = { ample: 170, alt: 105, fons: 110, jugador: 175 };
/** Escala del porter (frontal) per px d'ample de la boca: boca del PNG = 456 x 259 px; el cos fa ~50,4 · s px; porter = jugador/alt · alçada de la boca. */
const PORTER_K = (PORTERIA_CM.jugador / PORTERIA_CM.alt) * 259 / 50.4;
const STICK = 22;                                       // la punta de l'estic és a ~22·escala píxels del cos
const ease = (t: number): number => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export class TopCinematicView {
  readonly S: PanelSlot;
  juice!: Juice;
  constructor(private scene: Phaser.Scene, juice: Juice | null) {
    this.S = new PanelSlot(scene, 0); if (juice) this.juice = juice;
    this.S.rect(0, 0, W, TOP_H);
  }

  private kit(p: any): any { return p.kit || state.teams[p.team].kit; }
  /** Dibuixa un jugador a la vista (x i terra en píxels de la pantalla). */
  private sp(id: string, p: any, pose: string, x: number, yb: number, s: number, flip = false, o: any = {}): void {
    if (!o.fixa) s = ESC_Y(yb);                                    // proporció uniforme amb l'entorn (o.fixa: porters a la porteria i vistes especials)
    const clau = spriteJugador(this.scene, p, this.kit(p), pose), cd = ((this.scene.textures.get(clau) as any).customData || {}) as { u?: number; ox?: number; oy?: number };
    const centrat = pose === 'cau' || pose === 'esquena' || pose.startsWith('esq_xut') || pose.startsWith('kf');
    const ox = cd.ox ?? (centrat ? 0.5 : 0.42), oy = o.oy ?? cd.oy ?? (pose === 'cau' ? 1 : 0.93);
    const v = o.vel ?? 0, balanceig = pose.startsWith('patina') ? Math.sin(state.t * (5 + v * 1.4) + x * 0.04) * (1.3 + Math.min(2, v * 0.5)) * Math.min(1, s / 2) : 0; // puja-baixa mentre patina, més marcat com més ràpid
    this.S.sprite(id, clau, undefined, x, yb + balanceig, { ox, oy, s, flip, z: o.z ?? yb, alpha: o.alpha, angle: o.angle ?? (pose.startsWith('patina') ? (flip ? -1 : 1) * Math.min(7, v * 1.8) : 0) });   // inclina el cos endavant segons la velocitat
    const n = NUM_ESQUENA[pose];                                   // vistes d'esquena: el número s'afegeix per codi sobre la samarreta
    if (n && cd.u && p.number != null) {
      const kit = this.kit(p), dx = ((n[0] - 256) / PX) * s * (flip ? -1 : 1), dy = ((n[1] - 0.92 * 512) / PX) * s;
      this.S.text(id + '_num', String(p.number), x + dx, yb + dy, 10, kit.trim, { z: (o.z ?? yb) + 1, s: Math.max(0.5, s / 3.6), angle: (o.angle ?? 0) + (pose === 'esq_xut0' ? -8 : pose === 'esq_xut1' ? 6 : 0), estil: { fontFamily: FONT_TITOL, fontStyle: 'normal', fontSize: '22px', stroke: kit.trim === '#ffffff' ? '#14121f' : '#f4f1ea', strokeThickness: 3 } });   // dorsal en lletra de manga amb contorn que el separa de la samarreta
    }
  }
  /**
   * Pilota d'anime: s'ESTIRA en la direcció del vol (`estira` 0..1.5, `ang` en graus a la pantalla) i s'AIXAFA al cop (`aixafa` 0..1).
   * És la mateixa textura; només canvia l'escala i el gir, així no cal cap sprite per fotograma.
   */
  private bolaAnime(x: number, y: number, s: number, ang = 0, estira = 0, aixafa = 0, z = 900): void {
    s *= BOLA_K;   // la pilota no es deforma mai: sempre rodona i sense gir
    const g = this.S.gFront, o = this.S.ox, cy = y - 4.5 * s, r0 = 4.5 * s;
    if (aixafa > 0) { // impacte del cop d'estic: esclat de ratlles i anell al punt del cop
      const fase = (state.t * 40) % 1;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + fase * 0.3, r1 = r0 * 1.8, r2 = r0 * (4.2 + (i % 3) * 1.4) * aixafa; g.lineStyle(i % 2 ? 2 : 3, i % 3 ? 0xffffff : 0xffe14a, 0.95); g.lineBetween(o + x + Math.cos(a) * r1, cy + Math.sin(a) * r1, o + x + Math.cos(a) * r2, cy + Math.sin(a) * r2); }
      g.lineStyle(3, 0xffffff, 0.9); g.strokeCircle(o + x, cy, r0 * 2.6 * aixafa); g.fillStyle(0xffffff, 0.55); g.fillCircle(o + x, cy, r0 * 2);
    }
    if (estira > 0) { // velocitat: estela i ratlles darrere la pilota, en sentit contrari al vol
      const a = ang * Math.PI / 180, cx = Math.cos(a), sy = Math.sin(a), L = r0 * 16 * Math.min(1.2, estira), nx = -sy, ny = cx;
      for (let k = 0; k < 5; k++) { const f = k / 5; g.fillStyle(0xffffff, 0.32 * (1 - f)); g.fillCircle(o + x - cx * L * f * 0.7, cy - sy * L * f * 0.7, r0 * (1 - f * 0.6)); }
      for (const [d, w, al] of [[0, 2.5, 0.85], [r0 * 1.3, 1.5, 0.6], [-r0 * 1.3, 1.5, 0.6]] as [number, number, number][]) { g.lineStyle(w, 0xffffff, al); g.lineBetween(o + x - cx * r0 * 1.5 + nx * d, cy - sy * r0 * 1.5 + ny * d, o + x - cx * L + nx * d, cy - sy * L + ny * d); }
    }
    this.S.sprite('bola', spriteBola(this.scene), undefined, x, cy, { ox: 0.5, oy: 0.5, s, z });
  }
  /** Angle (graus) a la pantalla del moviment (x0, y0) → (x1, y1) en X normalitzada. */
  private angVol(x0: number, y0: number, x1: number, y1: number): number { return Math.atan2(y1 - y0, this.N(x1) - this.N(x0)) * 180 / Math.PI; }
  private bola(x: number, y: number, s = 2, z = 900): void { this.S.sprite('bola', spriteBola(this.scene), undefined, x, y, { ox: 0.5, oy: 1, s: s * BOLA_K, z }); }
  /** Pose de patinar: UNA de sola (lliscant), sense cicle de fotogrames, perquè el jugador no canviï d'sprite tota l'estona; el moviment el dona el desplaçament i un petit balanceig (vegeu sp()). */
  /**
   * Fotograma del cicle de patinar amb estic (12 fotogrames fets amb AutoSprite a partir d'una sola pose, així el cos no canvia de dibuix):
   * `patinac_00`..`patinac_11`. Cada jugador comença en una fase diferent i el ritme puja amb la velocitat.
   */
  private cadencia(p?: any, vel = 0): string {
    const N = 12;
    if (p == null || typeof p === 'number') return `patinac_${String(Math.floor(state.t * 10) % N).padStart(2, '0')}`;   // cinemàtiques
    const fase = (p.id * 3.7 + (p.team ? 5 : 0)) % N, fps = 7 + Math.min(7, vel * 1.6);
    return `patinac_${String(Math.floor(state.t * fps + fase) % N).padStart(2, '0')}`;
  }
  /** Per jugador: patina (true) o és quiet; amb histèresi perquè no parpellegi entre «quiet» i «patinant» al voltant d'una velocitat. */
  private patina = new Map<number, boolean>();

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
    this.porteries(X); this.liniaMig(X);
    // com a Captain Tsubasa: no es veu tothom, només 1 o 2 jugadors de cada equip (els més propers a la bola) i els porters a prop
    // com a Captain Tsubasa: patines sol; només surten rivals o companys quan hi has d'interactuar (a menys de 5,5 m)
    const visibles = new Set<any>();
    if (c) { // com a màxim 2 jugadors de camp: el portador i l'altre més proper (a menys de 4,5 m); el porter, només si és a menys de 7 m del portador
      visibles.add(c); let millor: any = null, md = 4.5;
      for (const p of state.players) if (!p.keeper && !p.out && !p.bench && p !== c) { const dd = Math.hypot(p.x - c.x, p.y - c.y); if (dd < md) { md = dd; millor = p; } }
      if (millor) visibles.add(millor);
      for (const p of state.players) if (p.keeper && !p.out && !p.bench && Math.hypot(p.x - c.x, p.y - c.y) < 7) visibles.add(p);
    }
    for (const p of state.players) {
      if (p.out || p.bench || !visibles.has(p)) continue;
      const x = X(p.y); if (x < -50 || x > W + 50) continue;
      const vel = Math.hypot(p.vx, p.vy), dreta = p === b.carrier && !p.keeper ? p.team === 0 : p.vy < -0.35 ? true : p.vy > 0.35 ? false : p.team === 0;   // el portador sempre mira cap a la porteria rival
      const abans = this.patina.get(p.id) ?? false, patina = abans ? vel > 0.3 : vel > 1.0; this.patina.set(p.id, patina);
      const pose = p.keeper ? 'k_idle' : p.stun > 0 ? 'cau' : (patina ? this.cadencia(p, vel) : (p.team === b.lastTeam || p === b.carrier ? 'idle' : 'defensa'));   // quiet: l'equip amb la pilota 'idle', l'altre en posició de defensa
      this.sp('j' + p.id, p, pose, Math.round(x), YB(p.x), 0, p.keeper ? p.team === 1 : !dreta, { vel });
    }
    if (c && !c.keeper) { const vc = Math.hypot(c.vx, c.vy); if (vc > 2) S.ratlles(vc * S_M * 1.2, c.vy > 0.35 ? -1 : c.vy < -0.35 ? 1 : (c.team === 0 ? 1 : -1), state.t); }   // ratlles de velocitat quan patina de veritat
    const px = X(b.y), by = YB(b.x);
    if (b.carrier) { const k = b.carrier, dir = k.keeper ? 0 : (k.team === 0 ? 1 : -1); this.bola(Math.round(px) + dir * 44, by - 3, 2); }
    else this.bola(Math.round(px), by - 3, 2);
  }
  /** Línia de mig i cercle central en perspectiva, de marge a marge de la pista, quan són a la vista. */
  private liniaMig(X: (ym: number) => number): void {
    const x = X(20); if (x < -120 || x > W + 120) return;
    const g = this.S.gBack, o = this.S.ox, yc = YB(10);   // de la tanca (y 140) fins al marge de sota de la pantalla
    g.lineStyle(3, 0xffffff, 0.8); g.lineBetween(o + x, 138, o + x, TOP_H + 260); g.strokeEllipse(o + x, yc, 6 * S_M, 30);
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
    const d = state.duel, S = this.S; this.dir = d.att.team === 0 ? 1 : -1; this.pista(tune.scroll_decisio);   // mentre decideixes, la pista segueix passant (parquet ràpid, tanca i públic més lents): s'està patinant
    const t = state.t;
    if (d.def && !d.def.keeper) { // encontre: l'atacant al mig i els defensors d'esquena a la càmera, a baix, grans i tallats (com a Tsubasa); n'hi caben un o dos
      this.camN(0, 1, 180, TOP_H / 2);
      const ax = 140, ay = 268 + Math.sin(t * 3) * 1.5;
      this.spn('att', d.att, 'idle', ax, ay, 0, 1); { const q = this.punta('idle', ax, ay, 0); this.bn(q.x, q.y, 2.6); }
      // un segon rival a prop (si n'hi ha) també surt d'esquena, a l'altra banda
      const altre = jugadorsPista(d.def.team).filter((q: any) => q !== d.def && !q.keeper).sort((a: any, b: any) => dist(a, d.att) - dist(b, d.att))[0];
      const grans: [any, number][] = [[d.def, 262]]; if (altre && dist(altre, d.att) < 7) grans.push([altre, 58]);
      grans.forEach(([q, nx], i) => { const bal = Math.sin(t * 2.4 + i * 1.7) * 2; this.sp('def' + i, q, 'def_esquena', Math.round(this.N(nx)) + bal, TOP_H + 150, 6.4, this.N(nx) < this.N(ax), { z: 800 + i, fixa: true }); /* d'esquena, mirant cap a l'atacant: la pose mira a l'esquerra i es gira si l'atacant queda a la dreta */ });
    } else { // xut: només el xutador, en contrapicat (sense porteria: surt de l'escena)
      this.camN(-7, 1.3, 150, 215 + Math.sin(t * 2) * 2);
      this.spn('att', d.att, 'idle', 120, 326, 3.8, 1); { const t = this.punta('idle', 120, 326, 3.8); this.bn(t.x, t.y, 3); }
    }
  }

  // ---------------------------------------------------------------- ajudes d'escena normalitzada
  /** Punta de l'estic (on va la pilota) de la pose `pose` d'un jugador a X normalitzada `nx`, peus a `yb`, escala `s`, cara +1 (atac) o -1. */
  private punta(pose: string, nx: number, yb: number, s: number, cara = 1): { x: number; y: number } { const t = puntaEstic(pose, 1); return { x: nx + cara * t.x * ESC_Y(yb), y: yb + t.y * ESC_Y(yb) }; }
  /** Direcció de l'atac a la pantalla: +1 l'equip de l'usuari (cap a la dreta), -1 el rival (cap a l'esquerra). */
  private dir = 1;
  /** X normalitzada (l'atac sempre cap a +x) → X de pantalla. */
  private N(x: number): number { return this.dir === 1 ? x : W - x; }
  /** Jugador a X normalitzada; `cara` +1 mira cap a l'atac, -1 cap a la pròpia porteria. */
  private spn(id: string, p: any, pose: string, nx: number, yb: number, s: number, cara = 1, o: any = {}): void {
    this.sp(id, p, pose, Math.round(this.N(nx)), yb, s, cara * this.dir < 0, o);
  }
  /** Pilota a X normalitzada. */
  private bn(nx: number, y: number, s = 2.4, z = 900): void { this.bola(Math.round(this.N(nx)), y, s, z); }
  /** Càmera normalitzada: gir (positiu = horari cap a l'atac), ampliació i punt de mira. */
  private camN(roll: number, zoom: number, fnx = 180, fy = TOP_H / 2): void { this.S.camera({ roll: roll * this.dir, zoom, dx: this.N(fnx) - W / 2, dy: fy - TOP_H / 2 }); }
  /** Fons de pista que es mou en sentit contrari a l'atac (el jugador «avança» sense moure's de la càmera). */
  private pista(v: number): void { this.S.fons('pista', { scroll: this.dir * state.t * v }); if (v >= 60) this.S.ratlles(v, this.dir, state.t); }
  /** Tall diagonal de manga (cobreix `k`=0..1 des de l'esquerra, o es retira `k`=1..0 si `surt`). Sense flaix blanc. */
  private tall(k: number): void {
    if (k <= 0) return;
    const g = this.S.gFront, o = this.S.ox, base = lerp(-130, W + 300, Math.min(1, k)), y0 = -300, y1 = TOP_H + 300;
    const xb = (y: number) => base - y * 0.4;
    g.fillStyle(0x0a0f2c, 1); g.fillTriangle(o - 400, y0, o + xb(y0), y0, o - 400, y1); g.fillTriangle(o + xb(y0), y0, o + xb(y1), y1, o - 400, y1);
    g.lineStyle(10, 0x7fd1ff, 0.9); g.lineBetween(o + xb(y0), y0, o + xb(y1), y1);
  }
  /** Tall que es retira (la imatge nova apareix de dreta a esquerra... de dalt a baix, `u`=0..1). */
  private tallSurt(u: number): void {
    if (u >= 1) return;
    const g = this.S.gFront, o = this.S.ox, base = lerp(-380, W + 300, u), y0 = -300, y1 = TOP_H + 300;
    const xb = (y: number) => base - y * 0.4;
    g.fillStyle(0x0a0f2c, 1); g.fillTriangle(o + xb(y0), y0, o + W + 400, y0, o + W + 400, y1); g.fillTriangle(o + xb(y0), y0, o + xb(y1), y1, o + W + 400, y1);
    g.lineStyle(10, 0x7fd1ff, 0.9); g.lineBetween(o + xb(y0), y0, o + xb(y1), y1);
  }
  private flaix(a: number): void { const g = this.S.gFront; g.fillStyle(0xffffff, a); g.fillRect(this.S.ox - 300, -300, W + 600, TOP_H + 600); }

  // ---------------------------------------------------------------- cinemàtiques per beats
  private cine(c: any): void {
    if (c.kind === 'goal') return this.cineGol(c);
    if (c.kind === 'banner') return this.cineBanner(c);
    this.dir = c.d.att.team === 0 ? 1 : -1;
    const b = Math.min(c.nBeats - 1, c.beat), pl = beatPla(c.kind, b, finalAuto(c), c.d), p = Math.min(1, c.bt / (pl.auto ? pl.dur : tune.beat_s));
    this.sons(c, b);
    if (c.kind === 'sacada') this.cineSacada(c, b, p); else if (c.kind === 'dribble') this.cineRegat(c, b, p); else if (c.kind === 'pass') this.cinePassada(c, b, p); else this.cineXut(c, b, p);
  }
  /** Variant de xut del jugador (poses `xut_<variant>_carrega/_copeja`): la tria l'acció, i entre les possibles es va alternant (sense atzar de la simulació). */
  private varXut(d: any): string {
    const base = ACT[d.atkAct].base || d.atkAct, tot = ['pala', 'ras', 'reves', 'giro', 'lliscant'];
    const opcions = base === 'x_slap' ? ['pala', 'giro'] : base === 'x_cullera' ? ['lliscant', 'reves'] : base === 'x_ras' ? ['ras', 'reves'] : tot;
    const n = (state.stats.xuts[0] + state.stats.xuts[1] + d.att.id) % opcions.length; return opcions[n];
  }
  private especial(d: any): boolean { const A = ACT[d.atkAct]; return !!A.sig || (A.base || d.atkAct) === 'x_slap'; }

  // ---------------------------------------------------------------- sacada de centre
  /**
   * Sacada oficial amb UN SOL jugador a la pantalla cada vegada. 0: el sacador al cercle central, l'àrbitre xiula i espera un clic;
   * 1: el sacador toca la pilota ENRERE i ella surt volant cap a la càmera (ell ja no hi és); 2: la vista canvia al company que la
   * rep, que la controla mirant cap a la porteria rival. L'àrbitre mai surt a la pista (parla en un quadre).
   */
  private cineSacada(c: any, b: number, p: number): void {
    const d = c.d, S = this.S, a = d.att, m = d.target, e = ease(p), g = S.gBack, o = S.ox;
    S.fons('pista', { scroll: 0 });
    // línia de mig i cercle central: es veuen al xiulet i durant la passada; quan el company (lluny del mig del camp) rep la pilota ja no hi són
    if (b <= 1) { g.lineStyle(3, 0xffffff, 0.85); g.strokeEllipse(o + 180, 296, 330, 64); g.lineBetween(o + 180, 138, o + 180, TOP_H + 260); g.fillStyle(0xffffff, 0.9); g.fillCircle(o + 180, 296, 3); }
    // càmera FIXA durant tota la sacada (sense girs ni zooms)
    const A = { x: 90, y: 296, s: 2.9 }, M = { x: 245, y: 300, s: 3.1 };   // sacador a l'esquerra, company (altre jugador, altra postura) a la dreta
    const bola0 = this.punta('idle', A.x, A.y, A.s), bolaM = this.punta('patina_2', M.x, M.y, M.s);
    this.camN(0, 1.1, 150, 200);
    if (b === 0) { this.spn('att', a, 'idle', A.x, A.y, A.s, 1); this.bn(bola0.x, bola0.y, 2.6); }                       // xiulet: només el sacador
    else if (b === 1) { const q = { x: lerp(bola0.x, 340, e), y: lerp(bola0.y, bolaM.y, e), s: 2.6 };   // passada enrere: la pilota creua la pantalla cap al company
      this.spn('att', a, p < 0.35 ? 'passada' : 'idle', A.x, A.y, A.s, 1); this.bn(q.x, q.y, q.s); }
    else { const w = ease(Math.min(1, p * 1.6)), q = { x: lerp(-30, bolaM.x, w), y: bolaM.y, s: 2.6 };   // el company la rep patinant (l'altre jugador ja no es veu)
      this.spn('tg', m, 'patina_2', M.x, M.y, M.s, 1); this.bn(q.x, q.y, q.s); }
  }

  // ---------------------------------------------------------------- regat
  /** Regat: persecució baixa, el defensa creix des del fons, primer pla de peus i pilota, i la sortida (o la robada). */
  private cineRegat(c: any, b: number, p: number): void {
    const d = c.d, att = d.att, def = d.def, win = d.win && !d.foul, S = this.S, esp = this.especial(d), yb = 322, e = ease(p);
    if (b === 2 && esp) S.fons('linies', { scroll: Math.floor(state.t * 12) * 53 }); else this.pista(b === 3 && win ? 150 : 80);
    if (b === 0) { // avança amb la pilota: càmera baixa que el persegueix; el defensa, minúscul al fons
      this.camN(-5, 1.15, 150, 190);
      { const pa = this.cadencia(4), t = this.punta(pa, 150, yb, 3.2); this.spn('att', att, pa, 150, yb, 3.2); this.bn(t.x, t.y, 2.6); }
      if (def) this.spn('def', def, this.cadencia(3), lerp(310, 290, e), lerp(266, 272, e), lerp(1.45, 1.7, e), -1);
    } else if (b === 1) { // el defensa li surt a l'encontre: creix cap a la càmera
      this.camN(lerp(-5, 5, e), lerp(1.15, 1.4, e), lerp(150, 205, e), lerp(190, 200, e));
      { const pa = p < 0.8 ? this.cadencia(4) : 'idle', x = lerp(150, 165, e), t = this.punta(pa, x, yb, 3.2); this.spn('att', att, pa, x, yb, 3.2); this.bn(t.x, t.y, 2.6); }
      if (def) this.spn('def', def, p < 0.85 ? this.cadencia(4) : 'defensa', lerp(320, 250, e), lerp(272, 320, e), lerp(1.7, 3.3, e), -1);   // van l'un cap a l'altre
    } else if (b === 2) { // la jugada: primer pla extrem dels peus i la pilota (el cap queda fora del quadre)
      this.camN(-10, 2.0, 215, 292);
      // el xoc: l'atacant s'hi llança amb el regat i el defensa fa l'entrada (poses exagerades); esclat al punt de contacte
      this.spn('att', att, p > 0.12 ? 'regat' : 'driblat', 172, yb, 3.8);
      if (def) this.spn('def', def, p > 0.08 ? 'entrada' : 'defensa', 262, yb, 3.8, -1);
      if (p < 0.22) this.bolaAnime(this.N(224), yb - 2, 3.4, 0, 0, 1 - p / 0.22); else this.bn(224 + Math.sin(p * 11) * 9, yb - 6, 3.4);
    } else if (d.foul) { // falta
      this.camN(-6, 1.35, 215, 262);
      this.spn('att', att, 'cau', 175, yb, 3.5); if (def) this.spn('def', def, 'defensa', 262, yb, 3.7, -1); this.bn(220, yb - 4, 2.8);
    } else if (d.res === 'embolicada') { // s'embolica: els dos s'hi barallen i la pilota queda entre els estics
      this.camN(0, 1.45, 218, 270);
      this.spn('att', att, 'defensa', 190, yb, 3.5); if (def) this.spn('def', def, 'defensa', 250, yb, 3.5, -1); this.bn(220 + Math.sin(p * 14) * 3, yb + 2, 3);
    } else if (win) { // el deixa enrere: la càmera l'acompanya en un gir ràpid
      this.camN(lerp(2, 9, e), 1.2, lerp(195, 285, e), 236);
      { const pa = p < 0.92 ? this.cadencia(4) : 'idle', x = lerp(175, 330, e), sa = lerp(3.5, 3.1, e), t = this.punta(pa, x, yb + 6, sa); this.spn('att', att, pa, x, yb + 6, sa); this.bn(t.x, t.y, 2.6); }
      if (def) this.spn('def', def, p > 0.2 ? 'cau' : 'defensa', 250, yb, 3.3, -1);
    } else if (def) { // el defensa li roba la pilota i se'n va cap a la seva porteria (cap a -x)
      const k = seg(p, 0.3, 1), dx = lerp(250, 150, ease(k));
      this.camN(lerp(-3, -9, e), 1.3, lerp(225, 185, e), 240);
      this.spn('att', att, p > 0.2 ? 'cau' : 'driblat', 175, yb, 3.4);
      { const pd = p > 0.3 ? this.cadencia(4) : 'entrada', t = this.punta(pd, dx, yb + 6, 3.6, -1); this.spn('def', def, pd, dx, yb + 6, 3.6, -1); this.bn(t.x, t.y, 2.8); }
    }
  }

  // ---------------------------------------------------------------- passada
  /** Carril de la passada en perspectiva forçada: el qui passa és gran i a prop de la càmera, el receptor petit i al fons. */
  private carril(u: number): { x: number; y: number; s: number } { return { x: lerp(40, 292, u), y: lerp(336, 276, u), s: lerp(3.9, 2.0, u) }; }

  private cinePassada(c: any, b: number, p: number): void {
    const d = c.d, att = d.att, tg = d.target, A = ACT[d.atkAct], S = this.S, e = ease(p);
    const ok = !d.foul && (d.win || !d.def), def = ok ? null : d.def, P0 = this.carril(0), P1 = this.carril(0.97), WI = 0.34; // WI: on la talla el defensa
    // la pilota va arran de terra pel carril; només l'aixecada fa arc; a la tanca rebota
    const b0 = this.punta('carrega', P0.x, P0.y, P0.s), b1 = this.punta('idle', P1.x, P1.y, P1.s);
    const bola = (w: number): { x: number; y: number; s: number } => {
      let x = lerp(b0.x, b1.x, w), y = lerp(b0.y, b1.y, w);
      if (A.bank) { const m = Math.sin(w * Math.PI); y = lerp(b0.y, b1.y, w) - m * 118; x = lerp(b0.x, b1.x, w); }
      else if (d.atkAct === 'p_aixecada') y -= 40 * Math.sin(w * Math.PI);
      return { x, y, s: lerp(2.9, 1.7, w) };
    };
    const wi = bola(WI), sDef = lerp(3.5, 2.2, WI);
    const tdef = puntaEstic('defensa', 1), posInterc = { x: wi.x + tdef.x * sDef, y: wi.y - tdef.y * sDef, s: sDef };       // el seu estic toca la pilota: és al carril
    const posFora = { x: 200, y: 290, s: 2.5 };                                // passada bona: ell és darrere, fora del carril
    const dpos = ok ? posFora : posInterc;
    S.fons('pista', { scroll: b === 2 ? this.dir * state.t * 60 : 0 });
    if (b === 0) { // busca el company: la càmera ho abasta tot, lleugerament inclinada
      this.camN(-5, 1.0, 180, 176);
      this.spn('att', att, 'idle', P0.x, P0.y, P0.s, 1); this.bn(b0.x, b0.y, 2.9);
      if (tg) this.spn('tg', tg, this.cadencia(3), lerp(P1.x - 60, P1.x, e), P1.y, P1.s, 1);
      if (def) this.spn('def', def, 'defensa', dpos.x, dpos.y, dpos.s, -1);
    } else if (b === 1) { // passa: primer pla del xutador amb l'estic enrere
      this.camN(-9, 1.5, P0.x + 70, 270);
      this.spn('att', att, p < 0.7 ? 'driblat' : 'passada', P0.x, P0.y, P0.s, 1);   // passada: prepara amb l'estic baix i escombra (pose pròpia) this.bn(b0.x, b0.y, 2.9);
      if (tg) this.spn('tg', tg, 'idle', P1.x, P1.y, P1.s, 1);
      if (def) this.spn('def', def, 'defensa', dpos.x, dpos.y, dpos.s, -1);
    } else if (b === 2) { // la pilota viatja (la càmera la segueix): avança sola
      const w = ok ? e : e * WI, q = bola(w);
      this.camN(lerp(-9, 4, e), lerp(1.5, 1.1, e), lerp(P0.x + 70, 235, e), lerp(275, 262, e));
      this.spn('att', att, p < 0.35 ? 'passada' : 'idle', P0.x, P0.y, P0.s, 1);
      if (tg) this.spn('tg', tg, ok ? this.cadencia(3) : 'idle', P1.x, P1.y, P1.s, 1);
      if (def) this.spn('def', def, 'defensa', dpos.x, dpos.y, dpos.s, -1);
      const q2 = bola(Math.min(1, w + 0.03)); this.bolaAnime(this.N(q.x), q.y, q.s, this.angVol(q.x, q.y, q2.x, q2.y), 0.8);
    } else { // resultat: el receptor la rep, o el defensa la talla / hi ha falta
      if (d.foul) { this.camN(-6, 1.3, P0.x + 110, 290); this.spn('att', att, 'cau', P0.x, P0.y, P0.s, 1); if (def) this.spn('def', def, 'defensa', P0.x + 150, P0.y - 8, 3.3, -1); this.bn(b0.x + 40, b0.y, 2.9); if (tg) this.spn('tg', tg, 'idle', P1.x, P1.y, P1.s, 1); return; }
      if (ok) { this.camN(5, 1.4, P1.x + 5, 262); this.spn('att', att, 'idle', P0.x, P0.y, P0.s, 1); if (tg) this.spn('tg', tg, 'idle', P1.x, P1.y, P1.s, 1); if (def) this.spn('def', def, 'defensa', dpos.x, dpos.y, dpos.s, -1); this.bn(b1.x, b1.y, 1.8); }
      else { this.camN(5, 1.35, posInterc.x - 20, 280); this.spn('att', att, 'driblat', P0.x, P0.y, P0.s, 1); if (tg) this.spn('tg', tg, 'idle', P1.x, P1.y, P1.s, 1); if (def) this.spn('def', def, 'defensa', posInterc.x, posInterc.y, posInterc.s, -1); this.bn(wi.x, wi.y, wi.s); }
    }
  }

  // ---------------------------------------------------------------- xut
  /** Porteria en 3/4 (projecció oblíqua) dibuixada darrere dels sprites; coordenades normalitzades. */
  /** Porteria en 3/4: PNG (el marc davanter fa 343 px de ample al PNG de 512) col·locat perquè la boca davantera caigui a POR; si no hi és, el dibuix de reserva. */
  private porteriaObliqua(): void {
    if (!this.scene.textures.exists('png_porteria_34')) { this.porteriaObliquaVector(); return; }
    const sc = (POR.x1 - POR.x0) / 343;                                                                   // píxels de pantalla per píxel de PNG
    this.S.sprite('porta', 'png_porteria_34', undefined, this.N(POR.x0 + (256 - 25) * sc), POR.yb + (471 - 465) * sc, { ox: 0.5, oy: 0.92, s: sc * PX, flip: this.dir === -1, z: 150 });
  }
  private porteriaObliquaVector(): void {
    const g = this.S.gBack, o = this.S.ox, { x0, x1, top, yb } = POR, [dx, dy] = DEP;
    const P = (x: number, y: number): [number, number] => [o + this.N(x), y];
    const quad = (a: [number, number], b: [number, number], cc: [number, number], dd: [number, number], alpha: number): void => { g.fillStyle(0xffffff, alpha); g.fillTriangle(a[0], a[1], b[0], b[1], cc[0], cc[1]); g.fillTriangle(a[0], a[1], cc[0], cc[1], dd[0], dd[1]); };
    const malla = (a: [number, number], b: [number, number], cc: [number, number], dd: [number, number], n: number, m: number): void => {
      g.lineStyle(1, 0xffffff, 0.3);
      for (let i = 0; i <= n; i++) { const t = i / n; g.lineBetween(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(dd[0], cc[0], t), lerp(dd[1], cc[1], t)); }
      for (let j = 0; j <= m; j++) { const t = j / m; g.lineBetween(lerp(a[0], dd[0], t), lerp(a[1], dd[1], t), lerp(b[0], cc[0], t), lerp(b[1], cc[1], t)); }
    };
    const fa = P(x0, top), fb = P(x1, top), fc = P(x1, yb), fd = P(x0, yb), ba = P(x0 + dx, top + dy), bb = P(x1 + dx, top + dy), bc = P(x1 + dx, yb + dy), bd = P(x0 + dx, yb + dy);
    const costat = this.dir === 1 ? [fb, bb, bc, fc] : [fa, ba, bd, fd]; // el costat que s'entreveu des de la càmera
    quad(ba, bb, bc, bd, 0.10); malla(ba, bb, bc, bd, 12, 10);                       // fons
    quad(fa, fb, bb, ba, 0.14); malla(fa, fb, bb, ba, 14, 4);                         // sostre
    quad(costat[0], costat[1], costat[2], costat[3], 0.12); malla(costat[0], costat[1], costat[2], costat[3], 4, 10); // costat
    g.lineStyle(2, 0x14121f, 1); for (const [u, v] of [[fa, ba], [fb, bb], [fc, bc], [fd, bd], [ba, bb], [bb, bc], [bc, bd], [bd, ba]]) g.lineBetween(u[0], u[1], v[0], v[1]);
    for (const w of [6, 3]) { g.lineStyle(w, w === 6 ? 0x14121f : 0xff7a2a, 1); g.lineBetween(fd[0], fd[1], fa[0], fa[1]); g.lineBetween(fa[0], fa[1], fb[0], fb[1]); g.lineBetween(fb[0], fb[1], fc[0], fc[1]); }
  }

  /**
   * Perspectiva del xut. Els xuts rasos i precisos (xut ràpid, forçat, amb el patí) es veuen DES DE DARRERE del xutador, amb la
   * porteria al fons i el porter de cara, en una sola escena contínua; els potents i especials (pala, cullera, signatura) es
   * veuen de costat en contrapicat i amb un tall cap a la porteria en 3/4.
   */
  private perspectivaXut(d: any): 'darrere' | 'lateral' {
    const A = ACT[d.atkAct], base = A.base || d.atkAct;
    return !this.especial(d) && ['x_ras', 'xut_forcat', 'x_pati'].includes(base) ? 'darrere' : 'lateral';
  }

  /** Xut des de darrere: el xutador d'esquena en primer pla, la porteria al fons (que creix quan s'hi apropa) i el porter de cara. */
  private cineXutDarrere(c: any, b: number, p: number): void {
    const d = c.d, att = d.att, def = d.def, A = ACT[d.atkAct], base = A.base || d.atkAct, S = this.S, g = S.gBack, o = S.ox, t = state.t;
    const erra = d.res === 'goal' || d.res === 'anul', fora = d.res === 'fora', e = ease(p);
    // ---- decorat: paret, tanca de fusta i parquet amb perspectiva (línies que convergeixen al fons)
    const X0 = o - PAD, WW = W + 2 * PAD, H0 = 184;
    g.fillGradientStyle(0x2a3a70, 0x2a3a70, 0x141a38, 0x141a38, 1); g.fillRect(X0, -PAD, WW, PAD + 150);
    for (let i = -2; i < 6; i++) { g.fillStyle(0xffffff, 0.06); g.fillRect(o + i * 90 + 6, 70, 78, 44); g.fillStyle(0x7fd1ff, 0.35); g.fillRect(o + i * 90 + 6, 70, 78, 4); }
    g.fillStyle(0xa9c4e0, 1); g.fillRect(X0, 150, WW, H0 - 150); g.fillStyle(0xe8f0f8, 1); g.fillRect(X0, 150, WW, 4);
    g.fillGradientStyle(0xe6b274, 0xe6b274, 0xb67a40, 0xb67a40, 1); g.fillRect(X0, H0, WW, 420);
    g.lineStyle(2, 0x8a5628, 0.3); for (let i = -16; i <= 16; i++) g.lineBetween(o + 180 + i * 7, H0, o + 180 + i * 78, 560);
    const ph = (t * 0.55 * (b === 0 ? 1 : 0)) % 1;
    for (let k = 0; k < 9; k++) { const z = (k + ph) / 9, y = H0 + 380 * z * z; g.lineStyle(2, 0x8a5628, 0.28); g.lineBetween(X0, y, X0 + WW, y); }
    g.lineStyle(3, 0xffffff, 0.8); g.strokeEllipse(o + 180, 222, 250, 38);
    // ---- porteria al fons: durant l'enfilada s'apropa (creix i baixa)
    const av = b === 0 ? e : 1, GW = 150, GH = 84, GB = 214, CX = 180;
    const gw = lerp(70, GW, av), gh = lerp(40, GH, av), gb = lerp(190, GB, av);
    if (this.scene.textures.exists('png_porteria_frontal')) { // PNG: boca de 456 x 259 px, base a y = 455 (peus a 471)
      const sc = gw / 456;
      S.sprite('porta', 'png_porteria_frontal', undefined, CX + (256 - 255) * sc, gb + (471 - 455) * sc, { ox: 0.5, oy: 0.92, s: sc * PX, z: 150 });
    } else {
      const gx0 = o + CX - gw / 2, gx1 = o + CX + gw / 2, gtop = gb - gh, dh = gh * 0.1, bw = gw * 0.12;
      g.fillStyle(0xffffff, 0.1); g.fillRect(gx0 + bw, gtop - dh, gw - 2 * bw, gh);
      g.lineStyle(1, 0xffffff, 0.3); for (let i = 0; i <= 14; i++) { const x = gx0 + (gw / 14) * i; g.lineBetween(x, gtop, lerp(x, o + CX, 0.12), gtop - dh); g.lineBetween(x, gb, lerp(x, o + CX, 0.12), gb - dh); }
      for (let j = 0; j <= 6; j++) g.lineBetween(gx0, gtop + (gh / 6) * j, gx1, gtop + (gh / 6) * j);
      for (const w of [6, 3]) { g.lineStyle(w, w === 6 ? 0x14121f : 0xff7a2a, 1); g.lineBetween(gx0, gb, gx0, gtop); g.lineBetween(gx0, gtop, gx1, gtop); g.lineBetween(gx1, gtop, gx1, gb); }
    }
    // ---- objectiu del xut dins de la porteria (finals)
    const tgPla = OBJ_XUT[base] || [0, -40], salva = !erra && !fora && !d.pal, fr = Math.min(0.9, Math.max(0.1, -tgPla[1] / 80));
    const tx = fora ? CX + (tgPla[0] >= 0 ? 1 : -1) * 108 : CX + (salva ? Math.max(-GW * 0.2, Math.min(GW * 0.2, tgPla[0] * 1.3)) : tgPla[0] * 1.3), ty = fora ? GB - GH * 0.5 : GB - fr * GH;
    // ---- porter, de cara
    const ks = (gw * PORTER_K) / 456, defA = d.defAct ? (ACT[d.defAct].base || d.defAct) : 'k_bloca';
    const porter = (u: number): void => {
      if (!def) return;
      const ue = ease(u), shuffle = b <= 1 ? Math.sin(t * 3) * 5 : 0;
      if (fora) { this.sp('por', def, 'kf0', CX + shuffle, gb - 2, ks, false, { fixa: true }); return; }
      // no es llança: es desplaça uns passos i aixeca els braços; si para, és just on arriba la pilota; si és gol, hi arriba tard
      const meta = salva ? tx : CX + (tx - CX) * 0.85, x = lerp(CX, meta, ease(seg(u, 0.05, 0.75)));   // es llança cap on va la pilota (si és gol hi arriba tard)
      const lluny = Math.abs(meta - CX) > 25, inclina = lluny ? Math.sign(tx - CX) * 32 * ease(seg(u, 0.05, 0.75)) : 0;
      this.sp('por', def, u > 0.2 && (fr > 0.45 || lluny) ? 'kf1' : 'kf0', x + shuffle, gb - 2, ks, false, { fixa: true, angle: inclina });
    };
    // ---- xutador, d'esquena en primer pla (el seu estic és dins la textura)
    const sx = 100, syb = 340 + (b === 0 ? Math.sin(t * 9) * 2 : 0), ss = 2.8;
    const forwards = b >= 2 && (b > 2 || p > 0.12);
    this.sp('att', att, forwards ? 'esquena' : 'esq_xut0', sx, syb, ss, false, { z: 800, fixa: true });
    // ---- pilota: del seu estic al lloc de la porteria, en un sol vol continu (b2 + b3)
    const t0 = puntaEstic('esq_xut0', 1), S0 = { x: sx + t0.x * ss, y: syb + t0.y * ss }, camina = (u: number) => ({ x: lerp(S0.x, tx, u), y: lerp(S0.y, ty, u) - 12 * Math.sin(Math.PI * u), s: lerp(2.8, 1.0, u) });
    if (b <= 1) { this.bola(S0.x, S0.y, 2.8, 900); porter(0); }
    else if (b === 2) { // al cop s'aixafa; després surt estirada cap a la porteria
      const u = Math.min(1, seg(p, 0.1, 1)) * 0.5, q = camina(u), q2 = camina(u + 0.03), ang = Math.atan2(q2.y - q.y, q2.x - q.x) * 180 / Math.PI;
      if (p < 0.1) this.bolaAnime(q.x, q.y, q.s, 0, 0, 1); else this.bolaAnime(q.x, q.y, q.s, ang, 0.7); porter(0);
    }
    else if (b === 3) { const u = 0.5 + 0.5 * p, q = camina(u), q2 = camina(Math.min(1, u + 0.03)); this.bolaAnime(q.x, q.y, q.s, Math.atan2(q2.y - q.y, q2.x - q.x) * 180 / Math.PI, lerp(0.7, 0.2, p)); porter(seg(p, 0.1, 1)); }
    else {
      porter(1); const gF = S.gFront; let bx = tx, by = ty, bs = 1.0;
      const surt = (cap2: number) => { bx = lerp(tx, tx + cap2 * 70, e); by = lerp(ty, 332, e) - 50 * Math.sin(Math.PI * e); bs = lerp(1.1, 3.0, e); };
      if (fora) { bx = lerp(tx, tx + Math.sign(tx - CX) * 70, e); by = lerp(ty, 176, e); bs = lerp(1.0, 0.7, e); }
      else if (erra) { by = ty - 6 * ease(seg(p, 0, 0.5)); bs = 0.9; gF.lineStyle(2, 0xffffff, 1 - p); gF.strokeCircle(o + tx, ty, 6 + p * 36); gF.strokeCircle(o + tx, ty, 3 + p * 20); }
      else if (d.pal) { const post = tx >= CX ? CX + GW / 2 : CX - GW / 2, k = seg(p, 0, 0.4), r = seg(p, 0.4, 1); bx = r > 0 ? lerp(post, post + Math.sign(tx - CX) * -60, r) : lerp(tx, post, k); by = r > 0 ? lerp(ty, 332, r) - 40 * Math.sin(Math.PI * r) : ty; bs = r > 0 ? lerp(1.1, 2.8, r) : 1.0; if (r > 0 && r < 0.4) { gF.lineStyle(3, 0xffffff, 1 - r / 0.4); gF.strokeCircle(o + post, ty, 6 + r * 40); } }
      else if (d.res === 'rebound') surt(tx >= CX ? 1 : -1);
      else { bs = 1.1; }                                                                      // atrapada: la pilota queda a les mans del porter
      this.bola(bx, by, bs, 900);
    }
    // ---- càmera: recta, amb un lleuger gir només en el xut
    const roll = b === 2 ? lerp(0, 3, e) : b === 3 ? lerp(3, 0, e) : 0;
    const cam = (zoom: number, fx: number, fy: number): void => S.camera({ roll, zoom, dx: fx - W / 2, dy: fy - TOP_H / 2 });
    if (b === 0) cam(lerp(1.0, 1.1, e), 180, 250); else if (b === 1) cam(lerp(1.1, 1.3, e), lerp(165, 172, e), 285);
    else if (b === 2) cam(lerp(1.3, 1.15, e), 175, lerp(285, 255, e)); else if (b === 3) cam(lerp(1.15, 1.35, e), 180, lerp(255, 225, e)); else cam(1.35, 180, 228);
  }

  private cineXut(c: any, b: number, p: number): void {
    const d = c.d, att = d.att, A = ACT[d.atkAct], base = A.base || d.atkAct, S = this.S, esp = this.especial(d), e = ease(p);
    if (this.perspectivaXut(d) === 'darrere') return this.cineXutDarrere(c, b, p);
    const erra = d.res === 'goal' || d.res === 'anul', fora = d.res === 'fora', yb = 324;
    const tgPla = OBJ_XUT[base] || [0, -40], salva = !erra && !fora && !d.pal;                              // salva: la pilota va a l'abast del porter (un braç o una cama)
    const tgx = fora ? POR.cx + (tgPla[0] >= 0 ? 1 : -1) * 175 : POR.cx + (salva ? Math.max(-34, Math.min(34, tgPla[0])) : tgPla[0]);
    const tgy = fora ? POR.top - 10 : salva ? Math.max(POR.yb - 124, Math.min(POR.yb - 29, 292 + tgPla[1] * 1.6)) : 292 + tgPla[1] * 1.6;
    if (b <= 2) { // ---- escena del xutador: SENSE porteria
      const nx0 = 130, v = this.varXut(d), pCar = `xut_${v}_carrega`, pCop = `xut_${v}_copeja`;
      if (b === 1 && esp) S.fons('linies', { scroll: Math.floor(state.t * 12) * 53 }); else this.pista(b === 0 ? 85 : b === 2 ? 220 : 0);
      if (b === 0) { // s'enfila: càmera baixa i inclinada, ell creix cap a la lent
        const nx = lerp(95, 150, e), s = lerp(3.0, 3.5, e);
        this.camN(-6, 1.15, nx + 20, 205);
        { const pa = this.cadencia(4), t = this.punta(pa, nx, yb, s); this.spn('att', att, pa, nx, yb, s, 1); this.bn(t.x, t.y, 2.7); }
      } else if (b === 1) { // arma el xut: primer pla molt tancat, horitzó molt inclinat
        this.camN(lerp(-6, -13, e), lerp(1.3, 1.95, e), nx0 + 40, lerp(240, 270, e));
        { const t = this.punta(pCar, nx0, yb, 4.0); this.spn('att', att, pCar, nx0, yb, 4.0, 1); this.bn(t.x, t.y, 3.4); }
      } else { // xuta: la pilota surt a tota velocitat de l'escena (cap a +x, on és l'atac) i un tall diagonal ens porta a la porteria
        const k = seg(p, 0.16, 0.85), kk = 1 - Math.pow(1 - k, 2.6) /* surt disparada de l'estic i després es frena */, tc = this.punta(pCop, nx0, yb, 4.0), xBola = lerp(tc.x, nx0 + 700, kk), yBola = lerp(tc.y, tc.y - 55 + (base === 'x_cullera' ? -40 : 0), k);
        this.camN(lerp(-13, 7, seg(p, 0.1, 0.9)), lerp(1.95, 1.2, ease(seg(p, 0.05, 0.8))), lerp(nx0 + 40, nx0 + 230, ease(seg(p, 0.12, 0.85))), lerp(270, 235, e));
        this.spn('att', att, pCop, nx0, yb, 4.0, 1);
        if (p < 0.16) this.bolaAnime(this.N(tc.x), tc.y, 3.4, 0, 0, 1); // aixafada al cop
        else this.bolaAnime(this.N(xBola), yBola, lerp(3.4, 1.4, k), this.dir === 1 ? -12 : 12, 0.9); // surt estirada
        if (esp && p > 0.1 && p < 0.2) this.flaix(0.55);
        this.tall(seg(p, 0.78, 1));
      }
      return;
    }
    // ---- escena de la porteria i el porter (un sol tall): la pilota hi entra des del costat per on ha sortit
    this.pista(0); this.porteriaObliqua();
    const def = d.def, kx = POR.cx, ky = POR.yb - 4, ks = 3.9, alt = tgy < ky - 80;                           // pilota alta: es treu la mà; baixa: la cama
    // El porter d'hoquei no es llança: es desplaça uns passos i treu una mà o un peu. Si para, la mà/peu coincideix amb la pilota; si és gol, hi arriba tard.
    const kxT = salva ? tgx + 12 : kx + (tgx - kx) * 0.85;   // es mou cap on va la pilota; si és gol arriba tard (no hi arriba del tot)
    const porter = (u: number): void => {
      if (!def) return;
      if (fora) { this.spn('por', def, 'k_idle', kx, ky, ks, -1, { fixa: true }); return; }
      const x = lerp(kx, kxT, ease(seg(u, 0.05, 0.75)));
      this.spn('por', def, u > 0.35 ? (alt ? 'k_atrapa' : 'k_guardes') : 'k_idle', x, ky, ks, -1, { fixa: true });
    };
    if (b === 3) { // la pilota hi entra volant per l'esquerra normalitzada i arriba al porter
      const pb = lerp(-40, tgx, p * p * 0.35 + p * 0.65), yBola = lerp(tgy - 70, tgy, p) - (base === 'x_cullera' ? 30 * Math.sin(p * Math.PI) : 0);
      this.camN(lerp(7, 9, e), lerp(1.0, 1.22, e), lerp(150, tgx - 20, e), lerp(190, tgy + 10, e));
      porter(p); this.bolaAnime(this.N(pb), yBola, lerp(3.4, 2.3, p), this.angVol(pb, yBola, tgx, tgy), lerp(1.2, 0.2, p));
      this.tallSurt(seg(p, 0, 0.16));
      return;
    }
    // b === 4: resultat — xarxa, parada, rebot, pal o fora
    this.camN(9, 1.25, lerp(tgx - 20, tgx - 5, e), tgy + 10);
    porter(1);
    let bx = tgx, by = tgy, bs = 2.3;
    if (fora) { const k = seg(p, 0.05, 1); bx = lerp(tgx, tgx + Math.sign(tgPla[0] || 1) * 140, k); by = lerp(tgy, 296, k) - 60 * Math.sin(k * Math.PI); bs = lerp(2.3, 1.7, k); }
    else if (erra) { // a la xarxa: la pilota s'enfonsa cap al fons i la xarxa fa onades
      const k = ease(seg(p, 0, 0.6)); bx = lerp(tgx, tgx + DEP[0] * 0.55, k); by = lerp(tgy, tgy + DEP[1] * 0.55 + 38, k); bs = lerp(2.3, 1.9, k);
      const g = S.gFront, o = S.ox; g.lineStyle(2, 0xffffff, 1 - p); g.strokeCircle(o + this.N(bx), by, 8 + p * 46); g.strokeCircle(o + this.N(bx), by, 4 + p * 26);
    } else if (d.pal) { // toca el pal i torna
      const post = tgPla[0] >= 0 ? POR.x1 : POR.x0, k = seg(p, 0, 0.45), r = seg(p, 0.45, 1);
      bx = r > 0 ? lerp(post, post - 90, r) : lerp(tgx, post, k); by = r > 0 ? lerp(tgy, 304, r) - 44 * Math.sin(r * Math.PI) : lerp(tgy, tgy - 6, k);
      if (r > 0 && r < 0.45) { const g = S.gFront, o = S.ox; g.lineStyle(3, 0xffffff, 1 - r / 0.45); g.strokeCircle(o + this.N(post), tgy, 6 + r * 40); }
    } else if (d.res === 'rebound') { bx = lerp(tgx, kx - 95, e); by = lerp(tgy, 300, e) - 70 * Math.sin(e * Math.PI); }
    else { bx = tgx; by = tgy; bs = 2.3; } // atrapada: la pilota queda a la mà o al peu del porter, on ha arribat
    this.bn(bx, by, bs);
  }

  private cineGol(c: any): void {
    const S = this.S, t = c.t, sc = c.scorer; this.dir = c.team === 0 ? 1 : -1; S.fons('pista', { scroll: 0 }); this.camN(-4, lerp(1.0, 1.25, ease(seg(t, 0, 0.5))), 180, 230);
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
    const f = c.fx || (c.fx = {}), d = c.d, J = this.juice, k = 'b' + b, nou = !f[k]; f[k] = 1;
    if (c.kind === 'sacada') { if (b === 1) so('xoc'); else if (b === 2) so('ding'); return; }
    const shot = c.kind === 'shot', clau = shot ? 2 : (c.kind === 'dribble' ? 2 : 1);
    const tc = c.kind === 'pass' ? beatPla(c.kind, b).dur * 0.7 : shot ? beatPla(c.kind, b).dur * 0.16 : 0;   // quan l'estic toca la pilota dins del beat
    if (b === clau && !f.cop && c.bt >= tc) { f.cop = 1; // el cop d'estic: so sec, aturada de fotogrames, sacsejada i flaix (més fort als xuts potents i especials)
      const fort = shot && this.especial(d); so('cop'); J.congela(fort ? 0.12 : shot ? 0.08 : 0.05); J.tremola(fort ? 6 : shot ? 4 : 2); J.flaixa(0xffffff, fort ? 0.4 : 0.18); J.vibra(fort ? 45 : 25);
    }
    if (!nou) return;
    if (b !== clau && b > 0) so('whoosh');
    if (b === (shot ? 4 : 3)) {
      if (d.foul) so('xiulet'); else if (d.res === 'goal') so('estrelles'); else if (d.res === 'anul') so('buzzer');
      else if (d.pal) so('fusta'); else if (d.res === 'save' || d.res === 'rebound') so('parada'); else if (d.win) so('ding'); else so('baix');
    }
  }
}
