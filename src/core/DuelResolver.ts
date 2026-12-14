import type { Jugador, Duel } from './types';
import { state, tune, rng } from './rt';
import { defensaPorteriaY, atacPorteriaY } from './types';
import { nivellIA, forcaAtacIA } from './TacticsAI';
import { lerp, dist, emet, clamp } from './util';
import { efectiva, factorEnergia, rivalProper, rivalALiniaDeXut } from './consultes';
import { ACT, COUNTER } from '../data/accions';
import { bonusLectura } from './ReglesHistoria';

// Resolució matemàtica dels duels atac contra defensa (fórmules del GDD, apartat 4.3), faltes i
// targetes. Port: src/core/DuelResolver.ts.

export const POOL_DEF = ['d_entrada', 'd_bloqueig', 'd_marcatge'];
/** Accions del porter: Rebutjar (k_bloca), Desviar (k_desvia) i Fer-se gran (k_gran). */
export const POOL_PORTER = ['k_bloca', 'k_desvia', 'k_gran'];
/** Valor d'una estadística (o la mitjana si l'acció en combina diverses). */
/** Probabilitat de gol = 1/(1+e^-((vatk-vdef+BIAS)/ESCALA)): amb ~14 punts de desavantatge encara hi ha ~25 % de gol. */
const GOL_BIAS = 0, GOL_ESCALA = 9;
const valorStat = (p: any, s: any): number => (Array.isArray(s) ? s.reduce((a: number, k: string) => a + efectiva(p, k), 0) / s.length : efectiva(p, s));

/**
 * Valors d'atac i de defensa d'una jugada ABANS de la variància (deterministes): els fa servir `avalua` i el pronòstic dels menús.
 *   V_atk = StatAtac · MultAcció · FactorEnergia · (1 + BonusTàctic) · [embranzida, esperit, segon torn, xut marcat]
 *   V_def = StatDef · MultDef · FactorEnergia · FactorDistància · [fer-se gran]
 */
export function valorsDuel(d: Duel): { vatk: number; vdef: number } {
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
    bonus = (COUNTER[base] || {})[ACT[d.defAct].base || d.defAct] || 0;   // les tècniques amb nom hereten la taula de la seva acció base
    if (A.effect === 'AIXECADA_IMPARABLE' && (ACT[d.defAct].base || d.defAct) === 'd_bloqueig') bonus = Math.max(bonus, 50);
  }
  let vatk = valorStat(att, A.stat) * A.mult * factorEnergia(att) * (1 + bonus / 100) * (att.team === 1 ? forcaAtacIA() : 1);
  if (A.kind === 'dribble' && !d.special && d.embranzida) vatk *= 1 + tune.ritme_bonus_regat * d.embranzida;   // arriba llançat al duel: el regat surt millor
  if (state.teams?.[att.team]?.esperitJugades > 0) vatk *= 1 + tune.esperit_bonus;   // esperit d'equip encès
  if (d.primera) vatk *= tune.remat_bonus;   // rematada de primera: el porter no ha tingut temps de col·locar-se
  if (d.phase === 2) vatk *= tune.bonus_segon_torn; // segon torn del lliure directe: porter ja superat
  if (A.kind === 'shot' && !d.special) { const o = rivalProper(att); if (o && dist(o, att) < 3) vatk *= tune.penal_xut_marcat; }
  let vdef = 0;
  if (def && d.defAct) {
    const D = ACT[d.defAct];
    vdef = valorStat(def, D.stat) * D.mult * factorEnergia(def) * fDist * (def.team === 1 ? lerp(0.9, 1, nivellIA()) : 1);
    if (state.teams?.[def.team]?.esperitJugades > 0) vdef *= 1 + tune.esperit_bonus;
    vdef *= bonusLectura(d);   // mode història (cap. 6): el rival ha llegit les jugades que l'usuari repeteix
    if (d.special && A.kind === 'dribble') vdef *= 0.85;
    if ((D.base || d.defAct) === 'k_gran' && A.kind === 'shot') { // fer-se gran: el millor a boca de canó, el pitjor contra un xut llunyà col·locat
      const dg = Math.hypot(att.x - 10, att.y - atacPorteriaY(att.team));
      if (dg < tune.porter_gran_dist) vdef *= 1 + tune.porter_gran_bonus; else if (dg > 9) vdef *= 1 - tune.porter_gran_penal_lluny;
    }
  }
  return { vatk, vdef };
}
/**
 * Pronòstic d'èxit (0..1) de l'acció `atkAct` de l'atacant de `d` si el rival respon amb `defAct` (el que l'usuari li ha llegit), sense tirar cap dau.
 * Xut: probabilitat de gol (no el tallen · no surt fora · supera el porter). Regat i passada: probabilitat que V_atk superi V_def amb la variància.
 * Ex.: `probExit(d, 'regat', 'd_entrada', ragnar)` → 0,31.
 */
export function probExit(d: Duel, atkAct: string, defAct: string | null, def: Jugador | null): number {
  const q: Duel = { ...d, atkAct, defAct, def }, A = ACT[atkAct], { vatk, vdef } = valorsDuel(q);
  if (A.kind === 'shot') {
    const bl = q.special ? null : rivalALiniaDeXut(q.att, tune.bloc_xut_radi), pb = bl ? probBloqueigXut(q, bl, 'desvia') : 0;
    return (1 - pb) * (1 - probFora(q)) / (1 + Math.exp(-(vatk - vdef + GOL_BIAS) / GOL_ESCALA));
  }
  if (!def || !defAct) return 1;
  const sd = tune.variance * Math.sqrt((vatk * vatk + vdef * vdef) / 3);
  return sd > 0 ? 1 / (1 + Math.exp(-1.7 * (vatk - vdef) / sd)) : (vatk > vdef ? 1 : 0);
}
/**
 * Calcula V_atk i V_def amb variància, i decideix el resultat del duel. Escriu a `d`:
 * vatk, vdef, win, res ('goal'|'anul'|'save'|'rebound'|'fora') per als xuts, foul (bool).
 * Per a l'escena també: `tanca` (punt de rebot si 'fora'), `parada` ('estic'|'cama'|'braç'|'cos'|null), `desvia` ('banda'|'darrere'), `reflexos` i `alcada` (si el porter la
 * toca), `interceptor` (Jugador que talla la passada a la línia, o null).
 *   V_atk = ((StatAtac + BonusEquip) * MultAcció) * FactorEnergia * BonusTàctic
 *   V_def = ((StatDef + BonusEquip) * MultDef) * FactorEnergia * FactorDistància
 */
export function avalua(d: Duel) {
  const A = ACT[d.atkAct], base = A.base || d.atkAct, att = d.att, def = d.def;
  if (A.kind === 'shot' && d.blocat) { // un jugador de camp ha tallat el xut abans que arribi al porter (resolBloqueigXut)
    d.vatk = d.vdef = 0; d.res = 'blocat'; d.win = false; d.pal = false; d.bully = false; d.reflexos = false; d.alcada = null; d.parada = null;
    return;
  }
  let { vatk, vdef } = valorsDuel(d);
  const v = tune.variance; // variància controlada
  vatk *= 1 + (rng() * 2 - 1) * v; vdef *= 1 + (rng() * 2 - 1) * v;
  d.vatk = vatk; d.vdef = vdef;
  if (A.kind === 'shot') {
    const marge = vdef - vatk;
    // un xut pot anar fora segons la precisió, la distància i el tipus; llavors rebota a la tanca del fons
    if (rng() < probFora(d)) { d.res = 'fora'; d.tanca = puntRebotTanca(att); }
    else if (rng() < 1 / (1 + Math.exp(-(vatk - vdef + GOL_BIAS) / GOL_ESCALA))) d.res = A.skate ? 'anul' : 'goal'; // gol amb probabilitat (logística sobre la diferència), no per llindar fix; regla del patí: gol anul·lat
    else { // el porter la para: segons la seva acció
      const k = d.defAct ? (ACT[d.defAct].base || d.defAct) : 'k_bloca';
      if (k === 'k_desvia') { d.res = 'rebound'; d.desvia = rng() < tune.desvia_darrere_prob ? 'darrere' : 'banda'; }   // a la banda o darrere la porteria: segona jugada lluny
      else if (k === 'k_gran') d.res = 'save';                                                                         // tapa amb el cos i es queda la pilota
      else d.res = 'rebound';                                                                                           // rebutjar: la pilota surt endavant, viva
    }
    d.bully = d.res === 'save' && rng() < tune.bully_aturada;
    d.reflexos = (d.res === 'save' || d.res === 'rebound') && Math.hypot(att.x - 10, att.y - atacPorteriaY(att.team)) < tune.porter_gran_dist;   // a boca de canó: aturada de reflexos // la bola queda retinguda a les guardes: bully
    d.pal = d.res === 'rebound' && marge < 4 && rng() < 0.7; // la pilota toca el pal
    // el porter ha tocat la pilota (aturada o rebot que no és del pal): amb el braç o amb la cama segons l'alçada del xut
    if (d.res === 'save' || (d.res === 'rebound' && !d.pal)) { // superfície: el cos (fer-se gran) o, segons l'alçada, l'estic, la guarda o el guant
      d.alcada = alcadaXut(base);
      d.parada = d.defAct && (ACT[d.defAct].base || d.defAct) === 'k_gran' ? 'cos' : d.alcada < tune.parada_alcada_estic ? 'estic' : d.alcada >= tune.parada_alcada_brac ? 'braç' : 'cama';
    }
    else { d.alcada = null; d.parada = null; }
    d.win = d.res === 'goal' || d.res === 'anul';
  } else {
    d.win = !def || !d.defAct || vatk > vdef;
    // regat gairebé empatat: la jugada queda embolicada i l'àrbitre la para (bully)
    if (def && d.defAct && A.kind === 'dribble' && !d.special && Math.abs(vatk - vdef) / Math.max(vatk, vdef, 1) < tune.bully_embolic) { d.res = 'embolicada'; d.win = false; }
    if (def && d.defAct && !d.special && !d.intercepta && d.res !== 'embolicada') {
      const D = ACT[d.defAct];
      if (D.foul > 0 && rng() < D.foul * tune.falta_factor * (d.win ? 1.4 : 0.6)) d.foul = true;   // falta_factor: freqüència global de faltes
    }
    // passada tallada a la línia pel rival que hi era a sobre: l'escena el mostra amb la pose d'interceptar
    d.interceptor = A.kind === 'pass' && d.intercepta && def && !d.win && !d.foul && d.res !== 'embolicada' ? def : null;
  }
}

/**
 * Probabilitat que el jugador de camp `bl`, que és a la línia de xut, talli el xut de `d` (claus `bloc_*` de data/config.json).
 *   pBloc = clamp(bloc_base + (BLQ·FactorEnergia − StatXut·MultXut) · bloc_per_punt, bloc_min, bloc_max) · [quedar-se-la] bloc_queda_factor · [xut aixecat] bloc_alt_factor
 * `mode`: 'desvia' (la toca i queda solta) o 'queda' (la controla: més difícil). Ex.: BLQ 70 contra un xut ràpid de 66 → 0,35 + 4·0,008 = 0,38.
 */
export function probBloqueigXut(d: Duel, bl: Jugador, mode: 'desvia' | 'queda'): number {
  const A = ACT[d.atkAct];
  const p = clamp(tune.bloc_base + (efectiva(bl, 'BLQ') * factorEnergia(bl) - valorStat(d.att, A.stat) * A.mult * factorEnergia(d.att)) * tune.bloc_per_punt, tune.bloc_min, tune.bloc_max);
  const alt = ['x_cullera', 'x_aixeca'].includes(A.base || d.atkAct) ? tune.bloc_alt_factor : 1;   // un xut aixecat passa per sobre de l'estic: costa més de tallar
  return (mode === 'queda' ? p * tune.bloc_queda_factor : p) * alt;
}
/**
 * El jugador de camp de la línia de xut (`d.blocador`) intenta tallar-lo: paga `bloc_cost` d'energia i, si li surt, el xut no arriba al porter
 * (`d.blocat` = 'desvia' | 'queda'); si falla, `d.noArriba` el recorda perquè l'escena el mostri llançant-se sense arribar-hi.
 */
export function resolBloqueigXut(d: Duel, mode: 'desvia' | 'queda'): boolean {
  const bl = d.blocador as Jugador;
  bl.stamina = Math.max(0, bl.stamina - tune.bloc_cost);
  const ok = rng() < probBloqueigXut(d, bl, mode);
  d.blocat = ok ? mode : null; d.blocadorFalla = ok ? null : bl;
  return ok;
}
/** Com intenta tallar el xut un jugador de la IA: si té prou opcions de controlar-la, se la queda; si no, la desvia. */
export function triaBloqueigIA(d: Duel, bl: Jugador): 'desvia' | 'queda' { return probBloqueigXut(d, bl, 'queda') > 0.3 && rng() < 0.5 ? 'queda' : 'desvia'; }

/**
 * Probabilitat que un xut surti fora (data-driven: claus `fora_*` de data/config.json). Creix amb la distància per
 * sobre de `fora_dist_lliure`, baixa amb la precisió (PAS) i puja amb la fuetada i el xut forçat.
 *   pFora = clamp(fora_base + max(0, dg − fora_dist_lliure)·fora_per_metre − (PAS − 60)·fora_per_precisio
 *                 + [slap] fora_bonus_slap + [forçat] fora_bonus_forcat − [especial] fora_bonus_especial, 0, fora_max)
 * Ex.: `probFora({ att, atkAct: 'x_ras', ... })` a 9 m amb PAS 68 → 0,05 + 0,012 − 0,016 = 0,046.
 */
export function probFora(d: Duel): number {
  const A = ACT[d.atkAct], base = A.base || d.atkAct, att = d.att;
  const dg = Math.hypot(att.x - 10, att.y - atacPorteriaY(att.team));
  return clamp(tune.fora_base + Math.max(0, dg - tune.fora_dist_lliure) * tune.fora_per_metre - (efectiva(att, 'PAS') - 60) * tune.fora_per_precisio
    + (base === 'x_slap' ? tune.fora_bonus_slap : 0) + (base === 'xut_forcat' ? tune.fora_bonus_forcat : 0) - (d.special ? tune.fora_bonus_especial : 0), 0, tune.fora_max);
}
/**
 * Punt de la tanca del fons on rebota un xut fora i velocitat amb què la pilota torna a la pista.
 * x: al costat de la porteria (2-7 m del centre, mai a la xarxa); y: a 0,3 m de la tanca de darrere la porteria que
 * s'ataca; vy cap a la pista (`fora_vel_rebot` + fins a 2 m/s), vx petita. Determinista amb rng().
 * Ex.: equip 0 (ataca cap a y = 0) → `{ x: 4.6, y: 0.3, vx: 0.8, vy: 5.9 }`.
 */
export function puntRebotTanca(att: Jugador): { x: number; y: number; vx: number; vy: number } {
  const cap = att.team === 0 ? -1 : 1, tancaY = cap < 0 ? 0.3 : 39.7;
  const x = clamp(10 + (rng() < 0.5 ? -1 : 1) * (2 + rng() * 5), 1.5, 18.5);
  return { x, y: tancaY, vx: (rng() * 2 - 1) * 1.5, vy: -cap * (tune.fora_vel_rebot + rng() * 2) };
}
/** Alçada típica de cada xut (0 = arran de terra, 1 = escaire): decideix si el porter para amb la cama o amb el braç. */
const ALCADA_XUT: Record<string, number> = { x_ras: 0.15, x_pati: 0.1, xut_forcat: 0.4, x_slap: 0.5, x_cullera: 0.85, x_aixeca: 0.9 };
/** Alçada d'un xut concret: la típica del tipus ± `parada_alcada_variacio` (rng), limitada a 0..1. */
export function alcadaXut(base: string): number {
  const v = tune.parada_alcada_variacio;
  return clamp((ALCADA_XUT[base] ?? 0.4) + (rng() * 2 - 1) * v, 0, 1);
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
export function nombreBeats(d: any): number { if (d.plans) return d.plans.length; const k = ACT[d.atkAct].kind; return k === 'shot' ? 5 : 4; }   // el duel per la pilota solta no té acció d'atac: només té plans
