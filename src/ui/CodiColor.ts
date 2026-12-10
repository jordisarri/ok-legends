// Codi de color càlid/fred dels plans cinemàtics: quan ataquem nosaltres (equip 0, l'Alpicat) el pla agafa un to taronja/groc subtil;
// quan ataca el rival (la Llista Negra), blau/cian; als plans del porter i de l'àrbitre, neutre (res). Es dibuixa en UN sol lloc (la vista
// crida `codiColorPla` després de cada pla), amb un vel de color i una vinyeta tintada a `gFront`. Intensitat: tune.codi_color (global),
// codi_color_tint (vel) i codi_color_vinyeta (data/config.json). Només dibuixa: cap so, cap estat del joc.
import { TOP_H, W } from './Estil';
import { vinyeta } from './CamRegat';
import type { PanelSlot } from './PanelSlot';
import { tune } from '../core/rt';

export type Codi = 'calid' | 'fred' | 'neutre';
/** Plans de porter i d'àrbitre: sempre neutres, ataqui qui ataqui. */
const NEUTRES = new Set(['porter', 'porter_cara', 'ull_porter', 'arbitre']);
export const COLOR_CALID = 0xff9a2e, COLOR_FRED = 0x35b0ff;

/** Codi d'un pla: càlid si ataca l'equip 0 (nosaltres), fred si ataca el rival, neutre als plans de porter/àrbitre o si no hi ha atacant. */
export function codiPla(attTeam: number | undefined, pla: string): Codi {
  if (attTeam == null || NEUTRES.has(pla)) return 'neutre';
  return attTeam === 0 ? 'calid' : 'fred';
}

/** Vel de color + vinyeta tintada segons el codi (res si és neutre o la intensitat és 0). */
export function codiColorPla(S: PanelSlot, attTeam: number | undefined, pla: string): void {
  const codi = codiPla(attTeam, pla), k = Number(tune.codi_color);
  if (codi === 'neutre' || !(k > 0)) return;
  const col = codi === 'calid' ? COLOR_CALID : COLOR_FRED, g = S.gFront;
  const a = Math.min(0.5, Number(tune.codi_color_tint) * k);
  if (a > 0) { g.fillStyle(col, a); g.fillRect(S.ox - 300, -300, W + 600, TOP_H + 600); }
  const v = Number(tune.codi_color_vinyeta) * k;
  if (v > 0) vinyeta(S, Math.min(1, v), col);
}
