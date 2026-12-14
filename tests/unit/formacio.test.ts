// Formació de l'Alpicat: rombe 1-2-1 amb Kenneth (el grassonet) al vèrtex de darrere i Teo al de davant.
// Story: repàs de l'usuari del 2026-12-14 (docs/ok-legends/PLA_MILLORES.md).
import { describe, expect, it } from 'vitest';
import { state } from '../../src/core/rt';
import { nouPartit, sacada } from '../../src/core/MatchEngine';
import { posicioBase } from '../../src/core/TacticsAI';
import './sense-guio';

const jug = (nom: string) => state.teams[0].players.find((p: any) => p.name === nom || p.nomBase === nom);

describe('formació de l\'Alpicat', () => {
  it('juga en rombe amb Kenneth darrere de tot i Teo davant de tot', () => {
    // Arrange
    nouPartit();
    // Act: posició base de cada jugador de camp (l'equip 0 defensa la porteria de y = 37: més y, més enrere)
    const y = (nom: string) => posicioBase(jug(nom), true).y;
    const x = (nom: string) => posicioBase(jug(nom), true).x;
    // Assert
    expect(state.teams[0].formation).toBe('ROMBE_1_2_1');
    for (const n of ['Teo', 'Arnau', 'Pol']) expect(y('Kenneth')).toBeGreaterThan(y(n));
    for (const n of ['Kenneth', 'Arnau', 'Pol']) expect(y('Teo')).toBeLessThan(y(n));
    expect(x('Kenneth')).toBe(10); expect(x('Teo')).toBe(10);   // els dos vèrtexs, al mig
  });
});

describe('sacada de centre', () => {
  it('la treu el capità de cada equip: l\'Arnau a l\'Alpicat i el Dante a la Llista Grisa', () => {
    // Arrange
    nouPartit();
    // Act + Assert
    sacada(0); expect(state.ball.carrier?.name).toBe('Arnau');
    sacada(1); expect(state.ball.carrier?.name).toBe('Dante');
  });
});
