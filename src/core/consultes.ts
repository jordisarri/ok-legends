// Consultes pures sobre l'estat del partit (qui juga, qui té la bola, quin rival és a prop...).
// No modifiquen res ni depenen de MatchEngine: així DuelResolver, TacticsAI i MenuModels no el necessiten.
import { state } from './rt';
import { clamp, dist } from './util';
import type { Jugador } from './types';

export const jugadorsPista = (t: number) => state.teams[t].players.filter((p: Jugador) => !p.keeper && !p.out && !p.bench);
export const porterDe = (t: number) => state.teams[t].players[0];
/** Estadística efectiva = base + modificadors de l'estic i dels patins. */
export const efectiva = (p: Jugador, k: string) => (p.stats[k] || 0) + (p.stick.statModifiers[k] || 0) + (p.skates.statModifiers[k] || 0);
export const factorEnergia = (p: Jugador) => 0.6 + 0.4 * (p.stamina / p.maxStamina);
export const teBola = (t: number) => !!(state.ball.carrier && state.ball.carrier.team === t);
export const rivalProper = (p: Jugador) => { let o = null, od = 1e9; for (const q of jugadorsPista(1 - p.team)) { const d = dist(p, q); if (d < od) { od = d; o = q; } } return o; };
export const fondariaBola = (t: number) => clamp(t === 0 ? (37 - state.ball.y) / 34 : (state.ball.y - 3) / 34, 0, 1);


/** Distància d'un punt a un segment, i on cau la projecció (0 = inici, 1 = final). */
export function distSegment(p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): { d: number; t: number } {
  const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1;
  const t = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / l2, 0, 1);
  return { d: Math.hypot(p.x - (a.x + vx * t), p.y - (a.y + vy * t)), t };
}
/** Rival que pot tallar una passada mentre viatja: el més proper a la trajectòria (no pas a qui passa), si és prou a prop. */
export function rivalTallaPassada(att: Jugador, target: Jugador, radi: number): Jugador | null {
  let millor: Jugador | null = null, md = radi;
  for (const q of jugadorsPista(1 - att.team)) {
    const s = distSegment(q, att, target);
    if (s.t > 0.1 && s.t < 0.95 && s.d < md) { md = s.d; millor = q; }
  }
  return millor;
}

/**
 * Rival de camp (no el porter) que és a la línia de xut entre `att` i la porteria que ataca: el més proper a la trajectòria,
 * a menys de `radi` metres i ni enganxat al xutador ni dins la porteria. `null` si el xut té el camí net.
 * Ex.: xutador a (10, 14), rival a (10.4, 9) i radi 1.3 → aquest rival.
 */
export function rivalALiniaDeXut(att: Jugador, radi: number): Jugador | null {
  const gol = { x: 10, y: att.team === 0 ? 3 : 37 };
  let millor: Jugador | null = null, md = radi;
  for (const q of jugadorsPista(1 - att.team)) {
    if (q.stun > 0) continue;
    const s = distSegment(q, att, gol);
    if (s.t > 0.08 && s.t < 0.92 && s.d < md) { md = s.d; millor = q; }
  }
  return millor;
}
