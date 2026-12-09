// Joc d'equip: paret, passa i remata (rematada de primera) i combinacions amb nom.
// Story: design/analisi-jugabilitat.md (fase 2).
import { describe, expect, it } from 'vitest';
import { CONFIG, setSeed, state } from '../../src/core/rt';
import { nouPartit, donaBola, iniciaDuel, porterDe } from '../../src/core/MatchEngine';
import { valorsDuel } from '../../src/core/DuelResolver';
import { menuActual, botonsMenu, jugadesDe, alTriarAtac, triaCompany } from '../../src/core/MenuModels';
import { ACT } from '../../src/data/accions';
import { guio } from '../../src/ui/Guio';

const jug = (nom: string): any => state.players.find((p: any) => p.nomBase === nom);
/** Pol amb la pilota a mitja pista rival, Arnau davant de la porteria, i (si `marcat`) Ragnar a sobre de Pol. La resta, lluny. */
function escena(marcat: boolean, llavor = 1) {
  nouPartit(); setSeed(llavor);
  const pol = jug('Pol'), arnau = jug('Arnau'), def = jug('Ragnar');
  for (const q of state.players) { if (q.keeper) continue; q.x = 1.5; q.y = 34; q.vx = q.vy = 0; q.stun = 0; }
  pol.x = 6; pol.y = 14; arnau.x = 12; arnau.y = 8; def.x = marcat ? 6.5 : 18; def.y = marcat ? 12.5 : 30;
  donaBola(pol); state.ctrl = pol; state.mode = 'PATINATGE';
  iniciaDuel(pol, marcat ? def : null, !marcat);
  return { pol, arnau, def, d: state.duel };
}
const tria = (d: any, id: string): void => alTriarAtac(d)(id);
const acaba = (): void => { state.cine.despres(); };

describe('paret', () => {
  it('surt al menú quan et marquen i tens un company a prop, i es juga contra qui et marca', () => {
    const { d, def } = escena(true);
    expect(botonsMenu(menuActual()).map((b: any) => b.label)).toContain(ACT.paret.name);
    tria(d, 'paret'); expect(state.mode).toBe('DUEL'); expect(state.eligeixCompany).toBeTruthy(); triaCompany(jug('Arnau')); expect(state.mode).toBe('CINEMATICA'); expect(d.target).toBe(jug('Arnau')); expect(d.def).toBe(def); expect(d.defAct).toBeTruthy();
  });
  it('si surt bé el portador guanya metres i conserva la pilota; si no, la perd', () => {
    const vist = new Set<string>();
    for (let i = 1; i <= 40 && vist.size < 2; i++) {
      const { d, pol, def } = escena(true, i), y0 = pol.y; tria(d, 'paret'); triaCompany(jug('Arnau'));
      const f = guio(d); expect(f[f.length - 1].length).toBeGreaterThan(0);
      if (d.foul || d.res === 'embolicada') continue;
      acaba();
      if (d.win) { expect(state.ball.carrier).toBe(pol); expect(pol.y).toBeLessThan(y0 - 3); vist.add('ok'); } else { expect(state.ball.carrier).toBe(def); vist.add('ko'); }
    }
    expect(vist.size).toBe(2);
  });
  it("la paret és forta contra l'entrada i feble contra el bloqueig", () => {
    const { d, def } = escena(true);
    expect(valorsDuel({ ...d, atkAct: 'paret', defAct: 'd_entrada', def }).vatk).toBeGreaterThan(valorsDuel({ ...d, atkAct: 'paret', defAct: 'd_bloqueig', def }).vatk);
  });
});

describe('passa i remata', () => {
  it("amb un company davant de la porteria s'ofereix a Jugades, i el receptor remata de primera sense cap menú entremig", () => {
    const { d, pol, arnau } = escena(false);
    expect(jugadesDe(d)).toContain('p_remat');
    tria(d, 'p_remat'); expect(d.target).toBe(arnau); expect(state.mode).toBe('CINEMATICA');
    acaba();   // la passada arriba (ningú a la línia): xut immediat del receptor
    expect(state.mode).toBe('CINEMATICA'); expect(state.cine.kind).toBe('shot');
    const x = state.cine.d; expect(x.att).toBe(arnau); expect(x.atkAct).toBe('x_primera'); expect(x.primera).toBe(true); expect(x.def).toBe(porterDe(1)); expect(x.assistent).toBe(pol);
    const f = guio(x); expect(f).toHaveLength(x.plans.length);
  });
  it('la rematada de primera té el bonus configurat', () => {
    const { arnau } = escena(false), k = porterDe(1), base: any = { att: arnau, def: k, atkAct: 'x_primera', defAct: 'k_bloca' };
    expect(valorsDuel({ ...base, primera: true }).vatk).toBeCloseTo(valorsDuel(base).vatk * CONFIG.remat_bonus.value, 5);
  });
  it('sense cap company a prop de la porteria no surt', () => {
    const { d, arnau } = escena(false); arnau.y = 30;
    expect(jugadesDe(d)).not.toContain('p_remat');
  });
});

describe('combinacions amb nom', () => {
  it('el Doble Llamp només surt a Pol amb Arnau a la pista, i acaba amb la rematada de la combinació', () => {
    const { d, arnau } = escena(false);
    expect(jugadesDe(d)).toContain('combo_llamp');
    tria(d, 'combo_llamp'); expect(d.target).toBe(arnau); acaba();
    expect(state.cine.d.atkAct).toBe('x_combo_llamp'); expect(state.cine.d.att).toBe(arnau);
    const b = escena(false); b.arnau.bench = true; expect(jugadesDe(b.d)).not.toContain('combo_llamp');
  });
  it('totes les combinacions de les dades tenen parella real i rematada definida', () => {
    nouPartit();
    for (const id of Object.keys(ACT)) { const A = ACT[id]; if (!A.combo) continue; expect(ACT[A.remat].kind).toBe('shot'); for (const n of A.combo) expect(jug(n)).toBeTruthy(); }
  });
});
