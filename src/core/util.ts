// Utilitats pures del nucli (matemàtiques, atzar i cua d'esdeveniments). No depenen de cap altre mòdul
// del nucli: així es trenquen els cicles d'importació entre MatchEngine, DuelResolver, TacticsAI i la resta.
import { state, rng } from './rt';

export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);
export const pick = <T>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
/** Posa un esdeveniment a la cua que la capa de dibuix consumeix (so, partícules, narració). */
export function emet(t: string, dades?: any): void { if (state && state.fxq) state.fxq.push({ t, ...(dades || {}) }); }
