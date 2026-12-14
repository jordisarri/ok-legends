// Proves de ritme i de resultats per a l'escena: temps de gràcia per patinar sense interrupcions (duel automàtic
// només de cara i IA que no pressiona de seguida), xuts que van fora i rebota a la tanca del fons, passada tallada
// (interceptor) i aturada del porter amb el braç o amb la cama.
import { describe, expect, it } from 'vitest';
import { CONFIG, setSeed, state } from '../../src/core/rt';
import { canviaControl, actualitzaControl, nouPartit, pasPartit, donaBola, aplicaResultat, resultatXut, comprovaDuel, atacantDecideix } from '../../src/core/MatchEngine';
import { avalua } from '../../src/core/DuelResolver';
import { tancaMenu } from '../../src/core/MenuModels';
import './sense-guio';

const VARIANCE0 = CONFIG.variance.value;
const nou = (llavor = 1): void => { CONFIG.variance.value = VARIANCE0; setSeed(llavor); nouPartit(); };

/** Deixa el partit en patinatge amb el portador de l'usuari al mig de la pista i els rivals lluny. */
function escenari() {
  nou(1);
  const c = state.teams[0].players[2];
  for (const q of state.teams[1].players) { if (q.keeper) continue; q.x = 2; q.y = 38; q.vx = q.vy = 0; q.stun = 0; q.noPick = 0; }
  for (const q of state.teams[0].players) { if (q === c || q.keeper) continue; q.x = 18; q.y = 30; }
  c.x = 10; c.y = 20; c.vx = c.vy = 0; c.stun = 0;
  donaBola(c); state.ctrl = c; state.target = null; state.mode = 'PATINATGE';
  return { c, r: state.teams[1].players[2] };
}

describe('1. patinar uns segons sense haver de fer cap acció', () => {
  it("sense gràcia: en rebre la pilota amb un rival a 1,5 m el menú s'obre a l'instant", () => {
    const { c, r } = escenari(); state.duelCool = 0; state.gracia = 0; r.x = 10; r.y = 18.5;
    comprovaDuel(); expect(state.mode).toBe('DUEL'); expect(state.duel.att).toBe(c); expect(state.duel.def).toBe(r);
  });
  it("amb dos rivals a l'abast el duel és amb el de l'esquerra (menys avançat) i el segon surt a la cinemàtica (def2)", () => {
    const { c, r } = escenari(); state.duelCool = 0; state.gracia = 0;
    const r2 = state.teams[1].players[1]; r.x = 10; r.y = c.y + 1.5; r2.x = 10; r2.y = c.y - 1.5;   // l'usuari ataca cap a y petites: r és el menys avançat
    comprovaDuel(); expect(state.mode).toBe('DUEL'); expect(state.duel.def).toBe(r); expect(state.duel.def2).toBe(r2);
  });
  it("un rival a prop obre el duel automàtic vingui d'on vingui (davant, costat o darrere); un de lluny, no", () => {
    const { r } = escenari(); state.gracia = 0; state.duelCool = 0;
    r.x = 16; r.y = 20; comprovaDuel(); expect(state.mode).toBe('PATINATGE');              // a 6 m: massa lluny
    for (const [x, y] of [[12, 20], [10, 22], [10.6, 18.2]]) {                              // lateral, darrere i davant
      state.mode = 'PATINATGE'; state.duel = null; state.menu = null; state.duelCool = 0; r.x = x; r.y = y; comprovaDuel(); expect(state.mode).toBe('DUEL');
    }
  });
  it("quan el portador és el rival i un jugador de l'usuari li toca, s'obre el duel (menú de defensa) sense esperar que miri cap a ell", () => {
    const { c, r } = escenari(); state.gracia = 0; state.duelCool = 0;
    donaBola(r); state.gracia = 0; state.duelCool = 0; r.stun = c.stun = 0; r.x = 10; r.y = 20; c.x = 10; c.y = 21.5; r.vx = r.vy = 0;
    const v = CONFIG.ai_prob_remat.value; CONFIG.ai_prob_remat.value = 0;   // sense «passa i remata» de la IA: aquí es prova el duel amb qui el marca
    try { comprovaDuel(); } finally { CONFIG.ai_prob_remat.value = v; }
    expect(state.mode).toBe('DUEL'); expect(state.duel.att).toBe(r);
  });
  it("durant la gràcia un rival a tocar obre el menú igualment (passat duel_toc_cool)", () => {
    const { c, r } = escenari(); state.gracia = 3; state.duelCool = 3; state.patinaT = CONFIG.duel_toc_cool.value;
    r.x = 10; r.y = 18.6;                                                                   // a 1,4 m: a tocar
    comprovaDuel(); expect(state.mode).toBe('DUEL'); expect(state.duel.att).toBe(c); expect(state.duel.def).toBe(r);
  });
  it("durant la gràcia un rival a prop però no a tocar no obre el menú", () => {
    const { r } = escenari(); state.gracia = 3; state.duelCool = 3; state.patinaT = 5;
    r.x = 10; r.y = 17.2;                                                                   // a 2,8 m: dins duel_radius, fora de duel_toc_radi
    comprovaDuel(); expect(state.mode).toBe('PATINATGE');
  });
  it("just després d'una jugada (menys de duel_toc_cool patinant) ni un rival a tocar reobre el menú", () => {
    const { r } = escenari(); state.gracia = 3; state.patinaT = 0;
    r.x = 10; r.y = 18.6; comprovaDuel(); expect(state.mode).toBe('PATINATGE');
  });
  it('després de cada jugada hi ha temps de gràcia (sense duels automàtics)', () => {
    const { c } = escenari(); state.gracia = 0;
    aplicaResultat({ kind: 'dribble', att: c, def: state.teams[1].players[1], atkAct: 'regat', win: true, foul: false, special: null } as any);
    expect(state.gracia).toBeGreaterThanOrEqual(CONFIG.gracia_jugada_s.value);
    state.gracia = 0; tancaMenu(); expect(state.gracia).toBeGreaterThanOrEqual(CONFIG.gracia_jugada_s.value); // tancar el menú (Avançar) també
  });
  it('durant la gràcia la IA no pressiona el portador de l\'usuari', () => {
    const corre = (gracia: number) => {
      const { c, r } = escenari(); state.gracia = gracia; state.duelCool = gracia > 0 ? 99 : 0;           // duelCool alt: aquí només es mira el moviment
      r.x = 10; r.y = 16.5; c.y = 20;
      for (let i = 0; i < 60; i++) { pasPartit(1 / 60); c.x = 10; c.y = 20; c.vx = c.vy = 0; }
      return Math.hypot(r.x - c.x, r.y - c.y);
    };
    expect(corre(10)).toBeGreaterThan(corre(0) + 0.3);
  });
});

describe('canvi de jugador controlat en defensa', () => {
  it('amb el rival amb pilota, es controla el defensor que és davant (cap a la porteria pròpia) abans que un de més proper però superat', () => {
    nou(1); const r = state.teams[1].players[2]; donaBola(r); r.x = 10; r.y = 20;
    const [a, b] = state.teams[0].players.filter((q: any) => !q.keeper);
    for (const q of state.teams[0].players) { if (q !== a && q !== b && !q.keeper) { q.x = 1; q.y = 2; } }
    a.x = 10; a.y = 18.5; b.x = 10; b.y = 24; state.ctrl = null; state.dit = false;   // a és més a prop però ja ha estat superat (darrere el portador); b és davant
    actualitzaControl(); expect(state.ctrl).toBe(b);
  });
  it('el canvi manual passa al següent i l\'automàtic no el desfà de seguida', () => {
    nou(1); const r = state.teams[1].players[2]; donaBola(r); r.x = 10; r.y = 20; actualitzaControl(); const abans = state.ctrl;
    canviaControl(); expect(state.ctrl).not.toBe(abans); const triat = state.ctrl; actualitzaControl(); expect(state.ctrl).toBe(triat);
  });
});

describe('2. xut fora: rebota a la tanca del fons i torna viva al joc', () => {
  it('la probabilitat de fora és raonable: entre el 15 % i el 25 % dels xuts no marcats', () => {
    let fora = 0, noGol = 0;
    for (let llavor = 1; llavor <= 600; llavor++) {
      nou(1); setSeed(llavor);
      const eq = llavor % 2, att = state.teams[eq].players[1 + (llavor % 4)], porter = state.teams[1 - eq].players[0]; // tots els jugadors de pista, dels dos equips
      att.x = 10; att.y = eq === 0 ? 3 + 9 : 37 - 9;
      const tir = ['x_ras', 'x_slap', 'x_cullera'][llavor % 3], def = (llavor >> 1) % 2 ? 'k_bloca' : 'k_desvia';
      const d: any = { kind: 'shot', att, def: porter, atkAct: tir, defAct: def, special: null, phase: 1 };
      avalua(d);
      if (d.res !== 'goal' && d.res !== 'anul') { noGol++; if (d.res === 'fora') fora++; }
    }
    const f = fora / noGol;
    expect(f).toBeGreaterThanOrEqual(0.15); expect(f).toBeLessThanOrEqual(0.25);
  });
  it('la probabilitat de fora es pot ajustar a config (fora_base)', () => {
    const b0 = CONFIG.fora_base.value; CONFIG.fora_base.value = 0; const m0 = CONFIG.fora_max.value; CONFIG.fora_max.value = 0;
    try {
      for (let llavor = 1; llavor <= 50; llavor++) {
        nou(1); setSeed(llavor); const att = state.teams[0].players[2]; att.x = 10; att.y = 15;
        const d: any = { kind: 'shot', att, def: state.teams[1].players[0], atkAct: 'x_slap', defAct: 'k_bloca', special: null, phase: 1 };
        avalua(d); expect(d.res).not.toBe('fora');
      }
    } finally { CONFIG.fora_base.value = b0; CONFIG.fora_max.value = m0; }
  });
  it("el resultat 'fora' porta el punt de la tanca on rebota (d.tanca) per a la cinemàtica", () => {
    let d: any = null;
    for (let llavor = 1; llavor <= 200 && !(d && d.res === 'fora'); llavor++) {
      nou(1); setSeed(llavor); const att = state.teams[0].players[2]; att.x = 10; att.y = 18; att.stats.PAS = 20;
      d = { kind: 'shot', att, def: state.teams[1].players[0], atkAct: 'x_slap', defAct: 'k_bloca', special: null, phase: 1 };
      avalua(d);
    }
    expect(d.res).toBe('fora');
    expect(d.tanca.y).toBeLessThan(1);                                                      // tanca del fons de dalt (l'equip 0 ataca cap a y = 0)
    expect(Math.abs(d.tanca.x - 10)).toBeGreaterThan(1.2);                                  // al costat de la porteria, no a la xarxa
    expect(d.tanca.vy).toBeGreaterThan(0);                                                  // torna cap a la pista
  });
  it('la pilota rebota a la tanca del fons i torna al joc viva, sense sacada ni aturada; emet FORA amb la posició', () => {
    nou(1); const att = state.teams[0].players[2], def = state.teams[1].players[0];
    state.fxq = [];
    resultatXut({ att, def, atkAct: 'x_slap', res: 'fora' } as any);
    const b = state.ball;
    expect(b.carrier).toBeNull(); expect(state.mode).toBe('PATINATGE');
    expect(b.y).toBeLessThan(3);                                                            // a la tanca, darrere la línia de gol
    expect(b.vy).toBeGreaterThan(0);                                                        // ja surt cap a la pista
    const e = state.fxq.find((x: any) => x.t === 'FORA');
    expect(e).toBeTruthy(); expect(typeof e.x).toBe('number'); expect(typeof e.y).toBe('number'); expect(e.equip).toBe(0);
    for (let i = 0; i < 60; i++) pasPartit(1 / 60);
    expect(state.ball.y).toBeGreaterThan(3);                                                // la pilota torna a ser a la pista
    expect(state.mode).toBe('PATINATGE'); expect(state.score).toEqual([0, 0]);
  });
  it('també per a un xut del rival cap a la porteria de baix', () => {
    nou(1); const att = state.teams[1].players[2], def = state.teams[0].players[0];
    resultatXut({ att, def, atkAct: 'x_ras', res: 'fora' } as any);
    expect(state.ball.y).toBeGreaterThan(37); expect(state.ball.vy).toBeLessThan(0);
  });
});

describe('3. passada tallada a la línia: interceptor', () => {
  it("si el tallador guanya, d.interceptor és el defensor que la talla", () => {
    nou(1); CONFIG.variance.value = 0;
    const att = state.teams[0].players[2], tg = state.teams[0].players[3], riv = state.teams[1].players[2];
    att.x = 10; att.y = 30; tg.x = 10; tg.y = 14; riv.x = 10.5; riv.y = 22; att.stats.PAS = 1; riv.stats.BLQ = riv.stats.ENT = 99;
    for (const p of state.teams[1].players) if (p !== riv) { p.x = 1; p.y = 2; }
    const d: any = { kind: 'pass', att, def: null, target: tg, atkAct: 'p_rasa', special: null, phase: 1, manual: false };
    state.duel = d; atacantDecideix(d);
    expect(d.intercepta).toBe(true); expect(d.win).toBe(false); expect(d.interceptor).toBe(riv);
  });
});

describe('4. aturada del porter: superfície (estic, guarda, guant o cos)', () => {
  const xut = (atkAct: string, llavor: number, defAct = 'k_bloca') => {
    nou(1); setSeed(llavor);
    const att = state.teams[0].players[2], porter = state.teams[1].players[0];
    att.x = 10; att.y = 10; att.stats.XUT = 1; att.stats.PAS = 99; att.stats.REG = 1;      // xut fluix i precís: el porter la toca
    const d: any = { kind: 'shot', att, def: porter, atkAct, defAct, special: null, phase: 1 };
    avalua(d); return d;
  };
  it('un xut ras es para arran de terra (estic o guarda) i un de cullera (aixecat) amb el guant', () => {
    for (let s = 1; s <= 20; s++) {
      const a = xut('x_ras', s); if (a.res === 'save' || (a.res === 'rebound' && !a.pal)) expect(['estic', 'cama']).toContain(a.parada);
      const b = xut('x_cullera', s); if (b.res === 'save' || (b.res === 'rebound' && !b.pal)) expect(b.parada).toBe('braç');
    }
  });
  it('és determinista amb la llavor i només hi és quan el porter toca la pilota', () => {
    const vistos = new Set<string>();
    for (let s = 1; s <= 40; s++) {
      const a = xut('x_slap', s), b = xut('x_slap', s);
      expect(a.parada).toBe(b.parada); expect(a.alcada).toBe(b.alcada);
      if (a.res === 'save' || (a.res === 'rebound' && !a.pal)) { expect(['braç', 'cama']).toContain(a.parada); vistos.add(a.parada); }
      else expect(a.parada).toBeNull();
    }
    expect(vistos.size).toBe(2);                                                            // la fuetada (mitja alçada) pot anar als dos llocs
  });
  it('fer-se gran para amb el cos i es queda la pilota', () => {
    for (let s = 1; s <= 20; s++) { const a = xut('x_ras', s, 'k_gran'); if (a.res !== 'goal' && a.res !== 'fora') { expect(a.res).toBe('save'); expect(a.parada).toBe('cos'); } }
  });
  it('rebutjar deixa la pilota endavant (rebot) i desviar la treu a la banda o darrere', () => {
    for (let s = 1; s <= 20; s++) {
      const a = xut('x_ras', s, 'k_bloca'); if (a.res !== 'goal' && a.res !== 'fora') { expect(a.res).toBe('rebound'); expect(a.desvia).toBeUndefined(); }
      const b = xut('x_ras', s, 'k_desvia'); if (b.res !== 'goal' && b.res !== 'fora') { expect(b.res).toBe('rebound'); expect(['banda', 'darrere']).toContain(b.desvia); }
    }
  });
});

describe('freqüència de faltes', () => {
  it('una entrada fa falta poques vegades (menys d\'un 25 % dels regats)', () => {
    let faltes = 0; const N = 400;
    for (let i = 0; i < N; i++) {
      nou(1); setSeed(100 + i); const att = state.teams[0].players[2], def = state.teams[1].players[1];   // nouPartit torna a fixar la llavor: es canvia després
      def.x = att.x; def.y = att.y - 1.5;
      const d: any = { kind: 'dribble', att, def, atkAct: 'regat', defAct: 'd_entrada' };
      avalua(d); if (d.foul) faltes++;
    }
    expect(faltes / N).toBeLessThan(0.25);
    expect(faltes).toBeGreaterThan(0);   // però n'hi ha alguna
  });
});

describe('porter: desviar', () => {
  it('una pilota desviada queda lliure, lluny de la boca de gol (banda o darrere la porteria)', () => {
    for (const costat of ['banda', 'darrere']) {
      nou(1); const att = state.teams[0].players[2], kp = state.teams[1].players.find((p: any) => p.keeper);
      att.x = 10; att.y = 30;
      const d: any = { kind: 'shot', att, def: kp, atkAct: 'x_ras', defAct: 'k_desvia', res: 'rebound', desvia: costat, win: false };
      resultatXut(d);
      const b = state.ball; expect(b.carrier).toBeFalsy();
      if (costat === 'banda') expect(Math.abs(b.x - 10)).toBeGreaterThanOrEqual(7);
      else expect(Math.abs(b.x - 10) < 3.5 && (b.y < 3 || b.y > 37)).toBe(true);
    }
  });
  it('les tres accions del porter costen la mateixa energia', async () => {
    const { ACT } = await import('../../src/data/accions');
    expect(ACT.k_bloca.cost).toBe(ACT.k_desvia.cost); expect(ACT.k_gran.cost).toBe(ACT.k_bloca.cost);
    expect([ACT.k_bloca.name, ACT.k_desvia.name, ACT.k_gran.name]).toEqual(['Rebutjar', 'Desviar', 'Fer-se gran']);
  });
});
