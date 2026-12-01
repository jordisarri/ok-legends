// Catàleg d'accions i taula pedra-paper-tisora (bonus en %), segons l'especificació d'hoquei patins
// estil Captain Tsubasa III. Estadístiques: PAT patinatge · REG regat/control d'estic · PAS passada ·
// XUT xut · BLQ bloqueig · ENT entrada/robatori; porter: BLC blocar · DES desviar. Les despeses són
// punts d'energia (FRZ, sobre 500). Les accions bàsiques SEMPRE es poden fer (si falta energia, es gasta
// la que queda i la FRZ baixa el rendiment); només les tècniques especials exigeixen tota l'energia. `stat` pot ser una llista: es fa la mitjana.
// Correspon a data/actions.json del GDD.

export const ACT: any = {
  // ---- Atac amb defensa a sobre (duel ofensiu)
  regat:           { cat: 'DRIBBLE', kind: 'dribble', name: 'Regat / Canvi de ritme', stat: 'REG', cost: 90, mult: 1.10, foul: 0, verb: 'fa un regat', hint: 'REG contra ENT: esquiva amb l’estic' },
  ganxo:           { cat: 'DRIBBLE', kind: 'dribble', name: 'Ganxo / Protecció amb el cos', stat: ['PAT', 'REG'], cost: 70, mult: 1.05, foul: 0, verb: 'fa un ganxo', hint: 'PAT + REG contra ENT: cobreix la bola' },
  passada_forcada: { cat: 'PASS', kind: 'pass', name: 'Passada forçada', stat: 'PAS', cost: 60, mult: 0.95, foul: 0, verb: 'fa una passada forçada', hint: 'PAS contra BLQ: el defensa ho té fàcil' },
  xut_forcat:      { cat: 'SHOOT', kind: 'shot', name: 'Xut forçat', stat: 'XUT', cost: 130, mult: 1.0, foul: 0, verb: 'fa un xut forçat', hint: 'XUT contra BLQ: pot ser bloquejat' },
  // ---- Atac lliure
  conduir:         { cat: 'DRIBBLE', kind: 'dribble', name: 'Protegir la bola', stat: 'PAT', cost: 0, mult: 0.9, foul: 0, verb: 'protegeix la pilota d’esquena', hint: 'No costa energia' },
  p_rasa:          { cat: 'PASS', kind: 'pass', name: 'Passada rasa', stat: 'PAS', cost: 10, mult: 1.05, foul: 0, verb: 'fa una passada rasa', hint: 'Ràpida i neta, arran de terra' },
  p_aixecada:      { cat: 'PASS', kind: 'pass', name: 'Passada aixecada', stat: 'PAS', cost: 50, mult: 1.0, foul: 0, verb: 'fa una passada aixecada', hint: 'Supera els estics rivals' },
  p_tanca:         { cat: 'PASS', kind: 'pass', name: 'Passada a la tanca', stat: 'PAS', cost: 60, mult: 1.1, foul: 0, verb: 'fa una passada a la tanca', hint: 'Rebot a la fusta per sorprendre', bank: true },
  p_pati:          { cat: 'PASS', kind: 'pass', name: 'Passada amb el patí', stat: 'REG', cost: 30, mult: 1.0, foul: 0, verb: 'fa una passada amb el patí', hint: 'Toc de peu si l’estic és bloquejat', skate: true },
  x_ras:           { cat: 'SHOOT', kind: 'shot', name: 'Xut ras col·locat', stat: ['XUT', 'PAS'], cost: 70, mult: 0.95, foul: 0, verb: 'fa un xut ras col·locat', hint: 'Menys potència, més precisió' },
  x_slap:          { cat: 'SHOOT', kind: 'shot', name: 'Xut de pala', stat: 'XUT', cost: 150, mult: 1.30, foul: 0, verb: 'fa un xut de pala', hint: 'Màxima potència, gasta molta FRZ' },
  x_cullera:       { cat: 'SHOOT', kind: 'shot', name: 'Xut de cullera', stat: ['XUT', 'REG'], cost: 100, mult: 1.10, foul: 0, verb: 'fa un xut de cullera', hint: 'Aixecat, cap a l’escaire' },
  x_pati:          { cat: 'SHOOT', kind: 'shot', name: 'Rematada amb el patí', stat: 'XUT', cost: 60, mult: 1.25, foul: 0, verb: 'remata amb el patí', hint: 'Forta, però si entra s’anul·la', skate: true },
  // ---- Defensa (duel defensiu)
  d_entrada:       { cat: 'DEFENSE', kind: 'def', name: 'Entrada d’estic', stat: 'ENT', cost: 90, mult: 1.15, foul: 0.30, verb: 'va a per la bola amb l’estic', hint: 'ENT contra REG: risc de falta', blue: true },
  d_bloqueig:      { cat: 'DEFENSE', kind: 'def', name: 'Bloqueig de trajectòria', stat: 'BLQ', cost: 60, mult: 1.05, foul: 0.08, verb: 'tanca l’angle amb l’estic a terra', hint: 'BLQ contra PAS/XUT: talla passades i xuts' },
  d_marcatge:      { cat: 'DEFENSE', kind: 'def', name: 'Marcatge / Aguantar posició', stat: 'PAT', cost: 0, mult: 0.95, foul: 0, verb: 'aguanta la posició', hint: 'PAT contra REG: sense risc' },
  // ---- Porter
  k_bloca:         { cat: 'GOALKEEPER', kind: 'keeper', name: 'Blocar', stat: 'BLC', cost: 0, mult: 1.05, foul: 0, verb: 'bloca', hint: 'Atura i s’agafa la bola' },
  k_desvia:        { cat: 'GOALKEEPER', kind: 'keeper', name: 'Desviar amb les guardes', stat: 'DES', cost: 70, mult: 1.10, foul: 0, verb: 'desvia', hint: 'Allunya el perill, però deixa rebot' },
  // ---- Tècniques especials: copien una acció base i la milloren (cost 160-200 FRZ)
  sig_marc:  { base: 'regat', sig: true, cat: 'DRIBBLE', kind: 'dribble', name: 'Aixecada Fantasma', stat: 'REG', cost: 180, mult: 1.45, foul: 0, verb: 'fa l’Aixecada Fantasma', hint: 'Marc: gairebé imparable', effect: 'AIXECADA_IMPARABLE' },
  sig_pau:   { base: 'x_slap', sig: true, cat: 'SHOOT', kind: 'shot', name: 'Fuetada de Mitja Pista', stat: 'XUT', cost: 200, mult: 1.42, foul: 0, verb: 'fa la Fuetada de Mitja Pista', hint: 'Pau: potència des de lluny', effect: 'XUT_ATURADOR' },
  sig_jordi: { base: 'p_tanca', sig: true, cat: 'PASS', kind: 'pass', name: 'Rebot de Tanca', stat: 'PAS', cost: 120, mult: 1.40, foul: 0, verb: 'fa el Rebot de Tanca', hint: 'Jordi: la tanca fa la passada', effect: 'REBOT_TANCA', bank: true },
  sig_oriol: { base: 'k_desvia', sig: true, cat: 'GOALKEEPER', kind: 'keeper', name: 'Estirada Fulminant', stat: 'DES', cost: 160, mult: 1.40, foul: 0, verb: 'fa l’Estirada Fulminant', hint: 'Oriol: arriba a tot', effect: 'REFUS_DIRIGIT' },
  sig_ramon: { base: 'ganxo', sig: true, cat: 'DRIBBLE', kind: 'dribble', name: 'Ganxo Olímpic', stat: ['PAT', 'REG'], cost: 170, mult: 1.40, foul: 0, verb: 'fa el Ganxo Olímpic', hint: 'Ramon: el seu ganxo marca', effect: 'AIXECADA_IMPARABLE' },
  sig_xavi:  { base: 'x_slap', sig: true, cat: 'SHOOT', kind: 'shot', name: 'Canonada', stat: 'XUT', cost: 190, mult: 1.38, foul: 0, verb: 'fa la Canonada', hint: 'Xavi: tir de molt lluny', effect: 'XUT_ATURADOR' },
};

// bonus (en %) per a l'atac segons la resposta del defensor / porter: pedra-paper-tisora
export const COUNTER: any = {
  regat:           { d_entrada: -15, d_bloqueig: 15, d_marcatge: 0 },
  ganxo:           { d_entrada: 10, d_bloqueig: 0, d_marcatge: -15 },
  conduir:         { d_entrada: -10, d_bloqueig: 5, d_marcatge: 10 },
  passada_forcada: { d_entrada: 20, d_bloqueig: -30, d_marcatge: -5 },
  xut_forcat:      { d_entrada: 15, d_bloqueig: -30, d_marcatge: -10 },
  p_rasa:          { d_entrada: 10, d_bloqueig: -25, d_marcatge: 0 },
  p_aixecada:      { d_entrada: 10, d_bloqueig: 25, d_marcatge: -5 },
  p_tanca:         { d_entrada: 10, d_bloqueig: 20, d_marcatge: 15 },
  p_pati:          { d_entrada: 0, d_bloqueig: 15, d_marcatge: 5 },
  x_ras:           { k_bloca: 10, k_desvia: 0 },
  x_slap:          { k_bloca: -15, k_desvia: 10 },
  x_cullera:       { k_bloca: 15, k_desvia: -10 },
  x_pati:          { k_bloca: -10, k_desvia: 0 },
};
