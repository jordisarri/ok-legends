// Equips de comodins (data/equips.json): repartiment dels jugadors base, colors de cabell, tria del rival i equipació pròpia.
import { describe, it, expect } from 'vitest';
import { TEAMS, idRival } from '../../src/data/equips';
import { triaEquipacions } from '../../src/core/MatchEngine';
import cabells from '../../data/equips_comodins.json';

const COMODINS = Object.entries(TEAMS).filter(([id, e]) => e.kit && id !== 'olimpic' && !id.startsWith('tempesta'));   // equips fets de comodins (la Llista Grisa en fa servir de provisionals i La Tempesta té els seus emmascarats: no en són)

describe('equips de comodins', () => {
  it('hi ha els cinc equips del mode història, de 5 jugadors cadascun', () => {
    expect(COMODINS.map(([id]) => id).sort()).toEqual(['aurora', 'dragons', 'fulgor', 'legio', 'onix']);
    for (const [, e] of COMODINS) expect(e.players).toHaveLength(5);
  });

  it('dins un equip no es repeteix cap jugador base ni cap dorsal', () => {
    for (const [, e] of COMODINS) {
      const bases = e.players.map((p: any) => p.comodi), dorsals = e.players.map((p: any) => p.number);
      expect(new Set(bases).size).toBe(bases.length);
      expect(new Set(dorsals).size).toBe(dorsals.length);
    }
  });

  it('la combinació jugador de camp + color de cabell no es repeteix entre equips', () => {
    const camp = COMODINS.flatMap(([, e]) => e.players.filter((p: any) => p.role !== 'PORTER').map((p: any) => `${p.comodi}:${p.cabell}`));
    expect(camp).toHaveLength(20);
    expect(new Set(camp).size).toBe(camp.length);
  });

  it('tots els noms són diferents, també respecte a l’Alpicat i la Llista Grisa', () => {
    const noms = Object.entries(TEAMS).filter(([id]) => id !== 'tempesta_final').flatMap(([, e]) => e.players.map((p: any) => p.name));   // La Tempesta de la final són els mateixos emmascarats, a cara descoberta
    expect(new Set(noms).size).toBe(noms.length);
  });

  it('els colors de cabell existeixen i el porter fa servir el comodí porter', () => {
    for (const [, e] of COMODINS) for (const p of e.players) {
      expect(Object.keys(cabells.cabells)).toContain(p.cabell);
      expect(p.comodi === 'comodi09').toBe(p.role === 'PORTER');
    }
  });

  it('cada equip de comodins té una combinació de samarreta, pantalons i mitgetes única', () => {
    const kits = COMODINS.map(([, e]) => `${e.kit!.shirt}${e.kit!.shorts}${e.kit!.sock}`);
    expect(new Set(kits).size).toBe(kits.length);
  });
});

describe('La Tempesta (emmascarats)', () => {
  const t = TEAMS.tempesta;
  it('juga amb 5: un porter emmascarat i quatre jugadors de camp emmascarats, tots iguals', () => {
    expect(t.players).toHaveLength(5);
    for (const p of t.players) expect(p.comodi).toBe(p.role === 'PORTER' ? 'comodi11' : 'comodi10');
  });
  it('tots porten tècnica pròpia i van tot de negre', () => {
    for (const p of t.players) expect((p as any).sig.length).toBeGreaterThan(0);
    expect(t.kit).toEqual({ shirt: '#1a1a21', shorts: '#1a1a21', sock: '#1a1a21', keeper: '#1a1a21' });
  });
  it('els jugadors es diuen pel sobrenom de temporal i els dorsals no es repeteixen', () => {
    expect(t.players.map((p: any) => p.name).sort()).toEqual(['Boira', 'Gebre', 'Llamp', 'Tro', 'Xàfec']);
    expect(new Set(t.players.map((p: any) => p.number)).size).toBe(5);
  });
});

describe('La Tempesta de la final (a cara descoberta)', () => {
  const t = TEAMS.tempesta_final;
  it('juga amb el Cicló (l\'Albert) i els quatre de la Tempesta emmascarada, cadascun amb el seu art', () => {
    expect(t.players.map((p: any) => p.name).sort()).toEqual(['Boira', 'Cicló', 'Gebre', 'Llamp', 'Tro']);
    for (const p of t.players) { expect(p.art).toBeTruthy(); expect(p.comodi).toBeUndefined(); }
    const emm = TEAMS.tempesta.players.map((p: any) => p.name);
    expect(t.players.filter((p: any) => p.name !== 'Cicló').every((p: any) => emm.includes(p.name))).toBe(true);
  });
  it('tots porten tècnica pròpia', () => { for (const p of t.players) expect((p as any).sig.length).toBeGreaterThan(0); });
});

describe('tria del rival', () => {
  it('?rival=<id> tria aquell equip; sense paràmetre, o amb un id desconegut o l’Alpicat, la Llista Grisa', () => {
    expect(idRival('?rival=dragons')).toBe('dragons');
    expect(idRival('')).toBe('olimpic');
    expect(idRival('?rival=inventat')).toBe('olimpic');
    expect(idRival('?rival=alpicat')).toBe('olimpic');
  });

  it('cada rival juga amb la seva equipació, sempre la mateixa', () => {
    for (const [id, e] of Object.entries(TEAMS)) {
      if (id === 'alpicat') continue;
      const k = triaEquipacions(e).kit1;
      expect(k.shirt, id).toBe(e.kit!.shirt); expect(k.shorts, id).toBe(e.kit!.shorts); expect(k.keeper, id).toBe(e.kit!.keeper);
    }
  });
});
