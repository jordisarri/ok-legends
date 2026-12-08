// Poses manga completes per combinació de cabell i barba (assets/art/manga_cap/<combo>/<pose>.png, fetes amb tools/sprites/prepara_cap.py):
// cada combinació és un personatge sencer amb el cabell i la barba dins del dibuix, més una capa verda `<pose>_pelo.png` amb el cabell i la
// barba, que el joc tenyeix amb el color de cada jugador. Mòdul sense Phaser: tria la combinació, tradueix les poses del joc a les poses
// que hi ha dibuixades i dona les mesures (punta de l'estic, lloc del número) que surten dels manifests.
import cares from '../../data/cares.json';

/** URL de cada PNG per clau de textura: `cap_<combo>_<pose>` i `cap_<combo>_<pose>_pelo`. */
const FITXERS = import.meta.glob('../../assets/art/manga_cap/*/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const URLS_CAP: Record<string, string> = {};
for (const [cami, url] of Object.entries(FITXERS)) { const p = cami.split('/'); URLS_CAP[`cap_${p[p.length - 2]}_${p[p.length - 1].replace('.png', '')}`] = url; }
type Mesures = { pelo: boolean; punta?: [number, number]; num?: [number, number] };
const MANIFESTOS = import.meta.glob('../../assets/art/manga_cap/*/manifest.json', { eager: true, import: 'default' }) as Record<string, Record<string, Mesures>>;

/** Hi ha poses manga carregables? */
export const teCap = (): boolean => Object.keys(URLS_CAP).length > 0;
/** Vistes d'esquena: no es veu la barba, així que sempre es fa servir la combinació sense barba del cabell. */
export const ES_ESQUENA = new Set(['esquena', 'esq_xut0', 'esq_xut1']);
/** Poses dibuixades (nom de fitxer). */
const NOVES = new Set(['idle', 'patina_1', 'patina_3', 'driblat', 'defensa', 'intercepta', 'cau', 'celebra', 'xut_pala_carrega', 'xut_pala_copeja',
  'xut_front_carrega', 'xut_front_copeja', 'patina_cam', 'esquena', 'esq_xut0', 'esq_xut1',
  // poses clau de les animacions (2-3 fotogrames per moviment)
  'celebra_puny', 'patina_2', 'patina_cam_a', 'patina_cam_b', 'xut_pala_seguiment', 'xut_front_seguiment', 'passa_mig', 'intercepta_ini']);

/**
 * Pose dibuixada que fa servir una pose del joc (ja resolta pels àlies de Sprites.ts), o null si no n'hi ha (porters...).
 * Moltes poses del joc comparteixen dibuix: la passada, l'entrada i la intercepció són `intercepta`; el regat és `driblat`; el cicle de patinar
 * alterna `patina_1`, `patina_2` (lliscar), `patina_3`; de cara, `patina_cam_a`, `patina_cam`, `patina_cam_b`; els xuts, passes i intercepcions
 * fan servir 2-3 poses clau (armar, colpejar, seguiment; començar, mig, final).
 */
export function poseNova(n: string): string | null {
  if (NOVES.has(n)) return n;
  const k = Number(/_(\d+)$/.exec(n)?.[1] ?? 0);
  if (n.startsWith('patinac_')) return ['patina_1', 'patina_2', 'patina_3', 'patina_2'][Math.floor(k / 3) % 4];
  if (n.startsWith('patina_cam') || n.startsWith('anim_corre_cam_')) return ['patina_cam_a', 'patina_cam', 'patina_cam_b', 'patina_cam'][Math.floor(k / 3) % 4];
  if (n.startsWith('anim_xut_front_')) return k < 3 ? 'xut_front_carrega' : k < 5 ? 'xut_front_copeja' : 'xut_front_seguiment';
  if (n.startsWith('anim_xut_lat_')) return k < 3 ? 'xut_pala_carrega' : k < 5 ? 'xut_pala_copeja' : 'xut_pala_seguiment';
  if (n.startsWith('anim_passa_')) return k < 3 ? 'driblat' : k < 5 ? 'passa_mig' : 'intercepta';
  if (n.startsWith('anim_intercepta_')) return k < 2 ? 'intercepta_ini' : 'intercepta';
  return ({ passada: 'intercepta', entrada: 'intercepta', regat: 'driblat', def_esquena: 'esquena' } as Record<string, string>)[n] ?? null;
}

/** Combinació de poses d'un jugador (`curt3`, `mitja0`...) segons el tipus de cabell i de barba (claus `cap` de data/cares.json), o null si és calb. */
export function comboCap(cabell: string | undefined, barba: string | undefined, esquena: boolean): string | null {
  if (!cabell) return null;
  if (esquena) return (cares.esquena as Record<string, string>)[cabell] ?? null;
  return (cares.combos as Record<string, Record<string, string>>)[cabell]?.[barba ?? 'sense'] ?? null;
}

/** Combinació de la pose del primer pla del gol (`celebra_puny`): hi ha una per a cada una de les 12 (4 cabells x 3 barbes), no només les 8 de la resta de poses. */
export function comboPuny(cabell: string | undefined, barba: string | undefined): string | null {
  if (!cabell) return null;
  return (cares.puny as Record<string, Record<string, string>>)[cabell]?.[barba ?? 'sense'] ?? null;
}

const mediana = (v: number[]): number => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
function medianes(camp: 'punta' | 'num'): Record<string, [number, number]> {
  const recull: Record<string, [number, number][]> = {};
  for (const m of Object.values(MANIFESTOS)) for (const [pose, v] of Object.entries(m)) if (v[camp]) (recull[pose] ??= []).push(v[camp] as [number, number]);
  return Object.fromEntries(Object.entries(recull).map(([p, l]) => [p, [mediana(l.map(t => t[0])), mediana(l.map(t => t[1]))] as [number, number]]));
}
/** Punta de l'estic (px del PNG de 512, mirant a la dreta) de les poses laterals: la mediana de les combinacions (cada pose surt una mica diferent a cada una). */
export const PUNTA_CAP = medianes('punta');
/** Centre de la samarreta (px del PNG de 512) de cada vista d'esquena: on es dibuixa el número del jugador. */
export const NUM_CAP = medianes('num');
/** La pose té capa de cabell i barba? */
export const tePelo = (combo: string, pose: string): boolean => !!MANIFESTOS[`../../assets/art/manga_cap/${combo}/manifest.json`]?.[pose]?.pelo;
