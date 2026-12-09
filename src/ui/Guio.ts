// Guió del narrador: cada jugada es conta en beats lents; cada beat té una frase i la seva imatge.
// Aquí hi ha només el TEXT (en català, des de src/i18n/ca.ts); les imatges les dibuixa TopCinematicView
// i la frase la mostra Narrator lletra a lletra. Frases d'exemple: «el jugador va a per la pilota»,
// «finalment no hi arriba», «la recull el jugador X», «deixa enrere el defensor», «fa un xut de pala»,
// «el porter rebutja la pilota amb les guardes», «la pilota toca el pal».
import { T } from '../i18n/ca';
import { ACT } from '../data/accions';
import { state } from '../core/rt';
import type { Duel } from '../core/types';
import type { ClauNarra } from '../core/Plans';

/** «fa un xut de pala», «fa una passada a la tanca»... (el verb és a data/accions.ts). */
export function verbAccio(id: string): string { return ACT[id].verb; }
const RESPOSTA_PORTER: Record<string, string> = { k_bloca: 'un rebuig', k_desvia: 'una desviació', k_gran: 'fer-se gran' };
const respostaPorter = (id: string): string => RESPOSTA_PORTER[ACT[id].base || id] || ACT[id].name.toLowerCase();

/** Una frase per beat de la jugada `d` (la longitud coincideix amb nombreBeats(d)). */
export function guio(d: Duel): string[] {
  if (d.sacada) { // sacada de centre: xiulet (un clic), passada enrere i el company que la rep
    const S = T.sacada, eq = state.teams[d.att.team].name, m = d.target.name;
    return [S.xiulet(d.motiu, eq), S.enrere(d.att.name, m), S.controla(m)];
  }
  if (d.kind === 'pilota' && d.plans) { // duel per la pilota solta: va, disputa i resultat
    const G = T.guio, w = d.guanyador ? d.guanyador.name : d.att.name, f: Record<string, string> = { pilotaBusca: G.pilotaBusca(d.att.name, d.def.name), pilotaDisputa: G.pilotaDisputa(d.att.name, d.opcio), final: G.pilotaFinal(w, d.opcio, !!d.pas) };
    return d.plans.map((q: { narra: ClauNarra }) => f[q.narra] ?? '');
  }
  const G = T.guio, falta = (x: string, y: string) => G.falta(x, y) + (d.card ? ' ' + T.cartes[d.card as 'blue' | 'red'] : ''), a = d.att.name, def = d.def ? d.def.name : '', tg = d.target ? d.target.name : '', k = ACT[d.atkAct].kind;
  const arbit = d.foul ? (d.after === 'penal' ? G.arbPenal() : d.after === 'free' ? G.arbLliure() : G.arbFalta()) : '';   // frase del pla de l'àrbitre (només hi és si hi ha falta)
  const defensa = d.defAct ? (({ d_entrada: G.defensaEntrada, d_bloqueig: G.defensaBloqueig, d_marcatge: G.defensaMarcatge } as Record<string, (n: string) => string>)[ACT[d.defAct]?.base || d.defAct] ?? G.defensaMarcatge)(def || 'El defensa') : '';   // una acció de defensa sense frase pròpia usa la del marcatge: el pla mai queda mut
  if (d.plans && k !== 'shot') { // regat i passada per plans: una frase (o cap) per pla
    const ok = !d.foul && (d.win || !d.def), wall = !!ACT[d.atkAct].wall, fin = wall && !d.foul ? (ok ? G.paretOk(a, tg, def || 'el defensa') : G.paretKo(def)) : k === 'pass' ? (ok ? G.recull(tg) : d.foul ? falta(a, def) : G.talla(def)) : (d.foul ? falta(a, def) : d.res === 'embolicada' ? G.embolica(a, def) : d.win ? G.deixa(a, def || 'el defensa') : G.roba(a, def));
    const frases: Record<string, string> = { mira: G.mira(a, tg), passa: G.passa(a, verbAccio(d.atkAct)), vaPer: ok ? G.vaPer(tg) : G.noArriba(tg), avanca: G.avanca(a), troba: G.troba(def || 'el defensa'), fa: G.fa(a, verbAccio(d.atkAct)), defensa, arbitre: arbit, final: fin };
    return d.plans.map((q: { narra: ClauNarra }) => frases[q.narra] ?? '');
  }
  if (k === 'dribble') return [G.avanca(a), G.troba(def || 'el defensa'), G.fa(a, verbAccio(d.atkAct)), d.foul ? falta(a, def) : d.res === 'embolicada' ? G.embolica(a, def) : d.win ? G.deixa(a, def || 'el defensa') : G.roba(a, def)];
  if (k === 'pass') {
    const ok = !d.foul && (d.win || !d.def);
    return [G.mira(a, tg), G.passa(a, verbAccio(d.atkAct)), ok ? G.vaPer(tg) : G.noArriba(tg), ok ? G.recull(tg) : d.foul ? falta(a, def) : G.talla(def)];
  }
  const p = d.def ? d.def.name : 'El porter';
  // aturada i rebot: amb el braç o amb la cama (d.parada, decidit pel nucli); fora: la pilota rebota a la tanca i segueix viva
  const ref = d.reflexos ? G.reflexos() : '';                                           // a boca de canó: aturada de reflexos
  const save = ref + (d.parada === 'cos' ? G.saveCos(p) : d.parada === 'estic' ? G.saveEstic(p) : d.parada === 'braç' ? G.saveBrac(p) : d.parada === 'cama' ? G.saveCama(p) : G.save(p));
  const rebot = ref + (d.desvia === 'darrere' ? G.desviaDarrere(p) : d.desvia === 'banda' ? G.desviaBanda(p)
    : d.parada === 'estic' ? G.reboundEstic(p) : d.parada === 'braç' ? G.reboundBrac(p) : d.parada === 'cama' ? G.reboundCama(p) : G.rebound(p));
  const bl = d.blocador ? d.blocador.name : '';
  const final = d.res === 'blocat' ? (d.blocat === 'queda' ? G.blocaQueda(bl) : G.blocaDesvia(bl)) : d.res === 'fora' ? G.foraViva() : d.res === 'goal' ? G.gol(a) : d.res === 'anul' ? G.anul() : d.res === 'save' ? (d.bully ? G.saveBully(p) : save) : d.pal ? G.pal() : rebot;
  if (d.plans) { // xut per plans: una frase (o cap) per pla, segons la clau de data/plans.json
    const frases: Record<string, string> = { crit: G.crit(a), fa: d.primera && !ACT[d.atkAct].sig ? G.rematPrimera(a) : G.fa(a, verbAccio(d.atkAct)), bolaVa: G.bolaVa(), porterResp: G.porterResp(p, d.defAct ? respostaPorter(d.defAct) : 'una sortida'), porterEspera: G.porterEspera(p), bloca: G.blocaVa(bl), noArriba: d.noArriba ? G.noArribaDef(d.noArriba.name) : '', arbitre: arbit, final };
    return d.plans.map((q: { narra: ClauNarra }) => frases[q.narra] ?? '');
  }
  return [G.enfila(a), G.fa(a, verbAccio(d.atkAct)), G.bolaVa(), G.porterResp(p, d.defAct ? respostaPorter(d.defAct) : 'una sortida'), final];
}
