import { tune } from './rt';

/**
 * Pla d'un beat d'una jugada: si el beat avança SOL (la pilota és en vol, l'escena no es pot aturar)
 * o espera el clic del jugador, i quant dura quan avança sol.
 *
 * Regla de la narració: només s'espera un clic quan la pilota és quieta o duta per un jugador.
 * Mentre la pilota viatja (passada, xut, vol cap a la porteria) el beat dura `dur` segons i passa
 * al següent sense clic, perquè el comentarista mai pot aturar l'escena amb la pilota en vol.
 *
 * Ús: `beatPla('shot', 2)` → `{ auto: true, dur: 0.9 }`.
 */
export interface BeatPla { auto: boolean; dur: number }

/** Beats de la sacada: 0 l'àrbitre col·loca la pilota · 1 xiulet · 2 passada enrere (en vol) · 3 controla.
 *  Beats d'un xut: 0 s'enfila · 1 xuta · 2 la pilota surt de l'escena · 3 vola cap al porter · 4 resultat. */
export function beatPla(kind: string, beat: number): BeatPla {
  if (kind === 'shot') {
    if (beat === 2) return { auto: true, dur: tune.vol_xut_s };
    if (beat === 3) return { auto: true, dur: tune.vol_porteria_s };
  } else if (kind === 'pass' || kind === 'sacada') { // la passada (o la de la sacada) en vol avança sola
    if (beat === 2) return { auto: true, dur: tune.vol_passada_s };
  }
  return { auto: false, dur: 0 };
}
