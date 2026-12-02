// Catàleg d'accions i taula pedra-paper-tisora (bonus en %), segons l'especificació d'hoquei patins
// estil Captain Tsubasa III. Estadístiques: PAT patinatge · REG regat/control d'estic · PAS passada ·
// XUT xut · BLQ bloqueig · ENT entrada/robatori; porter: BLC blocar · DES desviar. Les despeses són
// punts d'energia (FRZ, sobre 500). Les accions bàsiques SEMPRE es poden fer (si falta energia, es gasta
// la que queda i la FRZ baixa el rendiment); només les tècniques especials exigeixen tota l'energia. `stat` pot ser una llista: es fa la mitjana.
// Les dades (costos, multiplicadors, faltes, textos i la taula COUNTER) són a data/accions.json: aquí només es carreguen.

import dades from '../../data/accions.json';

/** Accions per id (`regat`, `x_slap`, `k_bloca`...): categoria, estadística, cost d'energia, multiplicador, probabilitat de falta i textos. */
export const ACT: any = dades.accions;

/** Bonus (en %) per a l'atac segons la resposta del defensor / porter: pedra-paper-tisora. Ex.: `COUNTER.x_slap.k_bloca` = -15. */
export const COUNTER: any = dades.counter;
