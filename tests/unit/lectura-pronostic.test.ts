// Lectura del rival («tell»), pronòstic de cada opció i accions situacionals del menú d'atac.
// Story: design/analisi-jugabilitat.md (fase 1: decisions amb informació).
import { describe, expect, it } from 'vitest';
import { CONFIG, setSeed, state } from '../../src/core/rt';
import { nouPartit, donaBola, iniciaDuel, atacantDecideix } from '../../src/core/MatchEngine';
import { probExit, valorsDuel, POOL_DEF, POOL_PORTER } from '../../src/core/DuelResolver';
import { preveuDefensaIA } from '../../src/core/TacticsAI';
import { menuActual, botonsMenu, pronosticAccio, triaCompany, menuTipusPassada } from '../../src/core/MenuModels';
import { ACT } from '../../src/data/accions';
import './sense-guio';

function duel(llavor = 1) {
  nouPartit(); setSeed(llavor);
  const att = state.teams[0].players[2], def = state.teams[1].players[1];
  for (const q of state.players) { if (q.keeper || q === att || q === def) continue; q.x = 1.5; q.y = 20; }
  att.x = 10; att.y = 15; donaBola(att); def.x = 10.5; def.y = 13.2; def.stun = 0; state.ctrl = att; state.mode = 'PATINATGE';
  iniciaDuel(att, def, false);
  return { att, def, d: state.duel };
}

describe('lectura del rival i pronòstic', () => {
  it("en obrir el duel el rival ja té pensada la resposta i el menú diu què sembla que prepara", () => {
    const { def, d } = duel();
    expect(POOL_DEF).toContain(d.defPrevista); expect(POOL_DEF).toContain(d.tell); expect(POOL_PORTER).toContain(d.porterPrevist);
    expect(menuActual().sub).toContain(def.name); expect(menuActual().sub).toContain(ACT[d.tell].name);
  });
  it('el rival fa el que tenia pensat (no tria després de veure la jugada) i la lectura sol ser certa', () => {
    let certes = 0; const N = 80;
    for (let i = 1; i <= N; i++) {
      const { d } = duel(i); const prevista = d.defPrevista; if (d.tell === prevista) certes++;
      d.atkAct = 'regat'; d.kind = 'dribble'; state.menu.stack = []; atacantDecideix(d);
      expect(d.defAct).toBe(prevista);
    }
    expect(certes / N).toBeGreaterThan(0.55); expect(certes / N).toBeLessThan(0.97);
  });
  it("l'arquetip marca la tendència: l'agressiu entra més que el mur", () => {
    nouPartit(); setSeed(3);
    const compta = (arq: string): number => { const j: any = { ...state.teams[1].players[1], arq, sig: [] }; let n = 0; for (let i = 0; i < 300; i++) if (preveuDefensaIA(j, POOL_DEF) === 'd_entrada') n++; return n; };
    expect(compta('agressiu')).toBeGreaterThan(compta('mur') * 1.8);
  });
  it("el pronòstic segueix la taula de contres: el regat és millor contra el bloqueig que contra una entrada, i el ganxo és més fort contra l'entrada que contra qui aguanta", () => {
    const { def, d } = duel();
    expect(probExit(d, 'regat', 'd_bloqueig', def)).toBeGreaterThan(probExit(d, 'regat', 'd_entrada', def));
    expect(valorsDuel({ ...d, atkAct: 'ganxo', defAct: 'd_entrada', def }).vatk).toBeGreaterThan(valorsDuel({ ...d, atkAct: 'ganxo', defAct: 'd_marcatge', def }).vatk);
    const pr = pronosticAccio(d, 'regat')!; expect(pr.p).toBeGreaterThanOrEqual(0); expect(pr.p).toBeLessThanOrEqual(1); expect([0, 1, 2]).toContain(pr.nivell);
  });
  it('el menú marcat ofereix regat i ganxo, i el de xutar el xut de cullera', () => {
    const { d } = duel();
    const noms = botonsMenu(menuActual()).map((b: any) => b.label);
    expect(noms).toContain(ACT.regat.name); expect(noms).toContain(ACT.ganxo.name);
    expect(pronosticAccio(d, 'x_cullera')).not.toBeNull();
  });
  it('amb un rival a la línia de passada es tria com fer-la (rasa, aixecada o a la tanca); amb el camí net surt directa', () => {
    const { att, def, d } = duel(); const comp = state.teams[0].players[3];
    comp.x = 10; comp.y = 8; def.x = 10.2; def.y = 11.5;   // el defensor, al mig de la línia
    d.atkAct = null; state.eligeixCompany = { d, id: 'passada_forcada' }; triaCompany(comp);
    expect(state.mode).toBe('DUEL'); expect(botonsMenu(menuActual()).slice(0, 3).map((b: any) => b.label)).toEqual([ACT.passada_forcada.name, ACT.p_aixecada.name, ACT.p_tanca.name]);
    expect(menuTipusPassada(d, 'p_rasa', def).items[1].pron.p).toBeGreaterThan(menuTipusPassada(d, 'p_rasa', def).items[0].pron.p);   // l'aixecada supera el bloqueig
    const b = duel(); const c2 = state.teams[0].players[3]; c2.x = 4; c2.y = 16; b.def.x = 16; b.def.y = 13;
    state.eligeixCompany = { d: b.d, id: 'p_rasa' }; triaCompany(c2); expect(state.mode).toBe('CINEMATICA'); expect(b.att).toBeDefined();
    expect(CONFIG.tell_base.value).toBeGreaterThan(0.5); expect(att).toBeDefined();
  });
});
