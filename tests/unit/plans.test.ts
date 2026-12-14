// Proves dels guions de plans dels xuts (core/Plans.ts + data/plans.json): ordre, durades, ritme i frases del narrador.
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../../src/core/rt';
import { ACT } from '../../src/data/accions';
import { plansXut, plansPassada, plansRegat, plansJugada, plansGol, plansPilota, xutEspecial, duradaTotal } from '../../src/core/Plans';
import { guio } from '../../src/ui/Guio';
import { nombreBeats } from '../../src/core/DuelResolver';
import { setSeed, state } from '../../src/core/rt';
import { nouPartit, pasPartit } from '../../src/core/MatchEngine';

const xut = (act: string, res = 'goal'): any => ({ atkAct: act, res, att: { name: 'Arnau', id: 2, team: 0 }, def: { name: 'Adam', id: 9, team: 1, keeper: true }, kind: 'shot' });

describe('plans del xut', () => {
  it('un xut normal: primer pla del xutador, el cos, el cop, el cel, la cara del porter, el porter i el resultat (menys de 8 s amb gol)', () => {
    const g = plansXut(xut('x_ras')), p = g.map(q => q.pla);
    expect(p[p.length - 1]).toBe('resultat'); expect(duradaTotal(g)).toBeLessThan(8);
    expect(p).toEqual(['cara', 'cos', 'cama', 'silenci', 'insert_bota', 'sorpresa', 'cel', 'porter_cara', 'porter', 'xarxa', 'resultat']);
  });
  it('un xut especial dura més que un de normal i el cos hi dura més', () => {
    setSeed(1); nouPartit(); const n = plansXut(xut('x_ras')), e = plansXut(xut('x_slap'));
    expect(xutEspecial(xut('x_slap'))).toBe(true); expect(xutEspecial(xut('x_ras'))).toBe(false);
    expect(duradaTotal(e)).toBeGreaterThan(duradaTotal(n));
    expect(e.find(q => q.pla === 'cos')!.dur).toBeGreaterThan(n.find(q => q.pla === 'cos')!.dur);
  });
  it('el ritme global multiplica totes les durades i cap pla baixa de 0,3 s', () => {
    const v = CONFIG.plans_ritme.value;
    try {
      CONFIG.plans_ritme.value = 1; const base = duradaTotal(plansXut(xut('x_ras')));
      CONFIG.plans_ritme.value = 2; expect(duradaTotal(plansXut(xut('x_ras')))).toBeCloseTo(base * 2, 5);
      CONFIG.plans_ritme.value = 0.5; for (const q of plansXut(xut('x_ras'))) expect(q.dur).toBeGreaterThanOrEqual(0.3);
    } finally { CONFIG.plans_ritme.value = v; }
  });
  it('el narrador té una frase per pla, buida on no n\'hi ha de nova, i la darrera és el resultat', () => {
    setSeed(1); nouPartit(); const d = xut('x_ras', 'goal'); d.plans = plansXut(d);
    const frases = guio(d);
    expect(frases).toHaveLength(d.plans.length); expect(nombreBeats(d)).toBe(d.plans.length);
    const ip = d.plans.findIndex((q: any) => q.pla === 'porter');
    expect(frases[0]).toBe(''); expect(frases[1]).toContain('Arnau'); expect(frases[2]).toBe(''); expect(frases[ip]).toContain('Adam');   // porter: «Adam respon…»
    expect(frases[frases.length - 1]).toMatch(/gol|clava|míssil/i);
    expect(state.teams).toBeDefined();
  });
});

const passada = (res: any = {}): any => ({ atkAct: 'passada_forcada', att: { name: 'Arnau', id: 2, team: 0 }, def: { name: 'Adam', id: 9, team: 1 }, target: { name: 'Biel', id: 3, team: 0 }, kind: 'pass', ...res });
const regat = (act = 'regat', res: any = {}): any => ({ atkAct: act, att: { name: 'Arnau', id: 2, team: 0 }, def: { name: 'Adam', id: 9, team: 1 }, kind: 'dribble', ...res });

describe('plans de la passada i del regat', () => {
  it('una passada sense ningú que la pugui tallar és curta: passa, vol i resultat (uns 2 s)', () => {
    const g = plansPassada(passada()); expect(g.map(q => q.pla)).toEqual(['passa', 'insert_bota', 'vol', 'resultat']); expect(duradaTotal(g)).toBeLessThanOrEqual(2.6);
  });
  it("un regat normal té 3 plans i un d'especial (el primer cop) hi afegeix l'arrencada i les estrelles; repetit, és més curt", () => {
    setSeed(1); nouPartit();
    const acts = Object.keys(ACT).filter(k => ACT[k].kind === 'dribble'), esp = acts.find(k => ACT[k].sig), nor = acts.find(k => !ACT[k].sig && !ACT[k].base);
    expect(esp).toBeDefined(); expect(nor).toBeDefined();
    expect(plansRegat(regat(nor)).map(q => q.pla)).toEqual(['troba', 'jugada', 'resultat']);
    const primer = plansRegat(regat(esp)), segon = plansRegat(regat(esp));
    expect(primer.map(q => q.pla)).toEqual(['avanca', 'troba', 'estrelles', 'jugada', 'resultat']);
    expect(segon.map(q => q.pla)).toEqual(['troba', 'estrelles', 'jugada', 'resultat']); expect(duradaTotal(segon)).toBeLessThan(duradaTotal(primer));
  });
  it("plansJugada tria el guió pel tipus de jugada i torna null si l'interruptor és a 0", () => {
    expect(plansJugada(xut('x_ras'))!.length).toBe(11); expect(plansJugada(passada())!.length).toBe(4);
    const v = CONFIG.plans_passada.value; CONFIG.plans_passada.value = 0;
    try { expect(plansJugada(passada())).toBeNull(); } finally { CONFIG.plans_passada.value = v; }
  });
  it('el narrador té una frase per pla en passades (arriba, tallada, falta) i regats (guanyat, robat, falta)', () => {
    setSeed(1); nouPartit();
    const casos: any[] = [passada({ win: true }), passada({ win: false }), passada({ foul: true }), regat('regat', { win: true }), regat('regat', { win: false }), regat('regat', { foul: true })];
    for (const d of casos) {
      d.plans = plansJugada(d); const f = guio(d);
      expect(f).toHaveLength(d.plans.length); expect(nombreBeats(d)).toBe(d.plans.length); expect(f[f.length - 1].length).toBeGreaterThan(0);
    }
  });
});

/** Una jugada amb jugadors de veritat (la partida inicial): l'atacant de l'equip 0 i el defensor de camp més proper del rival. */
function jugadaReal(act: string, defAct: string | null, extra: any = {}): any {
  setSeed(1); nouPartit();
  const att = state.players.find((p: any) => p.team === 0 && !p.keeper)!, def = state.players.find((p: any) => p.team === 1 && !p.keeper)!;
  return { atkAct: act, att, def, defAct, kind: ACT[act].kind, target: state.players.find((p: any) => p.team === 0 && !p.keeper && p !== att), ...extra };
}

describe("plans del defensor, del xut especial i de l'àrbitre", () => {
  it('un regat contra una entrada, un bloqueig o un marcatge afegeix el pla del defensor després de troba', () => {
    for (const da of ['d_entrada', 'd_bloqueig', 'd_marcatge']) {
      const p = plansRegat(jugadaReal('regat', da)).map(q => q.pla);
      expect(p).toEqual(['troba', 'defensor', 'jugada', 'resultat']);
    }
  });
  it("una passada amb defensor de camp afegeix el pla del defensor després de passa; sense acció de defensa no n'hi ha", () => {
    expect(plansPassada(jugadaReal('passada_forcada', 'd_bloqueig')).map(q => q.pla)).toEqual(['passa', 'insert_bota', 'defensor', 'camp', 'vol', 'resultat']);
    expect(plansPassada(jugadaReal('passada_forcada', null)).map(q => q.pla)).not.toContain('defensor');
  });
  it('un xut especial amb un rival de camp a prop té el pla no_arriba (i el porter no el fa sortir mai com a defensor)', () => {
    const d = jugadaReal('x_slap', 'k_bloca'); d.def = state.players.find((p: any) => p.team === 1 && p.keeper)!; d.att.x = 10; d.att.y = 12; Object.assign(state.players.find((p: any) => p.team === 1 && !p.keeper)!, { x: 12, y: 12 });
    const llarga = plansXut(d), p = llarga.map(q => q.pla);
    expect(p).toEqual(['cara', 'record', 'cos', 'cama', 'carrega', 'silenci', 'insert_bota', 'cel', 'no_arriba', 'porter_cara', 'porter', 'resultat']);   // càrrega d'energia, impacte, pilota, defensa projectat, cara del porter i estirada
    expect(duradaTotal(plansXut(d))).toBeLessThan(duradaTotal(llarga));   // el segon cop del partit és la versió curta
    expect(plansXut(d).map(q => q.pla)).toEqual(['cara', 'cos', 'carrega', 'silenci', 'insert_bota', 'cel', 'no_arriba', 'porter_cara', 'porter', 'resultat']);
    expect(duradaTotal(llarga)).toBeLessThan(13);
    expect(d.noArriba).toBeTruthy(); expect(d.noArriba.keeper).toBeFalsy();
    expect(plansXut(jugadaReal('x_ras', 'k_bloca')).map(q => q.pla)).not.toContain('no_arriba');
  });
  it("si hi ha falta, la jugada acaba amb el pla de l'àrbitre i la seva frase diu què passa després", () => {
    const d = jugadaReal('regat', 'd_entrada', { foul: true, after: 'penal', win: false }); d.plans = plansJugada(d);
    expect(d.plans[d.plans.length - 1].pla).toBe('arbitre');
    const f = guio(d); expect(f).toHaveLength(d.plans.length); expect(f[f.length - 1]).toContain('penal');
    expect(plansJugada(jugadaReal('regat', 'd_entrada', { foul: false }))!.map((q: any) => q.pla)).not.toContain('arbitre');
  });
  it('la celebració del gol va directa al puny alçat (cara_gol) i a la grada, i amb plans_gol a 0 no en té', () => {
    expect(plansGol()!.map(q => q.pla)).toEqual(['cara_gol', 'grada']);
    const v = CONFIG.plans_gol.value; CONFIG.plans_gol.value = 0;
    try { expect(plansGol()).toBeNull(); } finally { CONFIG.plans_gol.value = v; }
  });
});

describe('rellotge congelat', () => {
  it('el rellotge del partit només baixa patinant: queda aturat en duel i en cinemàtica', () => {
    setSeed(1); nouPartit(); const c0 = state.clock;
    state.mode = 'DUEL'; state.duel = null; pasPartit(1); expect(state.clock).toBe(c0);
    state.mode = 'CINEMATICA'; state.cine = { kind: 'banner', t: 0, dur: 5, clau: 'bully', color: '#fff' }; pasPartit(1); expect(state.clock).toBe(c0);
    state.cine = null; state.mode = 'PATINATGE'; pasPartit(1); expect(state.clock).toBeLessThan(c0);
  });
});

describe('plans de la pilota solta i de la vista de dalt', () => {
  it('la pilota solta té tres plans i amb plans_pilota a 0 no en té (resolució immediata)', () => {
    expect(plansPilota()!.map(q => q.pla)).toEqual(['pilota_busca', 'pilota_disputa', 'resultat']);
    const v = CONFIG.plans_pilota.value; CONFIG.plans_pilota.value = 0;
    try { expect(plansPilota()).toBeNull(); } finally { CONFIG.plans_pilota.value = v; }
  });
  it('el narrador té una frase per pla del duel per la pilota i la darrera diu qui se la queda', () => {
    setSeed(1); nouPartit();
    const a = state.players.find((p: any) => p.team === 0 && !p.keeper)!, r = state.players.find((p: any) => p.team === 1 && !p.keeper)!;
    const d: any = { kind: 'pilota', att: a, def: r, opcio: 'lluita', guanyador: r, pas: false, plans: plansPilota() };
    const f = guio(d); expect(f).toHaveLength(3); expect(f[2]).toContain(r.name); expect(nombreBeats(d)).toBe(3);
  });
  it('la passada que es pot tallar té la vista de dalt (camp) just abans del vol', () => {
    const p = plansPassada(jugadaReal('passada_forcada', 'd_bloqueig')).map(q => q.pla); expect(p.indexOf('vol')).toBe(p.indexOf('camp') + 1);
  });
});

describe('robustesa dels plans', () => {
  it('un ritme invàlid (NaN o 0) no deixa durades NaN i cap pla baixa del mínim', () => {
    const v = CONFIG.plans_ritme.value;
    try { for (const r of [NaN, 0, -1]) { CONFIG.plans_ritme.value = r; for (const q of plansXut(xut('x_ras'))) { expect(Number.isFinite(q.dur)).toBe(true); expect(q.dur).toBeGreaterThanOrEqual(['cama', 'ull_porter'].includes(q.pla) ? 0.3 : CONFIG.plans_min_s.value); } } }
    finally { CONFIG.plans_ritme.value = v; }
  });
  it('un xut especial sense cap rival de camp a prop no té el pla no_arriba', () => {
    const d = jugadaReal('x_slap', 'k_bloca'); d.att.x = 10; d.att.y = 12; for (const q of state.players) if (q.team === 1 && !q.keeper) { q.x = 1; q.y = 38; }
    expect(plansXut(d).map(q => q.pla)).not.toContain('no_arriba');
  });
  it('totes les claus narra de plans.json tenen frase a Guio i cap pla de defensor queda mut', () => {
    setSeed(1); nouPartit();
    for (const da of ['d_entrada', 'd_bloqueig', 'd_marcatge']) { const d = jugadaReal('regat', da); d.plans = plansRegat(d); const f = guio(d), i = d.plans.findIndex((q: any) => q.pla === 'defensor'); expect(f[i].length).toBeGreaterThan(0); }
    const d = jugadaReal('regat', 'd_inventada'); d.plans = plansRegat(d); expect(guio(d)[d.plans.findIndex((q: any) => q.pla === 'defensor')].length).toBeGreaterThan(0);
  });
  it('cada tipus de jugada té tantes frases com plans i el mateix nombre de beats', () => {
    for (const d of [jugadaReal('x_ras', 'k_bloca', { res: 'goal' }), jugadaReal('x_slap', 'k_bloca', { res: 'save' }), jugadaReal('passada_forcada', 'd_bloqueig', { win: false }), jugadaReal('regat', 'd_entrada', { win: true })]) {
      d.plans = plansJugada(d); expect(guio(d)).toHaveLength(d.plans.length); expect(nombreBeats(d)).toBe(d.plans.length);
    }
  });
});

describe('plans de la paret tàctica', () => {
  const paret = (res: any = {}): any => passada({ atkAct: 'paret', win: true, ...res });
  it('si surt bé: ordres, primera passada, retorn, esprint i recepció (llarga el primer cop, curta després)', () => {
    setSeed(1); nouPartit(); const llarga = plansPassada(paret()), curta = plansPassada(paret());
    expect(llarga.map(q => q.pla)).toEqual(['paret_ordres', 'paret_passa', 'paret_rep', 'paret_esprint', 'resultat']);
    expect(duradaTotal(llarga)).toBeGreaterThanOrEqual(6); expect(duradaTotal(llarga)).toBeLessThanOrEqual(8);
    expect(curta.map(q => q.pla)).toEqual(llarga.map(q => q.pla)); expect(duradaTotal(curta)).toBeLessThan(duradaTotal(llarga));
  });
  it('si el defensor la talla, la resolució és curta: ordres, defensor, vol i resultat', () => {
    setSeed(1); nouPartit(); const g = plansPassada(paret({ win: false, defAct: 'd_entrada' }));
    expect(g.map(q => q.pla)).toEqual(['paret_ordres', 'defensor', 'vol', 'resultat']); expect(duradaTotal(g)).toBeLessThan(4);
  });
  it('el narrador té una frase (o cap) per pla i la darrera és la de la paret', () => {
    setSeed(1); nouPartit(); const d = paret(); d.plans = plansPassada(d);
    const f = guio(d); expect(f).toHaveLength(d.plans.length); expect(f[0]).toContain('Biel'); expect(f[f.length - 1].length).toBeGreaterThan(0);
  });
});

describe('narrador: frase pròpia de cada tècnica', () => {
  it('cada tècnica amb nom té la seva frase', () => {
    for (const k of Object.keys(ACT)) if (ACT[k].sig) expect(typeof ACT[k].frase, k).toBe('string');
  });
  it("la tècnica de l'atacant obre la jugada amb la seva frase, i la del porter surt al pla del porter", () => {
    setSeed(1); nouPartit();
    const d = { ...xut('sig_teo', 'save'), defAct: 'sig_zeno' }; d.plans = plansXut(d);
    const fr = guio(d), ip = d.plans.findIndex((q: any) => q.pla === 'porter');
    expect(fr[0]).toBe(ACT.sig_teo.frase); expect(fr[ip]).toBe(ACT.sig_zeno.frase);
  });
});

describe('flashback en sèpia abans del primer xut especial', () => {
  it("només als xuts especials de l'usuari, amb el record del jugador, i es pot desactivar", () => {
    const d = jugadaReal('x_slap', 'k_bloca'); const p = plansXut(d), i = p.findIndex(q => q.pla === 'record');
    expect(i).toBe(1); expect(p[i].dur).toBeGreaterThanOrEqual(0.9);
    d.plans = p; expect(guio(d)[i]).toContain(d.att.name);
    const r = jugadaReal('x_slap', 'k_bloca'); r.att = state.players.find((q: any) => q.team === 1 && !q.keeper)!;
    expect(plansXut(r).map(q => q.pla)).not.toContain('record');
    const f0 = CONFIG.flashback.value; CONFIG.flashback.value = 0;
    try { expect(plansXut(jugadaReal('x_slap', 'k_bloca')).map(q => q.pla)).not.toContain('record'); } finally { CONFIG.flashback.value = f0; }
  });
});
