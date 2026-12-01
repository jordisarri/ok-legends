// PROTOTYPE - NOT FOR PRODUCTION
// Question: És divertit llegir el duel i triar bé la jugada en un partit curt?
// Date: 2026-12-01
// Formacions tàctiques i plantilles dels dos equips. Correspon a data/teams.json del GDD.
'use strict';

const FORM = { // [lateral 0..1, fondaria 0..1] per ordre: TANCA, ALA_ESQUERRE, ALA_DRET, PIVOT
  QUADRAT_2_2:  [[.30, .28], [.30, .64], [.70, .28], [.70, .64]],
  ROMBE_1_2_1:  [[.50, .22], [.20, .50], [.80, .50], [.50, .78]],
  PRESSIO_ALTA: [[.35, .45], [.25, .65], [.75, .65], [.55, .80]],
  CONTRAATAC:   [[.50, .25], [.20, .60], [.80, .60], [.50, .88]],
};
const FORM_ORDER = ['QUADRAT_2_2', 'ROMBE_1_2_1', 'PRESSIO_ALTA', 'CONTRAATAC'];

const TEAMS = {
  alpicat: {
    name: 'HC Alpicat', formation: 'QUADRAT_2_2',
    players: [
      { name: 'Oriol', number: 1, role: 'PORTER', personality: 'Fred i calculador', stats: { patinatge: 50, controlEstic: 50, potenciaXut: 55, precisio: 55, defensa: 65, forcaFisica: 60, reflexosPorter: 78 }, stick: 'fibra', skates: 'tova88', maxStamina: 110, sig: ['sig_oriol'] },
      { name: 'Pau',   number: 4, role: 'TANCA', personality: 'Contundent', stats: { patinatge: 62, controlEstic: 60, potenciaXut: 76, precisio: 66, defensa: 72, forcaFisica: 74, reflexosPorter: 0 }, stick: 'carboni', skates: 'dura95', maxStamina: 100, sig: ['sig_pau'] },
      { name: 'Marc',  number: 7, role: 'ALA_ESQUERRE', personality: 'Elèctric', stats: { patinatge: 76, controlEstic: 78, potenciaXut: 62, precisio: 66, defensa: 55, forcaFisica: 55, reflexosPorter: 0 }, stick: 'freixe', skates: 'tova88', maxStamina: 100, sig: ['sig_marc'] },
      { name: 'Biel',  number: 10, role: 'ALA_DRET', personality: 'Tècnic', stats: { patinatge: 70, controlEstic: 72, potenciaXut: 60, precisio: 76, defensa: 58, forcaFisica: 56, reflexosPorter: 0 }, stick: 'fibra', skates: 'mixta92', maxStamina: 100, sig: [] },
      { name: 'Jordi', number: 9, role: 'PIVOT', personality: 'Fred i calculador', stats: { patinatge: 60, controlEstic: 68, potenciaXut: 70, precisio: 70, defensa: 60, forcaFisica: 78, reflexosPorter: 0 }, stick: 'carboni', skates: 'mixta92', maxStamina: 100, sig: ['sig_jordi'] },
      { name: 'Nil',   number: 14, role: 'ALA_DRET', personality: 'Incansable', stats: { patinatge: 64, controlEstic: 62, potenciaXut: 60, precisio: 62, defensa: 62, forcaFisica: 62, reflexosPorter: 0 }, stick: 'freixe', skates: 'mixta92', maxStamina: 110, sig: [] },
    ],
  },
  olimpic: {
    name: 'Rival Olímpic', formation: 'ROMBE_1_2_1',
    players: [
      { name: 'Toni',  number: 1, role: 'PORTER', personality: 'Mur', stats: { patinatge: 50, controlEstic: 48, potenciaXut: 52, precisio: 52, defensa: 62, forcaFisica: 60, reflexosPorter: 72 }, stick: 'fibra', skates: 'tova88', maxStamina: 100, sig: [] },
      { name: 'Ramon', number: 5, role: 'TANCA', personality: 'Dur', stats: { patinatge: 60, controlEstic: 62, potenciaXut: 70, precisio: 62, defensa: 70, forcaFisica: 72, reflexosPorter: 0 }, stick: 'carboni', skates: 'dura95', maxStamina: 100, sig: ['sig_ramon'] },
      { name: 'Xavi',  number: 8, role: 'ALA_ESQUERRE', personality: 'Canonada', stats: { patinatge: 70, controlEstic: 68, potenciaXut: 74, precisio: 62, defensa: 54, forcaFisica: 55, reflexosPorter: 0 }, stick: 'carboni', skates: 'mixta92', maxStamina: 95, sig: ['sig_xavi'] },
      { name: 'Quim',  number: 11, role: 'ALA_DRET', personality: 'Ràpid', stats: { patinatge: 72, controlEstic: 66, potenciaXut: 58, precisio: 64, defensa: 56, forcaFisica: 54, reflexosPorter: 0 }, stick: 'freixe', skates: 'dura95', maxStamina: 95, sig: [] },
      { name: 'Dani',  number: 6, role: 'PIVOT', personality: 'Físic', stats: { patinatge: 58, controlEstic: 62, potenciaXut: 66, precisio: 64, defensa: 62, forcaFisica: 76, reflexosPorter: 0 }, stick: 'freixe', skates: 'mixta92', maxStamina: 100, sig: [] },
      { name: 'Eloi',  number: 13, role: 'ALA_DRET', personality: 'Suplent', stats: { patinatge: 60, controlEstic: 60, potenciaXut: 58, precisio: 60, defensa: 60, forcaFisica: 60, reflexosPorter: 0 }, stick: 'freixe', skates: 'mixta92', maxStamina: 100, sig: [] },
    ],
  },
};
