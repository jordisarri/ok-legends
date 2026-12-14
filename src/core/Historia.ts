// Mode història: progrés del jugador, ordre dels moments i configuració del partit de cada capítol.
// Lògica pura (sense Phaser ni DOM): el magatzem s'injecta, així es pot provar amb Vitest. Les dades són a data/historia.json.
import dadesJson from '../../data/historia.json';
import type { Equip } from '../data/equips';

/** Un moment d'un capítol, en ordre. `proleg` només abans del cap. 1 i `epileg` només després del cap. 8. */
export type Moment = 'proleg' | 'cami' | 'abans' | 'partit' | 'despres' | 'nit' | 'epileg';

export interface Capitol {
  id: string; num: number; titol: string; fase: string; rival: string; estrelles: number; protagonista: string;
  tecnica_nova: string[]; regles: Regles; obertura: string; descans: string;
  escenes: { cami: string; abans: string; despres: string; nit: string }; converses: string[];
}
/** Regles especials del partit d'un capítol (vegeu pla-mode-historia §3). Sense història no n'hi ha cap. */
export interface Regles {
  tutorial?: boolean; capita?: string; lesio?: { jugador: string; part: number; minut: number };
  esperit?: boolean; llegeix_jugades?: boolean; sense_entrenador?: boolean;
}
export interface Historia {
  versio: 1;
  dificultat: Record<string, { ofset_stats: number; ia_inici: number }>;
  alpicat: { ofset_inicial: number; guany_per_capitol: number; ofset_maxim: number };
  referencia: { rival: string; estrelles: number };
  recursos: { fons: string[]; imatges: string[]; cinematiques: string[]; musiques: string[] };
  capitols: Capitol[]; proleg: string; epileg: string; derrota: string; derrota_final: string;
}
export const HISTORIA: Historia = dadesJson as unknown as Historia;

/** Desat de la partida. */
export interface Progres {
  versio: 1; capitol: number; moment: Moment; guanyats: number[]; converses: string[];
  decisions: Record<string, string>; acabada: boolean;
}
/** El que necessita `nouPartit` per jugar un capítol (vegeu pla §1.3). */
export interface ConfigPartit {
  capitol: number; rival: string; estrelles: number; protagonista: string; ofsetRival: number; iaInici: number; ofsetPropi: number;
  tecniquesPropi: string[]; tecnicaNova: string[]; esperit: boolean; regles: Regles;
}

export const CLAU_HISTORIA = 'okl_historia';
const ORDRE: Moment[] = ['cami', 'abans', 'partit', 'despres', 'nit'];

export const nouProgres = (): Progres => ({ versio: 1, capitol: 1, moment: 'proleg', guanyats: [], converses: [], decisions: {}, acabada: false });
export const capitolDe = (p: Progres, h: Historia = HISTORIA): Capitol => h.capitols[Math.min(Math.max(p.capitol, 1), h.capitols.length) - 1];

/** Validació del que s'ha llegit del magatzem: qualsevol cosa estranya torna una partida nova (mai llança). */
function valida(x: any, h: Historia): Progres | null {
  if (!x || typeof x !== 'object' || x.versio !== 1) return null;
  const moments: string[] = ['proleg', ...ORDRE, 'epileg'];
  if (!Number.isInteger(x.capitol) || x.capitol < 1 || x.capitol > h.capitols.length || !moments.includes(x.moment)) return null;
  if (!Array.isArray(x.guanyats) || !x.guanyats.every((n: any) => Number.isInteger(n) && n >= 1 && n <= h.capitols.length)) return null;
  if (!Array.isArray(x.converses) || !x.converses.every((s: any) => typeof s === 'string')) return null;
  const dec = x.decisions && typeof x.decisions === 'object' && !Array.isArray(x.decisions) ? x.decisions : {};
  return { versio: 1, capitol: x.capitol, moment: x.moment, guanyats: [...new Set<number>(x.guanyats)].sort((a, b) => a - b), converses: [...new Set<string>(x.converses)], decisions: dec, acabada: x.acabada === true };
}
/** Magatzem mínim (localStorage o un de fals als tests). */
export interface Magatzem { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem?(k: string): void }
/** Llegeix la partida desada; sense dades o amb dades corruptes torna `null` (no hi ha partida per continuar). Mai llança. */
export function carrega(m: Magatzem | null, h: Historia = HISTORIA): Progres | null {
  try { const t = m?.getItem(CLAU_HISTORIA); return t ? valida(JSON.parse(t), h) : null; } catch { return null; }
}
/** Desa la partida. Torna fals si no s'ha pogut (sense magatzem, quota plena). */
export function desa(m: Magatzem | null, p: Progres): boolean {
  try { m?.setItem(CLAU_HISTORIA, JSON.stringify(p)); return !!m; } catch { return false; }
}
export function esborra(m: Magatzem | null): void { try { m?.removeItem?.(CLAU_HISTORIA); } catch { /* sense magatzem */ } }

/**
 * El moment següent. Del pròleg al camí del cap. 1; de la nit al camí del capítol següent (o a l'epíleg després del cap. 8).
 * Sortir de `partit` és guanyar-lo: el capítol queda a `guanyats`. De l'epíleg, `acabada`. No modifica `p`.
 */
export function seguent(p: Progres, h: Historia = HISTORIA): Progres {
  const n = { ...p, guanyats: [...p.guanyats], converses: [...p.converses], decisions: { ...p.decisions } };
  switch (p.moment) {
    case 'proleg': n.moment = 'cami'; n.capitol = 1; break;
    case 'partit': n.moment = 'despres'; if (!n.guanyats.includes(p.capitol)) n.guanyats.push(p.capitol); break;
    case 'nit':
      if (p.capitol >= h.capitols.length) n.moment = 'epileg'; else { n.capitol = p.capitol + 1; n.moment = 'cami'; }
      break;
    case 'epileg': n.acabada = true; break;
    default: n.moment = ORDRE[ORDRE.indexOf(p.moment) + 1];
  }
  return n;
}
/** Identificador de l'escena del moment actual (`null` al partit i quan la història ha acabat). */
export function escenaActual(p: Progres, h: Historia = HISTORIA): string | null {
  if (p.moment === 'proleg') return h.proleg;
  if (p.moment === 'epileg') return p.acabada ? null : h.epileg;
  if (p.moment === 'partit') return null;
  return capitolDe(p, h).escenes[p.moment];
}
/** Una conversa opcional es veu una sola vegada. */
export const conversaVista = (p: Progres, id: string): boolean => p.converses.includes(id);
export function marcaConversa(p: Progres, id: string): Progres { return conversaVista(p, id) ? p : { ...p, converses: [...p.converses, id] }; }
/** Conversa opcional d'un jugador al capítol actual: l'id surt de `capitol.converses` (`capN.<jugador en minúscules>`). */
export const conversesDisponibles = (p: Progres, h: Historia = HISTORIA): string[] => capitolDe(p, h).converses;

// ---------------------------------------------------------------- partit
/** Increment de les estadístiques de l'Alpicat: comença a −12 i en guanya 2 per capítol guanyat, fins a 0. */
export function ofsetPropi(guanyats: number, h: Historia = HISTORIA): number {
  const a = h.alpicat; return Math.min(a.ofset_maxim, a.ofset_inicial + a.guany_per_capitol * guanyats);
}
/** Tècniques de l'Alpicat al capítol `num`: totes les dels capítols anteriors i la del capítol (bloquejada fins al tall). */
export function tecniquesPropi(num: number, h: Historia = HISTORIA): string[] {
  return h.capitols.filter(c => c.num <= num).flatMap(c => c.tecnica_nova);
}
/** Configuració del partit del capítol actual. Passa-la a `nouPartit(cfg)`. */
export function configPartit(p: Progres, h: Historia = HISTORIA): ConfigPartit {
  const c = capitolDe(p, h), d = h.dificultat[String(c.estrelles)];
  return {
    capitol: c.num, rival: c.rival, estrelles: c.estrelles, protagonista: c.protagonista, ofsetRival: d.ofset_stats, iaInici: d.ia_inici,
    ofsetPropi: ofsetPropi(p.guanyats.filter(n => n < c.num).length, h), tecniquesPropi: tecniquesPropi(c.num, h),
    tecnicaNova: c.tecnica_nova, esperit: !!c.regles.esperit, regles: c.regles,
  };
}

/**
 * Estadístiques d'un rival normalitzades al perfil base de la seva posició: `base = referència − ofset de la referència`
 * (la Llista Grisa és ★★★★) i cada estadística conserva el caràcter del jugador, com a molt ±`marge` respecte a la referència.
 * Les estadístiques a 0 (blocatge i desviació dels jugadors de pista) es queden a 0. Retallat a 1..99.
 */
export function statsRival(rival: Equip, ref: Equip, ofsetRival: number, h: Historia = HISTORIA, marge = 4): Record<string, number>[] {
  const ofsetRef = h.dificultat[String(h.referencia.estrelles)].ofset_stats;
  return rival.players.map((p, i) => {
    const r = ref.players.find((q: any) => q.role === p.role) ?? ref.players[i], out: Record<string, number> = {};
    for (const k of Object.keys(p.stats)) {
      if (!p.stats[k] || !r.stats[k]) { out[k] = p.stats[k]; continue; }
      const base = r.stats[k] - ofsetRef, car = Math.max(-marge, Math.min(marge, p.stats[k] - r.stats[k]));
      out[k] = Math.max(1, Math.min(99, base + car + ofsetRival));
    }
    return out;
  });
}
/** Suma `ofset` a totes les estadístiques no nules (retallat a 1..99). */
export function ambOfset(stats: Record<string, number>, ofset: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const k of Object.keys(stats)) out[k] = stats[k] ? Math.max(1, Math.min(99, stats[k] + ofset)) : stats[k];
  return out;
}
