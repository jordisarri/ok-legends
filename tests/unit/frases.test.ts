// Proves del comentarista (ui/Frases.ts + T.comentari): variants sense repetir, condicions, extensibilitat i regles de to.
import { beforeEach, describe, expect, it } from 'vitest';
import { T } from '../../src/i18n/ca';
import { frase, fraseEmo, registraFrases, resetFrases, setRngFrases, contextEquip, comptaJugada, ULTIMS_S } from '../../src/ui/Frases';
import { guio, guioEmocions } from '../../src/ui/Guio';
import { setSeed, state } from '../../src/core/rt';
import { nouPartit } from '../../src/core/MatchEngine';

/** Generador determinista: una seqüència fixa en bucle. */
const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length]; };
const base = { a: 'Arnau', d: 'Adam', t: 'Kenneth', p: 'Zeno', b: 'Teo', w: 'Arnau', n: 'Teo', acc: 'fa un regat', tec: 'Canonada', eqn: 'Alpicat', rvn: 'Llista Negra', res: 'Alpicat 1, Llista Negra 0' };

beforeEach(() => { resetFrases(); setRngFrases(seq(0.11, 0.52, 0.93, 0.27, 0.74, 0.38)); });

describe('selecció de frases', () => {
  it('no repeteix mai la darrera frase de la mateixa situació', () => {
    for (const clau of Object.keys(T.comentari)) {
      let ult = '';
      for (let i = 0; i < 60; i++) {
        const f = frase(clau, { ...base, marcador: 'empat' });
        const pool = new Set(T.comentari[clau].filter((v: any) => typeof v === 'string' || !v.si).map((v: any) => (typeof v === 'string' ? v : v.t)));
        if (pool.size > 1) expect(f, `${clau} #${i}`).not.toBe(ult);
        ult = f;
      }
    }
  });
  it('és determinista amb la mateixa rng injectada', () => {
    const tira = () => { resetFrases(); setRngFrases(seq(0.3, 0.8, 0.1, 0.6)); return Array.from({ length: 12 }, () => frase('avanca', { ...base, marcador: 'perd' })); };
    expect(tira()).toEqual(tira());
  });
  it('només surten variants les condicions de les quals es compleixen', () => {
    setRngFrases(Math.random);
    const abans = new Set<string>();
    for (let i = 0; i < 200; i++) abans.add(frase('avanca', { ...base, marcador: 'empat', ultims: false, ratxa: 0, esperit: false, energia: 'normal', tec: undefined }));
    for (const t of ['Queda poc', 'ha de córrer', 'no afluixa', 'cansat', "s'ho creu", 'mana']) expect([...abans].some(f => f.includes(t)), t).toBe(false);
    const ara = new Set<string>();
    for (let i = 0; i < 300; i++) ara.add(frase('avanca', { ...base, marcador: 'perd', ultims: true, ratxa: 3, esperit: true, energia: 'baixa' }));
    expect([...ara].some(f => f.includes('Queda poc'))).toBe(true);
    expect([...ara].some(f => f.includes('ha de córrer'))).toBe(true);
    expect([...ara].some(f => f.includes('cansat'))).toBe(true);
  });
  it('les condicions de tècnica, equip i marcador es respecten', () => {
    setRngFrases(Math.random);
    const sense = new Set<string>(), amb = new Set<string>(), llista = new Set<string>();
    for (let i = 0; i < 200; i++) { sense.add(frase('fa', { ...base, tec: undefined })); amb.add(frase('fa', base)); llista.add(frase('avanca', { ...base, eqn: 'Llista Negra', rvn: 'Alpicat' })); }
    expect([...sense].some(f => f.includes('Canonada'))).toBe(false);
    expect([...amb].some(f => f.includes('Canonada'))).toBe(true);
    expect([...llista].some(f => f === "Ataca l'Alpicat.")).toBe(false);
    expect([...llista].some(f => f === 'Ataca la Llista Negra.')).toBe(true);
    const gols = new Set<string>(); for (let i = 0; i < 200; i++) gols.add(frase('golMarcador', { ...base, marcador: 'perd', dif: -1 }));
    expect([...gols].some(f => f.includes('per davant') || f.includes('Empat') || f.includes('golejada'))).toBe(false);
  });
  it('posa el nom i l\'article de l\'equip («Ataca l\'Alpicat», «Ataca la Llista Negra»)', () => {
    expect(frase('avanca', { ...base, eqn: 'Alpicat' })).toBeTruthy();
    setRngFrases(Math.random);
    const v = new Set<string>(); for (let i = 0; i < 200; i++) v.add(frase('avanca', { ...base, marcador: 'empat' }));
    expect(v.has("Ataca l'Alpicat.")).toBe(true);
  });
  it('porta l\'expressió del locutor: eufòric en gol i aturada, sorprès en pal i rebot, tens en el xut', () => {
    expect(fraseEmo('gol', base).emo).toBe('euforic');
    expect(fraseEmo('save', base).emo).toBe('euforic');
    expect(fraseEmo('pal', base).emo).toBe('sorpres');
    expect(fraseEmo('rebound', base).emo).toBe('sorpres');
    expect(fraseEmo('bolaVa', base).emo).toBe('tens');
    expect(fraseEmo('mira', base).emo).toBeUndefined();
  });
  it('és extensible: les frases registrades entren a la selecció i una situació nova funciona', () => {
    registraFrases('xocRivals', [{ t: '{a} i {d} es claven una topada.', emo: 'sorpres' }]);
    expect(fraseEmo('xocRivals', base)).toEqual({ text: 'Arnau i Adam es claven una topada.', emo: 'sorpres' });
    registraFrases('avanca', [{ t: 'Frase nova de prova.', si: { tecnica: true } }]);
    setRngFrases(Math.random);
    const v = new Set<string>(); for (let i = 0; i < 300; i++) v.add(frase('avanca', base));
    expect(v.has('Frase nova de prova.')).toBe(true);
    expect(frase('situacioInexistent', base)).toBe('');
  });
});

describe('context del partit', () => {
  it('llegeix marcador, últims minuts, esperit i ratxa des de l\'equip que parla', () => {
    setSeed(3); nouPartit();
    state.score = [2, 1]; state.half = 2; state.clock = ULTIMS_S - 1; state.teams[0].esperitJugades = 2;
    const c0 = contextEquip(0), c1 = contextEquip(1);
    expect(c0.marcador).toBe('guanya'); expect(c1.marcador).toBe('perd'); expect(c0.dif).toBe(1);
    expect(c0.ultims).toBe(true); expect(c0.esperit).toBe(true); expect(c1.esperit).toBe(false);
    expect(c0.res).toContain('2'); expect(c0.eqn).toBe(state.teams[0].name);
    state.clock = 900; expect(contextEquip(0).ultims).toBe(false);
    comptaJugada(0, true); comptaJugada(0, true); expect(contextEquip(0).ratxa).toBe(2); comptaJugada(1, true); expect(contextEquip(0).ratxa).toBe(0);
    expect(contextEquip(0, { stamina: 50, maxStamina: 500 }).energia).toBe('baixa');
  });
});

describe('regles de to del catàleg', () => {
  const totes: string[] = Object.values(T.comentari).flat().map((v: any) => (typeof v === 'string' ? v : v.t));
  it('hi ha moltes frases i totes són curtes', () => {
    expect(totes.length).toBeGreaterThan(250);
    for (const t of totes) expect(t.length, t).toBeLessThanOrEqual(90);
  });
  it('cap onomatopeia, cap «!!», una exclamació com a molt i cap «pavelló municipal»', () => {
    for (const t of totes) {
      expect(t, t).not.toMatch(/!!/); expect((t.match(/!/g) || []).length, t).toBeLessThanOrEqual(1);
      expect(t, t).not.toMatch(/\b(boom|bang|zas|pum|zip|fuix|zum|paf|clac|pop|crash)\b/i);
      expect(t, t).not.toMatch(/go{2,}l/i); expect(t, t).not.toMatch(/pavelló municipal/i);
    }
  });
  it('cada variant condicionada només usa condicions conegudes i cada marcador existeix', () => {
    const conds = new Set(['marcador', 'ultims', 'energia', 'esperit', 'ratxa', 'tecnica', 'fort', 'equip', 'rival', 'part', 'dif', 'difMin']);
    const ok = new Set(['a', 'd', 't', 'p', 'b', 'w', 'n', 'acc', 'tec', 'eq', 'Eq', 'rv', 'Rv', 'eqn', 'rvn', 'res']);
    for (const v of Object.values(T.comentari).flat() as any[]) {
      for (const k of Object.keys(v.si || {})) expect(conds.has(k), k).toBe(true);
      for (const m of (typeof v === 'string' ? v : v.t).matchAll(/\{(\w+)\}/g)) expect(ok.has(m[1]), m[1]).toBe(true);
    }
  });
});

describe('guió de la jugada amb el comentarista', () => {
  const xut = (res: string): any => ({ atkAct: 'x_slap', res, att: { name: 'Arnau', id: 2, team: 0, stamina: 500, maxStamina: 500 }, def: { name: 'Adam', id: 9, team: 1, keeper: true, stamina: 500, maxStamina: 500 }, kind: 'shot', parada: 'estic' });
  it('la frase d\'un beat no canvia entre crides (el Narrator la demana a cada fotograma) i porta emoció al final', () => {
    setSeed(1); nouPartit();
    const d = xut('save'), a = guio(d), b = guio(d);
    expect(b).toBe(a); expect(a).toHaveLength(5); expect(a[4]).toContain('Adam');
    expect(guioEmocions(d)[4]).toBe('euforic');
    const g = xut('goal'); expect(guioEmocions(g)[4]).toBe('euforic'); expect(guio(g)[4]).toMatch(/gol|clava|míssil/i);
    const p = xut('rebound'); p.pal = true; expect(guioEmocions(p)[4]).toBe('sorpres');
  });
  it('un xut especial anomena la tècnica pel seu nom', () => {
    setSeed(1); nouPartit();
    const d = xut('goal'); d.atkAct = 'sig_dante';
    expect(guio(d)[1]).toContain('Canonada');
  });
});
