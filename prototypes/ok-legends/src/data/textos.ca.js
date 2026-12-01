// PROTOTYPE - NOT FOR PRODUCTION
// Question: És divertit llegir el duel i triar bé la jugada en un partit curt?
// Date: 2026-12-01
// Textos del joc en català. ÚNIC lloc amb text visible: la lògica només manega claus.
// Quan el joc sigui multiidioma, n'hi haurà un fitxer per llengua (textos.es.js, textos.en.js...)
// amb la mateixa forma, i el joc triarà quin carrega. Port: src/i18n/ca.json.
'use strict';

const T = {
  title: 'OK LEGENDS', subtitle: 'Hoquei patins tàctic',
  teamName: "Nom de l'equip", kit: 'Equipació', kitHome: 'Titular', kitAway: 'Suplent',
  start: 'COMENÇA EL PARTIT', startKey: 'Enter: comença',
  half1: '1a PART', half2: '2a PART', golden: 'GOL D’OR',
  fouls: 'FALTES', energy: 'Energia', tactic: 'TÀCTICA', action: 'ACCIÓ / PAUSA', pause: 'PAUSA',
  paused: 'Pausa', resume: 'P o toca: continua',
  powerPlay: 'POWER PLAY 4v3', blue: 'Targeta blava', red: 'Targeta vermella',
  back: '< Enrere', continue: 'Continua el joc', continueSub: 'Tanca el menú',
  possession: 'Bola', rivalPrepares: 'El rival prepara:',
  yourTurnAtk: 'TRIA LA TEVA JUGADA', yourTurnDef: 'TRIA COM DEFENSAR', yourTurnKeeper: 'TRIA LA PARADA',
  menuDribble: 'Driblatge >', menuPass: 'Passada >', menuShoot: 'Xut a porteria >',
  menuDribbleSub: 'Ganxo, aixecada, revers', menuPassSub: 'Directa, tanca, patí, paret', menuShootSub: 'Pala, cullera, fuetada',
  menuTitolDriblatge: 'Driblatge', menuTitolPassada: 'Passada', menuTitolXut: 'Xut a porteria',
  noRival: 'Cap rival a prop', pressiona: 'et pressiona', desmarcat: 'desmarcat', marcat: 'marcat',
  tipusXut: 'TRIA EL TIPUS DE XUT', driblarPorter: 'Driblar el porter',
  tacticaActual: 'Tàctica actual', canviaPosicio: 'Canvia la posició dels companys',
  choosePass: 'A QUI PASSES?', free: 'LLIURE DIRECTE', penal: 'PENAL', freeSub: 'Des de 7,40 m', penalSub: 'Des de 5,40 m',
  freeDribble: 'Arrencar i driblar el porter >', freeDribbleSub: 'Ganxo o aixecada contra el porter',
  freeShoot: 'Xut directe >', freeShootSub: 'Tria el tipus de xut',
  tacticsTitle: 'TÀCTICA DE L’EQUIP',
  formations: { QUADRAT_2_2: 'Quadrat 2-2', ROMBE_1_2_1: 'Rombe 1-2-1', PRESSIO_ALTA: 'Pressió alta', CONTRAATAC: 'Contraatac' },
  roles: { PORTER: 'Porter', TANCA: 'Tanca', ALA_DRET: 'Ala dret', ALA_ESQUERRE: 'Ala esquerre', PIVOT: 'Pivot' },
  // text del resultat de cada jugada (clau que dona el nucli: clauResultat)
  res: {
    dribbleWin: 'REGAT SUPERAT!', dribbleLose: 'HA PERDUT LA BOLA!',
    passWin: 'PASSADA COMPLETADA!', passLose: 'PASSADA INTERCEPTADA!',
    goal: 'GOOOL!', save: 'ATURADA DEL PORTER!', rebound: 'REBOT VIU!',
    anul: 'GOL ANUL·LAT!', falta: 'FALTA!',
    free2: 'PORTER SUPERAT! ARA XUTA!', freeDribbleFail: 'EL PORTER ES QUEDA LA BOLA!',
  },
  cartes: { blue: 'TARGETA BLAVA!', red: 'TARGETA VERMELLA!' },
  // banners a pantalla completa: títol i subtítol
  banner: {
    anul: { t: 'GOL ANUL·LAT!', s: 'Regla del patí: lliure indirecte per al rival' },
    descans: { t: 'DESCANS', s: 'Final de la 1a part' },
    golDor: { t: 'GOL D’OR!', s: 'Empat! Qui marca, guanya!' },
    final: { t: 'FINAL DEL PARTIT', s: (a, b, n0, n1) => `${n0} ${a} - ${b} ${n1}` },
    lliure: { t: 'LLIURE DIRECTE!', s: 'Des de 7,40 m' },
    penal: { t: 'PENAL!', s: 'Des de 5,40 m' },
  },
  halftimeTitle: 'DESCANS', halftimeSub: 'Final de la 1a part', halftimeKey: 'Enter o toca: segona part',
  halftimeTip: 'A la 2a part el rival aprieta de debò!',
  fin: { victoria: 'VICTÒRIA!', derrota: 'DERROTA', empat: 'EMPAT' },
  endKey: 'Enter o toca: torna-ho a provar',
  stats: { xuts: 'Xuts', duels: 'Duels guanyats', robades: 'Boles robades', faltes: 'Faltes' },
  atac: 'ATAC', defensa: 'DEFENSA', contra: 'CONTRA', porter: 'PORTER',
  ono: { DRIBBLE: ['ZIP!', 'FUIX!', 'ZUM!'], PASS: ['TOC!', 'PAF!'], SHOOT: ['BANG!', 'ZAS!', 'PUM!'], DEFENSE: ['CLAC!', 'ZAS!'], GOALKEEPER: ['CLAC!', 'HUP!'] },
  controls: ['Toca el radar: patines cap allà', 'ACCIÓ / PAUSA: obre el menú de jugades', 'Teclat: fletxes, Espai, 1-9, Esc'],
  atkLine: (n, a) => `${n} executa ${a}!`,
  defLine: (n, a) => `${n} respon amb ${a}!`,
  duelVs: 'DUEL!', resultat: 'Resultat', accelera: 'Mantén premut per accelerar',
  cap: 'Cap', suspes: 'Suspès', fora: 'Fora',
};
