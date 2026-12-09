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

/**
 * Company de camp de `att` ben col·locat per rematar de primera: el més proper a la porteria rival, a menys de `dMax` metres d'ella
 * (i que no sigui el mateix `att`). `null` si no n'hi ha cap. Ex.: Pol a 6 m de la porteria i `dMax` 10 → Pol.
 */
export function companyRemat(att: Jugador, dMax: number): Jugador | null {
  const gy = att.team === 0 ? 3 : 37; let m: Jugador | null = null, md = dMax;
  for (const q of jugadorsPista(att.team)) { if (q === att || q.stun > 0) continue; const d = Math.hypot(q.x - 10, q.y - gy); if (d < md) { md = d; m = q; } }
  return m;
}
/**
 * Companys que l'usuari pot triar com a receptor de la jugada de `att`: companys de pista que no són el portador i, a la paret (`wall`),
 * que no estan atordits (han de poder tornar la pilota). Ex.: amb Pol amb la bola i Arnau atordit, la paret només ofereix els altres companys.
 */
export function companysEleccio(att: Jugador, wall = false): Jugador[] {
  return jugadorsPista(att.team).filter((q: Jugador) => q !== att && !(wall && q.stun > 0));
}
/** Company de camp més proper a `att` (per a la paret), o `null`. */
export function companyProper(att: Jugador): Jugador | null {
  let m: Jugador | null = null, md = 1e9;
  for (const q of jugadorsPista(att.team)) { if (q === att) continue; const d = Math.hypot(q.x - att.x, q.y - att.y); if (d < md) { md = d; m = q; } }
  return m;
}
/** Parella de la combinació `combo` ([qui passa, qui remata], noms base) per a `att`: l'altre jugador si és a la pista i `att` n'és un; si no, `null`. */
export function parellaCombo(att: Jugador, combo: string[]): Jugador | null {
  if (!combo.includes(att.nomBase)) return null;
  const altre = combo.find(n => n !== att.nomBase);
  return jugadorsPista(att.team).find((q: Jugador) => q.nomBase === altre && q.stun <= 0) || null;
}
