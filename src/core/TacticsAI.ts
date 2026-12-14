import type { Jugador, Duel } from './types';
import { state, tune, rng } from './rt';
import { defensaPorteriaY, atacPorteriaY } from './types';
import { clamp, lerp, dist, pick } from './util';
import { jugadorsPista, porterDe, teBola, rivalProper, fondariaBola, companyRemat, companyProper, parellaCombo } from './consultes';
import { sacada, velocitat, mouA, iniciaDuel } from './MatchEngine';
import { ACT, COUNTER } from '../data/accions';
import { FORM, ARQUETIPS, ESTILS } from '../data/equips';

// IA tàctica: moviment autònom dels jugadors sense bola (formacions), pressió, i decisions del
// rival (quina jugada fa, com defensa). Dificultat SUAU: el rival creix amb el temps de partit.
// Port: src/core/TacticsAI.ts.

// nivell de pressió del rival: 0 al principi, 1 a plena pressió (i sempre 1 a la 2a part)
/** Nivell de la IA (0..1): puja amb el temps des de `state.iaInici` (mode història, per estrelles; 0 al partit amistós) i a la 2a part és sempre 1. */
export const nivellIA = () => (state.half >= 2 ? 1 : lerp(state.iaInici ?? 0, 1, clamp((state.playT - tune.ai_ramp_start) / tune.ai_ramp_len, 0, 1)));
export const velocitatIA = () => lerp(tune.ai_speed_min, tune.ai_speed_max, nivellIA());
export const forcaAtacIA = () => lerp(tune.ai_atk_min, tune.ai_atk_max, nivellIA());
export const probLecturaIA = () => lerp(tune.ai_read_min, tune.ai_read_max, nivellIA());

/** Multiplicador `clau` (press, passa, xut, paret) de l'estil de joc de l'equip `t` (data/equips.json); 1 si no en té. */
export const estilIA = (t: number, clau: string): number => (ESTILS[state.teams[t]?.estil] || {})[clau] ?? 1;

/** Posició base d'un jugador segons la formació, on és la bola i si el seu equip té possessió. */
export function posicioBase(p: Jugador, sacada?: boolean) {
  const f = (FORM as any)[state.teams[p.team].formation][p.pos ?? (p.slot == null ? 0 : p.slot)];   // `pos`: el lloc de la formació si no és el del seu ordre (Kenneth, darrere)
  let d = f[1] + (fondariaBola(p.team) - 0.5) * 0.5 + (teBola(p.team) ? 0.06 : 0);
  if (sacada) d = 0.1 + f[1] * 0.4;   // a la sacada cadascú és a la seva meitat, amb la forma de la formació comprimida (el rombe es veu rombe)
  d = clamp(d, 0.1, 0.92);
  return { x: 2 + f[0] * 16, y: p.team === 0 ? 37 - d * 34 : 3 + d * 34 };
}
export function colocaEquip(t: number, sacada?: boolean) {
  for (const p of jugadorsPista(t)) {
    const h = posicioBase(p, sacada);
    p.x = h.x; p.y = h.y; p.vx = p.vy = 0; p.hd = t === 0 ? -Math.PI / 2 : Math.PI / 2; p.stun = 0; p.noPick = 0;
  }
  const k = porterDe(t); k.x = 10; k.y = defensaPorteriaY(t) + (t === 0 ? -0.8 : 0.8); k.vx = k.vy = 0; k.hold = 0;
}

/** Mou tots els jugadors que no controla l'usuari (i els porters). */
export function movimentIA(dt: number) {
  if (state.calma > 0) return; // calma després de la sacada: ningú (ni companys ni rivals ni porters) es mou sol
  const b = state.ball;
  for (const t of [0, 1]) {
    const fs = jugadorsPista(t);
    for (const p of fs) {
      if (t === 0 && p === state.ctrl) continue;
      const vel = velocitat(p) * (t === 0 ? tune.vel_usuari_factor : 1);
      if (b.carrier === p) { portadorIA(p, dt); continue; }
      if (b.recv === p) { mouA(p, b.x + b.vx * 0.3, b.y + b.vy * 0.3, dt, vel * 1.05); continue; }
      let objectiu = posicioBase(p);
      if (!b.carrier) { // bola solta: hi va el més proper de cada equip (a l'equip de l'usuari, el company més proper que no controla l'usuari)
        let prop = null, pd = 1e9;
        for (const q of fs) { if (t === 0 && q === state.ctrl) continue; const d = Math.hypot(q.x - b.x, q.y - b.y); if (d < pd) { pd = d; prop = q; } }
        if (prop === p) objectiu = { x: b.x, y: b.y };
      } else if (b.carrier && b.carrier.team !== t) { // el rival té la bola: el més proper pressiona
        const c = b.carrier;
        let prop = null, pd = 1e9;
        for (const q of fs) { if (t === 0 && q === state.ctrl) continue; const d = dist(q, c); if (d < pd) { pd = d; prop = q; } }
        const gracia = t === 1 && (state.gracia || 0) > 0; // temps de gràcia de l'usuari: el rival no el pressiona encara
        if (prop === p && !gracia && (t === 0 || pd < tune.ai_press_radius * estilIA(t, 'press') * (0.6 + 0.4 * nivellIA()))) {
          const gy = defensaPorteriaY(t);
          objectiu = { x: c.x + (10 - c.x) * 0.15, y: c.y + (gy - c.y) * 0.12 };
        }
        else { // cobertura: el jugador més endarrerit (que no pressiona) es posa a la línia de xut, a `cobertura_dist` metres de la seva porteria, per poder tallar-lo
          let cob = null, cd = 1e9; const gy = defensaPorteriaY(t);
          for (const q of fs) { if ((t === 0 && q === state.ctrl) || q === prop) continue; const d = Math.abs(q.y - gy); if (d < cd) { cd = d; cob = q; } }
          const dg = Math.hypot(c.x - 10, c.y - gy);
          if (cob === p && dg > 2.5) { const k = Math.min(0.7, tune.cobertura_dist / dg); objectiu = { x: 10 + (c.x - 10) * k, y: gy + (c.y - gy) * k }; }
        }
      }
      mouA(p, objectiu.x, objectiu.y, dt, vel * 0.9);
    }
    const k = porterDe(t); // el porter segueix la bola pel marge de la porteria
    mouA(k, clamp(b.x, 8.2, 11.8), defensaPorteriaY(t) + (t === 0 ? -0.8 : 0.8), dt, 4.2);
    k.hd = t === 0 ? -Math.PI / 2 : Math.PI / 2;
  }
}

/** El rival amb bola avança cap a la porteria, esquivant el defensa més proper. */
export function portadorIA(c: Jugador, dt: number) {
  const gy = atacPorteriaY(c.team);
  let tx = 10 + Math.sin(state.t * 0.7 + c.id * 1.9) * 3.5, ty = gy + (c.team === 0 ? 6 : -6);   // cada portador fa la seva ziga-zaga
  const o = rivalProper(c), ca = c as any;
  if (o && dist(o, c) < 5) { // finta: tria un costat i el manté una estona (si no, tremola quan està alineat amb el defensa)
    ca.fintaT = (ca.fintaT || 0) - dt; if (ca.fintaT <= 0) { ca.fintaDir = c.x >= o.x ? 1 : -1; ca.fintaT = 0.8; }
    tx = c.x + ca.fintaDir * 4;
  }
  mouA(c, clamp(tx, 2, 18), ty, dt, velocitat(c));
  c.act += dt;
  const interval = Math.abs(c.y - gy) < 9 ? Math.min(1.8, tune.ai_act_interval) : tune.ai_act_interval;   // a prop de la porteria decideix abans (no es queda plantat)
  if (c.act > interval && state.mode === 'PATINATGE' && state.duelCool <= 0 && !((state.graciaRival || 0) > 0)) { // en la seva gràcia (més curta) el rival no xuta ni passa
    c.act = 0;
    if (!o || dist(o, c) > tune.duel_radius + 0.2) jugadaLliureIA(c);
  }
}
/** Jugada del rival sense defensor a prop: xuta si és a distància, o passa. Si no, no fa res. */
export function jugadaLliureIA(c: Jugador) {
  const dg = Math.abs(c.y - atacPorteriaY(c.team));
  if (dg <= tune.ai_shot_dist * estilIA(c.team, 'xut') && state.playT > tune.ai_ramp_start * 0.5) iniciaDuel(c, null, false, 'shot');
  else if (rng() < tune.ai_prob_passada && objectiuPassada(c)) iniciaDuel(c, null, false, 'pass');
}

/** Tria la jugada d'atac del rival: xut a prop de la porteria, a vegades passada, sinó regat. */
export function planificaAtacIA(d: Duel) {
  const c = d.att, dg = Math.abs(c.y - atacPorteriaY(c.team)), marcat = !!d.def;
  const potPagar = (a: string) => !ACT[a].sig || c.stamina >= ACT[a].cost;
  const signatura = (cat: string) => c.sig.find((s: string) => ACT[s].cat === cat && potPagar(s));
  let act = null;
  if (d.forcat === 'pass') { d.target = objectiuPassada(c); act = d.target ? triaPassadaIA() : null; }
  if (!act && (d.forcat === 'shot' || d.special)) {
    act = d.special ? (dg < 6.5 ? 'x_ras' : pick(['x_cullera', 'x_slap'])) : (dg < 7 ? 'x_ras' : dg < tune.xut_lluny_dist ? pick(['x_cullera', 'x_ras']) : 'x_slap');   // de lluny, només potent (com l'usuari)
    const sg = signatura('SHOOT'); if (sg && rng() < tune.ai_prob_signatura) act = sg;
  }
  if (!act && !d.forcat && !marcat && dg <= tune.ai_shot_dist + 2 && state.playT > tune.ai_ramp_start * 0.5) {
    act = dg >= tune.xut_lluny_dist ? 'x_slap' : marcat ? 'xut_forcat' : (dg < 7 ? 'x_ras' : pick(['x_cullera', 'x_ras']));   // de lluny, només potent (com l'usuari)
    const sg = signatura('SHOOT'); if (sg && rng() < tune.ai_prob_signatura) act = sg;
  }
  if (!act && !d.forcat && rng() < tune.ai_prob_xut_lluny * estilIA(c.team, 'passa')) {
    const tg = objectiuPassada(c);
    if (tg) { act = marcat ? 'passada_forcada' : triaPassadaIA(); d.target = tg; }
  }
  if (!act && !d.forcat && !d.special) { // joc d'equip de la IA: passa i remata (o la seva combinació amb nom) si té un company davant de la porteria; paret si el marquen
    const rem = companyRemat(c, tune.remat_dist), mate = companyProper(c);
    if (rem && rng() < tune.ai_prob_remat) {
      const combo = Object.keys(ACT).find(id => ACT[id].combo && ACT[id].combo[0] === c.nomBase && parellaCombo(c, ACT[id].combo) && potPagar(id));
      if (combo && rng() < tune.ai_prob_signatura) { act = combo; d.target = parellaCombo(c, ACT[combo].combo); } else { act = 'p_remat'; d.target = rem; }
    } else if (marcat && mate && dist(mate, c) < tune.paret_dist && rng() < tune.ai_prob_paret * estilIA(c.team, 'paret')) { act = 'paret'; d.target = mate; }
  }
  if (!act) { act = pick(['regat', 'ganxo', 'regat']); const sg = signatura('DRIBBLE'); if (sg && rng() < tune.ai_prob_signatura) act = sg; }
  if (!potPagar(act)) act = 'conduir'; // sense energia: protegeix la bola (no costa FRZ)
  d.atkAct = act; d.kind = ACT[act].kind;
}
/** Company desmarcat (cap rival a menys de 3 m) més avançat. */
export function objectiuPassada(c: Jugador) {
  let millor = null, ms = -1e9;
  for (const p of jugadorsPista(c.team)) {
    if (p === c) continue;
    const o = rivalProper(p);
    if (o && dist(o, p) < 3) continue;
    const sc = (c.team === 0 ? c.y - p.y : p.y - c.y);
    if (sc > ms) { ms = sc; millor = p; }
  }
  return ms > 0 ? millor : null;
}

/**
 * Resposta que un jugador de la IA té pensada ABANS de saber què farà l'atacant, segons el seu arquetip (data/equips.json: agressiu entra,
 * mur bloqueja, ombra aguanta; porter: mur rebutja, gat desvia, sortidor es fa gran). De tant en tant hi posa la seva tècnica amb nom si la pot pagar.
 * Ex.: `preveuDefensaIA(ragnar, POOL_DEF)` → 'd_entrada' el 60 % de les vegades.
 */
export function preveuDefensaIA(def: Jugador, pool: string[]): string {
  const ll = respostaLlegida(def, pool); if (ll) return ll;   // l'usuari repeteix jugada: el rival l'ha llegida
  const sg = def.sig.find((s: string) => ACT[s].kind === ACT[pool[0]].kind && def.stamina >= ACT[s].cost);
  if (sg && rng() < tune.ai_prob_signatura) return sg;
  const pesos = ARQUETIPS[def.arq] || {}, w = pool.map(a => pesos[a] ?? 1 / pool.length), tot = w.reduce((x, y) => x + y, 0);
  let r = rng() * tot;
  for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
  return pool[pool.length - 1];
}
/**
 * Jugada base que l'usuari repeteix: la que surt almenys `ai_adapta_rep` cops entre les darreres `ai_adapta_finestra` (només del mateix tipus:
 * regats/passades contra defensors, xuts contra porters), o null. Ex.: regat, regat, regat, paret → 'regat'.
 */
export function jugadaRepetida(kind: 'camp' | 'porter'): string | null {
  const h = (state.histAtac || []).filter((a: string) => (ACT[a].kind === 'shot') === (kind === 'porter')).slice(-tune.ai_adapta_finestra), n: Record<string, number> = {};
  for (const a of h) n[a] = (n[a] || 0) + 1;
  let m: string | null = null; for (const a in n) if (n[a] >= tune.ai_adapta_rep && (!m || n[a] > n[m])) m = a;
  return m;
}
/** Si l'usuari repeteix jugada, el defensor rival (equip 1) es prepara la contra amb probabilitat `ai_adapta_prob`. Torna la resposta o null. */
function respostaLlegida(def: Jugador, pool: string[]): string | null {
  if (def.team !== 1) return null;
  const rep = jugadaRepetida(def.keeper ? 'porter' : 'camp'); if (!rep || rng() >= tune.ai_adapta_prob) return null;
  let millor = pool[0], bv = 1e9;
  for (const a of pool) { const v = (COUNTER[rep] || {})[a] || 0; if (v < bv) { bv = v; millor = a; } }
  return millor;
}
/** El rival tria com defensa: amb una probabilitat creixent encerta la contra, si no, a l'atzar. */
export function triaDefensaIA(def: Jugador | null, atkId: string, pool: string[]) {
  const base = ACT[atkId].base || atkId;
  const ok = pool.filter((a: string) => !ACT[a].sig || def.stamina >= ACT[a].cost);
  const cand = ok.length ? ok : [pool[0]];
  if (rng() < probLecturaIA()) {
    let millor = cand[0], bv = 1e9;
    for (const a of cand) { const v = (COUNTER[base] || {})[a] || 0; if (v < bv) { bv = v; millor = a; } }
    return millor;
  }
  let a = pick(cand);
  if (a === 'd_entrada' && rng() < tune.ai_prob_entrada_suau) a = 'd_marcatge'; // l'entrada agressiva és rara: dificultat suau
  return a;
}

/** Passada de la IA: gairebé sempre arran de terra (rasa o a la tanca); l'aixecada per centrar és poc habitual. */
function triaPassadaIA(): string {
  if (rng() < tune.ai_prob_aixecada) return 'p_aixecada';
  return rng() < 0.75 ? 'p_rasa' : 'p_tanca';
}
