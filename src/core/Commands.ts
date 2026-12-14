// Capa de comandes: tot el que un jugador (usuari, IA o, en el futur, un rival en línia) pot decidir en un duel es descriu amb una comanda
// serialitzable `{ tipus, jugador, accio, objectiu }`, sense closures ni menús. La UI i la IA continuen usant els menús; un mode PvP només
// haurà d'enviar aquestes comandes per la xarxa i cridar `executa` a les dues bandes (amb la mateixa llavor, el resultat és idèntic).
import { state, tune } from './rt';
import { ACT } from '../data/accions';
import { jugadorsPista, companysEleccio } from './consultes';
import { triaAtac, potUsar, jugadesDe, XUTS } from './MenuModels';
import { atacantDecideix, defensorDecideix, blocadorDecideix } from './MatchEngine';
import { POOL_DEF, POOL_PORTER } from './DuelResolver';
import type { Jugador } from './types';

/**
 * Comanda d'un jugador. `tipus`: 'atac' (acció d'atac; `objectiu` = id del company si és una passada), 'defensa' (resposta del defensor o del
 * porter), 'bloqueig' (`accio`: 'desvia' | 'queda' | 'deixa') o 'plantejament' (`accio`: id de data/plantejaments.json, quan el menú
 * de plantejament és obert; `jugador` no compta). `jugador` és l'id del jugador que actua.
 */
export interface Comanda { tipus: 'atac' | 'defensa' | 'bloqueig' | 'plantejament'; jugador: number; accio: string; objectiu?: number }
export interface ResultatComanda { ok: boolean; motiu?: string }
const no = (motiu: string): ResultatComanda => ({ ok: false, motiu });
const jug = (id: number): Jugador | undefined => state.players.find((p: Jugador) => p.id === id);

/** Accions d'atac que `d.att` pot demanar ara: el catàleg bàsic, les seves jugades amb nom i, amb marcatge, els regats i la passada forçada. */
export function accionsAtac(d: any): string[] {
  const a = d.att, marcat = !!d.def && !d.def.keeper && !d.special;
  const base = marcat ? ['regat', 'ganxo', 'paret', 'passada_forcada', 'xut_forcat'] : ['p_rasa', 'p_aixecada', 'p_tanca', ...XUTS, 'x_aixeca'];
  return [...base, ...jugadesDe(d), ...(d.special === 'cara' ? ['regat'] : [])].filter((id, i, v) => ACT[id] && v.indexOf(id) === i);
}
/** Respostes que el defensor (o porter) de `d` pot donar: el seu grup de respostes bàsiques més les tècniques amb nom de la categoria. */
export function accionsDefensa(d: any): string[] {
  const p = d.def, pool = p.keeper ? POOL_PORTER : POOL_DEF, cat = p.keeper ? 'GOALKEEPER' : 'DEFENSE';
  return pool.concat(p.sig.filter((s: string) => ACT[s].cat === cat)).filter((id: string) => !(d.intercepta && (ACT[id].base || id) === 'd_entrada'));
}

/**
 * Valida i aplica una comanda; torna `{ ok: false, motiu }` (sense tocar l'estat) si no toca, és il·legal o l'energia no arriba.
 * Ex.: `executa({ tipus: 'atac', jugador: 12, accio: 'p_rasa', objectiu: 13 })` fa que el jugador 12 passi al 13.
 */
export function executa(c: Comanda): ResultatComanda {
  const d = state.duel;
  if (c.tipus === 'plantejament') {
    const it = state.mode === 'DUEL' && !d && state.menu?.stack?.[0]?.plantejament ? state.menu.stack[0].items.find((i: any) => i.id === c.accio) : null;
    if (!it) return no('no hi ha cap plantejament per triar, o aquest no existeix');
    it.on(); return { ok: true };
  }
  if (state.mode !== 'DUEL' || !d) return no('no hi ha cap duel obert');
  const p = jug(c.jugador); if (!p) return no('jugador desconegut');
  if (c.tipus === 'bloqueig') {
    if (d.esperant !== 'bloqueig' || d.blocador !== p) return no('aquest jugador no ha de decidir si talla el xut');
    if (!['desvia', 'queda', 'deixa'].includes(c.accio)) return no('acció de bloqueig desconeguda');
    blocadorDecideix(d, c.accio as 'desvia' | 'queda' | 'deixa'); return { ok: true };
  }
  if (c.tipus === 'atac') {
    if (d.atkAct || d.att !== p) return no('no toca decidir a aquest jugador');
    if (!accionsAtac(d).includes(c.accio)) return no('acció il·legal ara mateix');
    if (!potUsar(p, c.accio)) return no('no hi ha prou energia');
    const A = ACT[c.accio];
    if (A.kind === 'pass') {
      const t = c.objectiu != null ? jug(c.objectiu) : undefined;
      if (!A.combo && !A.wall && !A.remat) { if (!t || t === p || t.team !== p.team || !jugadorsPista(p.team).includes(t)) return no('company invàlid'); d.target = t; }
      else { // paret, passa i remata i combinacions: el company el fixa el joc (es pot suggerir, però ha de ser un company de pista)
        if (A.wall) { // paret: el company triat ha de ser un company de pista disponible; sense `objectiu` es juga amb el més proper
          const cands = companysEleccio(p, true);
          if (c.objectiu != null && !(t && cands.includes(t))) return no('company invàlid');
          if (!cands.length) return no('cap company disponible per a la paret');
          d.target = t || cands.slice().sort((x: Jugador, y: Jugador) => Math.hypot(x.x - p.x, x.y - p.y) - Math.hypot(y.x - p.x, y.y - p.y))[0];
        } else {
          const t2 = t && jugadorsPista(p.team).includes(t) && t !== p ? t : null;
          d.target = A.combo ? null : (t2 || jugadorsPista(p.team).find((q: Jugador) => q !== p) || null);
        }
      }
      if (A.combo) { const f = jugadorsPista(p.team).find((q: Jugador) => q !== p && A.combo.includes(q.nomBase)); if (!f) return no('falta la parella de la combinació'); d.target = f; }
    }
    if (d.special && A.kind === 'pass') d.special = null;
    d.esperant = null; triaAtac(d, c.accio); return { ok: true };
  }
  if (!d.atkAct || !d.def || d.def !== p || d.defAct) return no('no toca respondre a aquest jugador');
  if (!accionsDefensa(d).includes(c.accio)) return no('resposta il·legal');
  if (!potUsar(p, c.accio)) return no('no hi ha prou energia');
  state.menu.stack = []; defensorDecideix(d, c.accio); return { ok: true };
}
/** Registre de comandes executades (per repetir un partit: mateixa llavor + mateixes comandes = mateix resultat). */
export const registre: Comanda[] = [];
export function executaIRegistra(c: Comanda): ResultatComanda { const r = executa(c); if (r.ok) registre.push({ ...c }); return r; }
void tune;
