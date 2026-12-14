// Moments clau del partit (core/MomentsClau.ts): remuntada, últim minut i porter imbatible, com a molt `moments_max` per partit.
import { afterEach, describe, expect, it } from 'vitest';
import { CONFIG, setSeed, state } from '../../src/core/rt';
import { nouPartit, pasPartit } from '../../src/core/MatchEngine';
import { momentPendent, marcaMoment, registraXutMoment } from '../../src/core/MomentsClau';
import { T } from '../../src/i18n/ca';

const MAX0 = CONFIG.moments_max.value, INT0 = CONFIG.moments_interval_s.value;
afterEach(() => { CONFIG.moments_max.value = MAX0; CONFIG.moments_interval_s.value = INT0; });
function nou(): void { setSeed(3); nouPartit(); state.playT = 1000; }
const xutRival = (res: string) => ({ att: state.teams[0].players[2], atkAct: 'x_ras', res }) as any;

describe('moments clau', () => {
  it('a l\'inici no n\'hi ha cap', () => { nou(); expect(momentPendent()).toBeNull(); });
  it('remuntada: perdre i després passar per davant', () => {
    nou(); state.score = [0, 1]; expect(momentPendent()).toBeNull();
    state.score = [2, 1]; expect(momentPendent()?.m).toBe('remuntada');
  });
  it('guanyar sense haver anat mai per sota no és remuntada', () => {
    nou(); state.score = [2, 1]; expect(momentPendent()?.m).not.toBe('remuntada');
  });
  it('últim minut només a la 2a part, amb el partit ajustat', () => {
    nou(); state.clock = 50; expect(momentPendent()).toBeNull();
    state.half = 2; state.score = [0, 3]; expect(momentPendent()).toBeNull();
    state.score = [1, 1]; expect(momentPendent()?.m).toBe('ultimMinut');
  });
  it('porter imbatible: tres aturades seguides; un gol reinicia el compte', () => {
    nou(); registraXutMoment(xutRival('save')); registraXutMoment(xutRival('save')); registraXutMoment(xutRival('goal'));
    registraXutMoment(xutRival('save')); expect(momentPendent()).toBeNull();
    registraXutMoment(xutRival('rebound')); registraXutMoment(xutRival('save'));
    const m = momentPendent(); expect(m?.m).toBe('porterMur'); expect(m?.jug?.keeper).toBe(true);
  });
  it('cada moment surt un sol cop, amb pausa entre moments i com a molt moments_max', () => {
    nou(); state.half = 2; state.clock = 50; state.score = [1, 1];
    marcaMoment('ultimMinut'); state.playT += 10; expect(momentPendent()).toBeNull();
    state.playT += 1000; expect(momentPendent()).toBeNull();               // ja ha sortit
    CONFIG.moments_max.value = 1; state.score = [0, 1]; momentPendent(); state.score = [2, 1];
    expect(momentPendent()).toBeNull();                                     // límit assolit
  });
  it('pasPartit obre el bàner del moment, amb text i jugador', () => {
    nou(); state.score = [0, 1]; momentPendent(); state.score = [2, 1]; state.lastShooter = state.teams[0].players[2];
    state.ball.carrier = null; pasPartit(1 / 60);
    expect(state.cine?.kind).toBe('banner'); expect(state.cine?.clau).toBe('remuntada'); expect(state.cine?.jug).toBe(state.teams[0].players[2]);
    expect(T.banner.remuntada.t).toBe('REMUNTADA!');
  });
  it('moments_max = 0 els desactiva', () => {
    nou(); CONFIG.moments_max.value = 0; state.score = [0, 1]; momentPendent(); state.score = [2, 1];
    state.ball.carrier = null; pasPartit(1 / 60); expect(state.cine?.clau).not.toBe('remuntada');
  });
});
