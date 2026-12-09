// Cara a cara amb el porter: en arribar-hi (o travessar la porteria) s'obre el menú Xutar · Driblar · Passar · Aixeca i pica.
import { describe, expect, it } from 'vitest';
import { CONFIG, setSeed, state } from '../../src/core/rt';
import { nouPartit, donaBola, comprovaDuel, porterDe, aplicaEspecial } from '../../src/core/MatchEngine';
import { menuActual, botonsMenu } from '../../src/core/MenuModels';
import { plansXut } from '../../src/core/Plans';
import { ACT } from '../../src/data/accions';

const nou = (): void => { setSeed(1); nouPartit(); };
function davantPorter(y: number) {
  nou();
  const c = state.teams[0].players[2], pt = porterDe(1);
  for (const q of state.teams[1].players) { if (q.keeper) continue; q.x = 2; q.y = 38; q.vx = q.vy = 0; q.stun = 0; }
  c.x = 10; c.y = y; c.vx = c.vy = 0; c.stun = 0; donaBola(c); state.ctrl = c; state.mode = 'PATINATGE'; state.duelCool = 0; state.gracia = 0;
  return { c, pt };
}

describe('cara a cara amb el porter', () => {
  it("a prop del porter surt el menú amb Xutar, Driblar, Passar i Aixeca i pica", () => {
    const { pt } = davantPorter(2.5); pt.x = 10; pt.y = 0.8;
    comprovaDuel(); expect(state.mode).toBe('DUEL');
    const m = menuActual(), noms = botonsMenu(m).map((b: any) => b.label);
    expect(noms).toHaveLength(4); expect(noms).toContain(ACT.x_aixeca.name); expect(state.duel.special).toBe('cara');
  });
  it("el porter no es pot traspassar: el menú cara a cara surt encara que hi hagi temps de gràcia o d'enfriament", () => {
    const { pt } = davantPorter(2.5); pt.x = 10; pt.y = 0.8; state.gracia = 5; state.duelCool = 5; state.ctrl.stun = 0.5;
    comprovaDuel(); expect(state.mode).toBe('DUEL'); expect(state.duel.special).toBe('cara');
  });
  it("tampoc es pot passar pel costat del porter: arribar a la línia de gol pels laterals de la zona obre el menú", () => {
    for (const x of [3, 5, 15, 17]) { const { c, pt } = davantPorter(2.8); pt.x = 10; pt.y = 0.8; c.x = x; comprovaDuel(); expect(state.mode, `x=${x}`).toBe('DUEL'); }
  });
  it("travessar la línia de porteria també l'obre; lluny del porter no", () => {
    const { pt } = davantPorter(-0.5); pt.x = 10; pt.y = 0.8; comprovaDuel(); expect(state.mode).toBe('DUEL');
    davantPorter(12); comprovaDuel(); expect(state.mode).toBe('PATINATGE');
  });
  it("sense cap rival a la vora no s'interromp el patinatge, ni a prop de la porteria (zona_xut_auto_radi a 0); amb la zona activada, el menú surt sol", () => {
    const { pt } = davantPorter(7); pt.x = 10; pt.y = 0.8; pt.out = true; comprovaDuel(); expect(state.mode).toBe('PATINATGE');
    CONFIG.zona_xut_auto_radi.value = 6; comprovaDuel(); CONFIG.zona_xut_auto_radi.value = 0; expect(state.mode).toBe('DUEL');
    davantPorter(11); comprovaDuel(); expect(state.mode).toBe("PATINATGE");
  });
  it("Aixeca i pica té el pla propi (aixeca en lloc de cos) i Marcar no té cost d'energia", () => {
    const { c } = davantPorter(10); const d: any = { att: c, def: porterDe(1), atkAct: 'x_aixeca', res: 'save', kind: 'shot' };
    const p = plansXut(d).map(q => q.pla); expect(p).toContain('aixeca'); expect(p).not.toContain('cos');
    expect(ACT.d_marcatge.cost).toBe(0);
  });
  it("regat guanyat al porter: surt un xut automàtic que és gol amb la probabilitat configurada", () => {
    const prob = (p: number): number => {
      let gols = 0; const N = 200;
      for (let i = 0; i < N; i++) {
        const { c, pt } = davantPorter(2.5); pt.x = 10; pt.y = 0.8; CONFIG.regat_porter_gol.value = p; setSeed(i + 11);
        const d: any = { kind: 'dribble', att: c, def: pt, atkAct: 'regat', defAct: 'k_bloca', special: 'cara', phase: 1, win: true };
        aplicaEspecial(d); if (state.cine.d.kind !== 'shot') throw new Error('no és un xut'); if (state.cine.d.res === 'goal') gols++;
      }
      return gols / N;
    };
    expect(prob(1)).toBe(1); expect(prob(0)).toBeLessThan(0.5);
    const m = prob(0.7); expect(m).toBeGreaterThan(0.55); expect(m).toBeLessThan(0.85);
  });
});
