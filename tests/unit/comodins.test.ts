// Equips de comodins (data/equips.json): repartiment dels jugadors base, colors de cabell, tria del rival i equipació pròpia.
import { describe, it, expect } from 'vitest';
import { TEAMS, idRival } from '../../src/data/equips';
import { triaEquipacions } from '../../src/core/MatchEngine';
import { defecte } from '../../src/core/ConfigEquip';
import cabells from '../../data/equips_comodins.json';

const COMODINS = Object.entries(TEAMS).filter(([, e]) => e.kit);   // equips fets de comodins (la Llista Negra en fa servir de provisionals, però no és un d'ells)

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

  it('tots els noms són diferents, també respecte a l’Alpicat i la Llista Negra', () => {
    const noms = Object.values(TEAMS).flatMap(e => e.players.map((p: any) => p.name));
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

describe('tria del rival', () => {
  it('?rival=<id> tria aquell equip; sense paràmetre, o amb un id desconegut o l’Alpicat, la Llista Negra', () => {
    expect(idRival('?rival=dragons')).toBe('dragons');
    expect(idRival('')).toBe('olimpic');
    expect(idRival('?rival=inventat')).toBe('olimpic');
    expect(idRival('?rival=alpicat')).toBe('olimpic');
  });

  it('un rival amb equipació pròpia la fa servir si no es confon amb la de l’usuari', () => {
    const k = triaEquipacions(defecte(), TEAMS.dragons).kit1;
    expect(k.shirt).toBe(TEAMS.dragons.kit!.shirt);
    expect(k.shorts).toBe(TEAMS.dragons.kit!.shorts);
    expect(k.keeper).toBe(TEAMS.dragons.kit!.keeper);
  });

  it('si la samarreta del rival s’assembla a la de l’usuari, en tria una altra que contrasti', () => {
    const o = defecte(); o.colors.shirt = TEAMS.onix.kit!.shirt;
    expect(triaEquipacions(o, TEAMS.onix).kit1.shirt).not.toBe(TEAMS.onix.kit!.shirt);
  });
});
