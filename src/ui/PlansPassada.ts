// Plans de la passada (passa, insert_bota, vol, resultat, camp), del duel per la pilota (pilota_busca, pilota_disputa, resultat) i de l'àrbitre,
// dibuixats com un anime de Captain Tsubasa: talls ràpids dins de cada pla, càmera inclinada i ampliada (CamManual), ratlles de velocitat
// dirigides, línies de concentració, estela de la pilota, pantalles dividides en diagonal, ralentís que frenen abans del contacte i
// aturades de fotogrames a l'impacte. TopCinematicView només els hi passa el context (`CtxPas`); aquí no es toca mai l'estat del joc.
// Ritme: curt (cara) – curt (cop) – mitjà (vol) – llarg (el receptor o la tallada). Cap onomatopeia ni text de més a la pantalla.
import * as Phaser from 'phaser';
import { W, TOP_H, COL, rebot, seg, hashN } from './Estil';
import { state } from '../core/rt';
import { ACT } from '../data/accions';
import { T } from '../i18n/ca';
import { spriteBola, spriteArbitre, TEX } from './VectorArt';
import { puntaEstic } from './Sprites';
import type { PanelSlot } from './PanelSlot';
import type { Juice } from './Juice';
import { CamManual, CX, CY, TAU, angEntre, banda, clar, cop, entra3, estela, fin, fosc, lerp, liniesConc, liniesDirigides, omple, poli, sua, surt3, escombra } from './CamPassada';

/** El que els plans necessiten de TopCinematicView (que és qui té els sprites, les poses i el fons de pista). */
export interface CtxPas {
  S: PanelSlot; juice: Juice | null; scene: Phaser.Scene;
  /** +1 si ataca l'usuari (cap a la dreta), -1 si ataca el rival. */
  dir: number;
  /** Jugador a la pantalla (x i peus en píxels del visor, escala `s` fixa). */
  sp(id: string, p: any, pose: string, x: number, yb: number, s: number, flip: boolean, o: any): void;
  tex(nom: string): boolean;
  anim(nom: string, p: number, reserva: string): string;
  cadencia(): string;
  /** Textura de la cara expressiva (esforc, decidida, sorpresa, panic) d'un jugador, o null. */
  cara(jug: any, expr: string): string | null;
  /** Color d'equip d'un jugador (samarreta una mica fosca). */
  color(jug: any, reserva: number): number;
  /** Fons de pista (parquet, tanca i públic) que corre a `v` px/s. */
  pista(v: number): void;
}

const COLS_FOC = [0xffffff, 0xffe14a, 0x7fd1ff];
/** Angle del món (atac cap a +x) → angle de la pantalla. */
const aS = (m: number, a: number): number => (m === 1 ? a : 180 - a);
/** Direcció de la passada al món (graus): en diagonal cap amunt, perquè es llegeixi de qui a qui. */
const ANG_PAS = -22;
const once = (c: any, k: string, f: () => void): void => { const x = c.fx || (c.fx = {}); if (x[k]) return; x[k] = 1; f(); };
const ESC = (yb: number): number => 0.0092 * yb;

/** Dades de la passada d'aquesta jugada: si arriba, qui la talla i si és a l'aire. */
function geo(c: any): { d: any; A: any; ok: boolean; def: any; tall: boolean; att: any; tg: any; aire: boolean; foul: boolean } {
  const d = c.d, A = ACT[d.atkAct], ok = !d.foul && (d.win || !d.def), def = ok ? null : (d.interceptor || d.def);
  return { d, A, ok, def, tall: !ok && !d.foul && !!def, att: d.att, tg: d.target, aire: !!(A.bank || d.atkAct === 'p_aixecada'), foul: !!d.foul };
}
/** Sprite d'un jugador col·locat amb la càmera manual (peus a (wx, wy) del món, escala `s` abans de la càmera, `cara` +1 mira cap a l'atac). */
function spr(ctx: CtxPas, cam: CamManual, id: string, jug: any, pose: string, wx: number, wy: number, s: number, cara: number, o: { z?: number; angle?: number; alpha?: number } = {}): void {
  const q = cam.p(wx, wy);
  ctx.sp(id, jug, pose, q.x, q.y, s * cam.z, cara * ctx.dir < 0, { fixa: true, z: o.z ?? 120 + wy * 0.2, angle: cam.angle + (o.angle ?? 0) * ctx.dir, alpha: o.alpha });
}
/** Punta de l'estic d'una pose al món (peus a (wx, wy), escala `s`). */
function punta(pose: string, wx: number, wy: number, s: number, cara: number): { x: number; y: number } { const t = puntaEstic(pose, cara); return { x: wx + t.x * s, y: wy + t.y * s }; }
/** Pilota de radi `r` px (centre a (x, y) de la pantalla). */
function bolaPx(ctx: CtxPas, x: number, y: number, r: number, ang = 0, z = 900): void { ctx.S.sprite('bola', spriteBola(ctx.scene), undefined, x, y, { ox: 0.5, oy: 0.5, s: r / 4.5, z, angle: ang }); }
/** Fons abstracte amb el color de l'equip: base fosca, banda diagonal clara i una vora brillant (guia d'art: cap fons realista en un primer pla). */
function fonsEquip(ctx: CtxPas, jug: any, ang: number, reserva = 0xd9701a, desp = 0): number {
  const S = ctx.S, g = S.gBack, ox = S.ox, col = ctx.color(jug, reserva);
  omple(g, ox, fosc(col, 0.4));
  banda(g, ox, CX, CY + 20 + desp, 940, 170, ang, fosc(col, 0.95), 0.6);
  banda(g, ox, CX, CY + 20 + desp, 940, 34, ang, clar(col, 0.55), 0.35);
  return col;
}
/** Impacte (una sola vegada per clau): aturada de fotogrames, flaix i sacsejada curts i un esclat d'estrelles al punt (x, y) de la pantalla. */
function golpe(ctx: CtxPas, c: any, clau: string, x: number, y: number, fort = 1): void {
  once(c, 'g_' + clau, () => {
    const J = ctx.juice; if (!J) return;
    J.congela(0.09 * fort); J.tremola(5 * fort); J.flaixa(0xffffff, 0.45 * fort); J.vibra(Math.round(30 * fort));
    J.esclat(x, y, Math.round(20 * fort), { forma: 'estrella', cols: COLS_FOC, vmin: 70, vmax: 230, g: 30, vida: 0.4, mida: 3 });
    J.anell(x, y, 0xffffff, 56 * fort, 4);
  });
}
/** Franges negres inclinades que deixen només una tira panoràmica (els ulls, la cara) i les seves vores blanques. Va a gFront. */
function tira(ctx: CtxPas, y0: number, y1: number, inclina: number): void {
  const gF = ctx.S.gFront, ox = ctx.S.ox, m = ctx.dir, yT = (x: number, y: number) => y + inclina * m * (1 - 2 * x / W);
  const top: [number, number][] = [[-60, -60], [W + 60, -60], [W + 60, yT(W + 60, y0)], [-60, yT(-60, y0)]], bot: [number, number][] = [[-60, yT(-60, y1)], [W + 60, yT(W + 60, y1)], [W + 60, TOP_H + 60], [-60, TOP_H + 60]];
  poli(gF, ox, top, 0x000000); poli(gF, ox, bot, 0x000000);
  gF.lineStyle(3, 0xffffff, 1); gF.lineBetween(ox - 60, yT(-60, y0), ox + W + 60, yT(W + 60, y0)); gF.lineBetween(ox - 60, yT(-60, y1), ox + W + 60, yT(W + 60, y1));
}

// ======================================================================================================== passada
/** Plans de la passada: passa (tall de cara + passador baix), insert_bota (el cop), vol (la pilota creua), resultat (receptor o tallada). */
export function plaPassada(ctx: CtxPas, c: any, nom: string, p: number): void {
  if (nom === 'insert_bota') return insertPas(ctx, c, p);
  if (nom === 'vol') return volPas(ctx, c, p);
  if (nom === 'resultat') { const G = geo(c); return G.foul ? faltaPas(ctx, c, p) : G.A.wall && G.d.def ? (G.ok ? paretPas(ctx, c, p) : tallaPas(ctx, c, p)) : G.ok ? recullPas(ctx, c, p) : tallaPas(ctx, c, p); }
  return passaPas(ctx, c, p);
}

/** Pla `passa`: primer tall (0..40 %) la franja dels ulls del passador, inclinada cap a on va la passada; després, el passador baix i enorme amb el company petit a dalt a la dreta. */
function passaPas(ctx: CtxPas, c: any, p: number): void {
  const G = geo(c), S = ctx.S, g = S.gBack, gF = S.gFront, ox = S.ox, m = ctx.dir, t = state.t;
  if (p < 0.4) {
    const u = p / 0.4, col = ctx.color(G.att, 0xd9701a);
    omple(g, ox, 0x000000); omple(g, ox, fosc(col, 0.8));
    liniesDirigides(g, ox, { ang: aS(m, -8), t, n: 18, vel: 1300, llarg: 190, cols: [0xffffff, 0xffe14a], alpha: 0.6, gruix: 3 });
    liniesConc(g, ox, CX, CY, { t, r0: 70, r1: 330, col: 0xffffff, alpha: 0.28, gruix: 9 });
    const kx = ctx.cara(G.att, 'decidida'), sc = lerp(1.0, 1.16, surt3(u));
    if (kx) ctx.S.sprite('cara', kx, undefined, CX + Math.sin(t * 70) * 1.5, CY, { ox: 0.5, oy: 0.5, s: sc, z: 50, angle: m * -5 });
    tira(ctx, 104, 248, 22);
    if (p < 0.06) omple(gF, ox, 0xffffff, 0.55 * (1 - p / 0.06));
    return;
  }
  const u = (p - 0.4) / 0.6, cam = new CamManual(m).set(lerp(150, 178, sua(u)), 206, lerp(1.0, 1.24, sua(u)), lerp(-3, -9, surt3(u)));
  const PX = 96, PY = 348, sP = 5.4, RX = 306, RY = 232, sR = 2.0;
  const pose = ctx.anim('passa', 0.12 + 0.5 * u, 'passada'), tip = punta(pose, PX, PY, sP, 1), chest = { x: RX, y: RY - 52 };
  const tipS = cam.p(tip.x, tip.y), chS = cam.p(chest.x, chest.y), ang = angEntre(tipS, chS);
  fonsEquip(ctx, G.att, ang);
  liniesDirigides(g, ox, { ang, t, n: 26, vel: 1200, llarg: 160, cols: COLS_FOC, alpha: 0.55, gruix: 2.8, sem: 3 });
  // el company que la rebrà: petit, lluny, a dalt a la dreta; un cercle de mira i xurrons que hi van
  if (G.tg) spr(ctx, cam, 'tg', G.tg, ctx.cadencia(), RX, RY, sR, -1, { z: 110 });
  const rr = lerp(44, 26, sua(u)) * cam.z;
  g.lineStyle(3, 0xffe14a, 0.95); g.strokeCircle(ox + chS.x, chS.y, rr); g.lineStyle(2, 0xffffff, 0.8); g.strokeCircle(ox + chS.x, chS.y, rr * 0.55);
  liniesConc(g, ox, chS.x, chS.y, { t, n: 14, r0: rr * 1.05, r1: rr * 1.7, col: 0xffe14a, alpha: 0.85, gruix: 6 });
  for (let k = 0; k < 5; k++) {
    const f = (k / 5 + t * 2.2) % 1, q = lerp(0.12, 0.8, f), x = lerp(tipS.x, chS.x, q), y = lerp(tipS.y, chS.y, q), a = ang * Math.PI / 180, sz = 9 * cam.z * (0.6 + 0.6 * q);
    g.fillStyle(0xffe14a, Math.sin(f * Math.PI) * 0.95);
    g.fillTriangle(ox + x + Math.cos(a) * sz, y + Math.sin(a) * sz, ox + x - Math.cos(a) * sz * 0.6 - Math.sin(a) * sz, y - Math.sin(a) * sz * 0.6 + Math.cos(a) * sz, ox + x - Math.cos(a) * sz * 0.6 + Math.sin(a) * sz, y - Math.sin(a) * sz * 0.6 - Math.cos(a) * sz);
  }
  spr(ctx, cam, 'att', G.att, pose, PX, PY, sP, 1, { z: 300 });
  bolaPx(ctx, tipS.x, tipS.y, 12 * cam.z, 0, 900);
}

/** Pla `insert_bota` de la passada: la pala colpeja la pilota a pantalla gairebé completa, amb ratlles que se'n van cap al receptor, i un tall de llum que porta al vol. */
function insertPas(ctx: CtxPas, c: any, p: number): void {
  const S = ctx.S, g = S.gBack, gF = S.gFront, ox = S.ox, m = ctx.dir, t = state.t, ang = aS(m, ANG_PAS);
  omple(g, ox, 0x07091c);
  liniesDirigides(g, ox, { ang, t, n: 30, vel: 1700, llarg: 220, cols: COLS_FOC, alpha: 0.7, gruix: 3.2, sem: 5 });
  liniesConc(g, ox, CX - 12 * m, CY + 10, { t, r0: 110, r1: 340, col: 0xffffff, alpha: 0.5, gruix: 10 });
  const key = 'efecte_cop_estic', fl = m === -1;
  if (ctx.S && ctx.scene.textures.exists(key)) {
    const W0 = ctx.scene.textures.get(key).getSourceImage() as HTMLImageElement, px = lerp(230, 470, cop(fin(p, 0, 0.3))) * (1 + 0.025 * Math.sin(p * 55) * (1 - p)), sh = (1 - p) * 3;
    S.sprite('ins', key, undefined, CX + (fl ? 12 : -12) + Math.sin(p * 90) * sh, CY - 6 + Math.cos(p * 80) * sh, { ox: 0.5, oy: 0.5, s: px * TEX / W0.width, z: 50, flip: fl, angle: m * -9 * (1 - p) });
  } else bolaPx(ctx, CX, CY, 40, 0, 50);
  // la pilota surt disparada cap amunt i a la dreta: una ratlla blanca llarga i un tall de llum que tapa el pla
  const k = fin(p, 0.62, 1);
  if (k > 0) {
    const a = ang * Math.PI / 180, L = lerp(40, 520, entra3(k));
    estela(gF, ox, CX + Math.cos(a) * 30, CY + Math.sin(a) * 30, CX + Math.cos(a) * L, CY + Math.sin(a) * L, 26 * (1 - k * 0.5), 0xffffff, 0.95);
    escombra(gF, ox, fin(p, 0.78, 1), ang, 0xffffff, 60);
  }
}

/** Camí de la pilota a la passada en perspectiva forçada: el passador és gran i a prop (esquerra, a baix), el receptor petit i lluny (dreta, a dalt). */
const carrilPas = (u: number): { x: number; y: number } => ({ x: lerp(40, 292, u), y: lerp(336, 276, u) });
/** Pla `vol`: la pilota creua l'enquadrament amb una estela i ratlles dirigides; frena (ralentí) abans d'arribar al receptor o al defensor que la talla. */
function volPas(ctx: CtxPas, c: any, p: number): void {
  const G = geo(c), S = ctx.S, g = S.gBack, gF = S.gFront, ox = S.ox, m = ctx.dir, t = state.t, N = (x: number): number => (m === 1 ? x : W - x);
  ctx.pista(260);
  const sP = 4.3, sR0 = 2.4, P0 = carrilPas(0), P1 = carrilPas(0.97), WI = 0.34;
  const tp = punta('passada', P0.x, P0.y, sP, 1), tr = punta('idle', P1.x, P1.y, sR0, 1);
  const bola = (w: number): { x: number; y: number } => {
    const x = lerp(tp.x, tr.x, w); let y = lerp(tp.y, tr.y, w);
    if (G.A.bank) y -= Math.sin(w * Math.PI) * 78; else if (G.d.atkAct === 'p_aixecada') y -= 36 * Math.sin(w * Math.PI);
    return { x, y };
  };
  const fi = G.ok ? 0.97 : WI, w = fi * (1 - Math.pow(1 - p, 2.2)), b = bola(w), b0 = bola(Math.max(0, w - 0.3)), r = lerp(12, 6, w);
  const ang = angEntre({ x: N(bola(0).x), y: bola(0).y }, { x: N(bola(1).x), y: bola(1).y });
  liniesDirigides(g, ox, { ang, t, n: 26, vel: 1900, llarg: 240, cols: [0xffffff, 0xcfe8ff], alpha: 0.75, gruix: 3.2, cy: 240, sem: 9 });
  // passador: es queda en la pose de seguiment del cop (peu endavant, estic alçat) i retrocedeix una mica
  ctx.sp('att', G.att, 'passada', Math.round(N(P0.x - 6 * sua(fin(p, 0, 0.5)))), P0.y, sP, 1 * m < 0, { fixa: true, z: 330 });
  if (G.foul) { // falta: el defensor es llança contra el passador, sense que la pilota se'n vagi gaire
    const dx = lerp(380, P0.x + 120, sua(p));
    ctx.sp('def', G.d.def, ctx.cadencia(), Math.round(N(dx)), P0.y + 4, 4.0, -1 * m < 0, { fixa: true, z: 340 });
    bolaPx(ctx, N(tp.x + 30 * p), tp.y + 6, 11); return;
  }
  const sR = G.ok ? sR0 * (1 + 0.55 * entra3(fin(p, 0.62, 1))) : sR0;
  if (G.tg) ctx.sp('tg', G.tg, G.ok ? 'idle' : ctx.cadencia(), Math.round(N(P1.x)), P1.y, sR, -1 * m < 0, { fixa: true, z: 200 });
  if (G.tall && G.def) { // el defensor que talla: entra des de baix, en primer pla, i es llança sobre la línia de la pilota (en ralentí)
    const k = sua(fin(p, 0.22, 1)), bw = bola(WI), tdef = puntaEstic('intercepta', -1), sD = 4.4, fx = bw.x - tdef.x * sD, fy = bw.y - tdef.y * sD;
    ctx.sp('def', G.def, k > 0.15 ? ctx.anim('intercepta', fin(k, 0.15, 1), 'entrada') : ctx.cadencia(), Math.round(N(lerp(fx + 150, fx, k))), lerp(fy + 60, fy, k), sD, -1 * m < 0, { fixa: true, z: 340 });
  }
  // estela i pilota
  const q0 = { x: N(b0.x), y: b0.y - r }, q1 = { x: N(b.x), y: b.y - r };
  estela(gF, ox, q0.x, q0.y, q1.x, q1.y, r * 2.1, 0xffffff, 0.9);
  bolaPx(ctx, q1.x, q1.y, r, (t * 1500) % 360);
  tira(ctx, 28 + 10 * (1 - p), 330 - 8 * (1 - p), 14);   // franges negres inclinades (cinemascope d'anime)
  if (G.ok) { const k = fin(p, 0.6, 1); if (k > 0) liniesConc(g, ox, N(P1.x), P1.y - 50, { t, n: 22, r0: lerp(150, 40, k), r1: lerp(300, 130, k), col: 0xffffff, alpha: 0.55 * k, gruix: 6 }); }
}

/** Resultat de la passada que arriba: tall al receptor amb zoom-in; la pilota arriba per l'esquerra amb estela i es queda a la pala (aturada de fotogrames). */
function recullPas(ctx: CtxPas, c: any, p: number): void {
  const G = geo(c), S = ctx.S, g = S.gBack, gF = S.gFront, ox = S.ox, m = ctx.dir, t = state.t, tg = G.tg || G.att;
  const z = lerp(0.8, 1.32, cop(fin(p, 0, 0.22))) + 0.12 * fin(p, 0.22, 1), cam = new CamManual(m).set(206, 230, z, lerp(-6, 2, sua(p)));
  const col = fonsEquip(ctx, tg, aS(m, ANG_PAS)), RX = 216, RY = 338, sR = 5.0, tp = punta('idle', RX, RY, sR, -1);
  liniesDirigides(g, ox, { ang: aS(m, ANG_PAS), t, n: 26, vel: 1500, llarg: 190, cols: COLS_FOC, alpha: 0.6 * (1 - fin(p, 0.3, 0.6)), gruix: 3, sem: 11 });
  const hit = fin(p, 0.0, 0.3), imp = cam.p(tp.x, tp.y);
  liniesConc(g, ox, imp.x, imp.y, { t, n: 30, r0: 90 + 50 * (1 - fin(p, 0.3, 1)), r1: 340, col: clar(col, 0.7), alpha: 0.5 * fin(p, 0.28, 0.5), gruix: 8, sem: 2 });
  spr(ctx, cam, 'tg', tg, 'idle', RX, RY, sR, -1, { z: 300 });
  // la pilota hi arriba per la dreta de l'estic (el receptor mira cap al passador, a l'esquerra) amb la seva estela
  const bx = hit < 1 ? lerp(tp.x - 360, tp.x, hit * hit) : tp.x - Math.abs(Math.sin((p - 0.3) * 24)) * 6 * (1 - fin(p, 0.3, 0.7)), by = tp.y - 2 + (hit >= 1 ? -Math.abs(Math.sin((p - 0.3) * 24)) * 10 * (1 - fin(p, 0.3, 0.7)) : 0);
  const q = cam.p(bx, by), q0 = cam.p(bx - 150 * (1 - hit) - 20, by), r = 13 * cam.z;
  if (hit < 1) estela(gF, ox, q0.x, q0.y, q.x, q.y, r * 2, 0xffffff, 0.9);
  bolaPx(ctx, q.x, q.y - r, r, (t * 900) % 360, 900);
  if (hit >= 1) { // contacte: aturada de fotogrames, un anell i raigs clars
    golpe(ctx, c, 'recull', imp.x, imp.y, 0.7);
    const k = fin(p, 0.3, 0.55); if (k < 1) { g.lineStyle(Math.max(1, 5 * (1 - k)), 0xffffff, 1 - k); g.strokeCircle(ox + imp.x, imp.y, 14 + 60 * surt3(k)); }
  }
}

/** Resultat de la paret que surt bé: el portador recupera la pilota de rebot i arrenca en diagonal; el defensor, girat, es queda enrere i cau. Càmera que l'acompanya amb un gir. */
function paretPas(ctx: CtxPas, c: any, p: number): void {
  const G = geo(c), S = ctx.S, g = S.gBack, gF = S.gFront, ox = S.ox, m = ctx.dir, t = state.t, e = sua(p), def = G.d.def;
  const cam = new CamManual(m).set(lerp(150, 250, e), 244, lerp(0.95, 1.2, e), lerp(-6, 6, e));
  const col = fonsEquip(ctx, G.att, aS(m, -14));
  const X = lerp(90, 330, surt3(fin(p, 0.05, 1))), Y = lerp(344, 322, e), pa = ctx.cadencia(), tp = punta(pa, X, Y, 4.4, 1), qd = cam.p(150, 300);
  liniesDirigides(g, ox, { ang: aS(m, -14), t, n: 26, vel: 1800, llarg: 220, cols: COLS_FOC, alpha: 0.65, gruix: 3, sem: 15 });
  // el defensor, a terra i petit, al fons de l'altra banda de la diagonal; un anell marca on l'ha deixat
  spr(ctx, cam, 'def', def, p < 0.2 ? 'defensa' : 'cau', 150, 292, p < 0.2 ? 4.4 : 3.4, -1, { z: 150 });
  if (p > 0.2) { const k = fin(p, 0.2, 0.55); g.lineStyle(Math.max(1, 4 * (1 - k)), 0xffffff, 1 - k); g.strokeCircle(ox + qd.x, qd.y, 20 + 80 * surt3(k)); }
  spr(ctx, cam, 'att', G.att, pa, X, Y, 4.4, 1, { z: 330 });
  const q = cam.p(tp.x, tp.y), q0 = cam.p(tp.x - 90, tp.y + 4);
  estela(gF, ox, q0.x, q0.y, q.x, q.y, 18 * cam.z, 0xffffff, 0.85); bolaPx(ctx, q.x, q.y - 6 * cam.z, 11 * cam.z, (t * 900) % 360);
  liniesConc(g, ox, qd.x, qd.y, { t, n: 24, r0: 40, r1: 260, col: clar(col, 0.7), alpha: 0.5 * (1 - fin(p, 0.4, 0.8)), gruix: 7, sem: 2 });
  if (p < 0.1) omple(gF, ox, 0xffffff, 0.5 * (1 - p / 0.1));
}

/** Resultat de la passada tallada: el defensor, enorme, arriba al contacte; ralentí amb aturada, flaix i la pilota que se'n va rebotada. */
function tallaPas(ctx: CtxPas, c: any, p: number): void {
  const G = geo(c), S = ctx.S, g = S.gBack, ox = S.ox, m = ctx.dir, t = state.t, def = G.def || G.d.def;
  const cam = new CamManual(m).set(214, 252, lerp(0.95, 1.12, sua(p)), lerp(3, -4, sua(p))), K = { x: 226, y: 292 };
  const col = fonsEquip(ctx, def, aS(m, -ANG_PAS * 0.6), 0x1a4fc4);
  const kk = cam.p(K.x, K.y);
  liniesDirigides(g, ox, { ang: aS(m, ANG_PAS), t, n: 18, vel: 800, llarg: 170, cols: [0xffffff], alpha: 0.5 * (1 - fin(p, 0, 0.3)), gruix: 2.6, sem: 4 });
  liniesConc(g, ox, kk.x, kk.y, { t, n: 36, r0: 60 + 40 * fin(p, 0, 0.5), r1: 340, col: clar(col, 0.7), alpha: 0.7 * (1 - fin(p, 0.5, 1) * 0.6), gruix: 8, sem: 6 });
  const tdef = puntaEstic('intercepta', -1), sD = 4.9, fx = K.x - tdef.x * sD, fy = K.y - tdef.y * sD;
  // l'atacant, petit i al fons a l'altre extrem de la diagonal, es queda amb el gest de la passada perduda
  spr(ctx, cam, 'att', G.att, 'driblat', 96, 274, 2.8, 1, { z: 150 });
  spr(ctx, cam, 'def', def, ctx.anim('intercepta', 1, 'entrada'), fx, fy, sD, -1, { z: 330 });
  golpe(ctx, c, 'talla', kk.x, kk.y, 1.0);
  // la pilota surt rebotada cap amunt i enrere, en ralentí
  const u = fin(p, 0.08, 1), e = surt3(u), bx = K.x - 90 * e, by = K.y - 30 - 120 * Math.sin(Math.min(1, u * 1.2) * Math.PI * 0.62), q = cam.p(bx, by), q0 = cam.p(K.x - 90 * surt3(Math.max(0, u - 0.18)), K.y - 30 - 120 * Math.sin(Math.min(1, Math.max(0, u - 0.18) * 1.2) * Math.PI * 0.62));
  if (u > 0 && u < 0.9) estela(ctx.S.gFront, ox, q0.x, q0.y, q.x, q.y, 20, 0xffffff, 0.8);
  bolaPx(ctx, q.x, q.y, 11 * cam.z, (t * 700) % 360);
  if (p < 0.12) omple(ctx.S.gFront, ox, 0xffffff, 0.6 * (1 - p / 0.12));
}

/** Resultat de la passada amb falta: el defensor entra com un tren, el passador cau i la pantalla es colpeja. */
function faltaPas(ctx: CtxPas, c: any, p: number): void {
  const G = geo(c), S = ctx.S, g = S.gBack, gF = S.gFront, ox = S.ox, m = ctx.dir, t = state.t;
  const cam = new CamManual(m).set(206, 258, lerp(1.0, 1.25, sua(p)), lerp(-8, 5, surt3(p)));
  const col = fonsEquip(ctx, G.d.def, aS(m, 18), 0xc4141c);
  liniesConc(g, ox, cam.p(190, 286).x, cam.p(190, 286).y, { t, n: 34, r0: 70, r1: 330, col: clar(col, 0.7), alpha: 0.65, gruix: 8, sem: 8 });
  spr(ctx, cam, 'att', G.att, p < 0.18 ? 'driblat' : 'cau', 150 - 24 * surt3(fin(p, 0.15, 1)), 340, 5.0, 1, { z: 300, angle: -8 * surt3(fin(p, 0.15, 0.6)) });
  spr(ctx, cam, 'def', G.d.def, 'defensa', lerp(330, 262, cop(fin(p, 0, 0.25))), 344, 5.2, -1, { z: 340 });
  golpe(ctx, c, 'falta', cam.p(206, 300).x, cam.p(206, 300).y, 1.1);
  if (p < 0.1) omple(gF, ox, 0xffffff, 0.6 * (1 - p / 0.1));
  const q = cam.p(250 + 60 * surt3(fin(p, 0.15, 1)), 330 - 70 * Math.sin(fin(p, 0.15, 1) * Math.PI));
  bolaPx(ctx, q.x, q.y, 10 * cam.z, (t * 500) % 360);
}

// ======================================================================================================== camp
/**
 * Pla `camp`: vista de dalt de la pista en planta, inclinada i que s'apropa a la jugada. La graderia són dues franges de públic paral·leles a la pista; els
 * jugadors són punts (vermell = usuari, blau = rival), el camí de la pilota una línia amb xurrons i el defensor que talla, una fletxa taronja que hi va.
 * Tot passa pels punts de la càmera manual, així que la pista, la graderia i els jugadors giren i s'amplien junts.
 */
export function plaCamp(ctx: CtxPas, c: any, p: number): void {
  const d = c.d, S = ctx.S, g = S.gBack, ox = S.ox, t = state.t, e = sua(p), X0 = 22, X1 = W - 22, Y0 = 122, Y1 = 262;
  const P = (xm: number, ym: number): { x: number; y: number } => ({ x: X0 + ((ctx.dir === 1 ? 40 - ym : ym) / 40) * (X1 - X0), y: Y0 + (xm / 20) * (Y1 - Y0) });
  const A = P(d.att.x, d.att.y), B = d.target ? P(d.target.x, d.target.y) : A, ok = !d.foul && (d.win || !d.def), foc = ok ? B : { x: lerp(A.x, B.x, 0.45), y: lerp(A.y, B.y, 0.45) };
  const cam = new CamManual(1).set(lerp(CX, foc.x, e), lerp(CY - 6, foc.y, e), lerp(1.0, 1.75, e), lerp(-5, -16, surt3(p))), Q = (x: number, y: number) => cam.p(x, y);
  omple(g, ox, 0x0a0d26);
  for (const [alt, sg] of [[Y0 - 8, -1], [Y1 + 8, 1]] as [number, number][]) { // graderies: franja de públic paral·lela a la pista
    const a = Q(-200, alt), b = Q(560, alt), c2 = Q(560, alt + sg * 92), d2 = Q(-200, alt + sg * 92);
    poli(g, ox, [[a.x, a.y], [b.x, b.y], [c2.x, c2.y], [d2.x, d2.y]], 0x1b2150, 1);
    for (let f = 0; f < 4; f++) for (let i = -8; i < 38; i++) {
      const h = hashN(f * 31 + i * 1.7), q = Q(i * 15 + (f % 2) * 7, alt + sg * (12 + f * 20)), salt = Math.abs(Math.sin(t * 6 + i + f)) * 3;
      g.fillStyle([0xc4141c, 0x1a4fc4, 0xe0a800, 0xe8e8e8, 0x7dffa8][(i + f + 8) % 5], 0.5 + h * 0.45); g.fillCircle(ox + q.x, q.y - salt, 3.4 * cam.z);
    }
  }
  const c0 = Q(X0, Y0), c1 = Q(X1, Y0), c2 = Q(X1, Y1), c3 = Q(X0, Y1);
  poli(g, ox, [[c0.x, c0.y], [c1.x, c1.y], [c2.x, c2.y], [c3.x, c3.y]], 0xd9a45a, 1);
  g.lineStyle(2.5 * cam.z, 0xffffff, 0.9); for (const [u, v] of [[c0, c1], [c1, c2], [c2, c3], [c3, c0]]) g.lineBetween(ox + u.x, u.y, ox + v.x, v.y);
  const m0 = P(10, 0), m1 = P(10, 40), mm = P(10, 20), a0 = Q(m0.x, Y0), a1 = Q(m0.x, Y1), cm = Q(mm.x, mm.y);
  g.lineBetween(ox + a0.x, a0.y, ox + a1.x, a1.y); g.strokeCircle(ox + cm.x, cm.y, 22 * cam.z); void m1;
  for (const ym of [0, 40]) { const a = P(5, ym), b = P(15, ym), k = ym === 0 ? 1 : -1, q0 = Q(a.x, a.y), q1 = Q(a.x + k * 26, a.y), q2 = Q(a.x + k * 26, b.y), q3 = Q(b.x, b.y); g.lineBetween(ox + q0.x, q0.y, ox + q1.x, q1.y); g.lineBetween(ox + q1.x, q1.y, ox + q2.x, q2.y); g.lineBetween(ox + q2.x, q2.y, ox + q3.x, q3.y); }
  const sA = Q(A.x, A.y), sB = Q(B.x, B.y);
  // camí de la pilota: ratlla brillant amb xurrons que hi corren; la pilota hi frena (ralentí) abans d'arribar o d'incidir
  const w = ok ? 1 - Math.pow(1 - p, 2.2) : Math.min(0.55, 1 - Math.pow(1 - p, 2.2)), bx = lerp(sA.x, sB.x, w), by = lerp(sA.y, sB.y, w), ang = angEntre(sA, sB) * Math.PI / 180;
  g.lineStyle(4 * cam.z, 0xffffff, 0.55); g.lineBetween(ox + sA.x, sA.y, ox + bx, by);
  g.lineStyle(1.5 * cam.z, 0xffe14a, 0.9); g.lineBetween(ox + sA.x, sA.y, ox + sB.x, sB.y);
  for (let k = 0; k < 5; k++) { const f = (k / 5 + t * 1.6) % 1, x = lerp(sA.x, sB.x, f), y = lerp(sA.y, sB.y, f), sz = 7 * cam.z; g.fillStyle(0xffe14a, Math.sin(f * Math.PI) * 0.9); g.fillTriangle(ox + x + Math.cos(ang) * sz, y + Math.sin(ang) * sz, ox + x - Math.cos(ang) * sz * 0.5 - Math.sin(ang) * sz * 0.8, y - Math.sin(ang) * sz * 0.5 + Math.cos(ang) * sz * 0.8, ox + x - Math.cos(ang) * sz * 0.5 + Math.sin(ang) * sz * 0.8, y - Math.sin(ang) * sz * 0.5 - Math.cos(ang) * sz * 0.8); }
  for (const q of state.players) {
    if (q.out || q.bench) continue; const pt = P(q.x, q.y), s = Q(pt.x, pt.y), mine = q.team === 0, esp = q === d.att || q === d.target || q === d.interceptor || q === d.def;
    g.fillStyle(mine ? 0xc4141c : 0x1a4fc4, 1); g.fillCircle(ox + s.x, s.y, (esp ? 6.5 : 4.5) * cam.z);
    if (esp) { g.lineStyle(2 * cam.z, q === d.att || q === d.target ? 0xffffff : 0xffb020, 1); g.strokeCircle(ox + s.x, s.y, (9 + (q === d.interceptor || q === d.def ? 3 * Math.sin(t * 16) : 0)) * cam.z); }
  }
  const tl = d.interceptor || (!ok ? d.def : null); // el defensor que hi va: una fletxa taronja cap a la línia de la pilota
  if (tl) { const pt = P(tl.x, tl.y), s = Q(pt.x, pt.y), tx = lerp(s.x, bx, 0.8 * e), ty = lerp(s.y, by, 0.8 * e); g.lineStyle(4 * cam.z, 0xffb020, 0.95); g.lineBetween(ox + s.x, s.y, ox + tx, ty); liniesConc(g, ox, bx, by, { t, n: 16, r0: 12 * cam.z, r1: 46 * cam.z, col: 0xffb020, alpha: 0.9, gruix: 5 }); }
  g.fillStyle(0xffffff, 1); g.fillCircle(ox + bx, by, 5 * cam.z); g.lineStyle(1.5, 0x101010, 1); g.strokeCircle(ox + bx, by, 5 * cam.z);
  if (p < 0.12) omple(S.gFront, ox, 0xffffff, 0.4 * (1 - p / 0.12));
}

// ======================================================================================================== duel per la pilota
/** Costat de la diagonal de la pantalla dividida: x de la vora a l'alçada `y` (de dalt a baix cau cap a l'esquerra). */
const divX = (y: number, x0: number): number => x0 + 52 - (y / TOP_H) * 104;

/** Plans del duel per la pilota: busca (cara a cara dividit en diagonal), disputa (xoc amb flaix o carrera o intercepció) i resultat. */
export function plaPilota(ctx: CtxPas, c: any, nom: string, p: number): void {
  if (nom === 'pilota_busca') return busca(ctx, c, p);
  if (nom === 'pilota_disputa') return disputa(ctx, c, p);
  return guanya(ctx, c, p);
}

/** Pla `pilota_busca`: pantalla dividida en diagonal, la cara de cadascú (cop de zoom) amb el color del seu equip, ratlles que corren cap al mig i la pilota quieta a la vora. */
function busca(ctx: CtxPas, c: any, p: number): void {
  const d = c.d, a = d.att, r = d.def, S = ctx.S, g = S.gBack, gF = S.gFront, ox = S.ox, t = state.t, e = cop(fin(p, 0, 0.3));
  const cA = ctx.color(a, 0xc4141c), cB = ctx.color(r, 0x1a4fc4), sl = lerp(120, 0, e);   // les meitats entren de costat
  omple(g, ox, fosc(cA, 0.55));
  poli(g, ox, [[divX(0, 180) + sl, -20], [W + 60 + sl, -20], [W + 60 + sl, TOP_H + 20], [divX(TOP_H, 180) + sl, TOP_H + 20]], fosc(cB, 0.55));
  // ratlles horitzontals de cada meitat cap al mig (la d'ell cap a l'esquerra), sense creuar la diagonal
  for (let i = 0; i < 16; i++) {
    const y = 10 + hashN(i * 3.7) * (TOP_H - 20), l = 40 + hashN(i * 5.1) * 120, v = 700 + hashN(i * 2.3) * 600, ph = (((hashN(i * 1.1) * 420 + t * v) % 420) + 420) % 420 - 40;
    const xa = Math.min(ph, divX(y, 180) - 30 - l * 0.2 - 8 + sl * 0), xb = Math.min(xa + l, divX(y, 180) - 30);
    if (xb > xa) { g.lineStyle(2 + (i % 3), i % 2 ? 0xffffff : clar(cA, 0.6), 0.55); g.lineBetween(ox + xa, y, ox + xb, y); }
    const ya = y, xr = Math.max(W - ph, divX(ya, 180) + 30), xr2 = Math.max(xr - l, divX(ya, 180) + 30);
    if (xr > xr2) { g.lineStyle(2 + (i % 3), i % 2 ? 0xffffff : clar(cB, 0.6), 0.55); g.lineBetween(ox + xr + sl, ya, ox + xr2 + sl, ya); }
  }
  const sc = lerp(0.46, 0.54, fin(p, 0, 1)), kA = ctx.cara(a, 'decidida'), kB = ctx.cara(r, 'esforc');
  if (kA) S.sprite('cara', kA, undefined, 82 - sl * 1.4 + Math.sin(t * 60) * 1.2, CY + 24, { ox: 0.5, oy: 0.45, s: sc, z: 50, angle: -4 });
  if (kB) S.sprite('cara2', kB, undefined, 282 + sl * 1.4 + Math.sin(t * 61) * 1.2, CY + 24, { ox: 0.5, oy: 0.45, s: sc, z: 51, angle: 4 });
  // diagonal: franja fosca amb vores blanques; la pilota al mig, amb un halo que bat
  const k = 22 + 6 * Math.sin(t * 20);
  poli(gF, ox, [[divX(0, 180) - k, -20], [divX(0, 180) + k, -20], [divX(TOP_H, 180) + k, TOP_H + 20], [divX(TOP_H, 180) - k, TOP_H + 20]], 0x050818, 1);
  gF.lineStyle(4, 0xffffff, 1); gF.lineBetween(ox + divX(0, 180) - k, -20, ox + divX(TOP_H, 180) - k, TOP_H + 20); gF.lineBetween(ox + divX(0, 180) + k, -20, ox + divX(TOP_H, 180) + k, TOP_H + 20);
  gF.fillStyle(0xffe14a, 0.35 + 0.2 * Math.sin(t * 20)); gF.fillCircle(ox + divX(CY + 40, 180), CY + 40, 30);
  bolaPx(ctx, divX(CY + 40, 180), CY + 40, 12 + 2 * Math.sin(t * 24), (t * 400) % 360, 900);
  S.text('nomA', String(a.name).toUpperCase(), 82, 322, 12, COL.blanc, { z: 4000, s: rebot(seg(p, 0.1, 0.45)) });
  S.text('nomB', String(r.name).toUpperCase(), 282, 322, 12, COL.blanc, { z: 4000, s: rebot(seg(p, 0.1, 0.45)) });
  if (p < 0.08) omple(gF, ox, 0xffffff, 0.5 * (1 - p / 0.08));
}

/** Pla `pilota_disputa`: segons l'opció, el xoc d'estics (amb flaix i aturada), la carrera en diagonal o la intercepció d'una passada; sempre amb càmera inclinada i ratlles. */
function disputa(ctx: CtxPas, c: any, p: number): void {
  const d = c.d, a = d.att, r = d.def, op = d.opcio, S = ctx.S, g = S.gBack, gF = S.gFront, ox = S.ox, t = state.t, m = ctx.dir;
  const cA = ctx.color(a, 0xc4141c), cB = ctx.color(r, 0x1a4fc4);
  const base = (ang: number): void => {   // fons: dues meitats de color d'equip separades per una diagonal
    omple(g, ox, fosc(cA, 0.5)); poli(g, ox, [[divX(0, 200), -20], [W + 80, -20], [W + 80, TOP_H + 20], [divX(TOP_H, 200), TOP_H + 20]], fosc(cB, 0.5));
    void ang;
  };
  if (op === 'arriba') { // carrera: tots dos a la pilota; ell, a prop i baix; l'altre, més lluny i a dalt (la diagonal)
    const cam = new CamManual(m).set(lerp(150, 200, sua(p)), 226, lerp(1.0, 1.3, sua(p)), lerp(-5, -10, p));
    base(0);
    liniesDirigides(g, ox, { ang: aS(m, 0), t, n: 22, vel: 1800, llarg: 200, cols: [0xffffff, clar(cA, 0.6)], alpha: 0.55, gruix: 3, cy: 250, sem: 1 });
    const e = sua(fin(p, 0, 0.95)), xa = lerp(30, 176, e), xb = lerp(400, 232, e), bq = cam.p(204, 322);
    spr(ctx, cam, 'att', a, ctx.cadencia(), xa, 342, 4.6, 1, { z: 330 }); spr(ctx, cam, 'def', r, ctx.cadencia(), xb, 296, 3.4, -1, { z: 250 });
    bolaPx(ctx, bq.x, bq.y - 8, 11 * cam.z, (t * 600) % 360);
    liniesConc(g, ox, bq.x, bq.y, { t, n: 22, r0: lerp(220, 50, e), r1: 360, col: 0xffffff, alpha: 0.5 * e, gruix: 7, sem: 3 });
    if (p > 0.9) golpe(ctx, c, 'arriba', bq.x, bq.y, 0.8);
    return;
  }
  if (op === 'intercepta') { // intercepció: la passada rival creua (pilota amb estela) i ell s'hi llança
    const cam = new CamManual(m).set(lerp(160, 215, sua(p)), 250, lerp(1.0, 1.4, sua(p)), lerp(-4, 3, p));
    base(0);
    liniesDirigides(g, ox, { ang: aS(m, ANG_PAS), t, n: 22, vel: 1600, llarg: 200, cols: [0xffffff], alpha: 0.5, gruix: 2.6, sem: 7 });
    const wB = 1 - Math.pow(1 - fin(p, 0, 1), 2.0), bpos = { x: lerp(-30, 255, wB), y: lerp(330, 292, wB) }, tdef = puntaEstic('intercepta', 1), sA = 5.0, K = { x: 250, y: 292 };
    const fx = K.x - tdef.x * sA, fy = K.y - tdef.y * sA, k = sua(fin(p, 0.15, 0.7));
    spr(ctx, cam, 'att', a, k > 0.1 ? ctx.anim('intercepta', fin(k, 0.1, 1), 'entrada') : ctx.cadencia(), lerp(fx - 130, fx, k), lerp(fy + 24, fy, k), sA, 1, { z: 330 });
    spr(ctx, cam, 'def', r, ctx.cadencia(), 320, 300, 3.2, -1, { z: 200 });
    const q = cam.p(bpos.x, bpos.y), q0 = cam.p(bpos.x - 160 * (1 - wB * 0.6), bpos.y + 14);
    estela(gF, ox, q0.x, q0.y, q.x, q.y, 22, 0xffffff, 0.9); bolaPx(ctx, q.x, q.y - 10, 10 * cam.z, (t * 900) % 360);
    if (p > 0.6) golpe(ctx, c, 'int', cam.p(K.x, K.y).x, cam.p(K.x, K.y).y, 0.9);
    return;
  }
  // estic contra estic: s'acosten de pressa, xoc amb flaix i aturada, i la pugna en ralentí amb el zoom que s'hi tanca
  const cam = new CamManual(m).set(lerp(190, 212, sua(p)), 262, lerp(1.0, 1.55, cop(fin(p, 0.35, 0.6))), lerp(-3, -9, sua(p)));
  base(0);
  const hit = 0.4, ap = sua(fin(p, 0, hit)), slow = fin(p, hit, 1), XA = lerp(30, 160, ap) + 14 * surt3(slow), XB = lerp(380, 250, ap) - 12 * surt3(slow), K = cam.p(206, 300);
  liniesDirigides(g, ox, { ang: aS(m, 0), t, n: 22, vel: 1700, llarg: 190, cols: [0xffffff], alpha: 0.5 * (1 - fin(p, hit, hit + 0.2)), gruix: 3, cy: 240, sem: 2 });
  liniesConc(g, ox, K.x, K.y, { t, n: 38, r0: 50 + 40 * fin(p, hit, 1), r1: 350, col: 0xffffff, alpha: 0.7 * fin(p, hit, hit + 0.1), gruix: 9, sem: 4 });
  spr(ctx, cam, 'att', a, p > hit - 0.06 ? 'regat' : 'driblat', XA, 340, 4.5, 1, { z: 330 }); spr(ctx, cam, 'def', r, p > hit - 0.06 ? 'entrada' : 'defensa', XB, 340, 4.5, -1, { z: 335 });
  if (p < hit) bolaPx(ctx, K.x, K.y - 6, 12 * cam.z, (t * 500) % 360); else bolaPx(ctx, K.x + Math.sin(slow * 11) * 7, K.y - 10 - 6 * Math.sin(slow * 7), 12 * cam.z, (t * 300) % 360);
  if (p >= hit) { golpe(ctx, c, 'xoc', K.x, K.y, 1.2); const k = fin(p, hit, hit + 0.22); if (k < 1) { g.lineStyle(Math.max(1, 6 * (1 - k)), 0xffffff, 1 - k); g.strokeCircle(ox + K.x, K.y, 20 + 90 * surt3(k)); } }
}

/** Pla `resultat` del duel per la pilota: qui guanya, gran i dret amb la pilota; l'altre, a terra al fons de la diagonal. */
function guanya(ctx: CtxPas, c: any, p: number): void {
  const d = c.d, a = d.att, r = d.def, w = d.guanyador || a, ataca = w === a, rival = ataca ? r : w, S = ctx.S, g = S.gBack, gF = S.gFront, ox = S.ox, t = state.t, m = ctx.dir;
  const cam = new CamManual(m).set(lerp(190, 200, sua(p)), 250, lerp(0.85, 1.25, cop(fin(p, 0, 0.3))) + 0.06 * p, lerp(-6, 3, sua(p)));
  const col = fonsEquip(ctx, w, aS(m, ataca ? ANG_PAS : 180 - ANG_PAS), ataca ? 0xc4141c : 0x1a4fc4);
  const cara = ataca ? 1 : -1, WX = ataca ? 140 : 250, LX = ataca ? 290 : 90;
  const kk = cam.p(WX, 250);
  liniesConc(g, ox, kk.x, kk.y, { t, n: 34, r0: 80, r1: 340, col: clar(col, 0.7), alpha: 0.55, gruix: 8, sem: 5 });
  liniesDirigides(g, ox, { ang: aS(m, ataca ? 0 : 180), t, n: 14, vel: 900, llarg: 150, cols: [0xffffff], alpha: 0.35 * (1 - fin(p, 0, 0.5)), gruix: 2.4, sem: 13 });
  spr(ctx, cam, 'def', rival, 'cau', LX, 300, 2.8, -cara, { z: 150 });
  const pw = punta('idle', WX, 342, 5.2, cara);
  spr(ctx, cam, 'att', w, 'idle', WX, 342, 5.2, cara, { z: 330 });
  const q = cam.p(pw.x, pw.y); bolaPx(ctx, q.x, q.y - 3, 13 * cam.z, 0);
  if (p < 0.1) omple(gF, ox, 0xffffff, 0.55 * (1 - p / 0.1));
}

// ======================================================================================================== àrbitre
/** Textura (blanca, per tintar) de la targeta de l'àrbitre; es crea una sola vegada. */
function cartaTex(scene: Phaser.Scene): string {
  const k = 'okl_carta';
  if (!scene.textures.exists(k)) { const cv = scene.textures.createCanvas(k, 32, 44)!, c = cv.getContext(); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(0, 0, 32, 44, 4); c.fill(); cv.refresh(); (cv as any).customData = { u: 1 }; }
  return k;
}
/**
 * Pla de l'àrbitre: (1) cop de zoom al xiulet, (2) la imatge es parteix en diagonal: l'àrbitre a l'esquerra i, a la dreta, la cara de qui ha comès la falta
 * (amb la targeta que hi cau, si n'hi ha), (3) una banda inclinada amb FALTA i què passa després (penal o lliure directe), amb el quadre que es tanca.
 */
export function plaArbitre(ctx: CtxPas, c: any, p: number): void {
  const d = c.d, S = ctx.S, g = S.gBack, gF = S.gFront, ox = S.ox, t = state.t, kA = 'arbitre_xiula_a', te = ctx.scene.textures.exists(kA), J = ctx.juice;
  omple(g, ox, 0x14101c);
  for (let i = 0; i < 16; i++) { const a0 = (i / 16) * TAU + t * 0.5 + (p < 0.17 ? p * 6 : 1), a1 = a0 + 0.12; g.fillStyle(0xffe14a, 0.15); g.fillTriangle(ox + 195, 295, ox + 195 + Math.cos(a0) * 560, 295 + Math.sin(a0) * 560, ox + 195 + Math.cos(a1) * 560, 295 + Math.sin(a1) * 560); }
  const pB = fin(p, 0.17, 0.4);   // l'àrbitre es fa a un costat i entra el panell de qui ha comès la falta
  const lado = sua(pB);
  if (te) {
    const W0 = ctx.scene.textures.get(kA).getSourceImage() as HTMLImageElement, zA = p < 0.17 ? cop(p / 0.17) : 1;
    const D = lerp(lerp(900, 380, zA), 300, lado), wxp = lerp(195, 118, lado), wyp = lerp(295, 262, lado);   // el xiulet (fraccions 0,553 · 0,743 de la imatge) és el punt fix del zoom
    S.sprite('arbitre', kA, undefined, wxp - 0.553 * D + D / 2, wyp - 0.743 * D + D, { ox: 0.5, oy: 1, s: D * TEX / W0.width, z: 4100, angle: lerp(0, -3, lado) });
    if (p < 0.26) { const k = fin(p, 0.1, 0.26); g.fillStyle(0xffffff, 0.9 * (1 - k)); g.fillCircle(ox + wxp, wyp, 10 + 60 * k); liniesConc(gF, ox, wxp, wyp, { t, n: 16, r0: 16, r1: 70 + 90 * k, col: 0xffffff, alpha: 0.9 * (1 - k), gruix: 5 }); }
    once(c, 'arb_so', () => { if (J) { J.tremola(5); J.vibra([40, 30, 40]); J.flaixa(0xffffff, 0.45); } });
  } else S.sprite('arbitre', spriteArbitre(ctx.scene, Math.floor(t * 6) % 2 === 0), undefined, 90, TOP_H + 40, { ox: 0.5, oy: 1, s: 5.6 + 0.3 * Math.sin(t * 14), z: 4100 });
  if (lado > 0) { // panell de qui ha comès la falta: paral·lelogram de color d'equip amb la seva cara sorpresa; entra de la dreta amb un tall diagonal
    const col = ctx.color(d.def, 0xc4141c), sl = (1 - lado) * 260;
    poli(gF, ox, [[238 + sl, -20], [W + 60 + sl, -20], [W + 60 + sl, TOP_H + 20], [168 + sl, TOP_H + 20]], fosc(col, 0.75), 1);
    liniesDirigides(gF, ox, { ang: 180, t, n: 12, vel: 900, llarg: 120, cols: [0xffffff], alpha: 0.4, gruix: 2, cx: 290 + sl, cy: 176, ample: 0.45, sem: 2 });
    gF.lineStyle(4, 0xffffff, 1); gF.lineBetween(ox + 238 + sl, -20, ox + 168 + sl, TOP_H + 20);
    const kx = ctx.cara(d.def, 'sorpresa');
    if (kx) S.sprite('cara', kx, undefined, 276 + sl * 1.1, 122, { ox: 0.5, oy: 0.5, s: lerp(0.4, 0.46, p), z: 4050, angle: 4 });
    S.text('culpable', String(d.def.name).toUpperCase(), 272 + sl, 311, 12, COL.blanc, { z: 4200 });
    if (d.card) { // la targeta cau amb un cop (sprite per damunt de la cara) i una petita sacsejada
      const k = fin(p, 0.46, 0.56), cc = d.card === 'red' ? 0xd7263d : 0x2a6bff, key = cartaTex(ctx.scene);
      if (k > 0) {
        once(c, 'arb_card', () => { if (J) { J.tremola(4); J.flaixa(cc, 0.35); } });
        const y = lerp(-10, 190, cop(k)), x = 331 + sl;
        S.sprite('carta_v', key, undefined, x, y, { ox: 0.5, oy: 0.5, s: 1.4, z: 4300, angle: 14 }).setTint(0x000000);
        S.sprite('carta', key, undefined, x, y, { ox: 0.5, oy: 0.5, s: 1.22, z: 4310, angle: 14 }).setTint(cc);
      }
    }
  }
  // banda inclinada amb FALTA i el que passa després
  const kb = fin(p, 0.4, 0.58);
  if (kb > 0) {
    const sl = (1 - surt3(kb)) * 420;
    banda(gF, ox, CX + sl, 262, 760, 58, -5, 0x000000, 0.95); banda(gF, ox, CX + sl, 262, 760, 50, -5, 0xc4141c, 1); banda(gF, ox, CX + sl, 235, 760, 4, -5, 0xffe14a, 1); banda(gF, ox, CX + sl, 289, 760, 4, -5, 0xffe14a, 1);
    const falta = String(T.res.falta).replace(/!+$/, '');
    S.text('falta', falta, 272 + sl, 262, 22, COL.blanc, { z: 4200, s: 1, angle: -5 });
    const despres = d.after === 'penal' ? T.banner.penal.t : d.after === 'free' ? T.banner.lliure.t : '';
    if (despres) S.text('despres', String(despres).replace(/!+$/, ''), 272 + sl * 1.2, 335, 11, COL.groc, { z: 4200, s: rebot(seg(p, 0.62, 0.8)), angle: -5 });
  }
  if (p > 0.9) omple(gF, ox, 0x000000, 0.35 * fin(p, 0.9, 1));
}
