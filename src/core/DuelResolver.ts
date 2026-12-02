import type { Jugador, Duel } from './types';
import { state, tune, rng } from './rt';
import { defensaPorteriaY, atacPorteriaY } from './types';
import { nivellIA, forcaAtacIA } from './TacticsAI';
import { lerp, dist, emet, clamp } from './util';
import { efectiva, factorEnergia, rivalProper } from './consultes';
import { ACT, COUNTER } from '../data/accions';

// Resolució matemàtica dels duels atac contra defensa (fórmules del GDD, apartat 4.3), faltes i
// targetes. Port: src/core/DuelResolver.ts.

export const POOL_DEF = ['d_entrada', 'd_bloqueig', 'd_marcatge'];
export const POOL_PORTER = ['k_bloca', 'k_desvia'];
/** Valor d'una estadística (o la mitjana si l'acció en combina diverses). */
/** Probabilitat de gol = 1/(1+e^-((vatk-vdef+BIAS)/ESCALA)): amb ~14 punts de desavantatge encara hi ha ~25 % de gol. */
const GOL_BIAS = 0, GOL_ESCALA = 9;
const valorStat = (p: any, s: any): number => (Array.isArray(s) ? s.reduce((a: number, k: string) => a + efectiva(p, k), 0) / s.length : efectiva(p, s));

/**
 * Calcula V_atk i V_def amb variància, i decideix el resultat del duel. Escriu a `d`:
 * vatk, vdef, win, res ('goal'|'anul'|'save'|'rebound') per als xuts, foul (bool).
 *   V_atk = ((StatAtac + BonusEquip) * MultAcció) * FactorEnergia * BonusTàctic
 *   V_def = ((StatDef + BonusEquip) * MultDef) * FactorEnergia * FactorDistància
 */
export function avalua(d: Duel) {
  const A = ACT[d.atkAct], base = A.base || d.atkAct, att = d.att, def = d.def;
  // factor de distància: els xuts llunyans costen més, excepte la fuetada des de mitja pista
  let fDist = 1;
  if (A.kind === 'shot' && !d.special) {
    const dg = Math.hypot(att.x - 10, att.y - atacPorteriaY(att.team));
    fDist = (base === 'x_slap' || A.effect === 'XUT_ATURADOR') ? 1 + tune.penal_distancia_slap * Math.max(0, dg - tune.dist_slap_llunya) : 1 + tune.penal_distancia_xut * Math.max(0, dg - tune.dist_xut_llunya);
    fDist = Math.min(fDist, tune.penal_distancia_max);
  }
  // bonus tàctic: pedra-paper-tisora entre la jugada i la resposta
  let bonus = 0;
  if (d.defAct) {
    bonus = (COUNTER[base] || {})[d.defAct] || 0;
    if (A.effect === 'AIXECADA_IMPARABLE' && d.defAct === 'd_bloqueig') bonus = Math.max(bonus, 50);
  }
  let vatk = valorStat(att, A.stat) * A.mult * factorEnergia(att) * (1 + bonus / 100) * (att.team === 1 ? forcaAtacIA() : 1);
  if (d.phase === 2) vatk *= tune.bonus_segon_torn; // segon torn del lliure directe: porter ja superat
  if (A.kind === 'shot' && !d.special) { const o = rivalProper(att); if (o && dist(o, att) < 3) vatk *= tune.penal_xut_marcat; }
  let vdef = 0;
  if (def && d.defAct) {
    const D = ACT[d.defAct];
    vdef = valorStat(def, D.stat) * D.mult * factorEnergia(def) * fDist * (def.team === 1 ? lerp(0.9, 1, nivellIA()) : 1);
    if (d.special && A.kind === 'dribble') vdef *= 0.85;
  }
  const v = tune.variance; // variància controlada
  vatk *= 1 + (rng() * 2 - 1) * v; vdef *= 1 + (rng() * 2 - 1) * v;
  d.vatk = vatk; d.vdef = vdef;
  if (A.kind === 'shot') {
    const marge = vdef - vatk, dg = Math.hypot(att.x - 10, att.y - atacPorteriaY(att.team));
    // un xut pot anar fora segons la precisió, la distància i el tipus; llavors rebota a la tanca del fons
    const pFora = clamp(0.05 + Math.max(0, dg - 8) * 0.012 - (efectiva(att, 'PAS') - 60) * 0.002 + (base === 'x_slap' ? 0.06 : 0) + (base === 'xut_forcat' ? 0.08 : 0) - (d.special ? 0.04 : 0), 0, 0.4);
    if (rng() < pFora) d.res = 'fora';
    else if (rng() < 1 / (1 + Math.exp(-(vatk - vdef + GOL_BIAS) / GOL_ESCALA))) d.res = A.skate ? 'anul' : 'goal'; // gol amb probabilitat (logística sobre la diferència), no per llindar fix; regla del patí: gol anul·lat
    else if (d.defAct && (ACT[d.defAct].base || d.defAct) === 'k_desvia') d.res = 'rebound'; // desviar amb les guardes: deixa rebot viu
    else if (marge < tune.rebound_margin || (d.defAct === 'k_bloca' && base === 'x_slap')) d.res = 'rebound'; // REBOT_VIU
    else d.res = 'save';
    d.bully = d.res === 'save' && rng() < tune.bully_aturada; // la bola queda retinguda a les guardes: bully
    d.pal = d.res === 'rebound' && marge < 4 && rng() < 0.7; // la pilota toca el pal
    d.win = d.res === 'goal' || d.res === 'anul';
  } else {
    d.win = !def || !d.defAct || vatk > vdef;
    // regat gairebé empatat: la jugada queda embolicada i l'àrbitre la para (bully)
    if (def && d.defAct && A.kind === 'dribble' && !d.special && Math.abs(vatk - vdef) / Math.max(vatk, vdef, 1) < tune.bully_embolic) { d.res = 'embolicada'; d.win = false; }
    if (def && d.defAct && !d.special && !d.intercepta && d.res !== 'embolicada') {
      const D = ACT[d.defAct];
      if (D.foul > 0 && rng() < D.foul * (d.win ? 1.4 : 0.6)) d.foul = true;
    }
  }
}

/** Clau del text del resultat (la capa visual la tradueix amb textos.ca.js). */
export function clauResultat(d: Duel) {
  if (d.foul) return 'falta';
  if (d.res === 'embolicada') return 'embolicada';
  if (d.pal) return 'pal';
  const A = ACT[d.atkAct];
  if (d.special && A.kind === 'dribble') return d.win ? 'free2' : 'freeDribbleFail';
  if (A.kind === 'dribble') return d.win ? 'dribbleWin' : 'dribbleLose';
  if (A.kind === 'pass') return d.win ? 'passWin' : 'passLose';
  return d.res;
}

/** Falta del defensor: suma la falta d'equip, decideix la targeta i què passa després. */
export function decideixFalta(d: Duel) {
  const def = d.def, tm = state.teams[def.team], D = ACT[d.defAct];
  tm.fouls++; d.card = null;
  // sense targetes: decisió de disseny (només faltes d'equip, lliure directe a la 10a i penal)
  const dinsArea = Math.abs(def.x - 10) <= 4.5 && Math.abs(def.y - defensaPorteriaY(def.team)) <= 5.4;
  d.after = dinsArea ? 'penal' : (tm.fouls >= tune.free_hit_from && (tm.fouls - tune.free_hit_from) % tune.free_hit_every === 0 ? 'free' : 'stop');
  emet('FALTA', { team: def.team, n: tm.fouls, card: d.card, after: d.after, p: def });
}
/** Treu el jugador de la pista: blava = suspensió temporal; vermella = fora i entra el suplent després. */
export function expulsa(p: Jugador, card: string) {
  const tm = state.teams[p.team];
  p.out = true;
  if (card === 'red') { p.red = true; tm.subTimer = tune.red_seconds; } else p.susp = tune.blue_seconds;
  p.x = -5; p.y = -5; p.vx = p.vy = 0;
}

/** Nombre de beats (frases del narrador amb la seva imatge) de la cinemàtica d'una jugada. */
export function nombreBeats(d: any): number { const k = ACT[d.atkAct].kind; return k === 'shot' ? 5 : 4; }
