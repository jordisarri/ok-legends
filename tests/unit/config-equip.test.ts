// Configuració dels equips (nom, equipacions, jugadors): migració de la v1, validació, persistència i efecte al partit.
import { describe, it, expect, beforeEach } from 'vitest';
import { defecte, migra, carrega, desa, dorsalDe, dorsalRepetit, CLAU, CLAU_ANTIGA, LIMITS, type Magatzem } from '../../src/core/ConfigEquip';
import { OPCIONS, nouPartit, triaEquipacions } from '../../src/core/MatchEngine';
import { aspecteJugador } from '../../src/ui/Cares';
import { state } from '../../src/core/rt';

const memoria = (): Magatzem & { d: Record<string, string> } => { const d: Record<string, string> = {}; return { d, getItem: k => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };

describe('ConfigEquip', () => {
  beforeEach(() => { Object.assign(OPCIONS, defecte()); });

  it('migra la v1 (okl_equip) conservant nom, colors i rival', () => {
    const o = migra({ name: 'Els Cracs', colors: { shirt: '#2d6cdf', shorts: '#f4f1ea', sock: '#15151c', keeper: '#24b070', hair: '#6b3f1d' }, rival: { name: 'Contra', colors: { shirt: '#f2c200' }, editat: true } });
    expect(o.versio).toBe(2); expect(o.name).toBe('Els Cracs'); expect(o.colors.shirt).toBe('#2d6cdf'); expect(o.colors.hair).toBe('#6b3f1d');
    expect(o.rival.name).toBe('Contra'); expect(o.rival.colors.shirt).toBe('#f2c200'); expect(o.rival.editat).toBe(true);
    expect(o.segona.shirt).toBe(defecte().segona.shirt);
  });
  it('descarta valors fora de rang o de paleta i retalla els noms', () => {
    const o = migra({ name: 'X'.repeat(40), colors: { shirt: '#123456' }, jugadors: { 1: { nom: 'Y'.repeat(30), dorsal: 100, cabell: 99, barba: -1, pell: 2.5 }, 0: { dorsal: 77, cabell: 3 } } });
    expect(o.name.length).toBe(LIMITS.nomEquip); expect(o.colors.shirt).toBe(defecte().colors.shirt);
    expect(o.jugadors[1]).toEqual({ nom: 'Y'.repeat(LIMITS.nomJugador) });
    expect(o.jugadors[0]).toEqual({ dorsal: 77 });   // el porter no té aspecte
  });
  it('els dorsals són únics dins l\'equip però poden repetir-se entre equips (0 és vàlid)', () => {
    const o = migra({ jugadors: { 1: { dorsal: 9 }, 2: { dorsal: 0 } } });   // el 9 ja el porta Kenneth (slot 4 per defecte)
    expect(o.jugadors[1]?.dorsal).toBeUndefined(); expect(o.jugadors[2]?.dorsal).toBe(0);
    expect(dorsalDe(o, 0, 2)).toBe(0); expect(dorsalRepetit(o, 0, 9, 1)).toBe(4); expect(dorsalRepetit(o, 1, 9, 1)).toBe(-1);
  });
  it('desa i carrega, i tolera magatzem absent, corrupte o ple', () => {
    const m = memoria(); const o = defecte(); o.name = 'Prova'; o.jugadors[3] = { cabell: 3 };
    expect(desa(m, o)).toBe(true); expect(carrega(m).name).toBe('Prova'); expect(carrega(m).jugadors[3]).toEqual({ cabell: 3 });
    m.d[CLAU] = '{trencat'; expect(carrega(m)).toEqual(defecte()); expect(carrega(null)).toEqual(defecte());
    expect(desa({ getItem: () => null, setItem: () => { throw new Error('quota'); } }, o)).toBe(false); expect(desa(null, o)).toBe(false);
    const v1 = memoria(); v1.d[CLAU_ANTIGA] = JSON.stringify({ name: 'Antic' }); expect(carrega(v1).name).toBe('Antic');
  });
  it('el partit usa el nom, el dorsal i l\'aspecte triats, i canviar el nom no canvia la cara', () => {
    nouPartit(); const abans = aspecteJugador(state.teams[0].players[3]).clau;
    OPCIONS.jugadors[3] = { nom: 'Nou Nom', dorsal: 0 }; OPCIONS.rival.jugadors[2] = { pell: 5, cabell: 6 }; nouPartit();
    const p = state.teams[0].players[3]; expect(p.name).toBe('Nou Nom'); expect(p.number).toBe(0); expect(aspecteJugador(p).clau).toBe(abans);
    expect(aspecteJugador(state.teams[1].players[2]).clau.startsWith('6-')).toBe(true); expect(aspecteJugador(state.teams[1].players[2]).clau.endsWith('-5')).toBe(true);
    expect(aspecteJugador(state.teams[1].players[1]).clau.endsWith('-0')).toBe(true);   // pell per defecte
  });
  it('el rival editat canvia a la 2a equipació si la seva 1a és massa semblant; si no, juga amb la 1a', () => {
    OPCIONS.rival.editat = true; OPCIONS.rival.colors.shirt = OPCIONS.colors.shirt; OPCIONS.rival.segona.shirt = '#f4f1ea';
    expect(triaEquipacions(OPCIONS).kit1.shirt).toBe('#f4f1ea');
    OPCIONS.rival.colors.shirt = '#2d6cdf'; expect(triaEquipacions(OPCIONS).kit1.shirt).toBe('#2d6cdf');
  });
  it('el rival sense editar tria sol l\'equipació que contrasta amb la de l\'usuari', () => {
    OPCIONS.colors.shirt = '#2d6cdf'; const k = triaEquipacions(OPCIONS).kit1; expect(k.shirt).not.toBe('#2d6cdf');
  });
  it("l'equipament del porter (casc, guardes, guants) es valida, es desa i arriba a l'equipació", () => {
    const m = memoria(); OPCIONS.colors.casc = '#d7263d'; OPCIONS.colors.guants = '#f2c200'; desa(m, OPCIONS);
    const o = carrega(m); expect(o.colors.casc).toBe('#d7263d'); expect(o.colors.guants).toBe('#f2c200'); expect(o.colors.guardes).toBe('#f4f1ea');
    const k = triaEquipacions(o).kit0; expect(k.casc).toBe('#d7263d'); expect(k.guants).toBe('#f2c200'); expect(k.guardes).toBeUndefined();   // el color de l'art no es tenyeix
    const dolent = migra({ colors: { casc: '#123456', guants: 'vermell' } }); expect(dolent.colors.casc).toBe('#f4f1ea'); expect(dolent.colors.guants).toBe('#ff6a00');
  });
  it("el color dels guants dels jugadors de camp es valida, es desa i arriba a l'equipació (negre de sèrie, sense canvi)", () => {
    expect(triaEquipacions(OPCIONS).kit0.guantsJug).toBeUndefined();
    const m = memoria(); OPCIONS.colors.guantsJug = '#f2c200'; desa(m, OPCIONS);
    const o = carrega(m); expect(o.colors.guantsJug).toBe('#f2c200'); expect(triaEquipacions(o).kit0.guantsJug).toBe('#f2c200');
    expect(migra({ colors: { guantsJug: 'vermell' } }).colors.guantsJug).toBe('#15151c');
  });
});
