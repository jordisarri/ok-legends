// Guió del narrador: cada jugada es conta en beats lents; cada beat té una frase i la seva imatge.
// Aquí hi ha només el TEXT (en català, des de src/i18n/ca.ts); les imatges les dibuixa TopCinematicView
// i la frase la mostra Narrator lletra a lletra. Frases d'exemple: «el jugador va a per la pilota»,
// «finalment no hi arriba», «la recull el jugador X», «deixa enrere el defensor», «fa un xut de pala»,
// «el porter rebutja la pilota amb les guardes», «la pilota toca el pal».
// Les frases d'atac, regat, passada, xut, aturada, etc. surten de ui/Frases.ts (T.comentari): variants sense repetir
// la darrera i segons l'estat del partit (marcador, temps, energia, esperit, ratxa, tècnica especial).
import { T } from '../i18n/ca';
import { ACT } from '../data/accions';
import { state } from '../core/rt';
import type { Duel } from '../core/types';
import type { ClauNarra } from '../core/Plans';
import type { Emocio } from './VectorArt';
import { fraseEmo, contextJugada, comptaJugada, type Ctx } from './Frases';

/** «fa un xut de pala», «fa una passada a la tanca»... (el verb és a data/accions.ts). */
export function verbAccio(id: string): string { return ACT[id].verb; }
const RESPOSTA_PORTER: Record<string, string> = { k_bloca: 'un rebuig', k_desvia: 'una desviació', k_gran: 'fer-se gran' };
const respostaPorter = (id: string): string => RESPOSTA_PORTER[ACT[id].base || id] || ACT[id].name.toLowerCase();

/** Una frase per beat de la jugada `d` (la longitud coincideix amb nombreBeats(d)). Es calcula un cop per jugada i es recorda. */
export function guio(d: Duel): string[] { return resol(d).fr; }
/** L'expressió del locutor de cada beat (indefinida = la decideix el Narrator pel context). */
export function guioEmocions(d: Duel): (Emocio | undefined)[] { return resol(d).emo; }

interface Res { sig: string; plans: unknown; fr: string[]; emo: (Emocio | undefined)[] }
const memo = new WeakMap<object, Res>();
function resol(d: Duel): Res {
  const sig = [d.res, d.win, d.foul, d.parada, d.desvia, d.pal, d.after, d.opcio, d.pas, d.sacada, d.bully, d.reflexos, d.blocat, d.guanyador && d.guanyador.name].join('|');
  const m = memo.get(d);
  if (m && m.sig === sig && m.plans === d.plans) return m;
  const emo = new Map<string, Emocio>(), fr = fraseTecnica(d, frases(d, emo)), r = { sig, plans: d.plans, fr, emo: fr.map(f => emo.get(f)) };
  memo.set(d, r); return r;
}

/**
 * Frase pròpia de cada tècnica amb nom (`frase` a data/accions.json): la de l'atacant substitueix la primera frase de la jugada; la del
 * defensor o del porter, la del pla de la seva resposta (`defensor` o `porter`). Ex.: Fuetada de Mitja Pista → «Teo arma el braç des de mitja pista. Ve la Fuetada!».
 */
function fraseTecnica(d: Duel, fr: string[]): string[] {
  const fa = ACT[d.atkAct]?.frase, fd = d.defAct ? ACT[d.defAct]?.frase : null;
  if (fa && fr.length) fr[0] = fa;
  if (fd) { const i = d.plans ? d.plans.findIndex((q: any) => q.pla === 'defensor' || q.pla === 'porter') : -1; if (i > 0) fr[i] = fd; }
  return fr;
}

function frases(d: Duel, emo: Map<string, Emocio>): string[] {
  if (d.sacada) { // sacada de centre: xiulet (un clic), passada enrere i el company que la rep
    const S = T.sacada, eq = state.teams[d.att.team].name, m = d.target.name;
    return [S.xiulet(d.motiu, eq), S.enrere(d.att.name, m), S.controla(m)];
  }
  const ea = d.att.team ?? 0, ed = d.def ? d.def.team : 1 - ea;
  const cA = contextJugada(d, ea), cD = contextJugada(d, ed);
  /** Frase de la situació `clau`; `c` és el context de l'equip protagonista i `x` el completa. */
  const F = (clau: string, c: Ctx, x: Ctx = {}): string => { const r = fraseEmo(clau, { ...c, ...x }); if (r.text && r.emo) emo.set(r.text, r.emo); return r.text; };
  if (d.kind === 'pilota' && d.plans) { // duel per la pilota solta: va, disputa i resultat
    const w = d.guanyador ? d.guanyador.name : d.att.name, ew = d.guanyador ? d.guanyador.team : ea, cW = contextJugada(d, ew);
    const f: Record<string, () => string> = {
      pilotaBusca: () => F('pilotaBusca', cA, { a: d.att.name, d: d.def.name }),
      pilotaDisputa: () => F(d.opcio === 'intercepta' ? 'pilotaDisputaIntercepta' : d.opcio === 'arriba' ? 'pilotaDisputaArriba' : 'pilotaDisputaEstic', cA, { a: d.att.name }),
      final: () => F(d.opcio === 'intercepta' && d.pas ? 'pilotaFinalIntercepta' : 'pilotaFinal', cW, { w }),
    };
    const r = d.plans.map((q: { narra: ClauNarra }) => f[q.narra]?.() ?? '');
    comptaJugada(ew, true); return r;
  }
  const a = d.att.name, def = d.def ? d.def.name : '', tg = d.target ? d.target.name : '', k = ACT[d.atkAct].kind, defN = def || 'el defensa';
  const falta = () => F('falta', cD, { d: defN });
  const arbit = () => d.foul ? F(d.after === 'penal' ? 'arbPenal' : d.after === 'free' ? 'arbLliure' : 'arbFalta', cD) : '';   // frase del pla de l'àrbitre (només hi és si hi ha falta)
  const defensa = () => d.defAct ? F(({ d_entrada: 'defensaEntrada', d_bloqueig: 'defensaBloqueig', d_marcatge: 'defensaMarcatge' } as Record<string, string>)[ACT[d.defAct]?.base || d.defAct] ?? 'defensaMarcatge', cD, { d: def || 'El defensa' }) : '';   // una acció de defensa sense frase pròpia usa la del marcatge: el pla mai queda mut
  const passa = () => F(d.atkAct === 'p_rasa' ? 'passaRasa' : d.atkAct === 'passada_forcada' ? 'passaForcada' : 'passa', cA, { acc: verbAccio(d.atkAct), d: defN });
  const fa = () => F('fa', cA, { acc: verbAccio(d.atkAct) });
  if (d.plans && k !== 'shot') { // regat i passada per plans: una frase (o cap) per pla
    const ok = !d.foul && (d.win || !d.def), wall = !!ACT[d.atkAct].wall;
    const fin = () => wall && !d.foul ? (ok ? F('paretOk', cA, { t: tg, d: defN }) : F('paretKo', cD, { d: defN }))
      : k === 'pass' ? (ok ? F('recull', cA, { t: tg }) : d.foul ? falta() : F('talla', cD, { d: defN }))
      : (d.foul ? falta() : d.res === 'embolicada' ? F('embolica', cA, { d: defN }) : d.win ? F('deixa', cA, { d: defN }) : F('roba', cD, { d: defN }));
    const f: Record<string, () => string> = {
      mira: () => F('mira', cA, { t: tg }), passa, vaPer: () => ok ? F('vaPer', cA, { t: tg }) : F('noArriba', cA, { t: tg }), avanca: () => F('avanca', cA),
      troba: () => F('troba', cD, { d: defN }), fa, defensa, arbitre: arbit, final: fin,
    };
    const r = d.plans.map((q: { narra: ClauNarra }) => f[q.narra]?.() ?? '');
    comptaJugada(ea, !!(d.win && !d.foul)); return r;
  }
  if (k === 'dribble') {
    const r = [F('avanca', cA), F('troba', cD, { d: defN }), fa(), d.foul ? falta() : d.res === 'embolicada' ? F('embolica', cA, { d: defN }) : d.win ? F('deixa', cA, { d: defN }) : F('roba', cD, { d: defN })];
    comptaJugada(ea, !!(d.win && !d.foul)); return r;
  }
  if (k === 'pass') {
    const ok = !d.foul && (d.win || !d.def);
    const r = [F('mira', cA, { t: tg }), passa(), ok ? F('vaPer', cA, { t: tg }) : F('noArriba', cA, { t: tg }), ok ? F('recull', cA, { t: tg }) : d.foul ? falta() : F('talla', cD, { d: defN })];
    comptaJugada(ea, ok); return r;
  }
  const p = d.def ? d.def.name : 'El porter', bl = d.blocador ? d.blocador.name : '', cP: Ctx = { p };
  // aturada i rebot: amb el braç o amb la cama (d.parada, decidit pel nucli); fora: la pilota rebota a la tanca i segueix viva
  const ref = () => d.reflexos ? F('reflexos', cD, cP) : '';                            // a boca de canó: aturada de reflexos
  const save = () => ref() + (d.parada === 'cos' ? F('saveCos', cD, cP) : d.parada === 'estic' ? F('saveEstic', cD, cP) : d.parada === 'braç' ? F('saveBrac', cD, cP) : d.parada === 'cama' ? F('saveCama', cD, cP) : F('save', cD, cP));
  const rebot = () => ref() + (d.desvia === 'darrere' ? F('desviaDarrere', cD, cP) : d.desvia === 'banda' ? F('desviaBanda', cD, cP)
    : d.parada === 'estic' ? F('reboundEstic', cD, cP) : d.parada === 'braç' ? F('reboundBrac', cD, cP) : d.parada === 'cama' ? F('reboundCama', cD, cP) : F('rebound', cD, cP));
  const final = () => d.res === 'blocat' ? (d.blocat === 'queda' ? F('blocaQueda', cD, { b: bl }) : F('blocaDesvia', cD, { b: bl })) : d.res === 'fora' ? F('fora', cA) : d.res === 'goal' ? F('gol', cA)
    : d.res === 'anul' ? F('anul', cA) : d.res === 'save' ? (d.bully ? F('saveBully', cD, cP) : save()) : d.pal ? F('pal', cA) : rebot();
  const respon = () => F('porterResp', cD, { p, acc: d.defAct ? respostaPorter(d.defAct) : 'una sortida' });
  const xut = () => d.primera && !ACT[d.atkAct].sig ? F('rematPrimera', cA) : cA.tec ? F('xutEspecial', cA) : F('xutNormal', cA, { acc: verbAccio(d.atkAct) });
  let r: string[];
  if (d.plans) { // xut per plans: una frase (o cap) per pla, segons la clau de data/plans.json
    const f: Record<string, () => string> = {
      crit: () => F('crit', cA), fa: xut, bolaVa: () => F('bolaVa', cA), porterResp: respon, porterEspera: () => F('porterEspera', cD, cP), bloca: () => F('blocaVa', cD, { b: bl }),
      record: () => { const n = d.att.name as string, h = [...n].reduce((a, ch) => a + ch.charCodeAt(0), 0); return T.records[h % T.records.length](n); },
      noArriba: () => d.noArriba ? F('noArribaDef', cD, { n: d.noArriba.name }) : '', arbitre: arbit, final,
    };
    r = d.plans.map((q: { narra: ClauNarra }) => f[q.narra]?.() ?? '');
  } else r = [F('enfila', cA), xut(), F('bolaVa', cA), respon(), final()];
  comptaJugada(ea, d.res === 'goal'); return r;
}
