// Context d'execució del nucli: estat del partit, valors d'ajust i generador d'atzar amb llavor.
// Així el nucli no depèn de globals ni del navegador: tot es llegeix d'aquí.
import config from '../../data/config.json';
/** Llavor de ?seed= a l'adreça (si n'hi ha) o la de reserva; funciona també fora del navegador (proves). */
export const seedFrom = (reserva: number): number => {
  try { return Number(new URLSearchParams((globalThis as any).location?.search || '').get('seed')) || reserva; } catch { return reserva; }
};

/** Valors d'ajust tal com són a data/config.json (valor, min, max, step). */
export const CONFIG: any = config;
/** Lectura viva d'un valor d'ajust: tune.speed_base és CONFIG.speed_base.value. */
export const tune: any = new Proxy({}, { get: (_t, k: string) => CONFIG[k].value });

/** Estat del partit: un objecte pla que no es reassigna mai (es buida i es torna a omplir). */
export const state: any = {};
export function resetState(nou: any): void {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, nou);
}

let llavor = 1;
export const setSeed = (n: number): void => { llavor = n | 0; };
/** mulberry32: tot l'atzar del joc passa per aquí, mai per Math.random. */
export function rng(): number {
  llavor = (llavor + 0x6D2B79F5) | 0;
  let t = Math.imul(llavor ^ (llavor >>> 15), llavor | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
