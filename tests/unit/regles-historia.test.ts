// Mode història (F4): regles de cada capítol (production/pla-mode-historia.md §3).
import { describe, it, expect, beforeEach } from 'vitest';
import { HISTORIA, nouProgres, configPartit, type Progres } from '../../src/core/Historia';
import { nouPartit } from '../../src/core/MatchEngine';
import { state, tune } from '../../src/core/rt';
import { ACT } from '../../src/data/accions';
import { jugadaLlegida, bonusLectura, registraJugada, capitaIndicat, lesioPerFer, tecniquesPerRevelar, enHistoria, estatHist, minutsJugats } from '../../src/core/ReglesHistoria';
import { tecnicaBloquejada } from '../../src/core/EsdevenimentsGuio';

const cap = (n: number): Progres => ({ ...nouProgres(), capitol: n, moment: 'partit', guanyats: Array.from({ length: n - 1 }, (_, i) => i + 1) });
const duel = (act: string, team = 0): any => ({ att: { team }, atkAct: act });
const accioNormal = Object.keys(ACT).find(k => !(ACT as any)[k].sig && !(ACT as any)[k].combo)!;
const accioSig = Object.keys(ACT).find(k => (ACT as any)[k].sig)!;

describe('regles del mode història', () => {
  beforeEach(() => { nouPartit(); });
  it('el partit amistós no té cap regla', () => {
    expect(enHistoria()).toBe(false);
    expect(jugadaLlegida(duel(accioNormal))).toBe(false); expect(bonusLectura(duel(accioNormal))).toBe(1);
    expect(lesioPerFer()).toBeNull(); expect(tecniquesPerRevelar()).toEqual([]);
  });
  it('lectura de jugades: només a partir de llegeix_n repeticions, mai tècniques ni rival', () => {
    nouPartit(configPartit(cap(6)));
    expect(enHistoria()).toBe(true);
    const d = duel(accioNormal);
    for (let i = 0; i < tune.llegeix_n; i++) { expect(jugadaLlegida(d)).toBe(false); registraJugada(d); }
    expect(jugadaLlegida(d)).toBe(true); expect(bonusLectura(d)).toBeCloseTo(1 + tune.llegeix_bonus);
    expect(jugadaLlegida(duel(accioNormal, 1))).toBe(false);
    for (let i = 0; i < 5; i++) registraJugada(duel(accioSig));
    expect(jugadaLlegida(duel(accioSig))).toBe(false);
  });
  it('sense la regla (cap. 1) les jugades no es llegeixen', () => {
    nouPartit(configPartit(cap(1)));
    for (let i = 0; i < 5; i++) registraJugada(duel(accioNormal));
    expect(jugadaLlegida(duel(accioNormal))).toBe(false);
  });
  it('capità: el de la regla, o el defecte', () => {
    nouPartit(configPartit(cap(3)));
    const nom = HISTORIA.capitols[2].regles.capita;
    const p = state.teams[0].players;
    if (nom) expect(capitaIndicat(state.teams[0], p[0])).toBe(p.find((j: any) => (j.nomBase ?? j.name) === nom) ?? p[0]);
    expect(capitaIndicat(state.teams[0], p[1])).toBeTruthy();
  });
  it('lesió (cap. 4): res a la 1a part; a la 2a, després del minut, cau el jugador indicat una sola vegada', () => {
    nouPartit(configPartit(cap(4)));
    expect(lesioPerFer()).toBeNull();
    const l = HISTORIA.capitols[3].regles.lesio;
    state.half = l.part; state.clock = (tune.minuts_part - l.minut - 1) * 60;
    expect(minutsJugats()).toBeGreaterThan(0);
    expect(lesioPerFer()?.nomBase).toBe(l.jugador);
    estatHist().lesio = true; expect(lesioPerFer()).toBeNull();
  });
  it('tècnica nova: bloquejada fins que es revela (només a la història)', () => {
    nouPartit(configPartit(cap(2)));
    const noves: string[] = state.historia.tecnicaNova;
    for (const id of noves) expect(tecnicaBloquejada(id)).toBe(true);
    expect(tecniquesPerRevelar()).toEqual(noves.filter(id => tecnicaBloquejada(id)));
    nouPartit();
    for (const id of noves) expect(tecnicaBloquejada(id)).toBe(false);
  });
});
