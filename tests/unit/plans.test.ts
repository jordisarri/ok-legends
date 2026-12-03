// Proves dels guions de plans dels xuts (core/Plans.ts + data/plans.json): ordre, durades, ritme i frases del narrador.
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../../src/core/rt';
import { ACT } from '../../src/data/accions';
import { plansXut, plansPassada, plansRegat, plansJugada, xutEspecial, duradaTotal } from '../../src/core/Plans';
import { guio } from '../../src/ui/Guio';
import { nombreBeats } from '../../src/core/DuelResolver';
import { setSeed, state } from '../../src/core/rt';
import { nouPartit } from '../../src/core/MatchEngine';

const xut = (act: string, res = 'goal'): any => ({ atkAct: act, res, att: { name: 'Arnau', id: 2, team: 0 }, def: { name: 'Adam', id: 9, team: 1 }, kind: 'shot' });

describe('plans del xut', () => {
  it('un xut normal comença per la cara, passa pel cel i el porter i acaba al resultat', () => {
    const p = plansXut(xut('x_ras')).map(q => q.pla);
    expect(p[0]).toBe('cara'); expect(p[p.length - 1]).toBe('resultat');
    expect(p).toEqual(['cara', 'cos', 'insert_bota', 'cel', 'porter', 'resultat']);
  });
  it('un xut especial dura més que un de normal i el cos hi dura més', () => {
    const n = plansXut(xut('x_ras')), e = plansXut(xut('x_slap'));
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
    expect(frases[0]).toContain('Arnau'); expect(frases[2]).toBe('');
    expect(frases[frases.length - 1]).toContain('GOOOL');
    expect(state.teams).toBeDefined();
  });
});

const passada = (res: any = {}): any => ({ atkAct: 'passada_forcada', att: { name: 'Arnau', id: 2, team: 0 }, def: { name: 'Adam', id: 9, team: 1 }, target: { name: 'Biel', id: 3, team: 0 }, kind: 'pass', ...res });
const regat = (act = 'regat', res: any = {}): any => ({ atkAct: act, att: { name: 'Arnau', id: 2, team: 0 }, def: { name: 'Adam', id: 9, team: 1 }, kind: 'dribble', ...res });

describe('plans de la passada i del regat', () => {
  it('una passada té busca, passa, cel, vol i resultat, i acaba al resultat', () => {
    expect(plansPassada(passada()).map(q => q.pla)).toEqual(['busca', 'passa', 'cel_passada', 'vol', 'resultat']);
  });
  it("un regat normal té 4 plans i un d'especial hi afegeix les estrelles abans de la jugada", () => {
    const acts = Object.keys(ACT).filter(k => ACT[k].kind === 'dribble'), esp = acts.find(k => ACT[k].sig), nor = acts.find(k => !ACT[k].sig && !ACT[k].base);
    expect(esp).toBeDefined(); expect(nor).toBeDefined();
    expect(plansRegat(regat(nor)).map(q => q.pla)).toEqual(['avanca', 'troba', 'jugada', 'resultat']);
    expect(plansRegat(regat(esp)).map(q => q.pla)).toEqual(['avanca', 'troba', 'estrelles', 'jugada', 'resultat']);
  });
  it("plansJugada tria el guió pel tipus de jugada i torna null si l'interruptor és a 0", () => {
    expect(plansJugada(xut('x_ras'))!.length).toBe(6); expect(plansJugada(passada())!.length).toBe(5);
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
