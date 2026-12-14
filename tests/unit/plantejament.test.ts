// Plantejament de l'equip: decisió tàctica a l'inici, al descans i després d'encaixar, amb pros i contres reals.
// Story: docs/ok-legends/PLA_MILLORES.md (bloc 2, decisions tàctiques).
import { describe, expect, it } from 'vitest';
import { CONFIG, setSeed, state } from '../../src/core/rt';
import { nouPartit, donaBola, iniciaDuel, iniciPartit, acabaPart, pasPartit } from '../../src/core/MatchEngine';
import { valorsDuel } from '../../src/core/DuelResolver';
import { aplicaPlantejament, PLANTEJAMENTS } from '../../src/core/Plantejament';
import { executa } from '../../src/core/Commands';
import './sense-guio';

function duel() {
  nouPartit(); setSeed(3);
  const att = state.teams[0].players[2], def = state.teams[1].players[1];
  for (const q of state.players) { if (q.keeper || q === att || q === def) continue; q.x = 1.5; q.y = 20; }
  att.x = 10; att.y = 15; def.x = 10.5; def.y = 13.2; donaBola(att); state.ctrl = att; state.mode = 'PATINATGE';
  iniciaDuel(att, def, false);
  return { att, def, d: state.duel };
}

describe('plantejament', () => {
  it("a l'inici del partit es tria el plantejament abans de la sacada, i triar-lo fa la sacada", () => {
    nouPartit(); iniciPartit();
    expect(state.mode).toBe('DUEL'); expect(state.duel).toBeNull();
    expect(state.menu.stack[0].items.map((i: any) => i.id)).toEqual(['PRESSIO_ALTA', 'BLOC_BAIX', 'CONTRAATAC']);
    expect(executa({ tipus: 'plantejament', jugador: 0, accio: 'BLOC_BAIX' }).ok).toBe(true);
    expect(state.teams[0].plantejament).toBe('BLOC_BAIX'); expect(state.teams[0].formation).toBe('BLOC_BAIX');
    expect(state.mode).toBe('CINEMATICA'); expect(state.cine.kind).toBe('sacada');
  });
  it('al descans també es pregunta', () => {
    nouPartit(); state.half = 1; acabaPart();
    for (let i = 0; i < 200 && state.mode !== 'DUEL'; i++) pasPartit(1 / 30);
    expect(state.mode).toBe('DUEL'); expect(state.menu.stack[0].plantejament).toBe(true);
  });
  it('Pressió alta defensa millor però recupera menys energia', () => {
    const { def, d } = duel(); d.atkAct = 'regat'; d.defAct = 'd_bloqueig';
    const sense = valorsDuel(d).vdef; aplicaPlantejament(1, 'PRESSIO_ALTA');
    expect(valorsDuel(d).vdef).toBeCloseTo(sense * PLANTEJAMENTS.PRESSIO_ALTA.def, 5);
    expect(PLANTEJAMENTS.PRESSIO_ALTA.recupera).toBeLessThan(1); void def;
  });
  it('Contraatac: més força just després de recuperar la pilota, i no més tard', () => {
    const { d } = duel(); d.atkAct = 'regat'; d.defAct = 'd_bloqueig';
    const sense = valorsDuel(d).vatk; aplicaPlantejament(0, 'CONTRAATAC');
    state.recuperacioEquip = 0; state.recuperacioT = state.t;
    expect(valorsDuel(d).vatk).toBeGreaterThan(sense);
    state.recuperacioT = state.t - PLANTEJAMENTS.CONTRAATAC.contra_s - 1;
    expect(valorsDuel(d).vatk).toBeCloseTo(sense, 5);
  });
  it('Bloc baix: ataca menys', () => {
    const { d } = duel(); d.atkAct = 'regat'; d.defAct = 'd_bloqueig';
    const sense = valorsDuel(d).vatk; aplicaPlantejament(0, 'BLOC_BAIX');
    expect(valorsDuel(d).vatk).toBeLessThan(sense);
  });
  it('amb plantejament_menu a 0 la sacada inicial és directa', () => {
    const v = CONFIG.plantejament_menu.value; CONFIG.plantejament_menu.value = 0;
    try { nouPartit(); iniciPartit(); expect(state.mode).toBe('CINEMATICA'); } finally { CONFIG.plantejament_menu.value = v; }
  });
});
