// Patinatge satisfactori sense rival: inèrcia, lliscada i embranzida (patinar seguit dona velocitat i avantatge al regat).
// Story: design/analisi-jugabilitat.md (patinatge sense interrupcions).
import { describe, expect, it } from 'vitest';
import { CONFIG, state } from '../../src/core/rt';
import { nouPartit, donaBola, pasPartit, velocitat } from '../../src/core/MatchEngine';
import { avalua } from '../../src/core/DuelResolver';

const DT = 1 / 60;
function sol() {
  nouPartit();
  const c = state.teams[0].players.find((p: any) => !p.keeper && !p.bench);
  for (const q of state.players) { if (q.keeper || q === c) continue; q.x = 1.5; q.y = 38; q.vx = q.vy = 0; }
  c.x = 10; c.y = 30; c.vx = c.vy = 0; c.stun = 0; c.ritme = 0; donaBola(c); state.ctrl = c; state.mode = 'PATINATGE'; state.duelCool = 99; state.gracia = 99; state.dit = true;
  return c;
}
const patina = (c: any, s: number, dx: number, dy: number): void => { for (let i = 0; i < s / DT; i++) { state.target = { x: c.x + dx * 4, y: c.y + dy * 4 }; state.duelCool = 99; state.gracia = 99; pasPartit(DT); } };

describe('patinatge amb embranzida', () => {
  it('patinant seguit i recte agafa embranzida i va més de pressa que en arrencar', () => {
    const c = sol(), v0 = velocitat(c);
    patina(c, 2.5, 0, -1);
    expect(c.ritme).toBeGreaterThan(0.95); expect(velocitat(c)).toBeCloseTo(v0 * (1 + CONFIG.ritme_bonus.value), 3);
    expect(Math.hypot(c.vx, c.vy)).toBeGreaterThan(v0 * 1.15); expect(state.mode).toBe('PATINATGE');
  });
  it("fer mitja volta fa perdre bona part de l'embranzida", () => {
    const c = sol(); patina(c, 2.5, 0, -1); patina(c, 0.5, 0, 1);
    expect(c.ritme).toBeLessThan(0.6);
  });
  it('en deixar anar, el jugador llisca i es frena a poc a poc (no es clava)', () => {
    const c = sol(); patina(c, 2, 0, -1);
    const y0 = c.y, v0 = Math.hypot(c.vx, c.vy); state.target = null;
    for (let i = 0; i < 30; i++) pasPartit(DT);
    expect(Math.hypot(c.vx, c.vy)).toBeGreaterThan(v0 * 0.3); expect(Math.hypot(c.vx, c.vy)).toBeLessThan(v0); expect(y0 - c.y).toBeGreaterThan(0.5);
  });
  it("arribar llançat a un duel fa més fort el regat", () => {
    const c = sol(), def = state.teams[1].players.find((p: any) => !p.keeper && !p.bench);
    const v = CONFIG.variance.value; CONFIG.variance.value = 0;
    const a: any = { att: c, def, atkAct: 'regat', defAct: 'd_marcatge', embranzida: 0 }, b: any = { ...a, embranzida: 1 };
    avalua(a); avalua(b); CONFIG.variance.value = v;
    expect(b.vatk).toBeCloseTo(a.vatk * (1 + CONFIG.ritme_bonus_regat.value), 3);
  });
});
