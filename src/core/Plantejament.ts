// Plantejament de l'equip: una decisió tàctica curta (3 opcions) a l'inici del partit, al descans i després d'encaixar un gol.
// Cada opció canvia la formació i té un pro i un contra reals al duel i a l'energia. Dades: data/plantejaments.json.
// Story: docs/ok-legends/PLA_MILLORES.md (bloc 2, decisions tàctiques).
import type { Duel } from './types';
import { state } from './rt';
import { emet } from './util';
import { T } from '../i18n/ca';
import { jugadorsPista } from './consultes';
import dades from '../../data/plantejaments.json';

/** Un plantejament: formació i multiplicadors (vegeu `_doc` a data/plantejaments.json). */
export interface Plantejament { formacio: string; atk: number; def: number; contra_atk: number; contra_s: number; recupera: number }
/** Plantejaments per id (PRESSIO_ALTA, BLOC_BAIX, CONTRAATAC). */
export const PLANTEJAMENTS: Record<string, Plantejament> = dades.plantejaments as Record<string, Plantejament>;
/** Ordre al menú. */
export const ORDRE_PLANTEJAMENTS: string[] = dades.ordre;

/** Plantejament de l'equip `t`, o null si no n'ha triat cap. */
const de = (t: number): Plantejament | null => PLANTEJAMENTS[state.teams?.[t]?.plantejament] ?? null;

/** Aplica el plantejament `id` a l'equip `t` (formació inclosa). Ex.: `aplicaPlantejament(0, 'BLOC_BAIX')`. */
export function aplicaPlantejament(t: number, id: string): void {
  const p = PLANTEJAMENTS[id]; if (!p) return;
  const tm = state.teams[t]; tm.plantejament = id; tm.formation = p.formacio;
  emet('PLANTEJAMENT', { equip: t, id });
}

/**
 * Multiplicador de V_atk de l'atacant del duel `d` segons el plantejament del seu equip: `atk`, i a més `contra_atk`
 * si fa menys de `contra_s` segons que el seu equip ha recuperat la pilota. Ex.: Contraatac, 3 s després de recuperar → 1,18.
 */
export function factorAtacPlantejament(d: Duel): number {
  const t = d.att.team, p = de(t); if (!p) return 1;
  const contra = p.contra_s > 0 && state.recuperacioEquip === t && state.t - (state.recuperacioT ?? -1e9) < p.contra_s;
  return p.atk * (contra ? p.contra_atk : 1);
}
/** Multiplicador de V_def del defensor (o porter) de l'equip `t`. Ex.: Pressió alta → 1,1. */
export const factorDefensaPlantejament = (t: number): number => de(t)?.def ?? 1;
/** Multiplicador de la recuperació d'energia de l'equip `t`. Ex.: Pressió alta → 0,5 (cansa molt). */
export const factorRecuperaPlantejament = (t: number): number => de(t)?.recupera ?? 1;

/**
 * Obre el menú de plantejament (motiu 'inici' | 'segona' | 'gol') i, quan l'usuari tria, crida `continua`.
 * El partit queda aturat mentre es decideix (mode DUEL sense duel). Ex.: `obrePlantejament('inici', () => sacadaOficial(0))`.
 */
export function obrePlantejament(motiu: string, continua: () => void): void {
  const P = T.plantejament, tm = state.teams[0];
  const tria = (id: string) => { aplicaPlantejament(0, id); state.menu = null; state.mode = 'PATINATGE'; continua(); };
  const items = ORDRE_PLANTEJAMENTS.map((id: string) => ({ id, label: id === tm.plantejament ? `${P[id].nom} (${P.actual})` : P[id].nom, sub: '', desc: P[id].sub, enabled: true, accent: id === 'CONTRAATAC' ? 'SHOOT' : id === 'BLOC_BAIX' ? 'DEFENSE' : 'PASS', on: () => tria(id) }));
  state.duel = null; state.cine = null; state.mode = 'DUEL'; state.introT = 0.3;
  state.menu = { stack: [{ title: P.titol, sub: P[motiu] ?? P.inici, actor: state.ctrl ?? jugadorsPista(0)[0], accent: 'PASS', headline: '', plantejament: true, items }] };
}
