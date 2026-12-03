import { tune } from './rt';
import { ACT } from '../data/accions';
import dadesPlans from '../../data/plans.json';

/**
 * Pla d'un beat d'una jugada: si el beat avança SOL i quant dura, o si espera el clic del jugador.
 *
 * Regla de ritme: una jugada es veu de principi a fi sense clics. Cada beat dura uns segons (la frase del
 * narrador s'escriu dins d'aquest temps) i passa al següent sol, de manera que el jugador avança, es troba el
 * rival i fa el regat, la passada o el xut en una seqüència contínua. Només el resultat espera un clic (i l'inici de la sacada), tret que la pilota
 * quedi viva (rebot, fora): llavors el joc continua sol. La pilota en vol mai s'atura.
 *
 * Ús: `beatPla('shot', 2)` → `{ auto: true, dur: 0.9 }`; `beatPla('shot', 4)` → `{ auto: false, dur: 0 }`.
 */
export interface BeatPla { auto: boolean; dur: number }

/** Velocitat de la pilota segons el xut: la durada del vol es multiplica per aquest factor (xut potent = molt ràpid, cullera = lent i aixecat). */
const FACTOR_VOL: Record<string, number> = dadesPlans.factor_vol;   // data/plans.json
/** Durada de cada beat que avança sol, en segons (data-driven: `beat_auto_s`, `vol_*_s` a data/config.json). L'últim beat (el resultat) no hi és: espera clic, tret de `finalAuto`. */
function durades(kind: string, d?: any): number[] {
  if (d && d.plans) return d.plans.map((p: { dur: number }) => p.dur);   // jugada per plans (data/plans.json): cada pla duu la seva durada, tots avancen sols
  const b = tune.beat_auto_s;
  if (kind === 'shot') { const A = d && d.atkAct && ACT[d.atkAct], f = (A && FACTOR_VOL[A.base || d.atkAct]) || 1; return [b, b * 0.7, tune.vol_xut_s * f, tune.vol_porteria_s * f]; }         // enfila · arma · surt de l'escena · vola cap al porter | resultat (clic)
  if (kind === 'pass') return [b * 0.9, b * 0.7, tune.vol_passada_s];                      // busca · passa · vola | resultat (clic)
  if (kind === 'sacada') return [0, tune.vol_passada_s, b * 0.8];                          // xiulet (UN CLIC: el jugador comença quan vol) · passada enrere (la pilota vola) · el company la rep (sol: el control passa directament al jugador)
  return [b, b, b];                                                                         // regat: avança · es troba · jugada | resultat (clic)
}

/** Cert per a totes les jugades resoltes (regat, passada, xut...): el beat del resultat dura `beat_auto_s` × 1,4 i salta sol al jugador patinant, sense esperar cap clic (un clic el pot saltar). */
export function finalAuto(c: any): boolean { return !!c && !!c.d && c.kind !== 'sacada'; }

export function beatPla(kind: string, beat: number, autoFinal = false, duel?: any): BeatPla {
  const llista = durades(kind, duel), dur = llista[beat];
  if (dur) return { auto: true, dur };
  return autoFinal && beat === llista.length ? { auto: true, dur: tune.beat_auto_s * tune.beat_final_factor } : { auto: false, dur: 0 };
}
