// Esperit d'equip, tècniques amb nom per a tothom i estils de la IA.
// Story: design/analisi-jugabilitat.md (fase 3).
import { describe, expect, it } from 'vitest';
import { CONFIG, state } from '../../src/core/rt';
import { nouPartit, sumaEsperit, llancaJugada, porterDe } from '../../src/core/MatchEngine';
import { valorsDuel, probBloqueigXut } from '../../src/core/DuelResolver';
import { menuDefensa, menuPorter, jugadesDe } from '../../src/core/MenuModels';
import { estilIA } from '../../src/core/TacticsAI';
import { ACT } from '../../src/data/accions';
import { TEAMS, ESTILS, ARQUETIPS } from '../../src/data/equips';

describe("esperit d'equip", () => {
  it("s'omple amb les bones jugades i en arribar a 100 s'encén per a les jugades següents i torna a zero", () => {
    nouPartit(); sumaEsperit(0, 60); expect(state.teams[0].esperit).toBe(60); expect(state.teams[0].esperitJugades).toBe(0);
    sumaEsperit(0, 50); expect(state.teams[0].esperit).toBe(0); expect(state.teams[0].esperitJugades).toBe(CONFIG.esperit_jugades.value);
  });
  it('encès, dona el bonus a atac i defensa, i cada jugada en gasta una', () => {
    nouPartit(); const att = state.teams[0].players[2], def = state.teams[1].players[1], d: any = { kind: 'dribble', att, def, atkAct: 'regat', defAct: 'd_marcatge' };
    const v0 = valorsDuel(d); state.teams[0].esperitJugades = 2;
    expect(valorsDuel(d).vatk).toBeCloseTo(v0.vatk * (1 + CONFIG.esperit_bonus.value), 5); expect(valorsDuel(d).vdef).toBeCloseTo(v0.vdef, 5);
    state.duel = d; llancaJugada(d); expect(d.esperitAtt).toBe(true); expect(state.teams[0].esperitJugades).toBe(1);
  });
  it('un gol omple molt la barra de qui marca i una mica la de qui el rep', () => {
    nouPartit(); const att = state.teams[0].players[2], d: any = { kind: 'shot', att, def: porterDe(1), atkAct: 'x_ras', defAct: 'k_bloca' };
    state.duel = d; llancaJugada(d); d.res = 'goal'; d.win = true; state.cine.despres();
    expect(state.teams[0].esperit).toBe(CONFIG.esperit_gol.value); expect(state.teams[1].esperit).toBe(CONFIG.esperit_gol_rebut.value);
  });
});

describe('tècniques, arquetips i estils a les dades', () => {
  it('cada jugador amb nom propi té almenys dues tècniques (els comodins, cap o més); totes existeixen i tenen acció base', () => {
    for (const t of Object.values(TEAMS)) for (const p of t.players) {
      if (!t.kit || t === TEAMS.olimpic) expect(p.sig.length, p.name).toBeGreaterThanOrEqual(2);   // els equips de comodins: només un o dos jugadors en porten
      for (const id of p.sig) { expect(ACT[id], id).toBeTruthy(); expect(ACT[ACT[id].base], id).toBeTruthy(); expect(ACT[id].sig).toBe(true); }
      expect(ARQUETIPS[p.arq], p.name).toBeTruthy();
    }
  });
  it("les tècniques de defensa surten al menú de defensa, les de porter al del porter, i cap de les dues al d'atac", () => {
    nouPartit(); const teo = state.players.find((p: any) => p.nomBase === 'Teo'), riv = state.teams[1].players[2], k = porterDe(0);
    const d: any = { kind: 'dribble', att: riv, def: teo, atkAct: 'regat' };
    expect(menuDefensa(d).items.map((i: any) => i.label)).toContain(ACT.sig_teo2.name);
    expect(menuPorter({ kind: 'shot', att: riv, def: k, atkAct: 'x_ras' } as any).items.map((i: any) => i.label)).toContain(ACT.sig_adam2.name);
    expect(jugadesDe({ att: teo, def: null } as any)).not.toContain('sig_teo2');
  });
  it("l'estil de l'equip canvia la IA (el de pressió pressiona més lluny) i un xut aixecat costa més de tallar", () => {
    nouPartit(); expect(ESTILS[state.teams[1].estil]).toBeTruthy(); expect(estilIA(1, 'press')).toBeGreaterThan(estilIA(0, 'press'));
    const att = state.teams[0].players[2], bl = state.teams[1].players[1];
    expect(probBloqueigXut({ att, atkAct: 'x_cullera' } as any, bl, 'desvia')).toBeLessThan(probBloqueigXut({ att, atkAct: 'x_ras' } as any, bl, 'desvia'));
  });
});
