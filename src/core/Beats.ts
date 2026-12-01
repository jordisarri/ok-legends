import { tune } from './rt';

/**
 * Pla d'un beat d'una jugada: si el beat avança SOL i quant dura, o si espera el clic del jugador.
 *
 * Regla de ritme: una jugada es veu de principi a fi sense clics. Cada beat dura uns segons (la frase del
 * narrador s'escriu dins d'aquest temps) i passa al següent sol, de manera que el jugador avança, es troba el
 * rival i fa el regat, la passada o el xut en una seqüència contínua. Cap beat espera clic (tampoc el resultat): la jugada acaba
 * i el joc continua sol (rebots i pilotes vives inclosos). L'inici de la sacada dura 2,5 s (el xiulet) i un clic el pot saltar. La pilota en vol mai s'atura.
 *
 * Ús: `beatPla('shot', 2)` → `{ auto: true, dur: 0.9 }`; `beatPla('shot', 4)` → `{ auto: false, dur: 0 }`.
 */
export interface BeatPla { auto: boolean; dur: number }

/** Durada de cada beat que avança sol, en segons (data-driven: `beat_auto_s`, `vol_*_s` a data/config.json). L'últim beat no hi és: espera clic. */
function durades(kind: string): number[] {
  const b = tune.beat_auto_s;
  if (kind === 'shot') return [b, b * 0.7, tune.vol_xut_s, tune.vol_porteria_s, b * 1.4];  // enfila · arma · surt de l'escena · vola cap al porter · resultat (el joc continua sol)
  if (kind === 'pass') return [b * 0.9, b * 0.7, tune.vol_passada_s, b * 1.1];             // busca · passa · vola · resultat
  if (kind === 'sacada') return [2.5, b, tune.vol_passada_s, b * 0.8];                       // xiulet (UN CLIC: el jugador comença quan vol) · passada · vola · controla: la resta és automàtica i el control passa directament al jugador
  return [b, b, b, b * 1.2];                                                                // regat: avança · es troba · jugada · resultat
}

export function beatPla(kind: string, beat: number): BeatPla {
  const d = durades(kind)[beat];
  return d ? { auto: true, dur: d } : { auto: false, dur: 0 };
}
