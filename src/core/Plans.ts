// Guions de plans de les cinemàtiques (estil Captain Tsubasa 4): una jugada és una llista de plans curts que avancen sols, sense cap clic
// entre ells. Aquest mòdul només decideix QUINS plans té una jugada (xut, passada o regat) i QUANT duren (les dades són a data/plans.json);
// com es dibuixa cada pla és cosa de ui/TopCinematicView.ts i el text d'ui/Guio.ts.
import dades from '../../data/plans.json';
import { ACT } from '../data/accions';
import { tune } from './rt';

/** Tipus de pla que sap dibuixar el visor superior. */
export type TipusPla =
  | 'cara' | 'cos' | 'insert_bota' | 'cel' | 'porter'             // xut
  | 'busca' | 'passa' | 'cel_passada' | 'vol'                       // passada
  | 'avanca' | 'troba' | 'estrelles' | 'jugada'                     // regat
  | 'resultat';                                                      // el darrer pla de totes les jugades
/** Un pla d'una jugada: tipus, durada (s, ja amb el ritme aplicat) i clau de la frase del narrador (buida = sense frase nova). */
export interface Pla { pla: TipusPla; dur: number; narra: string }

/** Cert si l'acció és especial (colp amb nom o xut potent): el cos va sobre línies de velocitat o estrelles i la jugada dura més. */
export function xutEspecial(d: any): boolean { const A = ACT[d.atkAct]; return !!A && (!!A.sig || (A.base || d.atkAct) === 'x_slap'); }

/** Aplica el ritme global (`plans_ritme`, config.json) a un guió; cap pla dura menys de 0,3 s. */
function escala(guio: Pla[]): Pla[] { const k = tune.plans_ritme; return guio.map(p => ({ pla: p.pla, dur: Math.max(0.3, p.dur * k), narra: p.narra })); }

/**
 * Plans d'un xut, en ordre. Exemple: `plansXut(d)` → `[{ pla: 'cara', dur: 1.1, narra: 'crit' }, …, { pla: 'resultat', dur: 2.1, narra: 'final' }]`.
 */
export function plansXut(d: any): Pla[] { return escala((xutEspecial(d) ? dades.xut.especial : dades.xut.normal) as Pla[]); }
/** Plans d'una passada: busca el company, passa, el cel, el vol (on el defensor pot tallar) i el resultat. */
export function plansPassada(_d: any): Pla[] { return escala(dades.passada as Pla[]); }
/** Plans d'un regat: avança, es troba el defensor, (estrelles si és especial,) la jugada i el resultat. */
export function plansRegat(d: any): Pla[] { return escala((xutEspecial(d) ? dades.regat.especial : dades.regat.normal) as Pla[]); }

/**
 * Plans de la jugada `d` segons el seu tipus, o `null` si no en té (sacada) o si el seu interruptor (`plans_xut`, `plans_passada`, `plans_regat`
 * a config.json) és 0: llavors la jugada es conta amb els beats antics.
 */
export function plansJugada(d: any): Pla[] | null {
  const k = ACT[d.atkAct]?.kind;
  if (k === 'shot') return tune.plans_xut ? plansXut(d) : null;
  if (k === 'pass') return tune.plans_passada ? plansPassada(d) : null;
  if (k === 'dribble') return tune.plans_regat ? plansRegat(d) : null;
  return null;
}

/** Durada total d'una llista de plans (s). */
export function duradaTotal(plans: Pla[]): number { return plans.reduce((s, p) => s + p.dur, 0); }
