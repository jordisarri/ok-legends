import dades from '../../data/equips.json';

// Formacions tàctiques i plantilles dels dos equips. Correspon a data/teams.json del GDD.

export const FORM = { // [lateral 0..1, fondaria 0..1] per ordre: TANCA, ALA_ESQUERRE, ALA_DRET, PIVOT. Els plantejaments són rombes (1-2-1) de fondàries diferents
  QUADRAT_2_2:  [[.30, .28], [.30, .64], [.70, .28], [.70, .64]],
  ROMBE_1_2_1:  [[.50, .22], [.20, .50], [.80, .50], [.50, .78]],
  PRESSIO_ALTA: [[.50, .45], [.22, .64], [.78, .64], [.50, .82]],   // rombe alt
  CONTRAATAC:   [[.50, .25], [.20, .60], [.80, .60], [.50, .88]],
  BLOC_BAIX:    [[.50, .14], [.22, .30], [.78, .30], [.50, .46]],   // tothom a prop de la pròpia porteria (plantejament «Bloc baix»)
};
export const FORM_ORDER = ['QUADRAT_2_2', 'ROMBE_1_2_1', 'PRESSIO_ALTA', 'CONTRAATAC', 'BLOC_BAIX'];

/** Plantilles dels equips: dades a data/equips.json (el mode història hi afegirà més equips). */
export const TEAMS: Record<string, Equip> = dades.equips as Record<string, Equip>;
/** Una plantilla. `kit` (equips de comodins): l'equipació pròpia de l'equip, que fa servir de rival si l'usuari no l'ha editada. */
export interface Equip { name: string; formation: string; estil?: string; kit?: { shirt: string; shorts: string; sock: string; keeper: string }; players: any[] }

/** Id de l'equip rival: `?rival=<id>` a l'adreça (dragons, aurora, legio, onix, fulgor...), o la Llista Grisa per defecte. */
export function idRival(cerca: string = (globalThis as any).location?.search ?? ''): string {
  const r = new URLSearchParams(cerca).get('rival');
  return r && r !== 'alpicat' && TEAMS[r] ? r : 'olimpic';
}
/** Plantilla de l'equip rival d'aquesta sessió. */
export const RIVAL: Equip = TEAMS[idRival()];
/** Arquetips defensius: pes de cada resposta (entrada, bloqueig, aguantar; porter: rebutjar, desviar, fer-se gran). */
export const ARQUETIPS: Record<string, Record<string, number>> = dades.arquetips;
/** Estils de joc de la IA (multiplicadors: pressió, passada, xut, paret). */
export const ESTILS: Record<string, Record<string, number>> = dades.estils;
