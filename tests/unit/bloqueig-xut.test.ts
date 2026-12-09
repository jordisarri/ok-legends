// Xut tallat per un jugador de camp: si un rival és enmig del xutador i la porteria, pot desviar el xut o quedar-se la pilota.
// Story: design/analisi-jugabilitat.md (fase 2, cadena de defensors a la línia de xut).
import { describe, expect, it } from 'vitest';
import { CONFIG, setSeed, state } from '../../src/core/rt';
import { nouPartit, donaBola, iniciaDuel, atacantDecideix, blocadorDecideix, porterDe, pasPartit } from '../../src/core/MatchEngine';
import { rivalALiniaDeXut } from '../../src/core/consultes';
import { probBloqueigXut } from '../../src/core/DuelResolver';
import { menuActual, botonsMenu } from '../../src/core/MenuModels';
import { T } from '../../src/i18n/ca';

/** Xutador de l'equip `equip` a 11 m de la porteria que ataca, i un rival de camp a `dx` metres de la línia de xut (la resta, lluny). */
function escena(equip: number, dx: number, llavor = 1) {
  nouPartit(); setSeed(llavor);
  const att = state.teams[equip].players.find((p: any) => !p.keeper && !p.bench), cap = equip === 0 ? -1 : 1, gy = equip === 0 ? 3 : 37;
  for (const q of state.players) { if (q.keeper || q === att) continue; q.x = 1.5; q.y = 20; q.vx = q.vy = 0; q.stun = 0; }
  att.x = 10; att.y = gy - cap * 11; att.stun = 0; donaBola(att);
  const bl = state.teams[1 - equip].players.find((p: any) => !p.keeper && !p.bench);
  bl.x = 10 + dx; bl.y = gy - cap * 6;
  state.mode = 'PATINATGE'; state.duelCool = 0; state.gracia = 0;
  return { att, bl };
}
const acabaCine = (): void => { for (let i = 0; i < 4000 && state.mode === 'CINEMATICA'; i++) { if (state.cine) state.cine.complet = true; pasPartit(1 / 30); state.cine && (state.cine.bt = 99); } };

describe('xut tallat per un jugador de camp', () => {
  it('detecta el rival que és a la línia de xut i ignora el que en queda lluny', () => {
    const a = escena(0, 0.4); expect(rivalALiniaDeXut(a.att, CONFIG.bloc_xut_radi.value)).toBe(a.bl);
    const b = escena(0, 4); expect(rivalALiniaDeXut(b.att, CONFIG.bloc_xut_radi.value)).toBeNull();
  });
  it('quedar-se la pilota és més difícil que desviar-la, i un xut potent costa més de tallar', () => {
    const { att, bl } = escena(0, 0.4), d: any = { att, atkAct: 'x_ras' }, f: any = { att, atkAct: 'x_slap' };
    expect(probBloqueigXut(d, bl, 'queda')).toBeLessThan(probBloqueigXut(d, bl, 'desvia'));
    expect(probBloqueigXut(f, bl, 'desvia')).toBeLessThanOrEqual(probBloqueigXut(d, bl, 'desvia'));
  });
  it("el jugador de l'usuari a la línia d'un xut rival tria: desviar, quedar-se-la o deixar-ho al porter", () => {
    const { att, bl } = escena(1, 0.3);
    const d: any = { kind: 'shot', att, def: null, atkAct: 'x_ras', defAct: null, target: null, special: null, phase: 1 };
    state.duel = d; state.mode = 'DUEL'; state.menu = { stack: [] };
    atacantDecideix(d);
    expect(d.blocador).toBe(bl);
    expect(botonsMenu(menuActual()).map((b: any) => b.label)).toEqual([T.bloqueigXut.desvia, T.bloqueigXut.queda, T.bloqueigXut.deixa]);
    blocadorDecideix(d, 'deixa');   // no s'hi posa: tria el porter
    expect(d.blocador).toBeNull(); expect(menuActual().actor).toBe(porterDe(0));
  });
  it('si el talla i se la queda, la pilota és seva; si el desvia, queda solta; si falla, tria el porter', () => {
    const vist = new Set<string>();
    for (let i = 1; i <= 60 && vist.size < 3; i++) {
      const mode = i % 2 ? 'queda' : 'desvia', { att, bl } = escena(1, 0.3, i);
      const d: any = { kind: 'shot', att, def: null, atkAct: 'x_ras', defAct: null, target: null, special: null, phase: 1 };
      state.duel = d; state.mode = 'DUEL'; state.menu = { stack: [] };
      atacantDecideix(d); blocadorDecideix(d, mode as 'queda' | 'desvia');
      if (!d.blocat) { expect(state.mode).toBe('DUEL'); expect(menuActual().actor).toBe(porterDe(0)); expect(d.blocadorFalla).toBe(bl); vist.add('falla'); continue; }
      expect(state.mode).toBe('CINEMATICA'); expect(d.res).toBe('blocat'); expect(d.plans.map((q: any) => q.pla)).toContain('bloca');
      state.cine.despres();
      if (mode === 'queda') { expect(state.ball.carrier).toBe(bl); vist.add('queda'); }
      else { expect(state.ball.carrier).toBeNull(); expect(Math.hypot(state.ball.x - bl.x, state.ball.y - bl.y)).toBeLessThan(2); vist.add('desvia'); }
    }
    expect([...vist].sort()).toEqual(['desvia', 'falla', 'queda']);
  });
  it("el rival de la IA també talla xuts de l'usuari (cap menú, es resol per estadístiques)", () => {
    let tallats = 0;
    for (let i = 1; i <= 80; i++) {
      const { att } = escena(0, 0.3, i);
      iniciaDuel(att, null, true); const d = state.duel; d.atkAct = 'x_ras'; d.kind = 'shot'; state.menu.stack = [];
      atacantDecideix(d);
      expect(state.mode).toBe('CINEMATICA');
      if (d.res === 'blocat') tallats++;
    }
    expect(tallats).toBeGreaterThan(8); expect(tallats).toBeLessThan(60);
  });
});
