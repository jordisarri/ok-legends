// Comandes serialitzables (base del mode PvP i del mode història): validació, aplicació i repetició determinista d'un partit.
// Story: design/analisi-jugabilitat.md (fase 5).
import { describe, expect, it } from 'vitest';
import { setSeed, state } from '../../src/core/rt';
import { nouPartit, pasPartit, avancaCinematica, donaBola, iniciaDuel, atacantDecideix, porterDe } from '../../src/core/MatchEngine';
import { executa, executaIRegistra, registre, accionsAtac, accionsDefensa, type Comanda } from '../../src/core/Commands';
import { accioPossible, obreMenuAccio } from '../../src/core/MenuModels';
import { jugadorsPista } from '../../src/core/consultes';

function duelMarcat() {
  nouPartit(); setSeed(5);
  const att = state.teams[0].players[2], def = state.teams[1].players[1];
  for (const q of state.players) { if (q.keeper || q === att || q === def) continue; q.x = 1.5; q.y = 34; }
  att.x = 10; att.y = 15; def.x = 10.5; def.y = 13.2; donaBola(att); state.ctrl = att; state.mode = 'PATINATGE';
  iniciaDuel(att, def, false);
  return { att, def, d: state.duel };
}

describe('comandes', () => {
  it('són JSON pur: es poden serialitzar i enviar per la xarxa', () => {
    const c: Comanda = { tipus: 'atac', jugador: 12, accio: 'p_rasa', objectiu: 13 };
    expect(JSON.parse(JSON.stringify(c))).toEqual(c);
  });
  it('una comanda il·legal no toca res: acció que no toca, jugador equivocat, duel inexistent, company invàlid', () => {
    expect(executa({ tipus: 'atac', jugador: 1, accio: 'regat' }).ok).toBe(false);   // sense duel
    const { att, def, d } = duelMarcat();
    expect(executa({ tipus: 'atac', jugador: def.id, accio: 'regat' }).ok).toBe(false);   // no li toca
    expect(executa({ tipus: 'atac', jugador: att.id, accio: 'x_cullera_inventada' }).ok).toBe(false);
    expect(executa({ tipus: 'atac', jugador: att.id, accio: 'p_rasa' }).ok).toBe(false);   // marcat: la passada rasa no és al menú
    expect(executa({ tipus: 'atac', jugador: att.id, accio: 'passada_forcada', objectiu: def.id }).ok).toBe(false);   // company rival
    expect(state.mode).toBe('DUEL'); expect(d.atkAct).toBeFalsy();
  });
  it("una comanda d'atac vàlida fa el mateix que el menú; després la resposta del rival és una comanda de defensa", () => {
    const { att, d } = duelMarcat(); expect(accionsAtac(d)).toContain('regat');
    expect(executa({ tipus: 'atac', jugador: att.id, accio: 'regat' }).ok).toBe(true);
    expect(d.atkAct).toBe('regat'); expect(state.mode).toBe('CINEMATICA');
  });
  it("quan el rival ataca, l'usuari respon amb una comanda de defensa (i només una vegada)", () => {
    nouPartit(); setSeed(2);
    const riv = state.teams[1].players[2], mi = state.teams[0].players[1];
    for (const q of state.players) { if (q.keeper || q === riv || q === mi) continue; q.x = 1.5; q.y = 5; }
    riv.x = 10; riv.y = 25; mi.x = 10.4; mi.y = 26.8; donaBola(riv);
    const d: any = { kind: 'dribble', att: riv, def: mi, atkAct: 'regat', defAct: null, target: null, special: null, phase: 1 };
    state.duel = d; state.mode = 'DUEL'; state.menu = { stack: [] }; atacantDecideix(d);
    expect(state.mode).toBe('DUEL'); expect(accionsDefensa(d)).toContain('d_bloqueig');
    expect(executa({ tipus: 'defensa', jugador: mi.id, accio: 'k_bloca' }).ok).toBe(false);   // resposta de porter
    expect(executa({ tipus: 'defensa', jugador: mi.id, accio: 'd_bloqueig' }).ok).toBe(true); expect(d.defAct).toBe('d_bloqueig');
    expect(executa({ tipus: 'defensa', jugador: mi.id, accio: 'd_bloqueig' }).ok).toBe(false);
  });
  it('un partit sencer jugat amb comandes i repetit amb el registre dóna exactament el mateix resultat', () => {
    const juga = (reprodueix: Comanda[] | null): { score: string; n: number } => {
      nouPartit(); setSeed(9); registre.length = 0; let cua = reprodueix ? reprodueix.slice() : null, passos = 0, s = 12345;
      const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };   // atzar del robot per al patinatge
      let s2 = 777; const rc = () => { s2 = (s2 * 1664525 + 1013904223) >>> 0; return s2 / 4294967296; };   // atzar apart per triar comandes (a la repetició no es consumeix)
      while (state.sceneReq !== 'results') {
        if (++passos > 400000) throw new Error('el partit no acaba');
        if (state.sceneReq === 'halftime') state.sceneReq = null;
        if (state.mode === 'DUEL') {
          state.introT = 0; const d = state.duel; let c: Comanda | null = null;
          if (!d) {   // menú de plantejament (inici, descans, gol encaixat)
            c = cua ? cua.shift() || null : { tipus: 'plantejament', jugador: 0, accio: ['PRESSIO_ALTA', 'BLOC_BAIX', 'CONTRAATAC'][Math.floor(rc() * 3)] };
            const res = cua ? executa(c!) : executaIRegistra(c!); if (!res.ok) throw new Error('plantejament: ' + res.motiu);
            continue;
          }
          if (state.eligeixCompany) { const e = state.eligeixCompany; state.eligeixCompany = null; c = { tipus: 'atac', jugador: d.att.id, accio: e.id, objectiu: jugadorsPista(0).find((q: any) => q !== d.att).id }; }
          if (cua) c = cua.shift() || null;
          else if (!c) {
            if (d.esperant === 'bloqueig') c = { tipus: 'bloqueig', jugador: d.blocador.id, accio: ['desvia', 'queda', 'deixa'][Math.floor(rc() * 3)] };
            else if (!d.atkAct && d.att.team === 0) { const ac = accionsAtac(d).filter(a => ACT_OK(d, a)); const a = ac[Math.floor(rc() * ac.length)]; c = { tipus: 'atac', jugador: d.att.id, accio: a, objectiu: jugadorsPista(0).find((q: any) => q !== d.att)?.id }; }
            else if (d.atkAct && d.def && d.def.team === 0) { const ac = accionsDefensa(d); c = { tipus: 'defensa', jugador: d.def.id, accio: ac[Math.floor(rc() * ac.length)] }; }
          }
          if (c) { const res = cua ? executa(c) : executaIRegistra(c); if (!res.ok && cua) throw new Error('repetició desviada: ' + JSON.stringify(c) + ' ' + res.motiu); }
          else pasPartit(1 / 30);
          continue;
        }
        if (state.mode === 'CINEMATICA') { const c = state.cine; if (c && (c.kind === 'sacada' || c.kind === 'goal' || c.kind === 'bully') && r() < 0.5) { c.complet = true; avancaCinematica(); } pasPartit(1 / 30); continue; }
        const c = state.ctrl; if (c) state.target = { x: Math.min(19, Math.max(1, c.x + Math.sin(state.t * 0.75) * 3)), y: Math.max(1.2, c.y - 4) };
        if (accioPossible() && r() < 0.01) obreMenuAccio();
        pasPartit(1 / 30);
      }
      return { score: state.score.join('-'), n: registre.length };
    };
    const a = juga(null), gravat = registre.slice();
    expect(a.n).toBeGreaterThan(20);
    const b = juga(gravat);
    expect(b.score).toBe(a.score);
  }, 60000);
});

import { ACT } from '../../src/data/accions';
import { potUsar } from '../../src/core/MenuModels';
import './sense-guio';
function ACT_OK(d: any, id: string): boolean { return !!ACT[id] && potUsar(d.att, id); }
void porterDe;
