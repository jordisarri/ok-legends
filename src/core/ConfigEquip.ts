// Configuració dels dos equips triada pel jugador (noms, equipacions, jugadors) i la seva persistència. Mòdul pur: sense Phaser ni DOM;
// el magatzem (localStorage) s'injecta, de manera que es pot provar amb Vitest. Les escenes d'edició (equips i jugadors) i `nouPartit` el llegeixen.
import { T } from '../i18n/ca';
import { PALETA_EQUIP, PALETA_CABELL, PALETA_GUANTS, COLORS_PER_DEFECTE, COLORS_RIVAL_DEFECTE, KITS } from '../data/equipament';
import { TEAMS } from '../data/equips';
import cares from '../../data/cares.json';

/** Colors d'una equipació: samarreta, pantalons i mitgetes. */
export interface Kit3 { shirt: string; shorts: string; sock: string }
/** Colors d'un equip: la 1a equipació, més el porter i el cabell d'equip. */
export interface ColorsEquip extends Kit3 { keeper: string; hair: string; casc: string; guardes: string; guants: string; guantsJug: string }
/**
 * Canvis d'un jugador sobre les dades base (només es desa el que s'ha tocat): nom, dorsal i aspecte.
 * `cabell`, `barba`, `color` (color de cabell) i `pell` són índexs de data/cares.json (`cabells`, `barbes`, `colors`, `pells`).
 */
export interface JugCfg { nom?: string; dorsal?: number; cabell?: number; barba?: number; color?: number; pell?: number }
/** Configuració d'un equip. L'equip propi (índex 0) i el rival (índex 1) en tenen la mateixa forma. */
export interface EquipCfg { name: string; colors: ColorsEquip; segona: Kit3; jugadors: Record<string, JugCfg> }
/** Configuració completa. `rival.editat` = l'usuari hi ha tocat; si no, el rival tria sol l'equipació que contrasta més. */
export interface Opcions extends EquipCfg { versio: 2; rival: EquipCfg & { editat: boolean } }

/** Límits de validació (data-driven a l'editor; aquí són els valors de la decisió de disseny). */
export const LIMITS = { nomEquip: 16, nomJugador: 12, dorsalMin: 0, dorsalMax: 99 };
/** Clau de localStorage de la configuració (v2) i la de la versió antiga (només es llegeix, per migrar). */
export const CLAU = 'okl_config', CLAU_ANTIGA = 'okl_equip';

const SEGONA_PROPI: Kit3 = { shirt: KITS.away.shirt, shorts: KITS.away.shorts, sock: KITS.away.sock };
const SEGONA_RIVAL: Kit3 = { shirt: '#f4f1ea', shorts: '#15151c', sock: '#f4f1ea' };

/** Equips base: nom per defecte i jugadors de cada plantilla (per ordre d'espai). */
const BASE = [TEAMS.alpicat, TEAMS.olimpic] as const;

/** Configuració per defecte (equipacions de l'HC Alpicat i del rival, sense cap canvi de jugador). */
export function defecte(): Opcions {
  return {
    versio: 2, name: T.nomPerDefecte, colors: { ...COLORS_PER_DEFECTE }, segona: { ...SEGONA_PROPI }, jugadors: {},
    rival: { name: '', colors: { ...COLORS_RIVAL_DEFECTE }, segona: { ...SEGONA_RIVAL }, jugadors: {}, editat: false },
  };
}

/** L'equip `t` (0 = propi, 1 = rival) d'una configuració. */
export function equipDe(o: Opcions, t: number): EquipCfg { return t === 0 ? o : o.rival; }
/** Nom que es mostra d'un equip (el per defecte si és buit). */
export function nomEquip(o: Opcions, t: number): string { const n = equipDe(o, t).name.trim(); return n || (t === 0 ? T.nomPerDefecte : BASE[1].name); }
/** Dorsal efectiu d'un jugador (el triat o el de la plantilla). */
export function dorsalDe(o: Opcions, t: number, slot: number): number { return equipDe(o, t).jugadors[slot]?.dorsal ?? BASE[t].players[slot].number; }
/** Nom efectiu d'un jugador (el triat o el de la plantilla). */
export function nomJugador(o: Opcions, t: number, slot: number): string { return equipDe(o, t).jugadors[slot]?.nom || BASE[t].players[slot].name; }
/** Slot del jugador de l'equip que ja porta aquest dorsal (ignorant `llevat`), o -1. */
export function dorsalRepetit(o: Opcions, t: number, dorsal: number, llevat: number): number {
  return BASE[t].players.findIndex((_p, i) => i !== llevat && dorsalDe(o, t, i) === dorsal);
}

const esColor = (v: unknown, pal: string[]): v is string => typeof v === 'string' && pal.includes(v);
const enter = (v: unknown, a: number, b: number): v is number => Number.isInteger(v) && (v as number) >= a && (v as number) <= b;
function kit3(v: any, per: Kit3): Kit3 { return { shirt: esColor(v?.shirt, PALETA_EQUIP) ? v.shirt : per.shirt, shorts: esColor(v?.shorts, PALETA_EQUIP) ? v.shorts : per.shorts, sock: esColor(v?.sock, PALETA_EQUIP) ? v.sock : per.sock }; }

/** Valida i neteja l'equip `t` d'un blob (qualsevol valor fora de rang o repetit es descarta i queda el per defecte). */
function equipValid(v: any, per: EquipCfg, t: number): EquipCfg {
  const c = { ...kit3(v?.colors, per.colors), casc: esColor(v?.colors?.casc, PALETA_EQUIP) ? v.colors.casc : per.colors.casc, guardes: esColor(v?.colors?.guardes, PALETA_EQUIP) ? v.colors.guardes : per.colors.guardes, guants: esColor(v?.colors?.guants, PALETA_GUANTS) ? v.colors.guants : per.colors.guants, guantsJug: esColor(v?.colors?.guantsJug, PALETA_EQUIP) ? v.colors.guantsJug : per.colors.guantsJug, keeper: esColor(v?.colors?.keeper, PALETA_EQUIP) ? v.colors.keeper : per.colors.keeper, hair: esColor(v?.colors?.hair, PALETA_CABELL) ? v.colors.hair : per.colors.hair };
  const e: EquipCfg = { name: typeof v?.name === 'string' ? v.name.trim().slice(0, LIMITS.nomEquip) : per.name, colors: c, segona: kit3(v?.segona, per.segona), jugadors: {} };
  BASE[t].players.forEach((p, i) => { const j = v?.jugadors?.[i]; if (j && typeof j === 'object') {
    const r: JugCfg = {};
    if (typeof j.nom === 'string' && j.nom.trim()) r.nom = j.nom.trim().slice(0, LIMITS.nomJugador);
    if (enter(j.dorsal, LIMITS.dorsalMin, LIMITS.dorsalMax)) r.dorsal = j.dorsal;
    if (!p.role.startsWith('PORTER')) {
      if (enter(j.cabell, 0, cares.cabells.length - 1)) r.cabell = j.cabell;
      if (enter(j.barba, 0, cares.barbes.length - 1)) r.barba = j.barba;
      if (enter(j.color, 0, cares.colors.length - 1)) r.color = j.color;
      if (enter(j.pell, 0, cares.pells.length - 1)) r.pell = j.pell;
    }
    if (Object.keys(r).length) e.jugadors[i] = r;
  } });
  // dorsals únics dins l'equip: un dorsal triat que xoca amb el d'un altre jugador (triat o de la plantilla) es descarta i el jugador torna al de la plantilla
  const eff = (i: number): number => e.jugadors[i]?.dorsal ?? BASE[t].players[i].number;
  for (let i = 0; i < BASE[t].players.length; i++) {
    const j = e.jugadors[i]; if (j?.dorsal === undefined) continue;
    if (BASE[t].players.some((_p, k) => k !== i && eff(k) === j.dorsal)) { delete j.dorsal; if (!Object.keys(j).length) delete e.jugadors[i]; }
  }
  return e;
}

/**
 * Converteix qualsevol blob (v2, la v1 de `okl_equip` o brossa) en una configuració vàlida. Exemple: `migra(JSON.parse('{"name":"X","colors":{"shirt":"#2d6cdf"}}'))`.
 * La v1 tenia `{ name, colors{shirt,shorts,sock,keeper,hair}, rival{ name, colors, editat } }`; el cabell d'equip es manté, i no hi havia 2a equipació.
 */
export function migra(raw: any): Opcions {
  const d = defecte();
  if (!raw || typeof raw !== 'object') return d;
  const p = equipValid(raw, d, 0), r = equipValid(raw.rival, d.rival, 1);
  return { versio: 2, ...p, rival: { ...r, editat: !!raw.rival?.editat } };
}

/** Magatzem mínim (localStorage o un de fals als tests). */
export interface Magatzem { getItem(k: string): string | null; setItem(k: string, v: string): void }
/** Llegeix la configuració desada (v2, o v1 migrada); sense dades o amb dades corruptes torna la per defecte. Mai llança. */
export function carrega(m: Magatzem | null): Opcions {
  try { const t = m?.getItem(CLAU) ?? m?.getItem(CLAU_ANTIGA); return migra(t ? JSON.parse(t) : null); } catch { return defecte(); }
}
/** Desa la configuració. Torna fals si no s'ha pogut (sense memòria, quota plena): el joc segueix amb els valors en memòria. */
export function desa(m: Magatzem | null, o: Opcions): boolean {
  try { m?.setItem(CLAU, JSON.stringify(o)); return !!m; } catch { return false; }
}
/** Copia `font` dins `dest` (perquè l'objecte `OPCIONS` exportat segueixi sent el mateix). */
export function assigna(dest: Opcions, font: Opcions): void { Object.assign(dest, JSON.parse(JSON.stringify(font))); }
