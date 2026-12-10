// Plans de la PARET TÀCTICA (acció `paret`, flag `wall`), dibuixats com un anime de Captain Tsubasa 3: (1) vinyeta partida en diagonal amb els dos bustos
// creuant ordres, (2) primera passada rasa i contundent en diagonal que supera el defensor, (3) el company rep al primer toc i torna la pilota de pala
// buidant l'espai, (4) l'atacant supera el defensor a l'esprint sense pilota, (5) recepció a l'espai lliure davant l'àrea rival.
// La pilota va sempre a la pala (puntaEstic). Cap línia ni estela darrere la pilota: només es nota el cop. La UI no toca mai l'estat del joc.
import { W, TOP_H, COL, rebot, hashN } from './Estil';
import { state } from '../core/rt';
import { T } from '../i18n/ca';
import { spriteBola } from './VectorArt';
import { puntaEstic } from './Sprites';
import type { CtxPas } from './PlansPassada';
import { CamManual, CX, CY, banda, clar, cop, fin, fosc, lerp, liniesConc, omple, poli, sua, surt3 } from './CamPassada';

const COLS_FOC = [0xffffff, 0xffe14a, 0x7fd1ff];
const once = (c: any, k: string, f: () => void): void => { const x = c.fx || (c.fx = {}); if (x[k]) return; x[k] = 1; f(); };
/** Sprite d'un jugador col·locat amb la càmera manual (peus a (wx, wy) del món; `cara` +1 mira cap a l'atac). */
function spr(ctx: CtxPas, cam: CamManual, id: string, jug: any, pose: string, wx: number, wy: number, s: number, cara: number, o: { z?: number; angle?: number } = {}): void {
  const q = cam.p(wx, wy);
  ctx.sp(id, jug, pose, q.x, q.y, s * cam.z, cara * ctx.dir < 0, { fixa: true, z: o.z ?? 120 + wy * 0.2, angle: cam.angle + (o.angle ?? 0) * ctx.dir });
}
/** Punta de l'estic d'una pose al món (peus a (wx, wy), escala `s`). */
function punta(pose: string, wx: number, wy: number, s: number, cara: number): { x: number; y: number } { const t = puntaEstic(pose, cara); return { x: wx + t.x * s, y: wy + t.y * s }; }
/** Pilota de radi `r` px (centre a (x, y) de la pantalla). */
function bola(ctx: CtxPas, x: number, y: number, r: number, ang = 0, z = 900): void { ctx.S.sprite('bola', spriteBola(ctx.scene), undefined, x, y, { ox: 0.5, oy: 0.5, s: r / 4.5, z, angle: ang }); }
/** Fons abstracte amb el color de l'equip: base fosca, banda diagonal clara i una vora brillant. */
function fons(ctx: CtxPas, jug: any, ang: number, reserva = 0xd9701a): number {
  const g = ctx.S.gBack, ox = ctx.S.ox, col = ctx.color(jug, reserva);
  omple(g, ox, fosc(col, 0.4)); banda(g, ox, CX, CY + 20, 940, 170, ang, fosc(col, 0.95), 0.6); banda(g, ox, CX, CY + 20, 940, 34, ang, clar(col, 0.55), 0.35);
  return col;
}
/** Impacte (una sola vegada per clau): aturada de fotogrames, flaix, sacsejada i un esclat d'estrelles al punt (x, y) de la pantalla. */
function colp(ctx: CtxPas, c: any, clau: string, x: number, y: number, fort = 1): void {
  once(c, 'pr_' + clau, () => {
    const J = ctx.juice; if (!J) return;
    J.congela(0.07 * fort); J.tremola(4 * fort); J.flaixa(0xffffff, 0.4 * fort); J.vibra(Math.round(24 * fort));
    J.esclat(x, y, Math.round(16 * fort), { forma: 'estrella', cols: COLS_FOC, vmin: 70, vmax: 220, g: 30, vida: 0.35, mida: 3 }); J.anell(x, y, 0xffffff, 50 * fort, 4);
  });
}
/** Frase d'una llista, sempre la mateixa per a la mateixa parella de jugadors (la jugada no canvia de text entre fotogrames). */
const frase = (llista: string[], a: any, b: any, sem: number): string => llista[Math.floor(hashN(Number(a?.id ?? 0) * 7.3 + Number(b?.id ?? 0) * 3.1 + sem) * llista.length) % llista.length];
/** Dades de la jugada: portador, company triat i defensor (pot ser null). */
const dades = (c: any): { att: any; tg: any; def: any } => ({ att: c.d.att, tg: c.d.target || c.d.att, def: c.d.def || null });

/** Plans de la paret (`paret_ordres`, `paret_passa`, `paret_rep`, `paret_esprint` i el `resultat` de la paret que surt bé). */
export function plaParet(ctx: CtxPas, c: any, nom: string, p: number): void {
  if (nom === 'paret_ordres') return ordres(ctx, c, p);
  if (nom === 'paret_passa') return passa(ctx, c, p);
  if (nom === 'paret_rep') return rep(ctx, c, p);
  if (nom === 'paret_esprint') return esprint(ctx, c, p);
  return recepcio(ctx, c, p);
}

// ======================================================================================================== 1. ordres
/** x de la vora de la diagonal a l'alçada `y` (de dalt a baix cau cap a l'esquerra). */
const vora = (y: number): number => 205 - (y / TOP_H) * 70;
/** Vinyeta partida en diagonal: el portador (esquerra, decidit) i el company triat (dreta, amb esforç) entren de costat i es creuen un parell de paraules cadascú. */
function ordres(ctx: CtxPas, c: any, p: number): void {
  const { att, tg } = dades(c), S = ctx.S, g = S.gBack, gF = S.gFront, ox = S.ox, t = state.t, e = cop(fin(p, 0, 0.25));
  const cA = ctx.color(att, 0xc4141c), cB = ctx.color(tg, 0xc4141c), sl = lerp(150, 0, e);
  omple(g, ox, fosc(cA, 0.55));
  poli(g, ox, [[vora(0) + sl, -20], [W + 60 + sl, -20], [W + 60 + sl, TOP_H + 20], [vora(TOP_H) + sl, TOP_H + 20]], fosc(cB, 0.6));
  liniesConc(g, ox, 84 - sl, 170, { t, n: 26, r0: 90, r1: 300, col: clar(cA, 0.55), alpha: 0.4, gruix: 6, sem: 1 });
  liniesConc(g, ox, 276 + sl, 170, { t, n: 26, r0: 90, r1: 300, col: clar(cB, 0.55), alpha: 0.4, gruix: 6, sem: 2 });
  const sc = lerp(0.41, 0.45, p), kA = ctx.cara(att, 'decidida'), kB = ctx.cara(tg, 'esforc');
  if (kA) S.sprite('cara', kA, undefined, 84 - sl * 1.3 + Math.sin(t * 60) * 1.1, 168, { ox: 0.5, oy: 0.5, s: sc, z: 50, angle: -3 });
  if (kB) S.sprite('cara2', kB, undefined, 276 + sl * 1.3 + Math.sin(t * 61) * 1.1, 168, { ox: 0.5, oy: 0.5, s: sc, z: 51, angle: 3 });
  // diagonal de separació: franja fosca amb vores blanques
  const k = 18 + 4 * Math.sin(t * 18);
  poli(gF, ox, [[vora(0) - k, -20], [vora(0) + k, -20], [vora(TOP_H) + k, TOP_H + 20], [vora(TOP_H) - k, TOP_H + 20]], 0x050818, 1);
  gF.lineStyle(4, 0xffffff, 1); gF.lineBetween(ox + vora(0) - k, -20, ox + vora(TOP_H) - k, TOP_H + 20); gF.lineBetween(ox + vora(0) + k, -20, ox + vora(TOP_H) + k, TOP_H + 20);
  // les ordres: una banda inclinada sota cada cara, que entra quan parla (primer el portador, després el company)
  const dit = (id: string, txt: string, x: number, a: number, b: number, ang: number): void => {
    const u = fin(p, a, b); if (u <= 0) return;
    banda(gF, ox, x, 296, 168, 34, ang, 0x000000, 0.9);
    S.text(id, txt.toUpperCase(), x, 296, 12, COL.groc, { z: 4200, s: rebot(u), angle: ang });
  };
  dit('ordA', frase(T.paret.portador, att, tg, 1), 88, 0.18, 0.38, -4);
  dit('ordB', frase(T.paret.company, tg, att, 2), 272, 0.52, 0.72, 4);
  S.text('nomA', String(att.name).toUpperCase(), 88, 330, 10, COL.blanc, { z: 4000, s: rebot(fin(p, 0.05, 0.3)) });
  S.text('nomB', String(tg.name).toUpperCase(), 272, 330, 10, COL.blanc, { z: 4000, s: rebot(fin(p, 0.05, 0.3)) });
  if (p < 0.07) omple(gF, ox, 0xffffff, 0.5 * (1 - p / 0.07));
}

// ======================================================================================================== 2. primera passada
/** Primera passada: el portador (a prop, gran) la toca rasa en diagonal cap al company (al fons, a l'altra banda) i la pilota passa pel davant del defensor, que queda mirant. */
function passa(ctx: CtxPas, c: any, p: number): void {
  const { att, tg, def } = dades(c), m = ctx.dir;
  const cam = new CamManual(m).set(CX, CY, lerp(1.0, 1.05, sua(p)), lerp(-2, -4, sua(p)));
  fons(ctx, att, m === 1 ? -14 : 194);
  const AX = 40, AY = 332, sA = 4.4, DX = 206, DY = 270, sD = 3.3, RX = 316, RY = 228, sR = 2.5;
  const pose = ctx.anim('passa', fin(p, 0, 0.3), 'passada'), t0 = punta(pose, AX, AY, sA, 1), t1 = punta('idle', RX, RY, sR, -1);
  // la pilota surt de la pala (a 0,1) i arriba a la del company (a 0,62): rasa, rapidíssima, en diagonal
  const w = surt3(fin(p, 0.1, 0.62)), bx = lerp(t0.x, t1.x, w), by = lerp(t0.y, t1.y, w) - 3;
  if (def) spr(ctx, cam, 'def', def, w > 0.5 ? 'driblat' : 'defensa', DX, DY, sD, -1, { z: 200 });
  spr(ctx, cam, 'tg', tg, 'idle', RX, RY, sR, -1, { z: 150 });
  spr(ctx, cam, 'att', att, pose, AX, AY, sA, 1, { z: 330 });
  const q = cam.p(bx, by); bola(ctx, q.x, q.y, 11 * cam.z * lerp(1, 0.8, w), (state.t * 1400) % 360);
  if (p >= 0.1) { const i = cam.p(t0.x, t0.y); colp(ctx, c, 'passa', i.x, i.y, 1.0); }   // el cop de la pala, al punt de la pilota
}

// ======================================================================================================== 3. el company rep i torna
/** El company rep al primer toc (la pilota arriba per l'esquerra) i la torna de pala cap a l'espai que el defensor ha deixat buit, rasa i pel davant dels seus patins. */
function rep(ctx: CtxPas, c: any, p: number): void {
  const { tg, def } = dades(c), m = ctx.dir;
  const cam = new CamManual(m).set(CX, CY, lerp(1.0, 1.06, sua(p)), lerp(-3, -1, sua(p)));
  fons(ctx, tg, m === 1 ? -14 : 194);
  const RX = 236, RY = 342, sR = 4.1, tp = punta('idle', RX, RY, sR, -1), hit = 0.3;
  const post = ctx.anim('passa', fin(p, hit, hit + 0.3), 'passada');
  const pose = p < hit ? 'idle' : post, tip = p < hit ? tp : punta(post, RX, RY, sR, -1);
  // arriba per l'esquerra, a tota velocitat; després surt cap a la dreta i una mica avall, pel davant del company
  let bx: number, by: number;
  if (p < hit) { const u = fin(p, 0, hit); bx = lerp(tp.x - 420, tp.x, u * u); by = tp.y - 3; }
  else { const u = surt3(fin(p, hit, 1)); bx = lerp(tip.x, tip.x + 460, u); by = lerp(tip.y, tip.y + 34, u) - 3; }
  if (def) spr(ctx, cam, 'def', def, 'driblat', 60, 262, 2.8, -1, { z: 150 });   // el defensor, ja superat, mirant enrere
  spr(ctx, cam, 'tg', tg, pose, RX, RY, sR, -1, { z: 300 });
  const q = cam.p(bx, by), ci = cam.p(tp.x, tp.y); bola(ctx, q.x, q.y, 12 * cam.z, (state.t * 1100) % 360);
  if (p >= hit) colp(ctx, c, 'rep', ci.x, ci.y, 0.8);
}

// ======================================================================================================== 4. esprint
/** L'atacant inicial supera el defensor a l'esprint, sense pilota: el parquet corre i el defensor queda enrere i cau; la pilota espera lluny, a l'espai. */
function esprint(ctx: CtxPas, c: any, p: number): void {
  const { att, def } = dades(c), m = ctx.dir, e = sua(p);
  const cam = new CamManual(m).set(CX, CY, 1, -2);
  ctx.pista(lerp(900, 520, e));
  const AX = lerp(110, 150, e), AY = 326;
  if (def) {
    const k = fin(p, 0.38, 0.8), dx = lerp(230, -140, e) - 50 * k, cau = p > 0.45;
    spr(ctx, cam, 'def', def, cau ? 'cau' : p > 0.25 ? 'driblat' : 'defensa', dx, 304 + 6 * k, 3.5, -1, { z: 200, angle: cau ? -10 * (1 - k) : 0 });
  }
  spr(ctx, cam, 'att', att, ctx.cadencia(), AX, AY, 4.0, 1, { z: 330 });
  // la pilota, lluny i a l'espai lliure, rodant cap a ell
  const u = sua(fin(p, 0.25, 1)), q = cam.p(lerp(520, 330, u), 330); bola(ctx, q.x, q.y, 8, (state.t * 600) % 360, 250);
}

// ======================================================================================================== 5. recepció
/** Recepció a l'espai lliure davant l'àrea rival: la pilota arriba rodant a la pala de l'atacant (aturada de fotogrames) i el defensor queda lluny, a terra. */
function recepcio(ctx: CtxPas, c: any, p: number): void {
  const { att, def } = dades(c), S = ctx.S, g = S.gBack, ox = S.ox, m = ctx.dir, t = state.t;
  const cam = new CamManual(m).set(CX, CY, lerp(1.0, 1.1, sua(p)), lerp(-2, 2, sua(p)));
  ctx.pista(lerp(300, 40, sua(fin(p, 0, 0.5))));
  // línia de l'àrea rival al fons i l'espai lliure on cau la pilota (un cercle al terra que es tanca)
  const a0 = cam.p(300, 150), a1 = cam.p(346, 352); g.lineStyle(7, 0xffffff, 0.85); g.lineBetween(ox + a0.x, a0.y, ox + a1.x, a1.y);
  const AX = 118, AY = 336, sA = 4.0, hit = 0.35, tp = punta('idle', AX, AY, sA, 1);
  const kc = fin(p, 0, hit), sp = cam.p(tp.x, AY + 4);
  if (kc < 1) { g.lineStyle(3, 0xffe14a, 0.9); g.strokeEllipse(ox + sp.x, sp.y, lerp(90, 34, sua(kc)), lerp(26, 10, sua(kc))); }
  if (def) spr(ctx, cam, 'def', def, 'cau', 44, 262, 2.4, -1, { z: 150 });
  const pose = p < hit ? ctx.cadencia() : 'idle';
  spr(ctx, cam, 'att', att, pose, AX, AY, sA, 1, { z: 330 });
  const bx = p < hit ? lerp(tp.x + 240, tp.x, sua(kc)) : tp.x + Math.abs(Math.sin((p - hit) * 22)) * 5 * (1 - fin(p, hit, 0.7)), q = cam.p(bx, tp.y - 3);
  bola(ctx, q.x, q.y, 12 * cam.z, p < hit ? (t * 700) % 360 : 0);
  if (p >= hit) {
    const i = cam.p(tp.x, tp.y); colp(ctx, c, 'recep', i.x, i.y, 0.7);
    const k = fin(p, hit, hit + 0.25); if (k < 1) { g.lineStyle(Math.max(1, 5 * (1 - k)), 0xffffff, 1 - k); g.strokeCircle(ox + i.x, i.y, 14 + 56 * surt3(k)); }
  }
  if (p < 0.08) omple(S.gFront, ox, 0xffffff, 0.4 * (1 - p / 0.08));
}
