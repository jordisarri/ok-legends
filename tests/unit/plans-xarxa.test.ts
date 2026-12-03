import { describe, expect, it } from 'vitest';
import { plansXut } from '../../src/core/Plans';

const xut = (res: string): any => ({ atkAct: 'x_ras', res, att: { name: 'Arnau', id: 2, team: 0 }, def: { name: 'Adam', id: 9, team: 1, keeper: true }, kind: 'shot' });

describe('pla de la xarxa', () => {
  it('només hi ha pla de xarxa quan el xut és gol', () => {
    expect(plansXut(xut('goal')).some(p => p.pla === 'xarxa')).toBe(true);
    for (const r of ['save', 'fora', 'rebound', 'anul']) expect(plansXut(xut(r)).some(p => p.pla === 'xarxa')).toBe(false);
  });
  it('la xarxa va just abans del resultat', () => {
    const l = plansXut(xut('goal')).map(p => p.pla);
    expect(l[l.length - 2]).toBe('xarxa'); expect(l[l.length - 1]).toBe('resultat');
  });
});
