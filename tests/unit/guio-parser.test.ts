// Parser dels diàlegs del mode història i comprovació de dades: totes les escenes que cita historia.json existeixen
// i tot el que usen (personatges, fons, imatges, cinemàtiques, música) està declarat.
import { describe, it, expect } from 'vitest';
import md from '../../data/historia/dialegs.ca.md?raw';
import { parseGuio, MAX_LINIA } from '../../src/core/GuioParser';
import { HISTORIA } from '../../src/core/Historia';

const MINI = `## Repartiment
| Nom | Es mostra com | Retrat |
|---|---|---|
| ARNAU | Arnau | \`alpicat:arnau\` |
| MEGAFONIA | Megafonia | sense retrat |

## esc1 · Una escena | fons: autocar | musica: calma
> Narració.
ARNAU (crida): Hola!
MEGAFONIA: Sense expressió.
// un comentari
[imatge: invitacio]
[imatge: -]
[efecte: flaix]
? Què diu?
- «Una» → ARNAU (neutral): Resposta u.
- «Dues» → MEGAFONIA: Resposta dues.
`;

describe('GuioParser', () => {
  it('llegeix el repartiment, la capçalera i totes les ordres d\'una escena', () => {
    const g = parseGuio(MINI);
    expect(g.errors).toEqual([]);
    expect(g.repartiment.ARNAU).toEqual({ mostra: 'Arnau', retrat: 'alpicat:arnau' }); expect(g.repartiment.MEGAFONIA.retrat).toBeNull();
    const e = g.escenes.esc1; expect([e.titol, e.fons, e.musica]).toEqual(['Una escena', 'autocar', 'calma']);
    expect(e.ordres.map(o => o.t)).toEqual(['narra', 'dialeg', 'dialeg', 'imatge', 'imatge', 'efecte', 'opcions']);
    expect(e.ordres[1]).toMatchObject({ nom: 'ARNAU', expr: 'crida', text: 'Hola!' }); expect(e.ordres[2]).toMatchObject({ expr: 'parla' });
    expect(e.ordres[4]).toMatchObject({ clau: null });
    const q = e.ordres[6]; if (q.t !== 'opcions') throw new Error('opcions'); expect(q.opcions).toHaveLength(2); expect(q.opcions[1].resposta.nom).toBe('MEGAFONIA');
  });
  it('dona els errors amb el número de línia, sense llançar', () => {
    const g = parseGuio(MINI.replace('ARNAU (crida): Hola!', 'XXX (crida): Hola!').replace('[efecte: flaix]', '[efecte: pluja]').replace('(neutral)', '(rabios)').replace('Narració.', 'a'.repeat(MAX_LINIA + 1)).replace('- «Dues» → MEGAFONIA: Resposta dues.', '- mal format'));
    const t = g.errors.join('\n');
    expect(t).toMatch(/línia \d+: personatge «XXX»/); expect(t).toMatch(/efecte desconegut «pluja»/); expect(t).toMatch(/expressió desconeguda «rabios»/);
    expect(t).toMatch(/text massa llarg/); expect(t).toMatch(/opció mal formada/); expect(t).toMatch(/almenys 2 opcions/);
  });
  it('detecta escenes duplicades i buides', () => {
    const g = parseGuio(`${MINI}\n## esc1 · Repetida\n\n## buida · Res\n`);
    expect(g.errors.join('\n')).toMatch(/duplicada/); expect(g.errors.join('\n')).toMatch(/buida/);
  });
});

describe('Dades del mode història (dialegs.ca.md)', () => {
  const g = parseGuio(md), R = HISTORIA.recursos;
  it('el fitxer es llegeix sense errors', () => { expect(g.errors).toEqual([]); });
  it('totes les escenes que cita historia.json existeixen', () => {
    const ids = [HISTORIA.proleg, HISTORIA.epileg, HISTORIA.derrota, HISTORIA.derrota_final, ...HISTORIA.capitols.flatMap(c => [...Object.values(c.escenes), ...c.converses])];
    expect(ids.filter(id => !g.escenes[id])).toEqual([]);
    const citades = new Set(ids), sobren = Object.keys(g.escenes).filter(id => !citades.has(id)); expect(sobren).toEqual([]);
  });
  it('tot el que usen les escenes està declarat a historia.json', () => {
    const usats = { fons: new Set<string>(), imatges: new Set<string>(), cinematiques: new Set<string>(), musiques: new Set<string>() };
    for (const e of Object.values(g.escenes)) {
      if (e.fons) usats.fons.add(e.fons); if (e.musica) usats.musiques.add(e.musica);
      for (const o of e.ordres) {
        if (o.t === 'fons') usats.fons.add(o.clau); if (o.t === 'musica') usats.musiques.add(o.clau);
        if (o.t === 'cine') usats.cinematiques.add(o.clau); if (o.t === 'imatge' && o.clau) usats.imatges.add(o.clau);
      }
    }
    for (const k of Object.keys(usats) as (keyof typeof usats)[]) expect([...usats[k]].filter(c => !R[k].includes(c)), k).toEqual([]);
  });
  it('cada conversa opcional és de qui diu el seu id, i cada escena té com a mínim una línia', () => {
    for (const c of HISTORIA.capitols) expect(c.converses.map(id => id.split('.')[1])).toEqual(['arnau', 'teo', 'pol', 'kenneth', 'adam']);
    for (const e of Object.values(g.escenes)) expect(e.ordres.length, e.id).toBeGreaterThan(0);
  });
});
