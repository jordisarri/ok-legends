import { emet } from './util';

// Tipus del domini (només documentació JSDoc). En el port a Phaser/TypeScript això passa a ser
// src/core/types.ts amb les interfícies del GDD (PlayerStats, Player, SignatureMove...).

/**
 * @typedef {Object} EstadistiquesJugador
 * @property {number} patinatge     Velocitat de desplaçament i gir al radar.
 * @property {number} controlEstic  Ganxos amb la punta, aixecades i reversos.
 * @property {number} potenciaXut   Força de la fuetada i del xut de cullera.
 * @property {number} precisio      Passades a la tanca i col·locació a porteria (1,70 x 1,05 m).
 * @property {number} defensa       Ganxo de robatori, bloqueig i tancament d'angles.
 * @property {number} forcaFisica   Joc d'esquena, xocs i disputes.
 * @property {number} reflexosPorter Només per al rol PORTER.
 */

/**
 * @typedef {Object} Jugador
 * @property {number} id
 * @property {0|1} team            0 = equip de l'usuari (ataca cap a y=0), 1 = rival (ataca cap a y=40).
 * @property {string} role         PORTER | TANCA | ALA_DRET | ALA_ESQUERRE | PIVOT
 * @property {EstadistiquesJugador} stats
 * @property {number} stamina      Energia actual (0..maxStamina).
 * @property {number} x            Posició a la pista en metres (0..20).
 * @property {number} y            Posició a la pista en metres (0..40).
 * @property {number} blue         Targetes blaves acumulades (3 = vermella).
 * @property {boolean} out         Fora de la pista (suspensió o expulsió).
 */

/**
 * Estat de la màquina del partit (GDD: PATINATGE, DUEL, CINEMATICA, GOL, LLIURE_DIRECTE).
 * @typedef {'PATINATGE'|'DUEL'|'CINEMATICA'} ModePartit
 */

/**
 * Esdeveniment cap a la capa visual. El nucli NO dibuixa ni sona: només emet (vegeu emet()).
 * @typedef {Object} EventFx
 * @property {string} t   Tipus: DUEL, JUGADA, GOL, GOL_ANULAT, ATURADA, REBOT_VIU, FALTA, TARGETA,
 *                        PASSADA, REBOT_TANCA, RECOLLIDA, SACADA, PART, FINAL, XIULET...
 */

/** Pista oficial 2:1 en metres. Porteries a y=3 (dalt) i y=37 (baix). */
export const PISTA = { w: 20, h: 40, liniaPorteriaDalt: 3, liniaPorteriaBaix: 37, mitjaPorteria: 0.85 };

export const defensaPorteriaY = (t: number) => (t === 0 ? 37 : 3);
export const atacPorteriaY = (t: number) => (t === 0 ? 3 : 37);
export const avant = (t: number) => (t === 0 ? -1 : 1);

/** Jugador de pista (camps coneguts; la resta de propietats del nucli hi caben per l'índex). */
export interface Jugador {
  id: number; team: number; name: string; keeper?: boolean; x: number; y: number; vx: number; vy: number;
  stamina: number; maxStamina: number; stats: Record<string, number>; sig: string[];
  out?: boolean; bench?: boolean; red?: boolean; susp?: number; blue: number; stun: number; slot?: number | null;
  /** Lloc a la formació (0 darrere, 1-2 ales, 3 davant) si no és el del seu `slot` (data/equips.json: `pos`; p. ex. Kenneth juga darrere). */
  pos?: number;
  /** Capità de l'equip (data/equips.json: `capita`). */
  capita?: boolean;
  [k: string]: any;
}
/** Duel (o jugada) en curs entre un atacant i, si n'hi ha, un defensor o porter. */
export interface Duel {
  kind?: string; att: Jugador; def: Jugador | null; atkAct?: string; defAct?: string; target?: Jugador | null;
  special?: string | null; phase?: number; foul?: boolean; win?: boolean; res?: string; card?: string | null;
  [k: string]: any;
}
/** Menú tàctic: pila de pantalles amb opcions. */
export interface MenuModel { title?: string; sub?: string; items: any[]; actor?: Jugador; accent?: string; [k: string]: any }
