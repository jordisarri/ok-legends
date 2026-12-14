// Prova de la lògica de l'obertura de la retransmissió (core/Obertura.ts): fases, expressions, frase, capità, alineació i salt.
import { describe, expect, it } from 'vitest';
import { OBERTURA, faseObertura, exprCapita, tensioCapitans, lletresVistes, capita, capitans, alineacio, colorFonsEquip, ControlObertura } from '../../src/core/Obertura';
import { T } from '../../src/i18n/ca';

const eq = { players: [
  { name: 'Adam', number: 1, role: 'PORTER', keeper: true }, { name: 'Teo', number: 2, role: 'TANCA' }, { name: 'Arnau', number: 3, role: 'ALA_ESQUERRE', capita: true },
  { name: 'Pol', number: 4, role: 'ALA_DRET' }, { name: 'Kenneth', number: 5, role: 'PIVOT' },
] };

describe('obertura de la retransmissió', () => {
  it('dura entre 5 i 6 segons i va del cartell a la presentació', () => {
    expect(OBERTURA.total).toBeGreaterThanOrEqual(5); expect(OBERTURA.total).toBeLessThanOrEqual(6);
    expect(faseObertura(0)).toBe('equips');   // sense cartell «EN DIRECTE» expect(faseObertura(OBERTURA.total)).toBe('fi');
  });
  it('els capitans sempre fan cara agressiva i la tensió arriba a tensaIni', () => {
    expect(exprCapita(OBERTURA.fraseIni)).toBe('decidida'); expect(exprCapita(OBERTURA.tensaIni)).toBe('decidida'); expect(exprCapita(OBERTURA.total)).toBe('decidida');   // sempre agressiva
    expect(tensioCapitans(OBERTURA.fraseIni)).toBe(false); expect(tensioCapitans(OBERTURA.tensaIni)).toBe(true);
  });
  it('la frase s\'escriu sencera abans del final', () => {
    const f = T.obertura.frase('Alpicat', 'Llista Grisa');
    expect(lletresVistes(f, 0)).toBe(0); expect(lletresVistes(f, OBERTURA.fraseIni + 1)).toBeGreaterThan(0);
    expect(lletresVistes(f, OBERTURA.total - 0.3)).toBe(f.length);
  });
  it('els textos no porten onomatopeies, «!!» ni el pavelló municipal', () => {
    const tot = JSON.stringify([T.obertura.directe, T.obertura.canal, T.obertura.alineacio, T.obertura.capita('X'), T.obertura.salta, T.obertura.frase('Alpicat', 'Llista Grisa')]);
    expect(tot).not.toMatch(/!!|pavell|piiit|goool/i);
  });
  it('el capità és el marcat a les dades (l\'Arnau a l\'Alpicat), si no el pivot; l\'alineació porta el porter primer', () => {
    expect(capita(eq).name).toBe('Arnau'); expect(capita({ players: [eq.players[0], eq.players[1]] }).name).toBe('Teo');
    const a = alineacio(eq); expect(a[0]).toEqual({ dorsal: '1', nom: 'ADAM' }); expect(a).toHaveLength(5);
  });
  it('si els dos capitans comparteixen cara, el rival en tria un altre', () => {
    const b = { players: [{ name: 'Zeno', role: 'PORTER', keeper: true }, { name: 'Ragnar', role: 'TANCA' }, { name: 'Lucian', role: 'PIVOT' }] };
    const cara = (j: { name: string }) => (j.name === 'Ragnar' ? 'altra' : 'igual');
    expect(capitans(eq, b, cara).map(j => j.name)).toEqual(['Arnau', 'Ragnar']);
    expect(capitans(eq, b, () => 'igual').map(j => j.name)).toEqual(['Arnau', 'Lucian']);
    expect(capitans(eq, b, j => (j.name === 'Lucian' ? 'a' : 'b')).map(j => j.name)).toEqual(['Arnau', 'Lucian']);
  });
  it('el negre s\'aixeca i els colors vius es respecten', () => {
    expect(colorFonsEquip('#000000')).toBe(0x20242f); expect(colorFonsEquip('#e03030')).toBe(0xe03030); expect(colorFonsEquip('x')).toBe(0x20242f);
  });
  it('es pot saltar a l\'acte i no es reactiva', () => {
    const c = new ControlObertura(); expect(c.pas(0.5)).toBe(true); expect(c.pas(0.1, true)).toBe(false); expect(c.actiu).toBe(false);
    expect(c.pas(0.1)).toBe(false); expect(c.actiu).toBe(false);
  });
  it('acaba sola al final i no es reactiva', () => {
    const c = new ControlObertura(); let n = 0; while (c.pas(1 / 60) && n < 1000) n++;
    expect(c.t).toBeGreaterThanOrEqual(OBERTURA.total); expect(n).toBeLessThan(OBERTURA.total * 60 + 3); expect(c.pas(1)).toBe(false);
  });
});
