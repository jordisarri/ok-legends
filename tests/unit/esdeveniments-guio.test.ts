// Esdeveniments de guió: cansament crític, xoc de rivals (estrella contra porter) i tècnica desbloquejada.
import { afterEach, describe, expect, it } from 'vitest';
import { CONFIG, setSeed, state } from '../../src/core/rt';
import { nouPartit, porterDe, iniciaCaraAPorter, avancaCinematica, pasCinematica, pasPartit } from '../../src/core/MatchEngine';
import { cansamentCritic, comprovaGuio, estatGuio, estrella, tecnicaBloquejada, tecnicaPerDesbloquejar, xocPendent } from '../../src/core/EsdevenimentsGuio';
import { potUsar } from '../../src/core/MenuModels';
import { ACT } from '../../src/data/accions';
import { T } from '../../src/i18n/ca';

const nou = (): void => { CONFIG.esdeveniments_guio.value = 1; setSeed(1); nouPartit(); state.mode = 'PATINATGE'; state.cine = null; state.playT = 100; };
const val = (k: string) => CONFIG[k].value;
afterEach(() => { CONFIG.esdeveniments_guio.value = 1; });

describe('cansament crític', () => {
  it('no salta per sobre del llindar i sí just per sota', () => {
    nou(); const p = state.teams[0].players[3];
    p.stamina = p.maxStamina * val('cansament_llindar') + 1; expect(cansamentCritic()).toBeNull();
    p.stamina = p.maxStamina * val('cansament_llindar') - 1; expect(cansamentCritic()).toBe(p);
  });
  it('un sol cop per jugador: després del tall no es repeteix, ni amb cooldown passat', () => {
    nou(); const p = state.teams[0].players[3]; p.stamina = 10;
    expect(comprovaGuio()).toBe(true);
    expect(state.mode).toBe('CINEMATICA'); expect(state.cine.kind).toBe('guio'); expect(state.cine.tipus).toBe('cansament');
    state.cine = null; state.mode = 'PATINATGE'; state.playT += 1000;
    expect(cansamentCritic()).toBeNull();
  });
  it('un altre jugador cansat espera el cooldown i la pausa entre esdeveniments', () => {
    nou(); const a = state.teams[0].players[3], b = state.teams[0].players[4]; a.stamina = 10; b.stamina = 10;
    comprovaGuio(); state.cine = null; state.mode = 'PATINATGE';
    expect(cansamentCritic()).toBeNull();
    state.playT += val('cansament_cooldown_s') + 1; expect(cansamentCritic()).toBe(b);
  });
  it('el porter i els rivals no compten', () => {
    nou(); state.teams[0].players[0].stamina = 0; state.teams[1].players[2].stamina = 0; expect(cansamentCritic()).toBeNull();
  });
  it('és saltable i dura la durada de la config; en acabar torna al patinatge', () => {
    nou(); state.teams[0].players[3].stamina = 5; comprovaGuio();
    expect(state.cine.dur).toBeCloseTo(val('cansament_dur_s'));
    expect(state.cine.linies).toHaveLength(1);
    avancaCinematica(); expect(state.cine).toBeNull(); expect(state.mode).toBe('PATINATGE');
  });
  it('acaba sol passat el temps', () => {
    nou(); state.teams[0].players[3].stamina = 5; comprovaGuio();
    for (let i = 0; i < 200 && state.cine; i++) pasCinematica(1 / 60);
    expect(state.cine).toBeNull(); expect(state.mode).toBe('PATINATGE');
  });
});

describe('xoc de rivals', () => {
  const duel = (): void => { const a = estrella()!, k = porterDe(1); a.x = 10; a.y = 2.5; k.x = 10; k.y = 0.8; iniciaCaraAPorter(a, k); };
  it("el primer duel de l'estrella contra el porter obre el diàleg de dues línies i després el duel", () => {
    nou(); duel();
    expect(state.cine.tipus).toBe('xoc'); expect(state.cine.nLinies).toBe(2); expect(state.cine.linies).toHaveLength(2);
    expect(state.duel).toBeTruthy(); expect(estatGuio().xoc).toBe(true);
    avancaCinematica(); expect(state.cine.linia).toBe(1); expect(state.mode).toBe('CINEMATICA');
    avancaCinematica(); expect(state.cine).toBeNull(); expect(state.mode).toBe('DUEL');
  });
  it('un sol cop per partit', () => {
    nou(); duel(); avancaCinematica(); avancaCinematica();
    state.mode = 'PATINATGE'; duel(); expect(state.cine).toBeNull(); expect(state.mode).toBe('DUEL');
  });
  it("un altre jugador de l'usuari o un duel contra un company no l'activen", () => {
    nou(); const pol = state.teams[0].players[3], rival = state.teams[1].players[2];
    expect(xocPendent(pol, porterDe(1))).toBe(false); expect(xocPendent(estrella(), state.teams[0].players[1])).toBe(false);
    expect(xocPendent(estrella(), rival)).toBe(true);
  });
  it('amb els esdeveniments desactivats no hi ha xoc', () => {
    nou(); CONFIG.esdeveniments_guio.value = 0; duel(); expect(state.cine).toBeNull(); expect(state.mode).toBe('DUEL');
  });
});

describe('tècnica desbloquejada', () => {
  const minutClau = (): void => { state.half = 2; state.clock = val('tecnica_clock_min') * 60 - 1; state.score = [0, 1]; };
  it('la tècnica del guió és bloquejada abans i es pot fer servir després, i només si hi ha energia', () => {
    nou(); const a = estrella()!, id = 'sig_arnau2';
    expect(ACT[id].desbloqueig).toBe('guio'); expect(tecnicaBloquejada(id)).toBe(true);
    a.stamina = a.maxStamina; expect(potUsar(a, id)).toBe(false);
    minutClau(); expect(comprovaGuio()).toBe(true);
    expect(state.cine.tipus).toBe('tecnica'); expect(state.cine.titol).toBe(ACT[id].name);
    expect(tecnicaBloquejada(id)).toBe(false); expect(potUsar(a, id)).toBe(true);
  });
  it('exigeix minut clau, desavantatge i segona part', () => {
    nou(); minutClau(); state.score = [1, 1]; expect(tecnicaPerDesbloquejar()).toBeNull();
    state.score = [2, 1]; expect(tecnicaPerDesbloquejar()).toBeNull();
    state.score = [0, 1]; expect(tecnicaPerDesbloquejar()).not.toBeNull();
    state.clock = val('tecnica_clock_min') * 60 + 5; expect(tecnicaPerDesbloquejar()).toBeNull();
    state.clock = 10; state.half = 1; expect(tecnicaPerDesbloquejar()).toBeNull();
  });
  it('un sol cop per partit', () => {
    nou(); minutClau(); comprovaGuio(); state.cine = null; state.mode = 'PATINATGE'; state.playT += 1000;
    expect(tecnicaPerDesbloquejar()).toBeNull();
  });
  it("omple l'energia fins al cost de la tècnica", () => {
    nou(); const a = estrella()!; a.stamina = 20; minutClau(); comprovaGuio();
    expect(a.stamina).toBeGreaterThanOrEqual(ACT['sig_arnau2'].cost);
  });
  it('desactivat, la tècnica no es bloqueja ni salta', () => {
    nou(); CONFIG.esdeveniments_guio.value = 0; minutClau(); expect(tecnicaBloquejada('sig_arnau2')).toBe(false); expect(comprovaGuio()).toBe(false);
  });
});

describe('integració i textos', () => {
  it('pasPartit obre el tall de cansament sol', () => {
    nou(); state.teams[0].players[3].stamina = 3; state.ball.carrier = null; pasPartit(1 / 60);
    expect(state.cine?.tipus).toBe('cansament');
  });
  it('els textos no duen onomatopeies, «!!» ni frases vetades', () => {
    nou(); const a = estrella()!;
    const tot = [...T.esdGuio.cansament.frases.map((f: any) => f('X')), ...T.esdGuio.tecnica.frases.map((f: any) => f('X', 'Y')),
      T.esdGuio.xoc.porter.estrella('X'), T.esdGuio.xoc.porter.rival('X', 'Y'), T.esdGuio.xoc.defensa.estrella('X'), T.esdGuio.xoc.defensa.rival('X', 'Y'), a.name].join(' ');
    expect(tot).not.toMatch(/!!|pavelló municipal|\b(bang|zas|pum|zip|paf|clac)\b/i);
  });
});
