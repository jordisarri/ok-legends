// Guió del narrador: cada jugada es conta en beats lents; cada beat té una frase i la seva imatge.
// Aquí hi ha només el TEXT (en català, des de src/i18n/ca.ts); les imatges les dibuixa TopCinematicView
// i la frase la mostra Narrator lletra a lletra. Frases d'exemple: «el jugador va a per la pilota»,
// «finalment no hi arriba», «la recull el jugador X», «deixa enrere el defensor», «fa un xut de pala»,
// «el porter rebutja la pilota amb les guardes», «la pilota toca el pal».
import { T } from '../i18n/ca';
import { ACT } from '../data/accions';

const MASC = /^(Xut|Ganxo|Revers|Rebot)/;
/** «fa un xut de pala», «fa una passada a la tanca», «protegeix la pilota d'esquena»... */
export function verbAccio(id: string): string {
  if (id === 'conduir') return "protegeix la pilota d'esquena";
  const nom = ACT[id].name, art = MASC.test(nom) ? 'un' : 'una';
  return `fa ${art} ${nom.toLowerCase()}`;
}
const RESPOSTA_PORTER: Record<string, string> = { k_angle: "una sortida per tancar l'angle", k_guant: 'una estirada de guant', k_guardes: 'un bloqueig de guardes', k_desvia: "una desviació amb l'estic" };
const respostaPorter = (id: string): string => RESPOSTA_PORTER[ACT[id].base || id] || ACT[id].name.toLowerCase();

/** Una frase per beat de la jugada `d` (la longitud coincideix amb nombreBeats(d)). */
export function guio(d: any): string[] {
  const G = T.guio, a = d.att.name, def = d.def ? d.def.name : '', tg = d.target ? d.target.name : '', k = ACT[d.atkAct].kind;
  if (k === 'dribble') return [G.avanca(a), G.troba(def || 'el defensa'), G.fa(a, verbAccio(d.atkAct)), d.foul ? G.falta(a, def) : d.win ? G.deixa(a, def || 'el defensa') : G.roba(a, def)];
  if (k === 'pass') {
    const ok = d.win || !d.def;
    return [G.mira(a, tg), G.passa(a, verbAccio(d.atkAct)), ok ? G.vaPer(tg) : G.noArriba(tg), ok ? G.recull(tg) : G.talla(def)];
  }
  const p = d.def ? d.def.name : 'El porter';
  const final = d.res === 'goal' ? G.gol(a) : d.res === 'anul' ? G.anul() : d.res === 'save' ? G.save(p) : d.pal ? G.pal() : d.corner ? G.desviada(p) : G.rebound(p);
  return [G.enfila(a), G.fa(a, verbAccio(d.atkAct)), G.bolaVa(), G.porterResp(p, d.defAct ? respostaPorter(d.defAct) : 'una sortida'), final];
}
