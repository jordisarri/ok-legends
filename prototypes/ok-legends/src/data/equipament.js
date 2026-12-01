// PROTOTYPE - NOT FOR PRODUCTION
// Question: És divertit llegir el duel i triar bé la jugada en un partit curt?
// Date: 2026-12-01
// Equipacions i equipament tècnic (estics i patins). Correspon a data/equipment.json del GDD.
'use strict';

const KITS = {
  home: { shirt: '#d7263d', shorts: '#15151c', trim: '#ffffff', sock: '#d7263d', keeper: '#f2c200', name: 'titular' },
  away: { shirt: '#f4f1ea', shorts: '#15151c', trim: '#15151c', sock: '#15151c', keeper: '#f2c200', name: 'suplent' },
  rival: { shirt: '#2d6cdf', shorts: '#f4f1ea', trim: '#0d2a66', sock: '#2d6cdf', keeper: '#24b070', name: 'rival' },
};

const EQUIP = {
  sticks: {
    freixe:  { id: 'freixe',  name: 'Canya de freixe',   shaftMaterial: 'FUSTA_FREIXE',      shaftThickness: 'M', bladeCurve: 'CORBA_SUAU', statModifiers: { controlEstic: 4, potenciaXut: -2 } },
    carboni: { id: 'carboni', name: 'Canya de carboni',  shaftMaterial: 'COMPOSITE_CARBONI', shaftThickness: 'S', bladeCurve: 'PLANA',      statModifiers: { potenciaXut: 5, precisio: 2 } },
    fibra:   { id: 'fibra',   name: 'Canya de fibra',    shaftMaterial: 'FIBRA_VIDRE',       shaftThickness: 'L', bladeCurve: 'PALA_OBERTA', statModifiers: { precisio: 3, controlEstic: 2 } },
  },
  skates: {
    tova88:  { id: 'tova88',  name: 'Rodes toves 88A',   wheelHardness: '88A_TOVA',  statModifiers: { controlEstic: 3, patinatge: -2 } },
    mixta92: { id: 'mixta92', name: 'Rodes mixtes 92A',  wheelHardness: '92A_MIXTA', statModifiers: { defensa: 2 } },
    dura95:  { id: 'dura95',  name: 'Rodes dures 95A',   wheelHardness: '95A_DURA',  statModifiers: { patinatge: 5, controlEstic: -2 } },
  },
};
