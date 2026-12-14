// Guions de plans de les cinemàtiques (estil Captain Tsubasa 4): una jugada és una llista de plans curts que avancen sols, sense cap clic
// entre ells. Aquest mòdul només decideix QUINS plans té una jugada (xut, passada o regat) i QUANT duren (les dades són a data/plans.json);
// com es dibuixa cada pla és cosa de ui/TopCinematicView.ts i el text d'ui/Guio.ts.
import dades from '../../data/plans.json';
import { ACT } from '../data/accions';
import type { Duel, Jugador } from './types';
import { rng, state, tune } from './rt';

/** Tipus de pla que sap dibuixar el visor superior. */
export type TipusPla =
  | 'record'   // flashback en sèpia (només al primer xut especial de l'usuari): el jugador entrenant sol al pavelló buit
  | 'cara' | 'cos' | 'aixeca' | 'no_arriba' | 'bloca' | 'insert_bota' | 'sorpresa' | 'cel' | 'porter_cara' | 'porter' | 'xarxa' | 'cama' | 'ull_porter' | 'carrega'   // xut (carrega: només als especials, primer pla de la pala que carrega energia just abans del cop; (xarxa: només si és gol, la pilota entra a la xarxa en primer pla; cama: contrapicat de la cama que arma el xut; ull_porter: primer pla dels ulls del porter, només si hi ha porter)
  | 'paret_ordres' | 'paret_passa' | 'paret_rep' | 'paret_esprint'   // paret tàctica (ui/PlansParet.ts): ordres, primera passada, retorn del company, esprint
  | 'busca' | 'passa' | 'cel_passada' | 'camp' | 'vol'                // passada (camp = vista de dalt amb la graderia inclinada)
  | 'pilota_busca' | 'pilota_disputa'                                // pilota solta o passada rival en vol
  | 'avanca' | 'troba' | 'estrelles' | 'jugada'                     // regat
  | 'defensor'                                                       // passada i regat: la resposta del defensor (entrada, bloqueig o marcatge)
  | 'resultat' | 'arbitre'                                           // el resultat; i, si hi ha falta, el pla de l'àrbitre que xiula
  | 'silenci'                                                        // xut: un instant quiet i fosc just abans del cop (bloc 3)
  | 'celebra' | 'cara_gol' | 'grada';                                // celebració del gol
/** Clau de la frase del narrador d'un pla (veure ui/Guio.ts); buida = sense frase nova. */
export type ClauNarra = '' | 'crit' | 'fa' | 'bolaVa' | 'porterResp' | 'porterEspera' | 'noArriba' | 'mira' | 'passa' | 'vaPer' | 'avanca' | 'troba'
  | 'defensa' | 'bloca' | 'pilotaBusca' | 'pilotaDisputa' | 'arbitre' | 'final' | 'record';
/** Un pla d'una jugada: tipus, durada (s, ja amb el ritme aplicat) i clau de la frase del narrador (buida = sense frase nova). */
export interface Pla { pla: TipusPla; dur: number; narra: ClauNarra }

/** Cert si l'acció és especial (colp amb nom o xut potent): el cos va sobre línies de velocitat o estrelles i la jugada dura més. */
export function xutEspecial(d: Duel): boolean { const A = ACT[d.atkAct]; return !!A && (!!A.sig || (A.base || d.atkAct) === 'x_slap'); }

/** Plans de tall ràpid (talls de 0,3 s: no porten cap frase i només són una imatge); la resta dura com a mínim `plans_min_s`. */
const PLANS_FLASH: TipusPla[] = ['cama', 'ull_porter'];
/** Aplica el ritme global (`plans_ritme`, config.json) a un guió; cap pla dura menys de `plans_min_s` (perquè la frase es pugui llegir) i un ritme invàlid (NaN, 0) val 1: una durada NaN deixaria la cinemàtica esperant un clic. */
function escala(guio: Pla[]): Pla[] { const r = tune.plans_ritme, k = Number.isFinite(r) && r > 0 ? r : 1, min = Number.isFinite(tune.plans_min_s) ? tune.plans_min_s : 0.5; return guio.map(p => ({ pla: p.pla, dur: Math.max(PLANS_FLASH.includes(p.pla) ? 0.3 : min, p.dur * k), narra: p.narra })); }

/**
 * Cert el primer cop que aquesta tècnica es veu al partit (i l'apunta a `state.vistes`): llavors té la cinemàtica llarga; les repeticions, la curta.
 * Ex.: la primera Fuetada de Mitja Pista dura ~11 s; la segona, ~6 s.
 */
function primerCop(d: Duel): boolean {
  const v = (state.vistes ||= {}), k = `${d.att.team}:${d.atkAct}`;
  if (v[k]) return false; v[k] = true; return true;
}
/** El rival de camp (no porter) més a prop de `p`, o `null`. */
function rivalDeCampProper(p: Jugador): Jugador | null {
  let m: Jugador | null = null, md = tune.plans_noarriba_radi;   // només si és a prop: si no, el narrador diria que talla un xut des de lluny
  for (const q of state.players) { if (q.team === p.team || q.out || q.bench || q.keeper) continue; const dd = Math.hypot(q.x - p.x, q.y - p.y); if (dd <= md) { md = dd; m = q; } }
  return m;
}
/** Cert si la jugada té un defensor de camp amb una acció de defensa de camp (entrada, bloqueig o marcatge): llavors té el pla `defensor`. */
function teDefensor(d: Duel): boolean { return !!d.def && !d.def.keeper && !!d.defAct && (ACT[d.defAct]?.kind === 'def' || String(d.defAct).startsWith('d_')); }
/** Treu de la llista els plans condicionals que aquesta jugada no necessita. */
function filtra(llista: Pla[], d: Duel): Pla[] {
  return llista.filter(q => q.pla === 'record' ? d.att.team === 0 && tune.flashback > 0 : q.pla === 'defensor' || q.pla === 'camp' ? teDefensor(d) : q.pla === 'no_arriba' ? !!d.noArriba : q.pla === 'xarxa' ? d.res === 'goal' : (q.pla === 'porter' || q.pla === 'porter_cara') ? !d.portaBuida : q.pla === 'sorpresa' ? (d.res === 'goal' || xutEspecial(d)) && !d.portaBuida && !!(d.noArriba || (d.def && d.def.keeper)) : true);   // porta buida: el porter ja ha estat superat i no surt
}

/**
 * Plans d'un xut, en ordre. Exemple: `plansXut(d)` → `[{ pla: 'cara', dur: 1.1, narra: 'crit' }, …, { pla: 'resultat', dur: 2.1, narra: 'final' }]`.
 * Als xuts especials, si hi ha un rival de camp a prop surt el pla `no_arriba` (el defensor que intenta tallar-lo i no hi arriba); el rival queda a `d.noArriba`.
 */
export function plansXut(d: Duel): Pla[] {
  const esp = xutEspecial(d);
  if (d.res === 'blocat') return escala(dades.xut.blocat as Pla[]);   // tallat per un jugador de camp: el xut, el vol i el defensor que hi arriba
  d.noArriba = d.blocadorFalla || (esp ? rivalDeCampProper(d.att) : null);   // qui ha intentat tallar-lo i ha fallat, o (xut especial) el rival de la vora
  if (d.res === 'goal') d.xarxaVar = (['front', 'front2', 'lat'] as const)[Math.floor(rng() * 3)];   // el pla de la xarxa del gol: una de les dues il·lustracions, a l'atzar (amb la llavor del joc)
  const llista = filtra((esp ? (primerCop(d) ? dades.xut.especial : dades.xut.especial_curt) : dades.xut.normal) as Pla[], d);
  const sensePorter = (q: Pla): boolean => q.pla !== 'ull_porter' || !d.portaBuida;   // els ulls del porter només si el porter hi és
  for (let i = llista.length - 1; i >= 0; i--) if (!sensePorter(llista[i])) llista.splice(i, 1);
  if (d.atkAct === 'x_aixeca') return escala(llista.filter(q => q.pla !== 'cama').map(q => q.pla === 'cos' ? { ...q, pla: 'aixeca' as const, dur: q.dur + 0.9 } : q));   // «aixeca i pica»: el pla del cos és la seva pròpia animació
  return escala(llista);
}
/** Plans d'una passada: busca el company, passa, (el defensor que respon,) el cel, el vol (on el defensor pot tallar) i el resultat. */
export function plansPassada(d: Duel): Pla[] { return ACT[d.atkAct]?.wall ? plansParet(d) : escala(filtra(dades.passada as Pla[], d)); }
/**
 * Plans de la paret tàctica: si surt bé, ordres creuades → primera passada → el company la torna → esprint sense pilota → recepció a l'espai (la
 * llarga només el primer cop de la partida i la curta després); si el defensor la talla (o hi ha falta), una resolució curta: ordres, defensor, vol i resultat.
 */
export function plansParet(d: Duel): Pla[] {
  const ok = !d.foul && (d.win || !d.def);
  return escala(filtra((ok ? (primerCop(d) ? dades.paret.especial : dades.paret.especial_curt) : dades.paret.ko) as Pla[], d));
}
/** Plans d'un regat: avança, es troba el defensor, (la seva resposta,) (estrelles si és especial,) la jugada i el resultat. */
export function plansRegat(d: Duel): Pla[] { return escala(filtra((xutEspecial(d) ? (primerCop(d) ? dades.regat.especial : dades.regat.especial_curt) : dades.regat.normal) as Pla[], d)); }

/**
 * Plans de la jugada `d` segons el seu tipus, o `null` si no en té (sacada) o si el seu interruptor (`plans_xut`, `plans_passada`, `plans_regat`
 * a config.json) és 0: llavors la jugada es conta amb els beats antics. Si hi ha falta, s'hi afegeix al final el pla de l'àrbitre.
 */
export function plansJugada(d: Duel): Pla[] | null {
  const k = ACT[d.atkAct]?.kind;
  const llista = k === 'shot' ? (tune.plans_xut ? plansXut(d) : null) : k === 'pass' ? (tune.plans_passada ? plansPassada(d) : null) : k === 'dribble' ? (tune.plans_regat ? plansRegat(d) : null) : null;
  if (llista && d.foul) llista.push(...escala([dades.arbitre as Pla]));
  return llista;
}
/** Plans del duel per la pilota solta (o per una passada rival en vol): els dos hi van, es disputen la pilota i el resultat; `null` si `plans_pilota` és 0. */
export function plansPilota(): Pla[] | null { return tune.plans_pilota ? escala(dades.pilota as Pla[]) : null; }
/** Plans de la celebració d'un gol (celebra, cara del golejador, graderia), o `null` si `plans_gol` és 0 (llavors, la imatge única antiga). */
export function plansGol(): Pla[] | null { return tune.plans_gol ? escala(dades.gol as Pla[]) : null; }

/** Durada total d'una llista de plans (s). */
export function duradaTotal(plans: Pla[]): number { return plans.reduce((s, p) => s + p.dur, 0); }
