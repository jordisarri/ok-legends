// Partida del mode història en curs: el progrés viu aquí mentre es juga i es desa al magatzem després de cada canvi.
// Les escenes (títol, mapa, escenes, partit) el comparteixen; la lògica pura és a Historia.ts.
import { carrega, desa, esborra, nouProgres, seguent, type Progres, type Magatzem } from './Historia';

export const sessio: { progres: Progres | null } = { progres: null };
const magatzem = (): Magatzem | null => (typeof localStorage === 'undefined' ? null : localStorage);

/** Hi ha una partida desada que es pot continuar. */
export const hiHaDesat = (): boolean => carrega(magatzem()) !== null;
/** Carrega la partida desada a la sessió. Torna fals si no n'hi ha. */
export function continua(): boolean { sessio.progres = carrega(magatzem()); return sessio.progres !== null; }
/** Comença una partida nova (esborra la desada). */
export function novaPartida(): Progres { esborra(magatzem()); sessio.progres = nouProgres(); desa(magatzem(), sessio.progres); return sessio.progres; }
/** Canvia el progrés de la sessió i el desa. */
export function guarda(p: Progres): void { sessio.progres = p; desa(magatzem(), p); }
/** Passa al moment següent (guanyar el partit, acabar una escena) i ho desa. */
export function avanca(): Progres { const p = seguent(sessio.progres ?? nouProgres()); guarda(p); return p; }
/** Només desenvolupament (`?historia=capN`): salta a l'inici del capítol N com si els anteriors estiguessin guanyats. */
export function saltaACapitol(n: number): Progres {
  const p: Progres = { ...nouProgres(), capitol: n, moment: 'cami', guanyats: Array.from({ length: n - 1 }, (_, i) => i + 1) };
  guarda(p); return p;
}
