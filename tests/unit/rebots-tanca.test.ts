// Rebots a la tanca com a segona decisió (core/RebotsTanca.ts): opcional via `rebots_tanca`, menú per a l'usuari, decisió automàtica de la IA.
import { afterEach, describe, expect, it } from 'vitest';
import { CONFIG, setSeed, state } from '../../src/core/rt';
import { nouPartit, donaBola, pasPartit } from '../../src/core/MatchEngine';
import { pasBola } from '../../src/core/PhysicsRadar';
import { opcionsRebot, resolRebot, iaTriaRebot, interceptaRecollida } from '../../src/core/RebotsTanca';
import { menuActual } from '../../src/core/MenuModels';
import { T } from '../../src/i18n/ca';
import './sense-guio';

const RT = CONFIG.rebots_tanca.value, VAR = CONFIG.variance.value;
afterEach(() => { CONFIG.rebots_tanca.value = RT; CONFIG.variance.value = VAR; });

/** Partit en patinatge amb la pilota lliure just davant la tanca lateral dreta, a mig camp, i un jugador de cada equip a prop. */
function escenari(equip = 0) {
  setSeed(1); nouPartit(); CONFIG.rebots_tanca.value = 1;
  for (const q of state.players) { if (q.keeper) continue; q.x = 3; q.y = 37; q.vx = q.vy = 0; q.stun = 0; q.noPick = 0; }
  const a = state.teams[equip].players[2], r = state.teams[1 - equip].players[2], m = state.teams[equip].players[3];
  a.x = 18.5; a.y = 20; r.x = 17; r.y = 21; m.x = 12; m.y = 12;
  const b = state.ball; b.carrier = null; b.recv = null; b.x = 19.7; b.y = 20; b.vx = 9; b.vy = 0; b.lastTeam = 1 - equip;
  state.mode = 'PATINATGE'; state.duel = null; state.menu = null; state.duelCool = 0; state.ctrl = state.teams[0].players[2];
  return { a, r, m, b };
}
/** Fa avançar la pilota fins que toca la tanca (finestra del rebot oberta). */
const toca = () => { pasBola(1 / 60); pasBola(1 / 60); };

describe('rebots a la tanca com a segona decisió', () => {
  it('amb rebots_tanca a 0 (per defecte) la pilota es recull com sempre, sense cap decisió', () => {
    expect(RT).toBe(0);
    const { a, b } = escenari(); CONFIG.rebots_tanca.value = 0;
    toca(); expect(state.rebotTanca).toBeFalsy(); b.x = a.x; b.y = a.y; pasBola(1 / 60);
    expect(state.mode).toBe('PATINATGE'); expect(state.ball.carrier).toBe(a);
  });
  it('el toc a la tanca obre la finestra de rebot i expira passats rebots_tanca_ttl_s segons', () => {
    escenari(); toca(); expect(state.rebotTanca?.ttl).toBeGreaterThan(0);
    for (let i = 0; i < 400; i++) { state.ball.vx = state.ball.vy = 0; state.ball.x = 10; state.ball.y = 5; state.players.forEach((p: any) => { p.noPick = 9; }); pasBola(1 / 60); }
    expect(state.rebotTanca).toBeNull();
  });
  it("un rebot fluix (sota rebots_tanca_vmin) no obre la finestra", () => {
    const { b } = escenari(); b.vx = 2; toca(); expect(state.rebotTanca).toBeFalsy();
  });
  it("l'usuari que arriba primer amb un rival a prop obté el menú de tres opcions i la pilota queda quieta", () => {
    const { a, r, b } = escenari(0); toca(); b.x = a.x; b.y = a.y;
    pasBola(1 / 60);
    expect(state.mode).toBe('DUEL'); expect(state.duel.kind).toBe('rebot'); expect(state.duel.att).toBe(a); expect(state.duel.def).toBe(r);
    const m = menuActual(); expect(m.title).toBe(T.rebotTanca.titol); expect(m.items.map((i: any) => i.label)).toEqual([T.rebotTanca.controla, T.rebotTanca.primera, T.rebotTanca.xut]);
    expect(m.items[2].enabled).toBe(false);   // a mig camp el xut de rebot no s'ofereix
    expect(state.ball.carrier).toBeNull();
  });
  it("sense cap rival a prop no hi ha decisió: es recull amb normalitat", () => {
    const { a, r, b } = escenari(0); r.x = 3; r.y = 37; toca(); b.x = a.x; b.y = a.y; pasBola(1 / 60);
    expect(state.mode).toBe('PATINATGE'); expect(state.ball.carrier).toBe(a);
  });
  it('el receptor d\'una passada a la tanca la recull sense decisió', () => {
    const { a, b } = escenari(0); b.recv = a; toca(); b.x = a.x; b.y = a.y; pasBola(1 / 60);
    expect(state.mode).toBe('PATINATGE'); expect(state.ball.carrier).toBe(a);
  });
  it("control: guanyar deixa la pilota a qui ha arribat i atura el rival; perdre-la la dona al rival", () => {
    CONFIG.variance.value = 0;
    const g = escenari(0); a_stats(g.a, 'REG', 90); a_stats(g.r, 'ENT', 40);
    toca(); g.b.x = g.a.x; g.b.y = g.a.y; pasBola(1 / 60);
    resolRebot(state.duel, 'controla');
    expect(state.mode).toBe('PATINATGE'); expect(state.ball.carrier).toBe(g.a); expect(g.r.stun).toBeGreaterThan(0);
    const h = escenari(0); a_stats(h.a, 'REG', 10); a_stats(h.r, 'ENT', 95);
    toca(); h.b.x = h.a.x; h.b.y = h.a.y; pasBola(1 / 60);
    resolRebot(state.duel, 'controla');
    expect(state.ball.carrier).toBe(h.r); expect(h.a.stun).toBeGreaterThan(0);
  });
  it('passada de primeres guanyada: la pilota surt cap al company sense passar pel portador', () => {
    CONFIG.variance.value = 0;
    const g = escenari(0); a_stats(g.a, 'PAS', 90); a_stats(g.r, 'BLQ', 30);
    toca(); g.b.x = g.a.x; g.b.y = g.a.y; pasBola(1 / 60);
    resolRebot(state.duel, 'primera');
    expect(state.mode).toBe('PATINATGE'); expect(state.ball.carrier).toBeNull(); expect(state.ball.recv).toBeTruthy(); expect(state.ball.recv.team).toBe(0);
  });
  it('xut de rebot: només a prop de la porteria rival, i obre una rematada de primera', () => {
    const g = escenari(0); expect(opcionsRebot(g.a)).not.toContain('xut');
    g.a.y = 9; g.r.y = 10; expect(opcionsRebot(g.a)).toContain('xut');
    toca(); g.b.x = g.a.x; g.b.y = g.a.y; pasBola(1 / 60);
    expect(menuActual().items[2].enabled).toBe(true);
    resolRebot(state.duel, 'xut');
    expect(state.duel.kind).toBe('shot'); expect(state.duel.primera).toBe(true); expect(state.duel.att).toBe(g.a);
  });
  it('una opció no disponible (xut lluny de la porteria) es resol com a control', () => {
    CONFIG.variance.value = 0;
    const g = escenari(0); a_stats(g.a, 'REG', 90); a_stats(g.r, 'ENT', 40);
    toca(); g.b.x = g.a.x; g.b.y = g.a.y; pasBola(1 / 60); resolRebot(state.duel, 'xut');
    expect(state.ball.carrier).toBe(g.a);
  });
  it("la IA que arriba primera tria i resol sola, sense menú ni quedar-se encallada", () => {
    const { a, r, b } = escenari(1); toca(); b.x = a.x; b.y = a.y; pasBola(1 / 60);
    expect(state.menu).toBeFalsy(); expect(state.duel === null || state.duel.kind !== 'rebot').toBe(true);
    expect(['PATINATGE', 'DUEL']).toContain(state.mode);
    expect(state.ball.carrier === a || state.ball.carrier === r || state.ball.carrier === null || state.mode === 'DUEL').toBe(true);
    for (let i = 0; i < 60; i++) { if (state.mode !== 'PATINATGE') break; pasPartit(1 / 60); }
  });
  it('la decisió de la IA és determinista amb la mateixa llavor i sempre una opció vàlida', () => {
    const f = () => { const { a } = escenari(1); a.y = 30; setSeed(7); return [0, 1, 2, 3, 4].map(() => iaTriaRebot(a)); };
    const x = f(), y = f(); expect(x).toEqual(y); for (const o of x) expect(['controla', 'primera', 'xut']).toContain(o);
  });
  it('interceptaRecollida no fa res amb els rebots apagats', () => {
    const { a } = escenari(0); CONFIG.rebots_tanca.value = 0; state.rebotTanca = { ttl: 1, v: 9 };
    expect(interceptaRecollida(a)).toBe(false);
  });
});

/** Fixa una estadística base d'un jugador (sense modificadors d'equipament) i l'energia plena. */
function a_stats(p: any, k: string, v: number): void { p.stats[k] = v; p.stamina = p.maxStamina; if (p.stick) p.stick.statModifiers[k] = 0; if (p.skates) p.skates.statModifiers[k] = 0; }
void donaBola;
