// Regles especials dels capítols del mode història (vegeu production/pla-mode-historia.md §3). Tot es llegeix de `state.historia`
// (`nouPartit(cfg)`): sense història (partit amistós) no fan res. Cap funció gasta l'atzar de la simulació.
//   · tutorial (cap. 1): consells de l'Albert, cada un una sola vegada.   · capita (cap. 3): el capità de la presentació.
//   · lesio (cap. 4): un jugador cau a la 2a part i l'equip acaba amb un de menys.
//   · tècnica nova: la del protagonista del capítol es revela durant el partit (cap. 6: la de cadascú, el primer cop que entra en un duel).
//   · llegeix_jugades (cap. 6): la Llista Grisa ha llegit els informes i frena les jugades que l'usuari repeteix.
// L'esperit apagat (cap. 1-5) és a MatchEngine.sumaEsperit i a la HUD; «sense entrenador» (cap. 8) és al descans de MatchScene.
import { state, tune } from './rt';
import { T } from '../i18n/ca';
import { ACT } from '../data/accions';
import { obreTall, estatGuio, iniciaTecnica, respectaPausa, guioActiu, tecnicaBloquejada } from './EsdevenimentsGuio';
import { jugadorsPista } from './consultes';
import { donaBola, actualitzaControl } from './MatchEngine';
import type { Jugador, Duel } from './types';

interface EstatHist { consells: string[]; atacs: number; lesio: boolean; llegit: boolean; repeticions: Record<string, number> }
/** Cert si el partit és d'un capítol del mode història. */
export const enHistoria = (): boolean => !!state.historia;
const regles = (): any => state.historia?.regles ?? {};
/** Estat de les regles dins `state.historia.e` (es crea sol amb cada partit nou). */
export function estatHist(): EstatHist {
  const h = state.historia; if (!h.e) h.e = { consells: [], atacs: 0, lesio: false, llegit: false, repeticions: {} } as EstatHist;
  return h.e;
}
/** Minuts de partit jugats (rellotge del joc): la 2a part compta des de la 1a. */
export const minutsJugats = (): number => { const M = tune.minuts_part; return (state.half >= 2 ? M : 0) + (M - state.clock / 60); };

// ---------------------------------------------------------------- capità
/** Capità de l'equip a la presentació: el que indica la regla `capita` (nom base) o, sense regla, el pivot. */
export function capitaIndicat<J extends { nomBase?: string; name: string }>(eq: { players: J[] }, defecte: J): J {
  const nom = state.historia?.regles?.capita as string | undefined;
  return (nom && eq.players.find(p => (p.nomBase ?? p.name) === nom)) || defecte;
}

// ---------------------------------------------------------------- tècnica nova
const enPista = (p: Jugador): boolean => jugadorsPista(0).includes(p);
/** Tècniques noves del capítol que encara no s'han revelat. */
export const tecniquesPerRevelar = (): string[] => (state.historia?.tecnicaNova ?? []).filter((id: string) => tecnicaBloquejada(id));
/** Jugador de l'usuari que porta la tècnica `id` (si és a la pista). */
const propietari = (id: string): Jugador | null => state.teams[0].players.find((p: Jugador) => p.sig.includes(id) && enPista(p)) || null;
/** Un sol protagonista (no «tots»): la seva tècnica es revela a `historia_tecnica_min` minuts de partit. No modifica res. */
export function tecnicaNovaPerRevelar(): { jug: Jugador; id: string } | null {
  if (!enHistoria() || state.mode !== 'PATINATGE' || state.historia.protagonistaTots) return null;
  if (!respectaPausa(estatGuio()) || minutsJugats() < tune.historia_tecnica_min) return null;
  for (const id of tecniquesPerRevelar()) { const jug = propietari(id); if (jug) return { jug, id }; }
  return null;
}
/** Cap. 6 («tots»): la tècnica de cada jugador es revela el primer cop que entra en un duel d'atac. */
function tecnicaDelDuel(att: Jugador): string | null {
  if (!state.historia?.protagonistaTots || att.team !== 0) return null;
  return tecniquesPerRevelar().find(id => att.sig.includes(id)) ?? null;
}

// ---------------------------------------------------------------- lesió
/** Jugador que s'ha de lesionar ara (regla `lesio`: part, minut de la part, jugador), o null. No modifica res. */
export function lesioPerFer(): Jugador | null {
  const l = regles().lesio; if (!l || estatHist().lesio || state.mode !== 'PATINATGE' || state.half !== l.part) return null;
  if (tune.minuts_part - state.clock / 60 < l.minut) return null;
  return jugadorsPista(0).find((p: Jugador) => p.nomBase === l.jugador) || null;
}
/** El jugador cau: tall amb la seva cara d'esforç i la frase de l'Albert; després surt per sempre (sense suplent) i la pilota passa a un company. */
export function iniciaLesio(p: Jugador): void {
  estatHist().lesio = true;
  const f = T.historia.lesio;
  obreTall({ tipus: 'lesio', jug: p, parlant: 'albert', dur: tune.consell_dur_s, durLinia: tune.consell_dur_s, nLinies: 1, etiqueta: f.etiqueta, linies: [f.frases[0]] }, 'PATINATGE');
  const despres = state.cine.despres;
  state.cine.despres = () => {
    despres(); p.out = true; p.red = true; p.x = -5; p.y = -5; p.vx = p.vy = 0;   // com una vermella, però sense que entri cap suplent
    if (state.ball.carrier === p) { const c = jugadorsPista(0).filter((q: Jugador) => !q.keeper)[0] ?? jugadorsPista(0)[0]; if (c) donaBola(c); }
    actualitzaControl();
  };
}

// ---------------------------------------------------------------- consells del tutorial
/** Consell pendent per a un duel d'atac de l'usuari (o 'defensa'/'xut'), segons el que ja s'ha vist. No modifica res. */
export function consellPendent(situacio: 'atac' | 'defensa' | 'xut', att: Jugador | null): string | null {
  if (!enHistoria() || !regles().tutorial) return null;
  const e = estatHist(), nou = (c: string): boolean => !e.consells.includes(c);
  if (situacio === 'defensa') return nou('defensa') ? 'defensa' : null;
  if (situacio === 'xut') return nou('xut') ? 'xut' : null;
  if (nou('atac')) return 'atac';
  if (att && nou('tecnica') && att.sig.some((id: string) => ACT[id] && !tecnicaBloquejada(id) && att.stamina >= ACT[id].cost)) return 'tecnica';
  if (nou('passada') && e.atacs >= 2) return 'passada';
  return null;
}
/** Obre el tall amb el consell (retrat de l'Albert); el duel segueix en acabar. */
export function iniciaConsell(clau: string): void {
  estatHist().consells.push(clau);
  obreTall({ tipus: 'consell', parlant: 'albert', jug: null, dur: tune.consell_dur_s, durLinia: tune.consell_dur_s, nLinies: 1, etiqueta: T.historia.consells.etiqueta, linies: [T.historia.consells[clau]] }, 'DUEL');
}

// ---------------------------------------------------------------- les jugades repetides es llegeixen
/** Cert si la regla `llegeix_jugades` fa que el rival ja conegui l'acció `id` de l'atacant d'aquest duel (repetida `llegeix_n` cops o més). */
export function jugadaLlegida(d: Duel): boolean {
  if (!enHistoria() || !regles().llegeix_jugades || d.att.team !== 0 || !d.atkAct) return false;
  const A = ACT[d.atkAct]; if (!A || A.sig || A.combo) return false;                                   // les tècniques i els combos no es llegeixen mai
  if (state.teams[0].esperitJugades > 0) return false;                                                 // amb l'esperit encès tampoc
  return (estatHist().repeticions[d.atkAct] || 0) >= tune.llegeix_n;
}
/** Multiplicador de la defensa rival contra una jugada llegida (1 si no és llegida). */
export const bonusLectura = (d: Duel): number => (jugadaLlegida(d) ? 1 + tune.llegeix_bonus : 1);
/** Apunta que l'usuari ha fet servir aquesta acció (cridar-ho en llançar la jugada, després d'avaluar-la). */
export function registraJugada(d: Duel): void {
  if (!enHistoria() || d.att.team !== 0 || !d.atkAct) return;
  const r = estatHist().repeticions; r[d.atkAct] = (r[d.atkAct] || 0) + 1;
}

// ---------------------------------------------------------------- ganxos del motor
/** Cada pas de patinatge: lesió i tècnica nova. Torna cert si ha obert un tall. */
export function comprovaHistoria(): boolean {
  if (!enHistoria() || !guioActiu()) return false;
  const t = tecnicaNovaPerRevelar(); if (t) { iniciaTecnica(t.jug, t.id); return true; }
  const l = lesioPerFer(); if (l) { iniciaLesio(l); return true; }
  return false;
}
/**
 * Un duel d'atac de l'usuari que s'acaba d'obrir (mode DUEL): tècnica nova del cap. 6, avís de lectura de jugades o consell del tutorial.
 * `cara`: el duel és cara a cara amb el porter. Torna cert si ha obert un tall.
 */
export function comprovaHistoriaDuel(att: Jugador, cara = false): boolean {
  if (!enHistoria() || state.mode !== 'DUEL' || att.team !== 0) return false;
  const e = estatHist(); if (!cara) e.atacs++;
  const id = guioActiu() ? tecnicaDelDuel(att) : null; if (id) { iniciaTecnica(att, id, 'DUEL'); return true; }
  if (regles().llegeix_jugades && !e.llegit && Object.values(e.repeticions).some(n => n >= tune.llegeix_n)) { e.llegit = true; iniciaLlegit(); return true; }
  const c = consellPendent(cara ? 'xut' : 'atac', att); if (c) { iniciaConsell(c); return true; }
  return false;
}
/** El duel de defensa de l'usuari s'ha obert (menú del defensor o del porter): consell de defensa del tutorial. */
export function comprovaHistoriaDefensa(): boolean {
  if (state.mode !== 'DUEL') return false;
  const c = consellPendent('defensa', null); if (c) { iniciaConsell(c); return true; }
  return false;
}
function iniciaLlegit(): void {
  const f = T.historia.llegit;
  obreTall({ tipus: 'llegit', parlant: 'comentarista', jug: null, dur: tune.consell_dur_s, durLinia: tune.consell_dur_s, nLinies: 1, etiqueta: f.etiqueta, linies: [f.frases[0]] }, 'DUEL');
}
