// Moments clau del partit: com a molt `moments_max` per partit, només un títol, el retrat del jugador i una frase del narrador
// (bàner curt). Remuntada, últim minut i porter imbatible (l'estrella esgotada ja és el tall de cansament de core/EsdevenimentsGuio.ts). Story: docs/ok-legends/PLA_MILLORES.md (bloc 4).
import type { Duel, Jugador } from './types';
import { state, tune } from './rt';
import { ACT } from '../data/accions';
import { porterDe } from './consultes';
import { estatGuio } from './EsdevenimentsGuio';

/** Claus dels moments (textos a `T.banner`). */
export type Moment = 'remuntada' | 'ultimMinut' | 'porterMur';

/** Estat dels moments del partit (es reinicia amb el partit, perquè viu a `state`). */
const est = (): { fets: Moment[]; ultimT: number; difMin: number; aturades: number } =>
  (state.moments ??= { fets: [], ultimT: -1e9, difMin: 0, aturades: 0 });

/** Apunta el resultat d'un xut de l'usuari: tres aturades seguides del porter rival fan el moment «porter imbatible». */
export function registraXutMoment(d: Duel): void {
  if (d.att.team !== 0 || ACT[d.atkAct]?.kind !== 'shot') return;
  const e = est(); e.aturades = d.res === 'save' || d.res === 'rebound' ? e.aturades + 1 : 0;
}

/**
 * Quin moment clau toca ara (o null), i el jugador del retrat. No en surt cap si ja n'hi ha hagut `moments_max`, si fa menys de
 * `moments_interval_s` del darrer, o si aquest ja ha sortit. Ex.: l'usuari perdia 0-1 i ara guanya 2-1 → { m: 'remuntada', jug: golejador }.
 */
export function momentPendent(): { m: Moment; jug: Jugador | null } | null {
  const e = est(), dif = state.score[0] - state.score[1];
  e.difMin = Math.min(e.difMin, dif);
  if (e.fets.length >= tune.moments_max || state.playT - e.ultimT < tune.moments_interval_s || state.playT - estatGuio().ultim < tune.guio_pausa_s) return null;
  const nou = (m: Moment) => !e.fets.includes(m);
  if (nou('remuntada') && e.difMin < 0 && dif > 0) return { m: 'remuntada', jug: state.lastShooter?.team === 0 ? state.lastShooter : null };
  if (nou('porterMur') && e.aturades >= tune.moments_aturades) return { m: 'porterMur', jug: porterDe(1) };
  if (nou('ultimMinut') && state.half >= 2 && !state.golden && state.clock <= 60 && Math.abs(dif) <= 1) return { m: 'ultimMinut', jug: state.ctrl ?? null };
  return null;
}
/** Marca el moment com a fet (perquè no es repeteixi) i en guarda l'instant. */
export function marcaMoment(m: Moment): void { const e = est(); e.fets.push(m); e.ultimT = state.playT; estatGuio().ultim = state.playT; if (m === 'porterMur') e.aturades = 0; }
