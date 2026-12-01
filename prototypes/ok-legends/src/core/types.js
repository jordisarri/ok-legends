// PROTOTYPE - NOT FOR PRODUCTION
// Question: És divertit llegir el duel i triar bé la jugada en un partit curt?
// Date: 2026-12-01
// Tipus del domini (només documentació JSDoc). En el port a Phaser/TypeScript això passa a ser
// src/core/types.ts amb les interfícies del GDD (PlayerStats, Player, SignatureMove...).
'use strict';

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
const PISTA = { w: 20, h: 40, liniaPorteriaDalt: 3, liniaPorteriaBaix: 37, mitjaPorteria: 0.85 };

const defensaPorteriaY = t => (t === 0 ? 37 : 3);
const atacPorteriaY = t => (t === 0 ? 3 : 37);
const avant = t => (t === 0 ? -1 : 1);
