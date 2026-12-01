// Guió del narrador: cada jugada es conta en beats lents; cada beat té una frase i la seva imatge.
// Aquí hi ha només el TEXT (en català, des de src/i18n/ca.ts); les imatges les dibuixa TopCinematicView
// i la frase la mostra Narrator lletra a lletra. Frases d'exemple: «el jugador va a per la pilota»,
// «finalment no hi arriba», «la recull el jugador X», «deixa enrere el defensor», «fa un xut de pala»,
// «el porter rebutja la pilota amb les guardes», «la pilota toca el pal».
import { T } from '../i18n/ca';
import { ACT } from '../data/accions';
import { state } from '../core/rt';

/** «fa un xut de pala», «fa una passada a la tanca»... (el verb és a data/accions.ts). */
export function verbAccio(id: string): string { return ACT[id].verb; }
const RESPOSTA_PORTER: Record<string, string> = { k_bloca: 'una aturada', k_desvia: 'una desviació' };
const respostaPorter = (id: string): string => RESPOSTA_PORTER[ACT[id].base || id] || ACT[id].name.toLowerCase();

/** Una frase per beat de la jugada `d` (la longitud coincideix amb nombreBeats(d)). */
export function guio(d: any): string[] {
  if (d.sacada) { // sacada de centre: col·loca, xiulet, passada enrere (o entre dos), controla
    const S = T.sacada, eq = state.teams[d.att.team].name, m = d.target.name;
    return [(S.obre[d.motiu] || S.obre.inici)(eq), S.xiulet(d.motiu), d.variant === 'dos' ? S.dos(d.att.name, m) : S.enrere(d.att.name, m), S.controla(d.fi.name)];
  }
  const G = T.guio, falta = (x: string, y: string) => G.falta(x, y) + (d.card ? ' ' + T.cartes[d.card as 'blue' | 'red'] : ''), a = d.att.name, def = d.def ? d.def.name : '', tg = d.target ? d.target.name : '', k = ACT[d.atkAct].kind;
  if (k === 'dribble') return [G.avanca(a), G.troba(def || 'el defensa'), G.fa(a, verbAccio(d.atkAct)), d.foul ? falta(a, def) : d.res === 'embolicada' ? G.embolica(a, def) : d.win ? G.deixa(a, def || 'el defensa') : G.roba(a, def)];
  if (k === 'pass') {
    const ok = !d.foul && (d.win || !d.def);
    return [G.mira(a, tg), G.passa(a, verbAccio(d.atkAct)), ok ? G.vaPer(tg) : G.noArriba(tg), ok ? G.recull(tg) : d.foul ? falta(a, def) : G.talla(def)];
  }
  const p = d.def ? d.def.name : 'El porter';
  const final = d.res === 'fora' ? G.fora() : d.res === 'goal' ? G.gol(a) : d.res === 'anul' ? G.anul() : d.res === 'save' ? (d.bully ? G.saveBully(p) : G.save(p)) : d.pal ? G.pal() : G.rebound(p);
  return [G.enfila(a), G.fa(a, verbAccio(d.atkAct)), G.bolaVa(), G.porterResp(p, d.defAct ? respostaPorter(d.defAct) : 'una sortida'), final];
}
