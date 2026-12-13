// Configuració dels equips (noms d'equip, noms i dorsals de jugadors): migració de la v1, validació, persistència i efecte al partit.
import { describe, it, expect, beforeEach } from 'vitest';
import { defecte, migra, carrega, desa, dorsalDe, dorsalRepetit, CLAU, CLAU_ANTIGA, LIMITS, type Magatzem } from '../../src/core/ConfigEquip';
import { OPCIONS, nouPartit, triaEquipacions } from '../../src/core/MatchEngine';
import { state } from '../../src/core/rt';

const memoria = (): Magatzem & { d: Record<string, string> } => { const d: Record<string, string> = {}; return { d, getItem: k => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };

describe('ConfigEquip', () => {
  beforeEach(() => { Object.assign(OPCIONS, defecte()); });

  it('migra la v1 (okl_equip) conservant els noms i ignorant els colors antics', () => {
    const o = migra({ name: 'Els Cracs', colors: { shirt: '#2d6cdf' }, rival: { name: 'Contra', colors: { shirt: '#f2c200' }, editat: true } });
    expect(o.versio).toBe(2); expect(o.name).toBe('Els Cracs'); expect(o.rival.name).toBe('Contra');
    expect(o).not.toHaveProperty('colors'); expect(o.rival).not.toHaveProperty('colors');
  });
  it('descarta valors fora de rang i l\'aspecte antic (cabell, barba, pell), i retalla els noms', () => {
    const o = migra({ name: 'X'.repeat(40), jugadors: { 1: { nom: 'Y'.repeat(30), dorsal: 100, cabell: 3, barba: 1, pell: 2 }, 0: { dorsal: 77, cabell: 3 } } });
    expect(o.name.length).toBe(LIMITS.nomEquip);
    expect(o.jugadors[1]).toEqual({ nom: 'Y'.repeat(LIMITS.nomJugador) });
    expect(o.jugadors[0]).toEqual({ dorsal: 77 });
  });
  it('els dorsals són únics dins l\'equip però poden repetir-se entre equips (0 és vàlid)', () => {
    const o = migra({ jugadors: { 1: { dorsal: 9 }, 2: { dorsal: 0 } } });   // el 9 ja el porta Kenneth (slot 4 per defecte)
    expect(o.jugadors[1]?.dorsal).toBeUndefined(); expect(o.jugadors[2]?.dorsal).toBe(0);
    expect(dorsalDe(o, 0, 2)).toBe(0); expect(dorsalRepetit(o, 0, 9, 1)).toBe(4); expect(dorsalRepetit(o, 1, 9, 1)).toBe(-1);
  });
  it('desa i carrega, i tolera magatzem absent, corrupte o ple', () => {
    const m = memoria(); const o = defecte(); o.name = 'Prova'; o.jugadors[3] = { dorsal: 42 };
    expect(desa(m, o)).toBe(true); expect(carrega(m).name).toBe('Prova'); expect(carrega(m).jugadors[3]).toEqual({ dorsal: 42 });
    m.d[CLAU] = '{trencat'; expect(carrega(m)).toEqual(defecte()); expect(carrega(null)).toEqual(defecte());
    expect(desa({ getItem: () => null, setItem: () => { throw new Error('quota'); } }, o)).toBe(false); expect(desa(null, o)).toBe(false);
    const v1 = memoria(); v1.d[CLAU_ANTIGA] = JSON.stringify({ name: 'Antic' }); expect(carrega(v1).name).toBe('Antic');
  });
  it('el partit usa el nom i el dorsal triats', () => {
    OPCIONS.jugadors[3] = { nom: 'Nou Nom', dorsal: 0 }; nouPartit();
    const p = state.teams[0].players[3]; expect(p.name).toBe('Nou Nom'); expect(p.number).toBe(0); expect(p.nomBase).not.toBe('Nou Nom');
  });
  it("les equipacions són fixes: l'Alpicat la titular i el rival la seva", () => {
    nouPartit(); const { kit0, kit1 } = triaEquipacions();
    expect(state.teams[0].kit.shirt).toBe(kit0.shirt); expect(kit0.shirt).toBe('#d7263d'); expect(kit1.shirt).toBe('#1a1a21');
  });
});
