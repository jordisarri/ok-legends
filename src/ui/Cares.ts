// Aspecte (cabells, barba i color) de cada jugador per al constructor de cares (ui/CapsVector.ts). Els jugadors de l'equip de l'usuari
// el porten desat a data/cares.json (l'editor cares.html el modela); la resta (i qui no hi consti) en rep un d'aleatori però estable:
// surt del nom i de l'equip, no de l'atzar de la partida, perquè el mateix jugador tingui sempre la mateixa cara.
import dades from '../../data/cares.json';
import type { Aspecte } from './CapsVector';

type Tria = { cabell: number; barba: number; color: number };
type Cfg = { cabell?: number; barba?: number; color?: number; pell?: number };
type Qui = { name?: string; nomBase?: string; team?: number; id?: number; look?: Cfg };
const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Tria estable d'un jugador: la desada a cares.json o una derivada del nom de plantilla i de l'equip (no canvia si l'usuari reanomena el jugador). */
export function triaJugador(p: Qui): Tria {
  const nom = p.nomBase ?? p.name ?? '';
  const desada = p.team === 0 ? (dades.jugadors as Record<string, Tria>)[nom] : undefined; if (desada) return desada;
  const h = hash(`${p.team}:${nom || p.id}`);
  return { cabell: h % dades.cabells.length, barba: (h >>> 8) % dades.barbes.length, color: (h >>> 16) % dades.colors.length };
}
/** Aspecte complet d'un jugador (els canvis de l'editor `p.look` manen sobre la tria base) i una clau de memòria cau (canvia si canvia qualsevol camp). */
export function aspecteJugador(p: Qui): { aspecte: Aspecte; clau: string } {
  const b = triaJugador(p), l = p.look ?? {};
  const t = { cabell: l.cabell ?? b.cabell, barba: l.barba ?? b.barba, color: l.color ?? b.color }, pell = l.pell ?? 0;
  return { aspecte: { cabell: dades.cabells[t.cabell], barba: dades.barbes[t.barba], color: dades.colors[t.color], pell: dades.pells[pell] } as Aspecte, clau: `${t.cabell}-${t.barba}-${t.color}-${pell}` };
}

/** Aspecte editable d'un porter: només la pell de la cara i el color dels cabells que surten del casc (els índexs de l'editor; sense triar, queda l'art original). */
export function aspectePorter(p: Qui): { pell?: string; cabell?: string } {
  const l = p.look ?? {};
  return { pell: l.pell !== undefined ? dades.pells[l.pell] : undefined, cabell: l.color !== undefined ? dades.colors[l.color] : undefined };
}
