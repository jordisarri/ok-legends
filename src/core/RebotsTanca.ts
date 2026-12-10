import type { Jugador, Duel } from './types';
import { state, tune, rng } from './rt';
import { atacPorteriaY, avant } from './types';
import { emet } from './util';
import { ACT } from '../data/accions';
import { efectiva, factorEnergia, jugadorsPista } from './consultes';
import { objectiuPassada } from './TacticsAI';
import { donaBola, donaGracia, llancaPassada, rematadaDePrimera } from './MatchEngine';
import { empenyMenu, menuRebotTanca } from './MenuModels';

// Rebots a la tanca com a segona decisió (estil Captain Tsubasa 3): quan la pilota lliure toca la tanca (una passada o un xut que falla, es desvia
// o es rebutja) i algú l'arriba a tocar amb un rival a prop, el joc s'atura i qui hi arriba primer tria: control i sortir regatejant, passada de
// primeres o xut de rebot. La resolució fa servir les estadístiques de sempre (variància i energia com al duel per la pilota) i la IA hi juga igual.
// Tot és opcional: amb `rebots_tanca` a 0 (config.json) aquest mòdul no fa res.

/** Opcions de la mini-decisió. */
export type OpcioRebot = 'controla' | 'primera' | 'xut';
/** Ordre de les opcions al menú. */
export const OPCIONS_REBOT: OpcioRebot[] = ['controla', 'primera', 'xut'];

/** Cert si els rebots a la tanca són activats (`rebots_tanca` > 0 a config.json). */
export const rebotsActius = (): boolean => tune.rebots_tanca > 0;

/** Anota un rebot a la tanca de la pilota lliure a velocitat `v` (m/s), si és prou fort. Cridat des de la física de la pilota. */
export function marcaRebotTanca(v: number): void {
  if (!rebotsActius() || state.ball.carrier || v < tune.rebots_tanca_vmin) return;
  state.rebotTanca = { ttl: tune.rebots_tanca_ttl_s, v };
}
/** Fa passar el temps de la finestra del rebot (la decisió només existeix uns segons després del toc a la tanca). */
export function passaRebotTanca(dt: number): void {
  const r = state.rebotTanca; if (!r) return;
  r.ttl -= dt; if (r.ttl <= 0) state.rebotTanca = null;
}
/** El rival de camp més proper a la pilota dins de `rebots_tanca_radi`, o `null`. */
export function rivalDeRebot(p: Jugador): Jugador | null {
  const b = state.ball; let m: Jugador | null = null, md = tune.rebots_tanca_radi;
  for (const q of jugadorsPista(1 - p.team)) { if (q.stun > 0) continue; const d = Math.hypot(q.x - b.x, q.y - b.y); if (d <= md) { md = d; m = q; } }
  return m;
}
/** Company a qui `p` pot passar de primeres (el més avançat i desmarcat; si no n'hi ha, el més proper), o `null`. */
export function companyDePrimera(p: Jugador): Jugador | null {
  const t = objectiuPassada(p); if (t) return t;
  let m: Jugador | null = null, md = 1e9;
  for (const q of jugadorsPista(p.team)) { if (q === p) continue; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < md) { md = d; m = q; } }
  return m;
}
/** Opcions que `p` pot triar ara: el xut només dins `rebots_tanca_xut_dist` metres de la porteria rival; la passada, només si té algun company. */
export function opcionsRebot(p: Jugador): OpcioRebot[] {
  const dg = Math.hypot(p.x - 10, p.y - atacPorteriaY(p.team));
  return OPCIONS_REBOT.filter(o => o === 'controla' || (o === 'primera' && !!companyDePrimera(p)) || (o === 'xut' && dg <= tune.rebots_tanca_xut_dist));
}
/** Decisió de la IA: xut si és a prop de la porteria (amb probabilitat), sinó passada de primeres si té company, sinó control. */
export function iaTriaRebot(p: Jugador): OpcioRebot {
  const o = opcionsRebot(p);
  if (o.includes('xut') && rng() < tune.rebots_tanca_ia_xut) return 'xut';
  if (o.includes('primera') && rng() < tune.rebots_tanca_ia_primera) return 'primera';
  return 'controla';
}

/**
 * Si la finestra del rebot és oberta i `p` és el primer a tocar la pilota amb un rival a prop, obre la decisió i torna `true` (la recollida normal no
 * s'ha de fer). L'usuari veu el menú; la IA tria i resol a l'instant. Torna `false` si no hi ha decisió (rebots apagats, receptor d'una passada,
 * porter, cap rival a prop).
 */
export function interceptaRecollida(p: Jugador): boolean {
  const b = state.ball;
  if (!rebotsActius() || !state.rebotTanca || state.mode !== 'PATINATGE' || p.keeper || b.recv === p) return false;
  const r = rivalDeRebot(p); if (!r) return false;
  state.rebotTanca = null;
  const d: Duel = { kind: 'rebot', att: p, def: r, manual: p.team === 0 };
  if (p.team === 1) { resolRebot(d, iaTriaRebot(p)); return true; }
  state.duel = d; state.mode = 'DUEL'; state.menu = { stack: [] }; state.introT = 0.45; state.ctrl = p; state.target = null;
  for (const q of [p, r]) q.vx = q.vy = 0;
  b.vx = b.vy = 0;
  emet('DUEL', { att: p, def: r, manual: true });
  empenyMenu(menuRebotTanca(d));
  return true;
}

/** Valor d'una estadística amb energia i la mateixa variància que el duel per la pilota. */
const sua = (j: Jugador, k: string): number => efectiva(j, k) * factorEnergia(j) * (1 + (rng() * 2 - 1) * tune.variance);

/**
 * Resol l'opció `id` de la decisió `d` (usuari o IA): control (REG contra l'entrada del rival), passada de primeres (PAS contra el bloqueig) o xut de
 * rebot (rematada de primera, que es resol amb el xut de sempre). Qui arriba primer té `rebots_tanca_marge` punts d'avantatge. Qui perd la disputa
 * queda aturat `rebots_tanca_stun_s` i el rival es queda la pilota.
 */
export function resolRebot(d: Duel, id: OpcioRebot): void {
  const p = d.att, r = d.def as Jugador, b = state.ball;
  state.duel = null; state.menu = null; state.mode = 'PATINATGE'; state.rebotTanca = null; state.duelCool = tune.duel_cooldown;
  let opcio: OpcioRebot = opcionsRebot(p).includes(id) ? id : 'controla';
  const mate = opcio === 'primera' ? companyDePrimera(p) : null;
  if (opcio === 'xut') {
    donaBola(p); emet('REBOT_TANCA_DECISIO', { p, id: opcio, ok: true });
    rematadaDePrimera(p, 'x_primera', p); return;
  }
  if (opcio === 'primera' && !mate) opcio = 'controla';
  const ok = opcio === 'primera' ? sua(p, 'PAS') + tune.rebots_tanca_marge >= sua(r, 'BLQ') : sua(p, 'REG') + tune.rebots_tanca_marge >= sua(r, 'ENT');
  emet('REBOT_TANCA_DECISIO', { p, id: opcio, ok });
  if (!ok) { // el rival li pren la pilota
    p.stun = tune.rebots_tanca_stun_s; p.noPick = tune.rebots_tanca_stun_s; donaBola(r); state.stats.robades[r.team]++; donaGracia(tune.gracia_jugada_s);
    emet('ROBADA', { p: r }); return;
  }
  r.stun = tune.rebots_tanca_stun_s; r.noPick = tune.rebots_tanca_stun_s;
  if (opcio === 'primera' && mate) { // passada de primeres: la pilota surt cap al company sense parar-la
    b.carrier = null; llancaPassada(p, mate, ACT.p_rasa); donaGracia(tune.gracia_jugada_s); return;
  }
  donaBola(p); donaGracia(tune.gracia_jugada_s);   // control: surt regatejant cap a la porteria rival
  p.vx = 0; p.vy = avant(p.team) * 3; if (p === state.ctrl) state.target = null;
}
