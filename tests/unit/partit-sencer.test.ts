// Partit sencer jugat per un robot (tria opcions a l'atzar amb llavor fixa): cap excepció, el partit avança i acaba.
// Serveix de xarxa de seguretat per als canvis de regles (xut tallat, lectura del rival, patinatge, paret, esperit...).
import { describe, expect, it } from 'vitest';
import { setSeed, state } from '../../src/core/rt';
import { nouPartit, pasPartit, avancaCinematica, jugadorsPista } from '../../src/core/MatchEngine';
import { menuActual, botonsMenu, escullBoto, triaCompany, obreMenuAccio, accioPossible } from '../../src/core/MenuModels';

/** Atzar propi del robot (no toca la llavor del joc). */
function robot(llavor: number) { let s = llavor >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function juga(llavor: number): { passos: number; menus: number; jugades: Record<string, number> } {
  nouPartit(); setSeed(llavor);
  const r = robot(llavor * 7 + 1), DT = 1 / 30, jugades: Record<string, number> = {};
  let passos = 0, menus = 0, vist: any = null;
  while (!state.sceneReq || state.sceneReq !== 'results') {
    if (++passos > 400000) throw new Error(`el partit no acaba (mode ${state.mode}, cine ${state.cine && state.cine.kind}, rellotge ${state.clock})`);
    if (state.sceneReq === 'halftime') state.sceneReq = null;
    if (state.mode === 'DUEL') {
      state.introT = 0;
      if (state.eligeixCompany) { const c = jugadorsPista(0).filter((p: any) => p !== state.eligeixCompany.d.att); triaCompany(c[Math.floor(r() * c.length)]); continue; }
      const m = menuActual(); if (!m) { pasPartit(DT); continue; }
      const it = botonsMenu(m).filter((b: any) => b.enabled !== false); menus++;
      escullBoto(it[Math.floor(r() * it.length)], 0); continue;
    }
    if (state.mode === 'CINEMATICA') {
      const c = state.cine;
      if (c && c !== vist && c.d && c.d.atkAct) { vist = c; const k = c.d.res === 'blocat' ? 'xut tallat' : c.kind; jugades[k] = (jugades[k] || 0) + 1; }
      if (c && (c.kind === 'sacada' || c.kind === 'goal' || c.kind === 'bully') && r() < 0.5) { c.complet = true; avancaCinematica(); }
      pasPartit(DT); continue;
    }
    // patinatge: el robot patina cap a la porteria rival fent esses i de tant en tant obre el menú
    const c = state.ctrl;
    if (c) state.target = { x: Math.min(19, Math.max(1, c.x + Math.sin(passos / 40) * 3)), y: Math.max(1.2, c.y - 4) };
    if (accioPossible() && r() < 0.01) obreMenuAccio();
    pasPartit(DT);
  }
  return { passos, menus, jugades };
}

describe('partit sencer amb un robot', () => {
  it('tres partits amb llavors diferents acaben sense errors, amb menús, xuts, passades i regats', () => {
    const tot: Record<string, number> = {};
    for (const llavor of [1, 2, 3]) {
      const res = juga(llavor);
      expect(res.menus).toBeGreaterThan(10); expect(state.winner).toBeDefined();
      for (const k in res.jugades) tot[k] = (tot[k] || 0) + res.jugades[k];
    }
    expect(tot.shot).toBeGreaterThan(3); expect(tot.pass).toBeGreaterThan(3); expect(tot.dribble).toBeGreaterThan(3);
  }, 60000);
});
