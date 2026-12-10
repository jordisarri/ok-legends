// La paret demana primer el company: l'usuari el tria igual que a la passada (state.eligeixCompany + triaCompany),
// només entre companys de pista disponibles, i la comanda serialitzable també respecta l'elecció.
import { describe, expect, it } from 'vitest';
import { CONFIG, setSeed, state } from '../../src/core/rt';
import { nouPartit, iniciaDuel } from '../../src/core/MatchEngine';
import { alTriarAtac, triaCompany, menuAtac, botonsMenu, cancelaEleccio } from '../../src/core/MenuModels';
import { companysEleccio } from '../../src/core/consultes';
import { executa } from '../../src/core/Commands';
import './sense-guio';

const VARIANCE0 = CONFIG.variance.value;
const nou = (): void => { CONFIG.variance.value = VARIANCE0; setSeed(1); nouPartit(); };
/** Duel de l'usuari: el portador (jugador 2 de l'equip 0) marcat per un defensa rival. */
function duel() {
  nou(); const att = state.teams[0].players[2], def = state.teams[1].players[1]; state.duelCool = 0;
  iniciaDuel(att, def, false); return { d: state.duel, att };
}
const prop = (a: any) => (x: any, y: any) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y);

describe('paret: el company es tria', () => {
  it('no el posa sol: espera que l\'usuari triï entre els companys de pista, sense el portador', () => {
    const { d, att } = duel();
    alTriarAtac(d)('paret');
    expect(state.eligeixCompany).toBeTruthy(); expect(state.eligeixCompany.id).toBe('paret'); expect(d.target).toBeFalsy();
    const c = companysEleccio(att, true);
    expect(c.length).toBeGreaterThan(1); expect(c).not.toContain(att);
    expect(c.every((q: any) => !q.keeper && !q.out && !q.bench && q.team === 0)).toBe(true);
  });
  it('el company triat (no el més proper) és el receptor de la paret', () => {
    const { d, att } = duel();
    alTriarAtac(d)('paret');
    const lluny = companysEleccio(att, true).sort(prop(att)).reverse()[0];
    triaCompany(lluny);
    expect(state.eligeixCompany).toBeNull(); expect(d.target).toBe(lluny); expect(d.atkAct).toBe('paret'); expect(state.mode).toBe('CINEMATICA');
  });
  it('un company atordit no és candidat a la paret (sí a una passada normal)', () => {
    const { att } = duel(); const tots = companysEleccio(att, true), a = tots[0];
    a.stun = 2;
    expect(companysEleccio(att, true)).not.toContain(a); expect(companysEleccio(att, false)).toContain(a);
    expect(companysEleccio(att, true).length).toBe(tots.length - 1);
  });
  it('amb un sol company disponible no cal triar', () => {
    const { d, att } = duel(); const c = companysEleccio(att, true);
    c.slice(1).forEach((q: any) => { q.stun = 2; });
    alTriarAtac(d)('paret');
    expect(state.eligeixCompany).toBeFalsy(); expect(d.target).toBe(c[0]); expect(d.atkAct).toBe('paret');
  });
  it('sense cap company disponible la paret no s\'obre i el botó queda desactivat', () => {
    const { d, att } = duel(); companysEleccio(att, true).forEach((q: any) => { q.stun = 2; });
    alTriarAtac(d)('paret');
    expect(state.eligeixCompany).toBeFalsy(); expect(d.atkAct).toBeFalsy();
    const b = botonsMenu(menuAtac(d)).find((x: any) => x.label === 'Paret');
    if (b) expect(b.enabled).toBe(false);
  });
  it('enrere cancel·la l\'elecció sense jugar la paret', () => {
    const { d } = duel(); alTriarAtac(d)('paret'); cancelaEleccio();
    expect(state.eligeixCompany).toBeFalsy(); expect(d.atkAct).toBeFalsy(); expect(state.mode).toBe('DUEL');
  });
  it('comanda: usa l\'objectiu demanat i rebutja un company no vàlid', () => {
    const { d, att } = duel(); const c = companysEleccio(att, true), rival = state.teams[1].players[2];
    expect(executa({ tipus: 'atac', jugador: att.id, accio: 'paret', objectiu: rival.id }).ok).toBe(false);
    expect(executa({ tipus: 'atac', jugador: att.id, accio: 'paret', objectiu: att.id }).ok).toBe(false);
    expect(d.atkAct).toBeFalsy();
    const triat = c[c.length - 1];
    expect(executa({ tipus: 'atac', jugador: att.id, accio: 'paret', objectiu: triat.id })).toEqual({ ok: true });
    expect(d.target).toBe(triat);
  });
  it('comanda sense objectiu: juga amb el company més proper', () => {
    const { d, att } = duel();
    expect(executa({ tipus: 'atac', jugador: att.id, accio: 'paret' }).ok).toBe(true);
    expect(d.target).toBe(companysEleccio(att, true).sort(prop(att))[0]);
  });
});
