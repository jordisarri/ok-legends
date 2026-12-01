// PROTOTYPE - NOT FOR PRODUCTION
// Question: És divertit llegir el duel i triar bé la jugada en un partit curt?
// Date: 2026-12-01
// Catàleg d'accions JRPG i taula pedra-paper-tisora (bonus en %). Correspon a data/actions.json del GDD.
'use strict';


// stat: quina estadistica fa servir; cost: energia; mult: multiplicador; foul: risc de falta; cat: categoria del menu
const ACT = {
  conduir:   { cat: 'DRIBBLE', kind: 'dribble', name: 'Conduir / Protegir d’esquena', stat: 'forcaFisica', cost: 3,  mult: 0.95, foul: 0, hint: 'Avança protegint la bola' },
  ganxo:     { cat: 'DRIBBLE', kind: 'dribble', name: 'Ganxo lateral',           stat: 'controlEstic', cost: 12, mult: 1.10, foul: 0, hint: 'Bo contra qui entra de front' },
  aixecada:  { cat: 'DRIBBLE', kind: 'dribble', name: 'Aixecada i pica',         stat: 'controlEstic', cost: 16, mult: 1.18, foul: 0, hint: 'Passa per sobre l’estic a terra' },
  revers:    { cat: 'DRIBBLE', kind: 'dribble', name: 'Revers sobre patins',     stat: 'patinatge',    cost: 14, mult: 1.12, foul: 0, hint: 'Gir de 180° contra l’entrada' },
  autopas:   { cat: 'DRIBBLE', kind: 'dribble', name: 'Autopassada amb el patí', stat: 'patinatge',    cost: 8,  mult: 1.00, foul: 0, hint: 'Supera un bloqueig a l’estic', skate: true },
  p_directa: { cat: 'PASS', kind: 'pass', name: 'Passada directa',      stat: 'precisio', cost: 6,  mult: 1.05, foul: 0, hint: 'Ràpida i neta' },
  p_tanca:   { cat: 'PASS', kind: 'pass', name: 'Passada a la tanca',   stat: 'precisio', cost: 10, mult: 1.10, foul: 0, hint: 'Rebot que supera el defensor', bank: true },
  p_pati:    { cat: 'PASS', kind: 'pass', name: 'Passada amb el patí',  stat: 'controlEstic', cost: 5, mult: 1.00, foul: 0, hint: 'Toc de peu si l’estic és bloquejat', skate: true },
  p_paret:   { cat: 'PASS', kind: 'pass', name: 'Paret (tàndem)',       stat: 'precisio', cost: 10, mult: 1.12, foul: 0, hint: 'Primer toc amb un company', wall: true },
  x_pala:    { cat: 'SHOOT', kind: 'shot', name: 'Xut de pala',          stat: 'precisio',    cost: 12, mult: 1.10, foul: 0, hint: 'Ras, ideal dins l’àrea' },
  x_cullera: { cat: 'SHOOT', kind: 'shot', name: 'Xut de cullera',       stat: 'precisio',    cost: 16, mult: 1.15, foul: 0, hint: 'Cap a l’escaire, amb efecte' },
  x_fuetada: { cat: 'SHOOT', kind: 'shot', name: 'Fuetada',              stat: 'potenciaXut', cost: 20, mult: 1.20, foul: 0, hint: 'Potència des de lluny' },
  x_revers:  { cat: 'SHOOT', kind: 'shot', name: 'Xut de revers',        stat: 'controlEstic', cost: 14, mult: 1.08, foul: 0, hint: 'Sorpresa amb la cara posterior' },
  x_pati:    { cat: 'SHOOT', kind: 'shot', name: 'Rematada amb el patí', stat: 'potenciaXut', cost: 10, mult: 1.25, foul: 0, hint: 'Forta, però si entra s’anul·la', skate: true },
  d_flotar:   { cat: 'DEFENSE', kind: 'def', name: 'Flotar / Tancar angle',  stat: 'defensa',     cost: 4,  mult: 0.98, foul: 0,    hint: 'Segur, sense falta' },
  d_robatori: { cat: 'DEFENSE', kind: 'def', name: 'Ganxo de robatori',      stat: 'defensa',     cost: 10, mult: 1.12, foul: 0.06, hint: 'Punxa la bola amb una mà' },
  d_estic:    { cat: 'DEFENSE', kind: 'def', name: 'Estic a terra',          stat: 'defensa',     cost: 9,  mult: 1.05, foul: 0.03, hint: 'Talla línies i xuts rasos' },
  d_bloqueig: { cat: 'DEFENSE', kind: 'def', name: 'Bloqueig amb patí / cos', stat: 'defensa',    cost: 8,  mult: 1.06, foul: 0.14, hint: 'Tanca el pas, risc mitjà' },
  d_entrada:  { cat: 'DEFENSE', kind: 'def', name: 'Entrada agressiva',      stat: 'forcaFisica', cost: 14, mult: 1.30, foul: 0.36, hint: 'Molta força, risc alt de falta', blue: true },
  k_angle:   { cat: 'GOALKEEPER', kind: 'keeper', name: 'Tancar angle',        stat: 'reflexosPorter', cost: 8,  mult: 1.02, foul: 0, hint: 'Sortida al límit de la zona' },
  k_guant:   { cat: 'GOALKEEPER', kind: 'keeper', name: 'Estirada de guant',   stat: 'reflexosPorter', cost: 12, mult: 1.12, foul: 0, hint: 'Cobreix els escaires' },
  k_guardes: { cat: 'GOALKEEPER', kind: 'keeper', name: 'Bloqueig de guardes', stat: 'reflexosPorter', cost: 10, mult: 1.08, foul: 0, hint: 'Atura rasos, però dona rebot' },
  k_desvia:  { cat: 'GOALKEEPER', kind: 'keeper', name: 'Desviació amb l’estic', stat: 'reflexosPorter', cost: 8, mult: 1.04, foul: 0, hint: 'Allunya el perill a la tanca' },
  // jugades signatura: copien una jugada base i la milloren
  sig_marc:  { base: 'aixecada', sig: true, cat: 'DRIBBLE', kind: 'dribble', name: 'Aixecada Fantasma', stat: 'controlEstic', cost: 20, mult: 1.45, foul: 0, hint: 'Marc: gairebé imparable', effect: 'AIXECADA_IMPARABLE' },
  sig_pau:   { base: 'x_fuetada', sig: true, cat: 'SHOOT', kind: 'shot', name: 'Fuetada de Mitja Pista', stat: 'potenciaXut', cost: 24, mult: 1.42, foul: 0, hint: 'Pau: potència sense perdre força', effect: 'XUT_ATURADOR' },
  sig_jordi: { base: 'p_tanca', sig: true, cat: 'PASS', kind: 'pass', name: 'Rebot de Tanca', stat: 'precisio', cost: 12, mult: 1.40, foul: 0, hint: 'Jordi: la tanca fa la passada', effect: 'REBOT_TANCA', bank: true },
  sig_oriol: { base: 'k_guant', sig: true, cat: 'GOALKEEPER', kind: 'keeper', name: 'Estirada Fulminant', stat: 'reflexosPorter', cost: 18, mult: 1.40, foul: 0, hint: 'Oriol: arriba a tot', effect: 'REFUS_DIRIGIT' },
  sig_ramon: { base: 'ganxo', sig: true, cat: 'DRIBBLE', kind: 'dribble', name: 'Ganxo Olímpic', stat: 'controlEstic', cost: 20, mult: 1.40, foul: 0, hint: 'Ramon: el seu ganxo marca', effect: 'AIXECADA_IMPARABLE' },
  sig_xavi:  { base: 'x_cullera', sig: true, cat: 'SHOOT', kind: 'shot', name: 'Canonada', stat: 'potenciaXut', cost: 24, mult: 1.38, foul: 0, hint: 'Xavi: tir de molt lluny', effect: 'XUT_ATURADOR' },
};

// bonus (en %) per a l'atac segons la resposta del defensor / porter: pedra-paper-tisora
const COUNTER = {
  conduir:   { d_flotar: -10, d_robatori: -25, d_bloqueig: 0, d_estic: 10, d_entrada: -15 },
  ganxo:     { d_flotar: 10, d_robatori: -25, d_bloqueig: 0, d_estic: 0, d_entrada: 35 },
  aixecada:  { d_flotar: -15, d_robatori: 10, d_bloqueig: 10, d_estic: 35, d_entrada: 15 },
  revers:    { d_flotar: -20, d_robatori: 10, d_bloqueig: -5, d_estic: 5, d_entrada: 30 },
  autopas:   { d_flotar: 0, d_robatori: -15, d_bloqueig: 25, d_estic: 0, d_entrada: -10 },
  p_directa: { d_flotar: -20, d_robatori: 10, d_bloqueig: -20, d_estic: -30, d_entrada: 20 },
  p_tanca:   { d_flotar: 20, d_robatori: 0, d_bloqueig: 30, d_estic: 10, d_entrada: 10 },
  p_pati:    { d_flotar: 0, d_robatori: 25, d_bloqueig: 0, d_estic: 30, d_entrada: 0 },
  p_paret:   { d_flotar: 25, d_robatori: 0, d_bloqueig: -10, d_estic: 5, d_entrada: 10 },
  x_pala:    { k_angle: -25, k_guant: 10, k_guardes: -10, k_desvia: -5 },
  x_cullera: { k_angle: 25, k_guant: -30, k_guardes: 15, k_desvia: 0 },
  x_fuetada: { k_angle: -5, k_guant: 10, k_guardes: -20, k_desvia: -10 },
  x_revers:  { k_angle: 15, k_guant: 5, k_guardes: 5, k_desvia: 5 },
  x_pati:    { k_angle: -10, k_guant: 0, k_guardes: -5, k_desvia: 0 },
};
