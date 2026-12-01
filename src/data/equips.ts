import { T } from '../i18n/ca';

// Formacions tàctiques i plantilles dels dos equips. Correspon a data/teams.json del GDD.

export const FORM = { // [lateral 0..1, fondaria 0..1] per ordre: TANCA, ALA_ESQUERRE, ALA_DRET, PIVOT
  QUADRAT_2_2:  [[.30, .28], [.30, .64], [.70, .28], [.70, .64]],
  ROMBE_1_2_1:  [[.50, .22], [.20, .50], [.80, .50], [.50, .78]],
  PRESSIO_ALTA: [[.35, .45], [.25, .65], [.75, .65], [.55, .80]],
  CONTRAATAC:   [[.50, .25], [.20, .60], [.80, .60], [.50, .88]],
};
export const FORM_ORDER = ['QUADRAT_2_2', 'ROMBE_1_2_1', 'PRESSIO_ALTA', 'CONTRAATAC'];

export const TEAMS = {
  alpicat: {
    name: 'HC Alpicat', formation: 'QUADRAT_2_2',
    players: [
      { name: 'Adam', number: 1, role: 'PORTER', personality: 'Fred i calculador', stats: { PAT: 50, REG: 50, PAS: 55, XUT: 55, BLQ: 65, ENT: 60, BLC: 78, DES: 74 }, stick: 'fibra', skates: 'tova88', maxStamina: 500, sig: ['sig_adam'] },
      { name: 'Teo',   number: 4, role: 'TANCA', personality: 'Contundent', stats: { PAT: 62, REG: 60, PAS: 66, XUT: 76, BLQ: 72, ENT: 74, BLC: 0, DES: 0 }, stick: 'carboni', skates: 'dura95', maxStamina: 500, sig: ['sig_teo'] },
      { name: 'Kenneth', number: 7, role: 'ALA_ESQUERRE', personality: 'L\'estrella', stats: { PAT: 76, REG: 78, PAS: 66, XUT: 62, BLQ: 55, ENT: 55, BLC: 0, DES: 0 }, stick: 'freixe', skates: 'tova88', maxStamina: 500, sig: ['sig_kenneth'] },
      { name: 'Pol',   number: 10, role: 'ALA_DRET', personality: 'Tècnic', stats: { PAT: 70, REG: 72, PAS: 76, XUT: 60, BLQ: 58, ENT: 56, BLC: 0, DES: 0 }, stick: 'fibra', skates: 'mixta92', maxStamina: 500, sig: [] },
      { name: 'Arnau', number: 9, role: 'PIVOT', personality: 'Fred i calculador', stats: { PAT: 60, REG: 68, PAS: 70, XUT: 70, BLQ: 60, ENT: 78, BLC: 0, DES: 0 }, stick: 'carboni', skates: 'mixta92', maxStamina: 500, sig: ['sig_arnau'] },
      { name: 'Nil',   number: 14, role: 'ALA_DRET', personality: 'Incansable', stats: { PAT: 64, REG: 62, PAS: 62, XUT: 60, BLQ: 62, ENT: 62, BLC: 0, DES: 0 }, stick: 'freixe', skates: 'mixta92', maxStamina: 500, sig: [] },
    ],
  },
  olimpic: {
    name: 'Rival Olímpic', formation: 'ROMBE_1_2_1',
    players: [
      { name: 'Zeno',  number: 1, role: 'PORTER', personality: 'Mur', stats: { PAT: 50, REG: 48, PAS: 52, XUT: 52, BLQ: 62, ENT: 60, BLC: 72, DES: 68 }, stick: 'fibra', skates: 'tova88', maxStamina: 500, sig: [] },
      { name: 'Ragnar', number: 5, role: 'TANCA', personality: 'Dur', stats: { PAT: 60, REG: 62, PAS: 62, XUT: 70, BLQ: 70, ENT: 72, BLC: 0, DES: 0 }, stick: 'carboni', skates: 'dura95', maxStamina: 500, sig: ['sig_ragnar'] },
      { name: 'Dante', number: 8, role: 'ALA_ESQUERRE', personality: 'L\'estrella', stats: { PAT: 70, REG: 68, PAS: 62, XUT: 74, BLQ: 54, ENT: 55, BLC: 0, DES: 0 }, stick: 'carboni', skates: 'mixta92', maxStamina: 500, sig: ['sig_dante'] },
      { name: 'Orion', number: 11, role: 'ALA_DRET', personality: 'Ràpid', stats: { PAT: 72, REG: 66, PAS: 64, XUT: 58, BLQ: 56, ENT: 54, BLC: 0, DES: 0 }, stick: 'freixe', skates: 'dura95', maxStamina: 500, sig: [] },
      { name: 'Lucian', number: 6, role: 'PIVOT', personality: 'Físic', stats: { PAT: 58, REG: 62, PAS: 64, XUT: 66, BLQ: 62, ENT: 76, BLC: 0, DES: 0 }, stick: 'freixe', skates: 'mixta92', maxStamina: 500, sig: [] },
      { name: 'Kaito', number: 13, role: 'ALA_DRET', personality: 'Suplent', stats: { PAT: 60, REG: 60, PAS: 60, XUT: 58, BLQ: 60, ENT: 60, BLC: 0, DES: 0 }, stick: 'freixe', skates: 'mixta92', maxStamina: 500, sig: [] },
    ],
  },
};
