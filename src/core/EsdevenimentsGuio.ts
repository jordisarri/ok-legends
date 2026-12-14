// Esdeveniments de guió: situacions del partit que el nucli supervisa i que activen una interrupció narrativa breu
// (un tall de cinemàtica o un diàleg). Cap dependència de Phaser: només llegeix/escriu `state` i planteja una cinemàtica
// `state.cine = { kind: 'guio', ... }` que la capa visual (ui/EscenesGuio.ts i TopCinematicView) només dibuixa.
//
//   1. CANSAMENT CRÍTIC: un jugador de l'usuari cau per sota de `cansament_llindar` de la seva energia (un cop per jugador + pausa).
//   2. XOC DE RIVALS: el primer duel de l'estrella (ala esquerre) contra el porter o un defensa rival: diàleg de DUES línies (un cop per partit).
//   3. TÈCNICA DESBLOQUEJADA: en un minut clau (`tecnica_clock_min`), si l'usuari va per sota, l'estrella desbloqueja una tècnica (un cop per partit).
//
// Tots es poden desactivar amb `esdeveniments_guio` = 0 (data/config.json). Els textos són a T.esdGuio (src/i18n/ca.ts).
// Cap funció gasta l'atzar de la simulació (rng): triar una frase és determinista, així una partida amb llavor no canvia.
import { state, tune } from './rt';
import { T } from '../i18n/ca';
import { ACT } from '../data/accions';
import { emet } from './util';
import { jugadorsPista } from './consultes';
import type { Jugador } from './types';

/** Estat dels esdeveniments dins `state.guio` (es crea sol i es buida amb cada partit nou). */
export interface EstatGuio {
  /** Jugadors que ja han tingut el tall de cansament: id → instant (`state.playT`). */
  cansats: Record<number, number>;
  /** Instant (`state.playT`) de l'últim esdeveniment de guió, per no encadenar-ne dos de seguits. */
  ultim: number;
  /** Cert si el xoc de rivals ja s'ha fet. */
  xoc: boolean;
  /** Cert si la tècnica ja s'ha desbloquejat. */
  tecnica: boolean;
  /** Ids de tècniques desbloquejades pel guió (les que duen `desbloqueig: 'guio'` a data/accions.json). */
  desbloquejades: string[];
}

/** Cert si els esdeveniments de guió estan activats (`esdeveniments_guio` a data/config.json). */
export const guioActiu = (): boolean => tune.esdeveniments_guio >= 1;

/** Estat dels esdeveniments del partit en curs (el crea si encara no hi és). */
export function estatGuio(): EstatGuio {
  if (!state.guio) state.guio = { cansats: {}, ultim: -1e9, xoc: false, tecnica: false, desbloquejades: [] } as EstatGuio;
  return state.guio;
}

/**
 * Una tècnica amb `desbloqueig: 'guio'` és bloquejada fins que l'esdeveniment la desbloqueja; amb els esdeveniments desactivats mai ho és.
 * Ex.: `tecnicaBloquejada('sig_arnau2')` → true fins al minut clau si l'usuari va perdent.
 */
export function tecnicaBloquejada(id: string): boolean {
  if (!guioActiu()) return false;
  if (state.historia) return !!state.historia.tecnicaNova?.includes(id) && !(state.guio?.desbloquejades || []).includes(id);   // mode història: la tècnica nova del capítol es revela durant el partit (core/ReglesHistoria.ts)
  if (ACT[id]?.desbloqueig !== 'guio') return false;
  return !(state.guio?.desbloquejades || []).includes(id);
}

/** L'estrella de l'usuari: l'ala esquerra de l'equip 0 (Arnau), si és a la pista. */
export function estrella(): Jugador | null {
  return jugadorsPista(0).find((p: Jugador) => p.role === 'ALA_ESQUERRE') || null;
}

export const respectaPausa = (g: EstatGuio): boolean => state.playT - g.ultim >= tune.guio_pausa_s;
/** Fracció d'energia 0..1. */
export const fraccioEnergia = (p: Jugador): number => (p.maxStamina > 0 ? p.stamina / p.maxStamina : 1);

/**
 * CANSAMENT CRÍTIC: jugador de camp de l'usuari amb l'energia per sota del llindar que encara no ha tingut el tall.
 * Respecta la pausa global entre esdeveniments i el cooldown del propi esdeveniment (`cansament_cooldown_s`, des de l'últim tall d'aquest tipus).
 * No modifica res. Torna el jugador amb menys energia si n'hi ha més d'un.
 */
export function cansamentCritic(): Jugador | null {
  if (!guioActiu() || state.mode !== 'PATINATGE') return null;
  const g = estatGuio(); if (!respectaPausa(g)) return null;
  const ultimCansament = Math.max(-1e9, ...Object.values(g.cansats));
  if (state.playT - ultimCansament < tune.cansament_cooldown_s) return null;
  const llista = jugadorsPista(0).filter((p: Jugador) => g.cansats[p.id] === undefined && fraccioEnergia(p) < tune.cansament_llindar);
  return llista.sort((a: Jugador, b: Jugador) => fraccioEnergia(a) - fraccioEnergia(b))[0] || null;
}

/**
 * XOC DE RIVALS: cert si `att` és l'estrella de l'usuari i `def` el porter o un defensa rival, i el xoc no s'ha fet encara.
 * Ex.: `xocPendent(arnau, porterRival)` → true el primer cop, false després d'`iniciaXoc`.
 */
export function xocPendent(att: Jugador | null, def: Jugador | null): boolean {
  if (!guioActiu() || !att || !def || estatGuio().xoc) return false;
  return att.team === 0 && att.role === 'ALA_ESQUERRE' && def.team === 1;   // el porter o qualsevol rival de camp (a la pista són defensors)
}

/**
 * TÈCNICA DESBLOQUEJADA: en el minut clau (2a part, queden `tecnica_clock_min` minuts o menys) i amb l'usuari per sota (com a mínim
 * `tecnica_desavantatge` gols), l'estrella té una tècnica bloquejada pel guió. Torna l'estrella i l'id de la tècnica, o null. No modifica res.
 */
export function tecnicaPerDesbloquejar(): { jug: Jugador; id: string } | null {
  if (!guioActiu() || state.mode !== 'PATINATGE' || state.historia) return null;   // en història la tècnica la revela ReglesHistoria
  const g = estatGuio(); if (g.tecnica || !respectaPausa(g)) return null;
  if (state.half !== 2 || state.golden || state.clock > tune.tecnica_clock_min * 60) return null;
  if (state.score[1] - state.score[0] < tune.tecnica_desavantatge) return null;
  const jug = estrella(); if (!jug) return null;
  const id = jug.sig.find((s: string) => ACT[s]?.desbloqueig === 'guio' && !g.desbloquejades.includes(s));
  return id ? { jug, id } : null;
}

/** Frase determinista (sense atzar de la simulació) d'una llista, segons el jugador. */
const tria = <F>(llista: F[], p: Jugador): F => llista[Math.abs(p.id) % llista.length];

/** Obre el tall com a cinemàtica `guio`; `despres` torna al mode d'abans. */
export function obreTall(c: any, mode: string): void {
  const g = estatGuio(); g.ultim = state.playT;
  state.mode = 'CINEMATICA';
  state.cine = { kind: 'guio', t: 0, linia: 0, ...c, despres: () => { state.mode = mode; } };
  emet('GUIO', { tipus: c.tipus });
}

/** Cansament crític: primer pla del jugador (cara d'esforç, després de pànic) amb una frase del comentarista. */
export function iniciaCansament(p: Jugador): void {
  estatGuio().cansats[p.id] = state.playT;
  obreTall({ tipus: 'cansament', jug: p, dur: tune.cansament_dur_s, durLinia: tune.cansament_dur_s, nLinies: 1, etiqueta: T.esdGuio.cansament.etiqueta, linies: [tria<(n: string) => string>(T.esdGuio.cansament.frases, p)(p.name)], energia: fraccioEnergia(p) }, 'PATINATGE');
}

/** Xoc de rivals: diàleg de dues línies (l'estrella i el rival) abans de la tria d'ordres; després el duel segueix (mode DUEL). */
export function iniciaXoc(att: Jugador, def: Jugador): void {
  const g = estatGuio(); g.xoc = true;
  const X = T.esdGuio.xoc, K = def.keeper ? X.porter : X.defensa, eq = state.teams[def.team].name, d = tune.xoc_linia_s;
  obreTall({ tipus: 'xoc', jug: att, rival: def, dur: 2 * d, durLinia: d, nLinies: 2, etiqueta: X.etiqueta, linies: [K.estrella(def.name), K.rival(att.name, eq)] }, 'DUEL');
  const despres = state.cine.despres; state.cine.despres = () => { despres(); state.introT = Math.max(state.introT || 0, 0.3); };
}

/** Tècnica desbloquejada: l'estrella la guanya (i, si `tecnica_omple_energia`, té l'energia per fer-la servir) i es mostra el pla de revelació. */
export function iniciaTecnica(p: Jugador, id: string, mode = 'PATINATGE'): void {
  const g = estatGuio(); g.tecnica = true; g.desbloquejades.push(id);
  if (tune.tecnica_omple_energia >= 1) p.stamina = Math.max(p.stamina, Math.min(p.maxStamina, ACT[id].cost));
  const nom = ACT[id].name;
  obreTall({ tipus: 'tecnica', jug: p, dur: tune.tecnica_dur_s, durLinia: tune.tecnica_dur_s, nLinies: 1, etiqueta: T.esdGuio.tecnica.etiqueta, titol: nom, accio: id, linies: [tria<(n: string, t: string) => string>(T.esdGuio.tecnica.frases, p)(p.name, nom)] }, mode);
}

/**
 * Comprovació de patinatge (cada pas, mode PATINATGE): obre l'esdeveniment que toqui. La tècnica passa davant del cansament.
 * Torna cert si ha obert un tall.
 */
export function comprovaGuio(): boolean {
  if (!guioActiu()) return false;
  const t = tecnicaPerDesbloquejar(); if (t) { iniciaTecnica(t.jug, t.id); return true; }
  const c = cansamentCritic(); if (c) { iniciaCansament(c); return true; }
  return false;
}

/** Comprovació d'un duel que s'acaba d'obrir (mode DUEL): si és el primer de l'estrella contra el porter o un defensa, obre el xoc. */
export function comprovaXoc(att: Jugador | null, def: Jugador | null): boolean {
  if (!att || !def || !xocPendent(att, def) || state.mode !== 'DUEL') return false;
  iniciaXoc(att, def); return true;
}

/** Un pas d'un tall de guió: la línia actual és la del temps; en acabar, tanca la cinemàtica i torna al mode previ. */
export function pasGuio(c: any, dt: number): void {
  c.t += dt; c.linia = Math.min(c.nLinies - 1, Math.floor(c.t / c.durLinia));
  if (c.t >= c.dur) { const f = c.despres; state.cine = null; f && f(); }
}

/** Salt d'un clic (o Espai/Enter): passa a la línia següent del diàleg o, si és l'última, tanca el tall. */
export function saltaGuio(c: any): void {
  if (c.linia < c.nLinies - 1) { c.t = (c.linia + 1) * c.durLinia; c.linia++; } else c.t = c.dur;
  if (c.t >= c.dur) { const f = c.despres; state.cine = null; f && f(); }
}
