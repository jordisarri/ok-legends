// Comentarista del partit: tria la frase d'una situació (T.comentari, src/i18n/ca.ts) entre moltes variants.
//  · mai repeteix la darrera frase d'aquella situació (si n'hi ha d'altres per triar),
//  · les variants amb condicions (marcador, últims minuts, energia, esperit, ratxa, tècnica, equip...) només
//    surten si es compleixen, i pesen més que les genèriques,
//  · cada frase duu l'expressió del locutor (neutre, sorprès, tens, eufòric).
// És extensible: `registraFrases(clau, variants)` afegeix variants (o una situació nova) sense tocar el catàleg.
// L'atzar és propi (mulberry32) i es pot injectar: no toca l'atzar del nucli, així el partit no canvia.
import { T } from '../i18n/ca';
import { state } from '../core/rt';
import { ACT } from '../data/accions';
import type { Emocio } from './VectorArt';

/** Condicions d'una variant; totes les que hi siguin s'han de complir. */
export interface Cond {
  marcador?: 'guanya' | 'perd' | 'empat'; ultims?: boolean; energia?: 'baixa'; esperit?: boolean; ratxa?: number; tecnica?: boolean; fort?: boolean;
  equip?: string; rival?: string; part?: number; dif?: number; difMin?: number;
}
export type Variant = string | { t: string; si?: Cond; emo?: Emocio };
/** Context d'una frase: noms, acció i estat del partit des del punt de vista de l'equip protagonista. */
export interface Ctx {
  a?: string; d?: string; t?: string; p?: string; b?: string; w?: string; n?: string; acc?: string; tec?: string;
  eqn?: string; rvn?: string; res?: string;
  marcador?: 'guanya' | 'perd' | 'empat'; dif?: number; ultims?: boolean; energia?: 'baixa' | 'normal'; esperit?: boolean; ratxa?: number; fort?: boolean; part?: number;
}
export interface Triada { text: string; emo: Emocio | undefined }

/** Quan queden aquests segons de la 2a part (o hi ha gol d'or), són «els últims minuts». */
export const ULTIMS_S = 180;
const ENERGIA_BAIXA = 0.25;

let atzar: () => number = mulberry(20240611);
function mulberry(seed: number): () => number {
  let s = seed | 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Injecta el generador d'atzar (proves deterministes) o el torna al propi si no es passa res. */
export function setRngFrases(f?: () => number): void { atzar = f || mulberry(20240611); }

const extra = new Map<string, Variant[]>();
const darrera = new Map<string, string>();
const ratxes = [0, 0];
const emoDe = new Map<string, Emocio>();

/** Afegeix variants a una situació (existent o nova): així altres guions hi posen les seves frases sense tocar aquest fitxer. */
export function registraFrases(clau: string, variants: Variant[]): void { extra.set(clau, [...(extra.get(clau) || []), ...variants]); }
/** Esborra la memòria del comentarista (darrera frase, ratxes) i les variants registrades; per a proves i inici de partit. */
export function resetFrases(): void { darrera.clear(); extra.clear(); ratxes[0] = ratxes[1] = 0; }
/** Anota el resultat d'una jugada d'un equip: alimenta la ratxa (jugades guanyades seguides). */
export function comptaJugada(equip: number, guanyada: boolean): void { ratxes[equip] = guanyada ? ratxes[equip] + 1 : 0; ratxes[1 - equip] = 0; }
export const ratxaDe = (equip: number): number => ratxes[equip] || 0;

const mai = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const art = (n: string): string => (T.articles as Record<string, string>)[n] || n;

function compleix(si: Cond | undefined, c: Ctx): boolean {
  if (!si) return true;
  if (si.marcador !== undefined && c.marcador !== si.marcador) return false;
  if (si.ultims !== undefined && !!c.ultims !== si.ultims) return false;
  if (si.energia !== undefined && c.energia !== si.energia) return false;
  if (si.esperit !== undefined && !!c.esperit !== si.esperit) return false;
  if (si.ratxa !== undefined && (c.ratxa || 0) < si.ratxa) return false;
  if (si.tecnica !== undefined && !!c.tec !== si.tecnica) return false;
  if (si.fort !== undefined && !!c.fort !== si.fort) return false;
  if (si.equip !== undefined && c.eqn !== si.equip) return false;
  if (si.rival !== undefined && c.rvn !== si.rival) return false;
  if (si.part !== undefined && c.part !== si.part) return false;
  if (si.dif !== undefined && Math.abs(c.dif ?? 0) !== si.dif) return false;
  if (si.difMin !== undefined && Math.abs(c.dif ?? 0) < si.difMin) return false;
  return true;
}

function omple(t: string, c: Ctx): string {
  const eq = c.eqn ? art(c.eqn) : '', rv = c.rvn ? art(c.rvn) : '';
  const v: Record<string, string | undefined> = { ...(c as Record<string, string | undefined>), eq, Eq: mai(eq), rv, Rv: mai(rv), eqn: c.eqn, rvn: c.rvn };
  return t.replace(/\{(\w+)\}/g, (_m, k: string) => v[k] ?? '').replace(/ {2,}/g, ' ').replace(/ ([.,:])/g, '$1').replace(/^[.,:]\s*/, '').replace(/^./, m => m.toUpperCase());
}

/** Frase de la situació `clau` amb la seva expressió: variant condicionada que es compleix (pes 1 + 2 per condició), sense repetir la darrera. */
export function fraseEmo(clau: string, c: Ctx = {}): Triada {
  const totes: Variant[] = [...((T.comentari[clau] as Variant[]) || []), ...(extra.get(clau) || [])];
  let pool = totes.map(v => typeof v === 'string' ? { t: v, si: undefined as Cond | undefined, emo: undefined as Emocio | undefined } : v)
    .filter(v => compleix(v.si, c)).map(v => ({ ...v, text: omple(v.t, c), pes: 1 + 2 * Object.keys(v.si || {}).length }));
  if (!pool.length) return { text: '', emo: undefined };
  const ult = darrera.get(clau), sense = pool.filter(v => v.text !== ult);
  if (sense.length) pool = sense;
  const total = pool.reduce((s, v) => s + v.pes, 0);
  let x = atzar() * total, triat = pool[pool.length - 1];
  for (const v of pool) { x -= v.pes; if (x < 0) { triat = v; break; } }
  darrera.set(clau, triat.text);
  const emo = triat.emo || emoDe.get(clau);
  return { text: triat.text, emo };
}
/** Frase de la situació `clau` (veure fraseEmo). Buida si la situació no existeix o cap variant compleix les condicions. */
export function frase(clau: string, c: Ctx = {}): string { return fraseEmo(clau, c).text; }
/** Expressió per defecte d'una situació quan la variant no en porta (p. ex. 'sorpres' per a un rebot). */
export function emocioPerDefecte(clau: string, emo: Emocio): void { emoDe.set(clau, emo); }

/** Estat del partit des del punt de vista de l'equip `equip` (0 o 1): marcador, últims minuts, energia, esperit i ratxa. */
export function contextEquip(equip: number, jug?: { stamina?: number; maxStamina?: number; name?: string } | null): Ctx {
  const eqs = state.teams || [], sc: number[] = state.score || [0, 0];
  const e = eqs[equip], r = eqs[1 - equip];
  const dif = (sc[equip] || 0) - (sc[1 - equip] || 0);
  const ultims = !!state.golden || ((state.half || 1) >= 2 && typeof state.clock === 'number' && state.mode !== 'PATINATGE' && state.clock <= ULTIMS_S) || ((state.half || 1) >= 2 && state.mode === 'PATINATGE' && typeof state.clock === 'number' && state.clock <= ULTIMS_S);
  const baixa = !!jug && !!jug.maxStamina && (jug.stamina ?? jug.maxStamina) / jug.maxStamina < ENERGIA_BAIXA;
  return {
    eqn: e ? e.name : '', rvn: r ? r.name : '', dif, marcador: dif > 0 ? 'guanya' : dif < 0 ? 'perd' : 'empat', ultims, part: state.half || 1,
    energia: baixa ? 'baixa' : 'normal', esperit: !!e && (e.esperitJugades || 0) > 0, ratxa: ratxes[equip] || 0,
    res: eqs.length ? `${eqs[0].name} ${sc[0] || 0}, ${eqs[1].name} ${sc[1] || 0}` : '',
  };
}

/** Context d'una jugada `d` des de l'equip `equip`: afegeix els noms, l'acció, la tècnica especial (amb nom) i si el xut és potent. */
export function contextJugada(d: any, equip: number): Ctx {
  const c = contextEquip(equip, equip === d.att?.team ? d.att : d.def), A = d.atkAct ? ACT[d.atkAct] : null, D = d.defAct ? ACT[d.defAct] : null;
  const ev = equip === d.att?.team ? A : D;
  c.a = d.att?.name; c.d = d.def?.name; c.t = d.target?.name; c.p = d.def?.name; c.b = d.blocador?.name;
  if (ev && ev.sig) { c.tec = ev.name; }
  if (A && (A.sig && A.kind === 'shot' || d.atkAct === 'x_slap' || d.atkAct === 'x_cullera')) c.fort = true;
  if (d.esperitAtt && equip === d.att?.team) c.esperit = true;
  return c;
}
