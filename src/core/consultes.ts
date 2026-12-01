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

