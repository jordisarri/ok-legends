// Proves del nucli del joc (sense navegador ni Phaser): determinisme amb llavor, invariants de la
// pista, fórmules del duel, regla del patí i cicle de faltes. El nucli no toca el DOM, per això
// es pot provar així. Cada prova obre un partit nou amb la mateixa llavor.
import { describe, expect, it } from 'vitest';
import { CONFIG, setSeed, state } from '../../src/core/rt';
import { recolorEquip, hsv } from '../../src/ui/Recolor';
import { OPCIONS } from '../../src/core/MatchEngine';
import { COLORS_PER_DEFECTE, KITS, kitPropi } from '../../src/data/equipament';
import { aplicaResultat, golMarcat, sacadaOficial, nouPartit, pasPartit, iniciaBully, bullyToc, pasCinematica, donaBola, resultatXut, avancaCinematica, saltaCinematica, iniciaDuel, atacantDecideix, comprovaPilotaSolta, resolPilota } from '../../src/core/MatchEngine';
import { guio } from '../../src/ui/Guio';
import { avalua, decideixFalta } from '../../src/core/DuelResolver';
import { rivalTallaPassada } from '../../src/core/consultes';
import { beatPla, finalAuto } from '../../src/core/Beats';
import { botonsMenu, escullBoto, menuActual, menuAtac, menuDefensa, menuPorter, alTriarAtac, triaCompany, menuPilota } from '../../src/core/MenuModels';

const VARIANCE0 = CONFIG.variance.value;
/** Partit nou amb llavor fixa; restaura la variància perquè cap test en deixi la configuració alterada. */
const nou = (llavor = 1): void => { CONFIG.variance.value = VARIANCE0; setSeed(llavor); nouPartit(); };

/** Juga n passos triant sempre la primera opció disponible dels menús (només per provar el nucli). */
function juga(n: number): void {
  for (let i = 0; i < n; i++) {
    if (state.mode === 'DUEL') {
      const m = menuActual();
      if (m) { const it = botonsMenu(m); const k = it.findIndex((x: any) => x.enabled !== false); escullBoto(it[k < 0 ? 0 : k], k < 0 ? 0 : k); }
      else state.mode = 'PATINATGE';
    } else if (state.mode === 'CINEMATICA' && state.cine && state.cine.d && !beatPla(state.cine.kind, state.cine.beat, finalAuto(state.cine), state.cine.d).auto) { state.cine.complet = true; avancaCinematica(); } // cada clic passa un beat quiet
    else if (state.mode === 'CINEMATICA' && state.cine && state.cine.d) pasPartit(1 / 60); // pilota en vol: avança sol
    else pasPartit(1 / 60);
    state.fxq = [];
  }
}
const resum = () => JSON.stringify({ s: state.score, t: Math.round(state.t * 1000), b: [state.ball.x.toFixed(3), state.ball.y.toFixed(3)], m: state.mode, c: state.clock.toFixed(2) });

describe('partit', () => {
  it('és determinista: la mateixa llavor dona el mateix partit', () => {
    nou(7); juga(1800); const a = resum();
    nou(7); juga(1800); expect(resum()).toBe(a);
  });
  it('la bola no surt mai de la pista i el marcador és un enter', () => {
    nou(3);
    for (let i = 0; i < 2400; i++) {
      juga(1);
      expect(state.ball.x).toBeGreaterThanOrEqual(0); expect(state.ball.x).toBeLessThanOrEqual(20);
      expect(state.ball.y).toBeGreaterThanOrEqual(0); expect(state.ball.y).toBeLessThanOrEqual(40);
    }
    expect(Number.isInteger(state.score[0]) && Number.isInteger(state.score[1])).toBe(true);
  });
});

describe('duel (fórmules del GDD)', () => {
  const prepara = (atk: string, def: string, pot: number) => {
    nou(1); CONFIG.variance.value = 0;
    const att = state.teams[0].players[2], porter = state.teams[1].players[0];
    att.stats.XUT = pot; att.stats.PAS = pot; att.stats.REG = pot; att.stamina = att.maxStamina; att.x = 10; att.y = 6; porter.stamina = porter.maxStamina;
    return { kind: 'shot', att, def: porter, atkAct: atk, defAct: def, special: null, phase: 1 } as any;
  };
  it('un xut molt superior és gol', () => { const d = prepara('x_ras', 'k_bloca', 900); avalua(d); expect(d.res).toBe('goal'); });
  it('regla del patí: un gol amb la rematada del patí s\'anul·la', () => { const d = prepara('x_pati', 'k_bloca', 900); avalua(d); expect(d.res).toBe('anul'); });
  it('un xut molt fluix és aturada o rebot, mai gol', () => { const d = prepara('x_ras', 'k_desvia', 1); avalua(d); expect(['save', 'rebound', 'fora']).toContain(d.res); });
  it('el bonus tàctic compta: la cullera contra el porter que bloca penalitza (i supera el que es fa gran)', () => {
    const a = prepara('x_cullera', 'k_bloca', 70); avalua(a); const b = prepara('x_cullera', 'k_desvia', 70); avalua(b); const c = prepara('x_cullera', 'k_gran', 70); avalua(c);
    expect(a.vatk).toBeLessThan(b.vatk); expect(b.vatk).toBeLessThan(c.vatk);
  });
});

describe('faltes', () => {
  it("a la 3a falta d'equip fora de l'àrea hi ha lliure directe", () => {
    nou(1); const def = state.teams[0].players[1]; def.x = 10; def.y = 20; state.teams[0].fouls = 2;
    const d: any = { def, att: state.teams[1].players[1], defAct: 'd_entrada' };
    decideixFalta(d); expect(state.teams[0].fouls).toBe(3); expect(d.after).toBe('free');
  });
  it('una falta dins de la pròpia àrea és penal', () => {
    nou(1); const def = state.teams[0].players[1]; def.x = 10; def.y = 35; state.teams[0].fouls = 0;
    const d: any = { def, att: state.teams[1].players[1], defAct: 'd_entrada' };
    decideixFalta(d); expect(d.after).toBe('penal');
  });
});

describe('ritme pausat (Captain Tsubasa III)', () => {
  it('el rellotge baixa de segon en segon (continu) i cada part marca 25 minuts i dura 2 minuts reals', () => {
    nou(1); expect(state.clock).toBe(1500); const abans = state.clock; state.duelCool = 99; state.patinaT = -1e9;   // cap duel (tampoc amb un rival a tocar)
    for (let i = 0; i < 60 * 5; i++) { if (state.mode === 'PATINATGE') pasPartit(1 / 60); }
    expect(abans - state.clock).toBeCloseTo(62.5, 0);
  });
  it("la FRZ baixa en patinar i es recupera quan el jugador s'atura", () => {
    nou(1); state.duelCool = 99; const c = state.ctrl; state.target = { x: c.x, y: c.y - 8 };
    const f0 = c.stamina; for (let i = 0; i < 120; i++) pasPartit(1 / 60);
    expect(c.stamina).toBeLessThan(f0);
  });
  it("després de rebre la bola no s'obre cap duel durant pickup_cool", () => {
    nou(1); const p = state.teams[0].players[2]; state.duelCool = 0;
    donaBola(p);
    expect(state.duelCool).toBeGreaterThanOrEqual(CONFIG.pickup_cool.value);
  });
});

describe('xuts que van fora', () => {
  it('un xut poc precís de lluny pot anar fora', () => {
    let fora = 0;
    for (let llavor = 1; llavor <= 60; llavor++) {
      nou(1); setSeed(llavor); CONFIG.variance.value = 0;
      const att = state.teams[0].players[2]; att.stats.PAS = 10; att.stats.XUT = 60; att.stamina = att.maxStamina; att.x = 10; att.y = 26; state.teams[1].players[0].stamina = 500;
      const d: any = { kind: 'shot', att, def: state.teams[1].players[0], atkAct: 'x_slap', defAct: 'k_bloca', special: null, phase: 1 };
      avalua(d); if (d.res === 'fora') fora++;
    }
    expect(fora).toBeGreaterThan(0);
  });
  it('la pilota que surt fora queda solta dins de la pista i rebota a la tanca', () => {
    nou(1); const att = state.teams[0].players[2], def = state.teams[1].players[0];
    resultatXut({ att, def, atkAct: 'x_slap', res: 'fora' } as any);
    expect(state.ball.carrier).toBeNull();
    for (let i = 0; i < 300; i++) { pasPartit(1 / 60); expect(state.ball.y).toBeGreaterThanOrEqual(0); expect(state.ball.y).toBeLessThanOrEqual(40); }
  });
});

describe('energia (FRZ)', () => {
  it('amb 0 de FRZ sempre queda alguna opció disponible a tots els menús', () => {
    nou(1); const a = state.teams[0].players[2], r = state.teams[1].players[1], k = state.teams[0].players[0];
    for (const p of state.players) p.stamina = 0; a.x = 10; a.y = 20; r.x = 10.5; r.y = 20.5;
    const lliures = (m: any) => m.items.filter((i: any) => i.enabled !== false).length;
    expect(lliures(menuAtac({ att: a, def: r, manual: true, special: null }))).toBeGreaterThan(0);
    expect(lliures(menuAtac({ att: a, def: null, manual: true, special: null }))).toBeGreaterThan(0);
    expect(lliures(menuDefensa({ att: r, def: a, atkAct: 'regat' }))).toBeGreaterThan(0);
    expect(lliures(menuPorter({ att: r, def: k, atkAct: 'x_ras' }))).toBeGreaterThan(0);
  });
});

describe('narració: una jugada es veu sencera sense esperar cap clic', () => {
  it('tots els beats, el del resultat inclòs, avancen sols i la jugada salta sola al patinatge', () => {
    nou(1); const att = state.teams[0].players[2], def = state.teams[1].players[1]; state.duelCool = 0;
    iniciaDuel(att, def, false); state.duel.atkAct = 'regat'; state.duel.kind = 'dribble'; atacantDecideix(state.duel);
    expect(state.mode).toBe('CINEMATICA'); expect(state.cine.beat).toBe(0);
    for (let i = 0; i < 900 && state.mode === 'CINEMATICA'; i++) pasPartit(1 / 60);   // sense cap clic
    expect(state.mode).toBe('PATINATGE'); expect(state.cine).toBeNull();
  });
  it('un clic al beat del resultat el salta', () => {
    for (let ll = 1; ll < 50; ll++) {   // una llavor amb un regat net (sense embolicada ni falta, que obren una altra escena)
      nou(1); setSeed(ll); const att = state.teams[0].players[2], def = state.teams[1].players[1]; state.duelCool = 0;
      iniciaDuel(att, def, false); state.duel.atkAct = 'regat'; state.duel.kind = 'dribble'; atacantDecideix(state.duel);
      if (state.cine?.d && state.cine.d.res !== 'embolicada' && !state.cine.d.foul) break;
    }
    for (let i = 0; i < 600 && state.cine && state.cine.beat < state.cine.nBeats - 1; i++) pasPartit(1 / 60);
    expect(state.cine.beat).toBe(state.cine.nBeats - 1); avancaCinematica(); expect(state.mode).toBe('PATINATGE');
  });
});

describe('passada: el company es tria al mapa', () => {
  it('amb diversos companys no s\'obre cap llista: s\'espera que es toqui un company', () => {
    nou(1); const att = state.teams[0].players[2], def = state.teams[1].players[1]; state.duelCool = 0;
    iniciaDuel(att, def, false); const d = state.duel; const piles = state.menu.stack.length;
    alTriarAtac(d)('passada_forcada');
    expect(state.eligeixCompany).toBeTruthy(); expect(state.menu.stack.length).toBe(piles);
    const company = state.teams[0].players.find((p: any) => p !== att && !p.keeper && !p.bench);
    triaCompany(company);
    expect(state.eligeixCompany).toBeNull(); expect(d.target).toBe(company); expect(state.mode).toBe('CINEMATICA');
  });
});

describe('narració de faltes i passades', () => {
  it('una falta en una passada es narra com a falta, sense targeta (R6)', () => {
    nou(1); const att = state.teams[0].players[2], def = state.teams[1].players[1], tg = state.teams[0].players[3];
    const d: any = { kind: 'pass', att, def, target: tg, atkAct: 'p_rasa', defAct: 'd_entrada', foul: true, win: false };
    const frases = guio(d); expect(frases[3]).toContain('Falta'); expect(frases[3]).not.toContain('TARGETA');
  });
  it('sense companys a la pista, Passar queda desactivat', () => {
    nou(1); const att = state.teams[0].players[2];
    for (const p of state.teams[0].players) if (p !== att) p.out = true;
    const d: any = { att, def: null, manual: true, kind: 'attack' };
    const it = menuAtac(d).items.find((x: any) => x.label === 'Passar');
    expect(it).toBeTruthy(); expect(it.enabled).toBe(false);
  });
});

describe('passades tallades mentre viatgen', () => {
  it('un rival sobre la trajectòria és el defensor de la passada i no pot fer falta', () => {
    nou(1); const att = state.teams[0].players[2], tg = state.teams[0].players[3], riv = state.teams[1].players[2];
    att.x = 10; att.y = 30; tg.x = 10; tg.y = 14; riv.x = 10.5; riv.y = 22;
    for (const p of state.teams[1].players) if (p !== riv) { p.x = 1; p.y = 2; } // la resta de rivals, lluny de la trajectòria
    expect(rivalTallaPassada(att, tg, 2.2)).toBe(riv);
    riv.x = 18; expect(rivalTallaPassada(att, tg, 2.2)).not.toBe(riv);
  });
  it('en iniciar la passada el tallador queda com a defensor', () => {
    nou(1); const att = state.teams[0].players[2], tg = state.teams[0].players[3], riv = state.teams[1].players[2];
    att.x = 10; att.y = 30; tg.x = 10; tg.y = 14; riv.x = 10.5; riv.y = 22;
    for (const p of state.teams[1].players) if (p !== riv) { p.x = 1; p.y = 2; }
    const d: any = { kind: 'pass', att, def: null, target: tg, atkAct: 'p_rasa', special: null, phase: 1, manual: false };
    state.duel = d; atacantDecideix(d);
    expect(d.def).toBe(riv); expect(d.intercepta).toBe(true); expect(d.foul).toBeFalsy();
  });
});

describe('bully (faceoff)', () => {
  it('un bully col·loca dos jugadors cara a cara, para el joc i dona la bola a un dels dos', () => {
    nou(1); iniciaBully(10, 20);
    expect(state.mode).toBe('CINEMATICA'); expect(state.cine.kind).toBe('banner');
    const f = state.cine.despres; state.cine = null; f();
    expect(state.cine.kind).toBe('bully');   // minijoc: el jugador prem el botó
    for (let i = 0; i < 20; i++) bullyToc();
    expect(state.cine.toc).toBeGreaterThan(0.9);
    for (let i = 0; i < 600 && state.cine.kind === 'bully'; i++) { bullyToc(); pasCinematica(1 / 60); }
    expect(state.ball.carrier).toBeTruthy(); expect(state.ball.carrier.team).toBe(0);   // prement molt, guanya el jugador
    expect(state.cine.clau).toBe('bullyGuanyat');
  });
  it('sense prémer, el rival guanya el bully', () => {
    nou(1); iniciaBully(10, 20); const f = state.cine.despres; state.cine = null; f();
    for (let i = 0; i < 900 && state.cine.kind === 'bully'; i++) pasCinematica(1 / 60);
    expect(state.ball.carrier.team).toBe(1); expect(state.cine.clau).toBe('bullyPerdut');
  });
  it('una aturada del porter amb bully no dona la bola al porter', () => {
    nou(1); const att = state.teams[0].players[2], porter = state.teams[1].players[0];
    const d: any = { kind: 'shot', att, def: porter, atkAct: 'x_ras', defAct: 'k_bloca', res: 'save', bully: true, win: false };
    resultatXut(d);
    expect(state.mode).toBe('CINEMATICA'); expect(state.ball.carrier).toBeNull();
  });
  it('un regat gairebé empatat queda embolicat (sense guanyador ni falta)', () => {
    nou(1); CONFIG.variance.value = 0; CONFIG.bully_embolic.value = 1;
    const att = state.teams[0].players[2], def = state.teams[1].players[1];
    const d: any = { kind: 'dribble', att, def, atkAct: 'regat', defAct: 'd_marcatge', special: null, phase: 1 };
    try { avalua(d); expect(d.res).toBe('embolicada'); expect(d.win).toBe(false); } finally { CONFIG.bully_embolic.value = 0.04; }
  });
});

describe("pilota en vol: la narració no atura l'escena", () => {
  it("un xut avança sol pla a pla; un clic salta al resultat i el resultat va sol", () => {
    nou(1); const att = state.teams[0].players[2]; state.duelCool = 0;
    iniciaDuel(att, state.teams[1].players[0], false); state.duel.atkAct = 'x_ras'; state.duel.kind = 'shot'; atacantDecideix(state.duel);
    const plans = state.cine.d.plans;
    expect(state.cine.kind).toBe('shot'); expect(state.cine.nBeats).toBe(plans.length); expect(plans.length).toBeGreaterThan(5); state.cine.d.res = 'save';
    for (let b = 0; b < plans.length - 1; b++) {
      const pl = beatPla('shot', b, finalAuto(state.cine), state.cine.d);
      expect(state.cine.beat).toBe(b); expect(pl.auto).toBe(true); expect(pl.dur).toBeCloseTo(plans[b].dur, 5);
      for (let t = 0; t < pl.dur + 0.05; t += 1 / 60) pasPartit(1 / 60);
    }
    expect(state.cine.beat).toBe(plans.length - 1); expect(plans[plans.length - 1].pla).toBe('resultat');
    for (let i = 0; i < 900 && state.mode === 'CINEMATICA'; i++) pasPartit(1 / 60);
    expect(state.mode).not.toBe('CINEMATICA');                                              // el resultat no espera cap clic
  });
  it("un clic durant un xut només completa la frase: no salta cap pla", () => {
    nou(1); const att = state.teams[0].players[2]; state.duelCool = 0;
    iniciaDuel(att, state.teams[1].players[0], false); state.duel.atkAct = 'x_ras'; state.duel.kind = 'shot'; atacantDecideix(state.duel);
    const b0 = state.cine.beat; avancaCinematica(); expect(state.cine.beat).toBe(b0); expect(state.cine.forcaText).toBe(true);
  });
  it("el botó SALTA porta un xut al pla del resultat, i un altre SALTA acaba la jugada", () => {
    for (let ll = 1; ll < 50; ll++) {   // una llavor sense gol (el gol obre la celebració)
      nou(1); setSeed(ll); const att = state.teams[0].players[2]; state.duelCool = 0;
      iniciaDuel(att, state.teams[1].players[0], false); state.duel.atkAct = 'x_ras'; state.duel.kind = 'shot'; atacantDecideix(state.duel);
      if (state.cine?.d && state.cine.d.res !== 'goal' && state.cine.d.res !== 'anul') break;
    }
    const res = state.cine.d.plans.findIndex((q: any) => q.pla === 'resultat');
    saltaCinematica(); expect(state.cine.beat).toBe(res); expect(state.mode).toBe('CINEMATICA');
    saltaCinematica(); expect(state.mode).not.toBe('CINEMATICA');
  });
  it("el botó SALTA acaba la celebració del gol", () => {
    nou(1); golMarcat(0, false); expect(state.cine.kind).toBe('goal');
    saltaCinematica(); pasPartit(1 / 60);
    expect(state.cine === null || state.cine.kind !== 'goal').toBe(true);
  });
  it("la celebració del gol avança sola fins al nom del golejador i només espera el clic per reprendre el joc", () => {
    nou(1); golMarcat(0, false); expect(state.cine.kind).toBe('goal');
    avancaCinematica(); expect(state.cine.clicat).toBeFalsy();   // massa d'hora: el clic no salta la celebració
    for (let i = 0; i < 60 * 30; i++) pasPartit(1 / 60);   // 30 s sense clic: es queda mostrant el nom
    expect(state.cine && state.cine.kind).toBe('goal'); expect(state.cine.clicat).toBeFalsy();
    avancaCinematica(); pasPartit(1 / 60);
    expect(state.cine === null || state.cine.kind !== 'goal').toBe(true);
  });
  it('amb plans_xut a 0, el xut torna als 5 beats antics', () => {
    const v = CONFIG.plans_xut.value; CONFIG.plans_xut.value = 0;
    try {
      nou(1); const att = state.teams[0].players[2]; state.duelCool = 0;
      iniciaDuel(att, state.teams[1].players[0], false); state.duel.atkAct = 'x_ras'; state.duel.kind = 'shot'; atacantDecideix(state.duel);
      expect(state.cine.d.plans).toBeFalsy(); expect(state.cine.nBeats).toBe(5);
    } finally { CONFIG.plans_xut.value = v; }
  });
  it('si la pilota queda viva (rebot o fora) el resultat avança sol i el joc continua', () => {
    nou(1); const att = state.teams[0].players[2]; state.duelCool = 0;
    iniciaDuel(att, state.teams[1].players[0], false); state.duel.atkAct = 'x_ras'; state.duel.kind = 'shot'; atacantDecideix(state.duel);
    state.cine.d.res = 'rebound'; expect(finalAuto(state.cine)).toBe(true); expect(beatPla('shot', 4, true).auto).toBe(true);
  });
  it('cap beat de les jugades espera clic (el resultat tampoc)', () => {
    expect([0, 1, 2, 3].map(b => beatPla('pass', b, true).auto)).toEqual([true, true, true, true]);
    expect([0, 1, 2, 3].map(b => beatPla('dribble', b, true).auto)).toEqual([true, true, true, true]);
    expect([0, 1, 2].map(b => beatPla('sacada', b).auto)).toEqual([false, true, true]); // la sacada només espera UN clic (per començar)
  });
});

describe('sacada oficial', () => {
  it("l'inici espera un únic clic; la passada i el control van sols i el jugador passa a controlar-lo", () => {
    nou(1); sacadaOficial(0, 'inici');
    expect(state.mode).toBe('CINEMATICA'); expect(state.cine.kind).toBe('sacada'); expect(state.cine.nBeats).toBe(3);
    const sacador = state.cine.d.att, mate = state.cine.d.target;
    expect(mate).not.toBe(sacador); expect(mate.team).toBe(sacador.team);
    for (let i = 0; i < 600; i++) pasPartit(1 / 60);
    expect(state.cine.beat).toBe(0);                              // sense clic no comença
    state.cine.complet = true; avancaCinematica();                // l'únic clic
    for (let i = 0; i < 900 && state.mode === 'CINEMATICA'; i++) pasPartit(1 / 60);
    expect(state.mode).toBe('PATINATGE'); expect(state.ball.carrier.team).toBe(sacador.team);
    expect(state.ball.carrier).toBe(mate); expect(state.ctrl).toBe(mate);                 // la rep el company (no el sacador) i l'usuari el controla
    expect(Math.hypot(sacador.x - mate.x, sacador.y - mate.y)).toBeGreaterThan(5.5);      // el sacador ja no surt a la vista
    expect(Math.sin(mate.hd)).toBeLessThan(-0.99);                                         // mira cap a la porteria rival (l'equip 0 ataca cap a y = 0)
  });
  it('després d\'un gol, treu l\'equip que l\'ha encaixat, també amb cinemàtica', () => {
    nou(1); const f = state.teams[0]; golMarcat(0, false); const despres = state.cine.despres; state.cine = null; despres();
    expect(state.mode).toBe('CINEMATICA'); expect(state.cine.kind).toBe('sacada'); expect(state.cine.d.att.team).toBe(1); void f;
  });
});

describe('regat guanyat', () => {
  it("el jugador continua cap a la porteria rival, encara que l'usuari hagués tocat un destí enrere", () => {
    nou(1); const att = state.teams[0].players[2], def = state.teams[1].players[1];
    state.ctrl = att; state.target = { x: 10, y: att.y + 9 }; att.vy = 5.5; donaBola(att);
    aplicaResultat({ kind: 'dribble', att, def, atkAct: 'sig_arnau', win: true, foul: false, special: null, res: 'win' } as any);
    expect(state.target).toBeNull(); expect(att.vy).toBeLessThan(0); // l'equip 0 ataca cap a y = 0
    const rival = state.teams[1].players[2]; rival.vy = -4;
    aplicaResultat({ kind: 'dribble', att: rival, def: att, atkAct: 'regat', win: true, foul: false, special: null, res: 'win' } as any);
    expect(rival.vy).toBeGreaterThan(0); // l'equip 1 ataca cap a y = 40
  });
});

describe('equipacions fixes', () => {
  it("l'Alpicat juga amb la titular i la Llista Grisa de gris", () => {
    expect(kitPropi(COLORS_PER_DEFECTE)).toMatchObject({ shirt: KITS.home.shirt, shorts: KITS.home.shorts, sock: KITS.home.sock, trim: '#ffffff', keeper: KITS.home.keeper });
    nou(1); expect(state.teams[0].kit).toMatchObject({ shirt: KITS.home.shirt }); expect(state.teams[1].kit).toMatchObject({ shirt: KITS.rival.shirt, keeper: KITS.rival.keeper });
  });
});

describe("recolorat de l'equipació dels sprites (colors clau)", () => {
  const px = (...c: number[][]) => new Uint8ClampedArray(c.flatMap(x => [...x, 255]));
  const colors = { shirt: '#2d6cdf', shorts: '#f4f1ea', sock: '#f2c200', keeper: '#24b070' };
  it('canvia cada color clau pel triat, conserva el to d\'ombra i no toca pell, fusta, negre ni blanc', () => {
    const d = px([255, 0, 255], [178, 0, 178], [0, 255, 255], [255, 255, 0], [0, 255, 0], [240, 200, 160], [200, 146, 74], [20, 18, 31], [255, 255, 255]);
    recolorEquip(d, colors);
    expect([d[0], d[1], d[2]]).toEqual([0x2d, 0x6c, 0xdf]);                          // magenta pur → samarreta triada
    expect(d[4]).toBeLessThan(0x2d); expect(d[6]).toBeLessThan(0xdf); expect(d[6]).toBeGreaterThan(0x80); // ombra: mateix color, més fosc
    expect([d[8], d[9], d[10]]).toEqual([0xf4, 0xf1, 0xea]);                          // cian pur → pantalons
    expect([d[12], d[13], d[14]]).toEqual([0xf2, 0xc2, 0x00]);                        // groc pur → mitgetes
    expect([d[16], d[17], d[18]]).toEqual([0x24, 0xb0, 0x70]);                        // verd pur → samarreta del porter
    for (const k of [5, 6, 7, 8]) { const o = k * 4; expect([d[o], d[o + 1], d[o + 2]]).toEqual([[240, 200, 160], [200, 146, 74], [20, 18, 31], [255, 255, 255]][k - 5]); }
  });
  it("els guants blau marí del PNG es tornen negres (neutres i foscos), sigui quin sigui el color de l'equipació", () => {
    const d = px([30, 50, 100], [20, 36, 70], [60, 90, 150]);                          // blau marí: ombra, base i llum del guant
    recolorEquip(d, colors);
    for (let k = 0; k < 3; k++) { const o = k * 4; expect(d[o]).toBe(d[o + 1]); expect(d[o + 1]).toBe(d[o + 2]); expect(d[o]).toBeLessThan(70); }
    expect(d[0]).toBeGreaterThan(d[4]);                                                // conserva les ombres: la llum és més clara que l'ombra
  });
  it("amb hair el cabell canvia; la pell (fins i tot amb skin), la fusta de l'estic i el contorn no es toquen (la pell recolorada feia taques)", () => {
    const d = px([40, 33, 27], [251, 173, 101], [149, 116, 85], [240, 192, 112], [13, 8, 7]);   // cabell · pell · ombra de pell · fusta de l'estic · contorn
    recolorEquip(d, { ...colors, hair: '#d9a441', skin: '#f7c9a0' });
    expect(d[0]).toBeGreaterThan(d[2]); expect(d[0]).toBeGreaterThan(100);                      // cabell ros (vermell > blau i prou clar)
    expect([d[4], d[5], d[6]]).toEqual([251, 173, 101]);                                        // pell base: intacta
    expect([d[8], d[9], d[10]]).toEqual([149, 116, 85]);                                        // ombra de pell: intacta
    expect([d[12], d[13], d[14]]).toEqual([240, 192, 112]);                                     // la fusta de l'estic queda igual
    expect([d[16], d[17], d[18]]).toEqual([13, 8, 7]);                                          // el contorn queda igual
    const sense = px([40, 33, 27], [251, 173, 101]); recolorEquip(sense, colors);
    expect([sense[0], sense[1], sense[2], sense[4], sense[5], sense[6]]).toEqual([40, 33, 27, 251, 173, 101]);   // sense hair/skin res no canvia
  });
  it('detecta bé el to', () => { expect(Math.round(hsv(255, 0, 255)[0])).toBe(300); expect(Math.round(hsv(0, 255, 255)[0])).toBe(180); expect(Math.round(hsv(255, 255, 0)[0])).toBe(60); });
});

describe('passada guanyada', () => {
  it('en acabar la jugada la pilota és al company receptor (on l\'ha vist la cinemàtica)', () => {
    nou(1); const att = state.teams[0].players[2], tg = state.teams[0].players[3]; state.duelCool = 0; donaBola(att);
    const x = tg.x, y = tg.y;
    aplicaResultat({ kind: 'pass', att, def: null, target: tg, atkAct: 'p_rasa', win: true, foul: false, special: null, res: 'win' } as any);
    expect(state.ball.carrier).toBe(tg); expect(tg.x).toBe(x); expect(tg.y).toBe(y); expect(state.mode).toBe('PATINATGE');
  });
});

describe('pilota solta i orientació', () => {
  it("amb pilota solta i un rival a prop s'obre el duel per la pilota amb les opcions; sense rival a prop no", () => {
    nou(1); sacadaOficial(0, 'inici'); state.cine = null; state.mode = 'PATINATGE'; state.duelCool = 0;
    const meu = state.teams[0].players[2], rival = state.teams[1].players[2], b = state.ball;
    b.carrier = null; b.recv = null; b.vx = b.vy = 0; b.x = 10; b.y = 20; meu.x = 10; meu.y = 21; meu.stun = 0; meu.noPick = 0; state.ctrl = meu;
    for (const q of state.teams[1].players) { q.x = 2; q.y = 35; q.stun = 0; q.noPick = 0; }
    rival.x = 14; rival.y = 20;
    comprovaPilotaSolta(); expect(state.mode).toBe('PATINATGE');                         // el rival és massa lluny
    rival.x = 11.5; comprovaPilotaSolta();
    expect(state.mode).toBe('DUEL'); expect(state.duel.att).toBe(meu); expect(state.duel.def).toBe(rival);
    expect(menuActual().items.map((i: any) => i.label)).toEqual(['Lluita la pilota', 'Arriba primer', 'Deixa-ho']);
  });
  it("contra una passada rival en vol apareix l'opció d'interceptar-la, i qui guanya es queda la pilota", () => {
    nou(1); state.cine = null; state.mode = 'PATINATGE'; state.duelCool = 0;
    const meu = state.teams[0].players[2], rival = state.teams[1].players[2], rec = state.teams[1].players[3], b = state.ball;
    b.carrier = null; b.recv = rec; b.x = 10; b.y = 20; meu.x = 10; meu.y = 21; rival.x = 11; rival.y = 20; state.ctrl = meu; meu.noPick = rival.noPick = 0; meu.stun = rival.stun = 0;
    comprovaPilotaSolta(); expect(state.duel.pas).toBe(true);
    expect(menuPilota(state.duel).items.map((i: any) => i.label)).toContain('Intercepta la passada');
    CONFIG.variance.value = 0; meu.stats.ENT = meu.stats.BLQ = 99; resolPilota(state.duel, 'intercepta');
    expect(state.mode).toBe('CINEMATICA'); expect(state.cine.d.plans.map((q: any) => q.pla)).toEqual(['pilota_busca', 'pilota_disputa', 'resultat']);   // la pilota solta es resol amb una cinemàtica curta
    for (let i = 0; i < 2000 && state.mode === 'CINEMATICA'; i++) pasPartit(1 / 60);
    expect(state.mode).toBe('PATINATGE'); expect(state.ball.carrier).toBe(meu); expect(state.duelCool).toBeGreaterThan(0);
  });
  it("qui recupera la pilota queda encarat cap a la porteria rival i el portador no es gira en moure's enrere", () => {
    nou(1); const a = state.teams[0].players[2], r = state.teams[1].players[2];
    a.hd = 0; donaBola(a); expect(Math.sin(a.hd)).toBeLessThan(-0.99);                  // l'equip 0 ataca cap a y = 0
    r.hd = 0; donaBola(r); expect(Math.sin(r.hd)).toBeGreaterThan(0.99);                 // l'equip 1 ataca cap a y = 40
    donaBola(a); a.vx = 0; a.vy = 4; pasPartit(1 / 60); expect(Math.sin(a.hd)).toBeLessThan(-0.99);
  });
});

describe('recolorEquip: guants dels jugadors de camp', () => {
  it('els guants de blau pur de l\'art manga agafen el color triat i sense color queden negres', () => {
    const a = new Uint8ClampedArray([0, 0, 255, 255]); recolorEquip(a, { shirt: '#d7263d', shorts: '#15151c', sock: '#15151c' }); expect(Math.max(a[0], a[1], a[2])).toBeLessThan(80);
    const b = new Uint8ClampedArray([0, 0, 255, 255]); recolorEquip(b, { shirt: '#d7263d', shorts: '#15151c', sock: '#15151c', gloves: '#f2c200' }); expect(b[0]).toBeGreaterThan(200); expect(b[2]).toBeLessThan(10);
  });
  const blau = (): Uint8ClampedArray => new Uint8ClampedArray([30, 50, 120, 255]);   // blau marí dels guants (to ~222°, sat ~0,75, valor ~0,47)
  it('sense color triat els guants es veuen negres; amb color triat agafen aquest color', () => {
    const a = blau(); recolorEquip(a, { shirt: '#2d6cdf', shorts: '#f4f1ea', sock: '#f2c200' }); expect(Math.max(a[0], a[1], a[2])).toBeLessThan(60);
    const b = blau(); recolorEquip(b, { shirt: '#2d6cdf', shorts: '#f4f1ea', sock: '#f2c200', gloves: '#d7263d' }); expect(b[0]).toBeGreaterThan(b[1] * 2); expect(b[0]).toBeGreaterThan(150);
  });
});

describe('recolorEquip: ombra de les mitgetes', () => {
  it("l'ombra fosca (groc oliva) de les mitgetes segueix el color triat i no queda groguenca", () => {
    const a = new Uint8ClampedArray([70, 60, 5, 255]);   // ombra de les mitgetes: to ~52°, saturació ~0,93, valor ~0,27... i una més fosca
    const b = new Uint8ClampedArray([40, 36, 4, 255]);   // to ~54°, valor ~0,16
    recolorEquip(a, { shirt: '#d7263d', shorts: '#15151c', sock: '#15151c' }); recolorEquip(b, { shirt: '#d7263d', shorts: '#15151c', sock: '#15151c' });
    expect(Math.max(a[0], a[1], a[2])).toBeLessThan(40); expect(Math.max(b[0], b[1], b[2])).toBeLessThan(30);
  });  it("l'ombra mitjana (to ~40°) de les mitgetes també es recolora", () => {
    const a = new Uint8ClampedArray([88, 72, 40, 255]); recolorEquip(a, { shirt: '#d7263d', shorts: '#15151c', sock: '#15151c' }); expect(Math.max(a[0], a[1], a[2])).toBeLessThan(40);
  });  it("el groc d'ombra saturat (to ~42°) de les mitgetes es recolora i el taronja dels patins passa a negre", () => {
    const a = new Uint8ClampedArray([200, 140, 0, 255]); recolorEquip(a, { shirt: '#d7263d', shorts: '#15151c', sock: '#15151c' }); expect(Math.max(a[0], a[1], a[2])).toBeLessThan(60);
    const b = new Uint8ClampedArray([240, 110, 0, 255]); recolorEquip(b, { shirt: '#d7263d', shorts: '#15151c', sock: '#15151c' }); expect(Math.max(b[0], b[1], b[2])).toBeLessThan(80);
  });
});
