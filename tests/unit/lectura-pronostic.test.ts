// Lectura del rival («tell»), pronòstic de cada opció i accions situacionals del menú d'atac.
// Story: design/analisi-jugabilitat.md (fase 1: decisions amb informació).
import { describe, expect, it } from 'vitest';
import { CONFIG, setSeed, state } from '../../src/core/rt';
import { nouPartit, donaBola, iniciaDuel, atacantDecideix } from '../../src/core/MatchEngine';
import { probExit, valorsDuel, POOL_DEF, POOL_PORTER } from '../../src/core/DuelResolver';
import { preveuDefensaIA } from '../../src/core/TacticsAI';
import { menuActual, botonsMenu, pronosticAccio, triaCompany, menuTipusPassada, menuAtac, tornaEnrere, menuXutar } from '../../src/core/MenuModels';
import { COUNTER } from '../../src/data/accions';
import { T } from '../../src/i18n/ca';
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
  it("el pronòstic segueix la taula de contres: el regat és millor contra el bloqueig que contra una entrada, i la passada forçada és més forta contra qui aguanta que contra el bloqueig", () => {
    const { def, d } = duel();
    expect(probExit(d, 'regat', 'd_bloqueig', def)).toBeGreaterThan(probExit(d, 'regat', 'd_entrada', def));
    expect(valorsDuel({ ...d, atkAct: 'passada_forcada', defAct: 'd_marcatge', def }).vatk).toBeGreaterThan(valorsDuel({ ...d, atkAct: 'passada_forcada', defAct: 'd_bloqueig', def }).vatk);
    const pr = pronosticAccio(d, 'regat')!; expect(pr.p).toBeGreaterThanOrEqual(0); expect(pr.p).toBeLessThanOrEqual(1); expect([0, 1, 2]).toContain(pr.nivell);
  });
  it('el menú marcat ofereix regat, passar i xutar (sense ganxo), i el de xutar el xut col·locat', () => {
    const { d } = duel();
    const noms = botonsMenu(menuActual()).map((b: any) => b.label);
    expect(noms).toContain(ACT.regat.name); expect(noms).not.toContain(ACT.ganxo.name); expect(noms).toContain(T.menuXutar);
    expect(pronosticAccio(d, 'x_cullera')).not.toBeNull();
  });
  it("sense cap rival a prop, el menú d'atac no ofereix regat ni paret", () => {
    const { att, d } = duel();
    const noms = botonsMenu(menuAtac({ ...d, att, def: null, manual: true, special: null } as any)).map((b: any) => b.label);
    expect(noms).not.toContain(ACT.regat.name); expect(noms).not.toContain(ACT.paret.name); expect(noms).not.toContain(ACT.ganxo.name);
  });
  it("«Xutar» obre un submenú amb xut normal, fort, col·locat i l'especial del jugador, i amb Enrere es torna al menú d'atac", () => {
    const { att, d } = duel(); att.sig = ['sig_teo'];
    const atac = menuActual(); const xutar = atac.items.find((b: any) => b.label === T.menuXutar); expect(xutar).toBeTruthy();
    xutar.on();
    const noms = botonsMenu(menuActual()).map((b: any) => b.label);
    expect(noms).toEqual([ACT.x_ras.name, ACT.x_slap.name, ACT.x_cullera.name, T.especial.SHOOT, T.back]);
    expect(noms.slice(0, 3)).toEqual(['Xut ràpid', 'Xut potent', 'Xut de cullera']);
    tornaEnrere(); expect(menuActual()).toBe(atac);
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

describe('equilibri pedra-paper-tisora i xut de lluny', () => {
  it('cada resposta té una jugada que la guanya i una que hi perd (cicle sense opcions dominants)', () => {
    const t = (a: string, x: string) => (COUNTER[a] || {})[x] || 0;
    for (const x of ['d_entrada', 'd_bloqueig', 'd_marcatge']) expect(['regat', 'paret', 'passada_forcada'].map(a => t(a, x)).reduce((p, q) => p + q, 0)).toBe(0);
    for (const k of ['k_bloca', 'k_desvia', 'k_gran']) expect(['x_ras', 'x_slap', 'x_cullera'].map(a => t(a, k)).reduce((p, q) => p + q, 0)).toBe(0);
    for (const a of ['regat', 'paret', 'passada_forcada', 'x_ras', 'x_slap', 'x_cullera']) { const v = Object.values(COUNTER[a]) as number[]; expect(Math.max(...v)).toBeGreaterThan(0); expect(Math.min(...v)).toBeLessThan(0); }
  });
  it('de mitja pista només es pot xutar potent, i marcar és molt difícil', () => {
    const { att, d } = duel(); att.x = 10; att.y = 3 + 17; d.def = null;
    const m = menuXutar(d); const b = (id: string) => m.items.find((i: any) => i.label === ACT[id].name);
    expect(b('x_ras').enabled).toBe(false); expect(b('x_cullera').enabled).toBe(false); expect(b('x_slap').enabled).toBe(true);
    const k = state.teams[1].players[0];
    for (const kk of ['k_bloca', 'k_desvia', 'k_gran']) expect(probExit({ ...d, kind: 'shot' }, 'x_slap', kk, k)).toBeLessThan(0.15);
  });
  it('de prop es poden fer tots els xuts', () => {
    const { att, d } = duel(); att.x = 10; att.y = 3 + 8;
    expect(menuXutar(d).items.slice(0, 3).every((i: any) => i.enabled)).toBe(true);
  });
});

describe('patrons llegibles del rival', () => {
  it("la pista diu l'arquetip del defensor", () => {
    const { def } = duel();
    expect(menuActual().sub).toContain(`(${T.arquetips[def.arq]})`);
  });
  it("si repeteixes la mateixa jugada, el rival la llegeix: es prepara la contra i la pista diu «t'ha llegit»", () => {
    const p0 = CONFIG.ai_adapta_prob.value; CONFIG.ai_adapta_prob.value = 1;
    try {
      const { d } = duel(); state.histAtac = ['regat', 'regat', 'regat'];
      iniciaDuel(d.att, d.def, false);
      const d2 = state.duel;
      expect(d2.defPrevista).toBe('d_entrada'); expect(d2.tell).toBe('d_entrada'); expect(d2.defLlegit).toBe(true);
      expect(menuActual().sub).toContain("t'ha llegit");
    } finally { CONFIG.ai_adapta_prob.value = p0; }
  });
  it('si vas variant, el rival no et llegeix', () => {
    const p0 = CONFIG.ai_adapta_prob.value; CONFIG.ai_adapta_prob.value = 1;
    try {
      const { d } = duel(); state.histAtac = ['regat', 'paret', 'regat', 'passada_forcada'];
      iniciaDuel(d.att, d.def, false);
      expect(state.duel.defLlegit).toBe(false); expect(menuActual().sub).not.toContain("t'ha llegit");
    } finally { CONFIG.ai_adapta_prob.value = p0; }
  });
});
