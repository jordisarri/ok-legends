// Mode història (F1): progrés i desat, recorregut del torneig, dificultat, tècniques i no-regressió del partit amistós.
import { describe, it, expect } from 'vitest';
import {
  HISTORIA, nouProgres, seguent, escenaActual, carrega, desa, CLAU_HISTORIA, configPartit, ofsetPropi, tecniquesPropi,
  marcaConversa, conversaVista, statsRival, type Progres, type Magatzem,
} from '../../src/core/Historia';
import { nouPartit } from '../../src/core/MatchEngine';
import { nivellIA } from '../../src/core/TacticsAI';
import { state, tune } from '../../src/core/rt';
import { TEAMS } from '../../src/data/equips';

const memoria = (): Magatzem & { d: Record<string, string> } => { const d: Record<string, string> = {}; return { d, getItem: k => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };
const en = (capitol: number, moment: Progres['moment'], guanyats: number[] = []): Progres => ({ ...nouProgres(), capitol, moment, guanyats });

describe('Historia: desat', () => {
  it('desa i carrega el mateix progrés', () => {
    const m = memoria(), p = marcaConversa({ ...en(3, 'abans', [1, 2]), decisions: { a: 'b' } }, 'cap3.pol');
    expect(desa(m, p)).toBe(true); expect(carrega(m)).toEqual(p);
  });
  it('un desat corrupte o fora de rang no és partida (mai llança)', () => {
    const m = memoria();
    expect(carrega(m)).toBeNull();
    for (const t of ['{no json', '[]', '{"versio":2}', JSON.stringify({ ...nouProgres(), capitol: 99 }), JSON.stringify({ ...nouProgres(), moment: 'xxx' }), JSON.stringify({ ...nouProgres(), guanyats: ['a'] })]) {
      m.d[CLAU_HISTORIA] = t; expect(carrega(m)).toBeNull();
    }
    expect(carrega(null)).toBeNull(); expect(desa(null, nouProgres())).toBe(false);
  });
  it('una conversa opcional es marca com a vista una sola vegada', () => {
    const p = marcaConversa(nouProgres(), 'cap1.teo');
    expect(conversaVista(p, 'cap1.teo')).toBe(true); expect(marcaConversa(p, 'cap1.teo').converses).toEqual(['cap1.teo']);
  });
});

describe('Historia: recorregut', () => {
  it('seguent recorre tot el torneig del pròleg a l\'epíleg i acaba', () => {
    let p = nouProgres(); const vist: string[] = []; let passos = 0;
    while (!p.acabada && passos++ < 100) { vist.push(`${p.capitol}${p.moment}`); p = seguent(p); }
    expect(p.acabada).toBe(true); expect(p.guanyats).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(vist).toHaveLength(1 + 8 * 5 + 1);
    expect(vist[0]).toBe('1proleg'); expect(vist[1]).toBe('1cami'); expect(vist[3]).toBe('1partit'); expect(vist[41]).toBe('8epileg');
  });
  it('sortir del partit el dona per guanyat i no modifica el progrés original', () => {
    const p = en(2, 'partit', [1]), n = seguent(p);
    expect(n.moment).toBe('despres'); expect(n.guanyats).toEqual([1, 2]); expect(p.guanyats).toEqual([1]); expect(p.moment).toBe('partit');
  });
  it('cada moment té escena, menys el partit i la història acabada', () => {
    expect(escenaActual(nouProgres())).toBe('proleg'); expect(escenaActual(en(4, 'nit'))).toBe('cap4.nit');
    expect(escenaActual(en(1, 'partit'))).toBeNull(); expect(escenaActual({ ...en(8, 'epileg'), acabada: true })).toBeNull();
    expect(escenaActual(en(8, 'epileg'))).toBe('epileg');
  });
});

describe('Historia: configuració del partit', () => {
  it('l\'Alpicat comença a −12 i en guanya 2 per capítol guanyat fins a 0', () => {
    expect([0, 1, 2, 3, 6, 7, 8].map(n => ofsetPropi(n))).toEqual([-12, -10, -8, -6, 0, 0, 0]);
  });
  it('cada capítol porta el rival, l\'IA i l\'ofset de les seves estrelles', () => {
    const c1 = configPartit(en(1, 'partit')), c8 = configPartit(en(8, 'partit', [1, 2, 3, 4, 5, 6, 7]));
    expect([c1.rival, c1.ofsetRival, c1.iaInici, c1.ofsetPropi]).toEqual(['fulgor', -6, 0, -12]);
    expect([c8.rival, c8.ofsetRival, c8.iaInici, c8.ofsetPropi]).toEqual(['tempesta_final', 10, 0.8, 0]);
    expect(configPartit(en(6, 'partit', [1, 2, 3, 4, 5])).esperit).toBe(true); expect(c1.esperit).toBe(false);
  });
  it('les tècniques s\'acumulen per capítol segons el guió', () => {
    expect(tecniquesPropi(1)).toEqual(['sig_arnau']);
    expect(tecniquesPropi(5)).toEqual(['sig_arnau', 'sig_teo', 'sig_pol', 'sig_kenneth', 'sig_adam']);
    expect(tecniquesPropi(7)).toEqual(tecniquesPropi(6)); expect(tecniquesPropi(6)).toHaveLength(9);
    expect(tecniquesPropi(8)).toHaveLength(10); expect(tecniquesPropi(8)).toContain('sig_arnau2');
  });
  it('tots els capítols citen rivals que existeixen i escenes úniques', () => {
    const ids = HISTORIA.capitols.flatMap(c => Object.values(c.escenes).concat(c.converses));
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of HISTORIA.capitols) { expect(TEAMS[c.rival]).toBeTruthy(); expect(HISTORIA.dificultat[String(c.estrelles)]).toBeTruthy(); }
  });
  it('cap rival s\'allunya més de ±4 del perfil base de la seva posició', () => {
    const ref = TEAMS[HISTORIA.referencia.rival];
    for (const c of HISTORIA.capitols) {
      const st = statsRival(TEAMS[c.rival], ref, 0);
      st.forEach((s, i) => {
        const r = ref.players.find((q: any) => q.role === TEAMS[c.rival].players[i].role)!;
        for (const k of Object.keys(s)) if (r.stats[k]) expect(Math.abs(s[k] - (r.stats[k] - 6))).toBeLessThanOrEqual(4);
      });
    }
  });
});

describe('nouPartit amb configuració', () => {
  it('juga contra el rival del capítol, amb les seves estadístiques i les tècniques de l\'Alpicat filtrades', () => {
    const cfg = configPartit(en(1, 'partit'));
    nouPartit(cfg);
    expect(state.teams[1].name).toBe('Fulgor Carioca'); expect(state.iaInici).toBe(0); expect(state.historia.capitol).toBe(1);
    const arnau = state.players.find((p: any) => p.nomBase === 'Arnau'), adam = state.players.find((p: any) => p.nomBase === 'Adam' && p.team === 0);
    expect(arnau.sig).toEqual(['sig_arnau']); expect(adam.sig).toEqual([]);
    expect(arnau.stats.PAT).toBe(TEAMS.alpicat.players[2].stats.PAT - 12);
    expect(state.players.find((p: any) => p.team === 1 && p.role === 'PORTER').stats.BLC).toBeLessThan(TEAMS.fulgor.players[0].stats.BLC);
  });
  it('les estadístiques a 0 dels jugadors de pista es queden a 0', () => {
    nouPartit(configPartit(en(5, 'partit', [1, 2, 3, 4])));
    for (const p of state.players) if (!p.keeper) { expect(p.stats.BLC).toBe(0); expect(p.stats.DES).toBe(0); }
  });
  it('la IA arrenca al nivell de les estrelles, puja fins a 1 i a la 2a part és 1', () => {
    nouPartit(configPartit(en(7, 'partit', [1, 2, 3, 4, 5, 6]))); state.playT = 0;
    expect(nivellIA()).toBeCloseTo(0.8); state.playT = tune.ai_ramp_start + tune.ai_ramp_len; expect(nivellIA()).toBe(1);
    state.playT = 0; state.half = 2; expect(nivellIA()).toBe(1);
  });
});

describe('nouPartit sense configuració (no-regressió del partit amistós)', () => {
  it('és determinista, sense regles d\'història, amb la IA des de 0 i les estadístiques de data/equips.json', () => {
    nouPartit(); const a = JSON.stringify(state.players.map((p: any) => [p.stats, p.sig, p.x, p.y]));
    nouPartit(); const b = JSON.stringify(state.players.map((p: any) => [p.stats, p.sig, p.x, p.y]));
    expect(a).toBe(b); expect(state.historia).toBeNull(); expect(state.iaInici).toBe(0);
    state.playT = 0; expect(nivellIA()).toBe(0);
    state.players.filter((p: any) => p.team === 0).forEach((p: any, i: number) => { expect(p.stats).toEqual(TEAMS.alpicat.players[i].stats); expect(p.sig).toEqual(TEAMS.alpicat.players[i].sig); });
  });
});
