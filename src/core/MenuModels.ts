import type { Jugador, Duel, MenuModel } from './types';
import { atacPorteriaY } from './types';
import { tune } from './rt';
import { dist as distancia, emet, dist } from './util';
import { state } from './rt';
import { POOL_DEF, POOL_PORTER, probBloqueigXut, probExit } from './DuelResolver';
import { jugadorsPista, companysEleccio, rivalProper, rivalTallaPassada, porterDe, companyRemat, companyProper, parellaCombo } from './consultes';
import { iniciaDuel, atacantDecideix, defensorDecideix, blocadorDecideix, resolPilota } from './MatchEngine';
import { ACT } from '../data/accions';
import { opcionsRebot, resolRebot, companyDePrimera } from './RebotsTanca';
import { tecnicaBloquejada } from './EsdevenimentsGuio';
import { FORM_ORDER } from '../data/equips';
import { T } from '../i18n/ca';

// Menús tàctics JRPG: construeixen el MODEL del menú (títol, botons, què fa cada un) i en calculen
// la disposició per tocar-los. El dibuix és a RadarInferior.js. Port: src/ui/TacticalMenu.ts.

// color d'accent de cada categoria de jugada (clar i consistent a tot el joc)
export const COLOR_CAT = { DRIBBLE: '#35c4ff', PASS: '#7dff9a', SHOOT: '#ff6b3d', DEFENSE: '#ffd23f', GOALKEEPER: '#ff9ff3', '': '#9aa3c7' };
export const empenyMenu = (m: MenuModel) => { state.menu.stack.push(m); emet('MENU_OBRE'); };
export const tornaEnrere = () => { if (state.menu && state.menu.stack.length > 1) { state.menu.stack.pop(); emet('MENU_ENRERE'); } };
export const menuActual = () => (state.menu && state.menu.stack.length ? state.menu.stack[state.menu.stack.length - 1] : null);
/** Tanca el menú i torna al patinatge amb temps de gràcia (`gracia_jugada_s`): qui tria Avançar vol patinar sense que se li torni a obrir. */
export function tancaMenu() { state.menu = null; state.duel = null; state.mode = 'PATINATGE'; state.duelCool = 0; state.gracia = Math.max(state.gracia || 0, tune.gracia_jugada_s); state.graciaRival = Math.max(state.graciaRival || 0, tune.gracia_rival_s); }

/** Botons del menú actual (afegeix «Enrere» si hi ha submenú). */
export function botonsMenu(m: MenuModel) {
  const it = m.items.slice();
  if (state.menu.stack.length > 1) it.push({ label: T.back, sub: '', enabled: true, accent: '', on: tornaEnrere });
  return it;
}
export function escullBoto(it: any, i: number) {
  if (!it || it.enabled === false) { emet('MENU_NO'); return; }
  state.menuTriat = i; emet('MENU_TRIA', { accent: it.accent });
  it.on();
}
export function teclaMenu(i: number) { const m = menuActual(); if (!m || state.introT > 0) return; escullBoto(botonsMenu(m)[i], i); }

// ---------------------------------------------------------------- constructors de menús
/** Una acció es pot fer si és bàsica (sempre) o, si és una tècnica especial, si hi ha tota l'energia. */
export const potUsar = (p: Jugador, id: string) => !ACT[id].sig || (p.stamina >= ACT[id].cost && !tecnicaBloquejada(id));   // o és bloquejada pel guió (core/EsdevenimentsGuio.ts)
/** Text del cost d'una acció: «Energia 90», o «Energia: sense cost» si és gratuïta (Marcar). */
export const costTxt = (cost: number): string => cost > 0 ? `${T.energy} ${cost}` : `${T.energy}: ${T.energiaGratis}`;
/**
 * Pronòstic (0..1) de l'acció `id` contra el que l'usuari ha llegit del rival (`d.tell`, `d.tellPorter`), o `null` si no en té (passades: depèn del company triat).
 * Nivell de color per al menú: 0 difícil, 1 igualat, 2 favorable (els xuts tenen llindars més baixos: un 35 % de gol ja és una bona ocasió).
 */
export function pronosticAccio(d: Duel, id: string): { p: number; nivell: number } | null {
  const A = ACT[id];
  if (d.att.team !== 0 || A.kind === 'pass') return null;
  let p: number;
  if (A.kind === 'shot') { const k = porterDe(1 - d.att.team); if (!k || !d.tellPorter) return null; p = probExit(d, id, d.tellPorter, k); return { p, nivell: p < 0.15 ? 0 : p < 0.35 ? 1 : 2 }; }
  if (d.special) { p = probExit(d, id, 'k_bloca', d.def); }   // driblar el porter
  else { if (!d.def || !d.tell) return null; p = probExit(d, id, d.tell, d.def); }
  return { p, nivell: p < 0.35 ? 0 : p < 0.6 ? 1 : 2 };
}
export const botoAccio = (d: Duel, id: string, on: (id: string) => void) => {
  const A = ACT[id];
  return { pron: pronosticAccio(d, id), label: A.sig ? (T.especial[A.cat] ?? A.name) : A.name, sub: `${costTxt(A.cost)} · ${A.hint}`, enabled: potUsar(d.att, id) && !(A.kind === 'pass' && jugadorsPista(d.att.team).length < 2), accent: A.cat, on: () => on(id) };
};
/**
 * Botó d'una jugada especial dins el submenú «Jugades»: el nom propi de la jugada i, a sota, què és i què fa en paraules planeres
 * (p. ex. «Aixecada Fantasma» / «Regat especial: gairebé imparable»), perquè el nom sol no s'entén.
 */
export const botoJugada = (d: Duel, id: string, on: (id: string) => void) => {
  const A = ACT[id], que = T.especial[A.cat] ?? '', h = String(A.hint ?? ''), fa = h.startsWith(`${d.att.name}:`) ? h.slice(d.att.name.length + 1).trim() : h;   // «Arnau: gairebé imparable» → «gairebé imparable»; les combinacions mantenen qui hi juga
  return { ...botoAccio(d, id, on), label: A.name, desc: fa ? `${que}: ${fa}` : que };
};
export function triaAtac(d: Duel, id: string) {
  d.atkAct = id; d.kind = ACT[id].kind;
  state.menu.stack = [];
  atacantDecideix(d);
}
export function menuObjectiuPassada(d: Duel, id: string) {
  const items = [];
  for (const p of jugadorsPista(d.att.team)) {
    if (p === d.att) continue;
    const m = Math.round(dist(p, d.att)), o = rivalProper(p), lliure = !o || dist(o, p) > 3;
    items.push({ label: `${p.name}`, sub: '', enabled: true, accent: 'PASS', on: () => { d.target = p; triaAtac(d, id); } });
  }
  return { title: T.choosePass, sub: ACT[id].name, actor: d.att, accent: 'PASS', items };
}
export function alTriarAtac(d: Duel) {
  return (id: string) => {
    const A = ACT[id];
    if (A.kind === 'pass') {
      const comp = jugadorsPista(d.att.team).filter((p: Jugador) => p !== d.att).sort((x: Jugador, y: Jugador) => distancia(x, d.att) - distancia(y, d.att));
      if (A.combo) { d.target = parellaCombo(d.att, A.combo); triaAtac(d, id); }                       // combinació amb nom: la parella és fixa
      else if (A.remat) { d.target = companyRemat(d.att, tune.remat_dist) || comp[0]; triaAtac(d, id); }   // passa i remata: al company més ben col·locat davant de la porteria
      else if (A.wall) { // paret: l'usuari tria el company (només els disponibles); amb un de sol no cal triar
        const ok = companysEleccio(d.att, true);
        if (!ok.length) { emet('MENU_NO'); return; }
        if (ok.length === 1) { d.target = ok[0]; triaAtac(d, id); } else { state.eligeixCompany = { d, id }; emet('MENU_OBRE'); }
      }
      else if (comp.length === 1) { d.target = comp[0]; triaAtac(d, id); } // amb un sol company no cal triar
      else { state.eligeixCompany = { d, id }; emet('MENU_OBRE'); } // el company es tria tocant-lo al mapa
    } else triaAtac(d, id);
  };
}
/**
 * Jugades amb nom que `d.att` pot triar ara: les seves tècniques, les combinacions amb un company que sigui a la pista i, si hi ha un company
 * davant de la porteria rival, «Passa i remata». Ex.: Pol amb Arnau a 7 m de la porteria → ['p_remat', 'combo_llamp'].
 */
export function jugadesDe(d: Duel): string[] {
  const a = d.att, ids: string[] = a.sig.filter((id: string) => ['dribble', 'pass', 'shot'].includes(ACT[id].kind));   // les tècniques de defensa surten al menú de defensa
  if (!d.special && companyRemat(a, tune.remat_dist)) ids.unshift('p_remat');
  if (!d.special) for (const id of Object.keys(ACT)) { const A = ACT[id]; if (A.combo && A.combo[0] === a.nomBase && parellaCombo(a, A.combo)) ids.push(id); }
  return ids;
}
/** Xuts del submenú «Xutar»: ràpid (ras, precís), potent (de pala, lluny) i de cullera (aixecat: castiga el porter que es fa gran). */
export const XUTS = ['x_ras', 'x_slap', 'x_cullera'];
/**
 * Submenú «Xutar»: Xut ràpid · Xut potent · Xut de cullera · Xut especial (les tècniques de xut del jugador, si en té).
 * L'«Enrere» per canviar d'opció l'afegeix `botonsMenu` (és un submenú). Amb una sola tècnica de xut surt com a «Xut especial»;
 * amb més d'una, cadascuna amb el seu nom. Ex.: `empenyMenu(menuXutar(d))` des del menú d'atac o del cara a cara.
 */
export function menuXutar(d: Duel, on: (id: string) => void = alTriarAtac(d)) {
  const esp = jugadesDe(d).filter((id: string) => ACT[id].cat === 'SHOOT'), k = porterDe(1 - d.att.team), lluny = !d.special && xutLlunya(d.att);
  const items = XUTS.map((id: string) => botoAccio(d, id, on)).concat(esp.map((id: string) => ({ ...botoAccio(d, id, on), ...(esp.length > 1 ? { label: ACT[id].name } : {}) })));
  if (lluny) XUTS.concat(esp).forEach((id: string, i: number) => { if (!esPotent(id)) { items[i].enabled = false; items[i].sub = T.massaLluny; items[i].pron = null; } });   // de lluny només arriba el xut potent
  return { title: T.menuTitolXutar, sub: k && d.tellPorter ? textPista(k, d.tellPorter, d.porterLlegit) : `${d.att.name} #${d.att.number}`, actor: d.att, accent: 'SHOOT', items };
}
/** Cert si el xut `id` és potent: la fuetada (`x_slap`) o una tècnica basada en ella. Els únics que arriben de lluny. */
export const esPotent = (id: string): boolean => (ACT[id].base || id) === 'x_slap' || ACT[id].effect === 'XUT_ATURADOR';
/** Cert si `p` és més lluny de la porteria rival que `xut_lluny_dist`: només pot xutar potent. Ex.: a mitja pista (17 m) → cert. */
export const xutLlunya = (p: Jugador): boolean => Math.hypot(p.x - 10, p.y - atacPorteriaY(p.team)) > tune.xut_lluny_dist;
/**
 * Text de la pista del rival: si t'ha llegit (repeteixes jugada), «Orion t'ha llegit: Entrada?»; si no, amb el seu arquetip,
 * «Orion (ombra) prepara: Aguantar?», perquè l'usuari aprengui el patró de cada jugador.
 */
export function textPista(p: Jugador, accio: string, llegit = false): string {
  if (llegit) return T.tellLlegit(p.name, ACT[accio].name);
  const arq = T.arquetips[p.arq];
  return arq ? T.tellArq(p.name, arq, ACT[accio].name) : T.tell(p.name, ACT[accio].name);
}
/** Botó «Xutar >» que obre `menuXutar`. */
const botoXutar = (d: Duel, on?: (id: string) => void) => ({ label: T.menuXutar, sub: '', enabled: true, accent: 'SHOOT', on: () => empenyMenu(menuXutar(d, on)) });
/** Submenú «Tècniques» quan el jugador en té més d'una (si no, la tècnica surt directament al menú). */
export function submenuTecniques(d: Duel, on: (id: string) => void) {
  return { label: T.menuTecniques, sub: '', enabled: jugadesDe(d).some((id: string) => potUsar(d.att, id)), accent: 'SHOOT', on: () => empenyMenu({ title: T.menuTitolTecnica, sub: d.att.name, actor: d.att, accent: 'SHOOT', items: jugadesDe(d).map((id: string) => botoJugada(d, id, on)) }) };
}
export function menuLlista(d: Duel, ids: string[], titol: string, accent: string) {
  const xut = ids.some(id => ACT[id].kind === 'shot'), k = porterDe(1 - d.att.team);
  return { title: titol, sub: xut && k && d.tellPorter ? textPista(k, d.tellPorter, d.porterLlegit) : `${d.att.name} #${d.att.number}`, actor: d.att, accent, items: ids.map((id: string) => botoAccio(d, id, alTriarAtac(d))) };
}
/**
 * Menú d'atac. Depèn de si tens un rival a sobre:
 * - **Marcat** (un defensa a prop): Regat · Paret (si hi ha un company a prop) · Passar · Xutar > · jugades especials de regat/passada.
 * - **Lliure**: Passar · Xutar > (des de mitja pista cap endavant) · jugades especials de passada · Avançar. Sense rival no cal regat ni paret.
 * Els xuts (ràpid, potent, de cullera i especial) són al submenú «Xutar», amb Enrere per canviar d'opció.
 */
export function menuAtac(d: Duel) {
  const a = d.att, o = d.def, marcat = !!o && (!d.manual || distancia(o, a) < tune.duel_radius * 1.5), on = alTriarAtac(d);
  const items: any[] = [];
  const jug = jugadesDe(d).filter((id: string) => ACT[id].cat !== 'SHOOT' && (marcat || ACT[id].cat !== 'DRIBBLE'));   // els xuts especials van dins «Xutar»; sense rival, cap regat
  const tecniques = jug.length > 1 ? [submenuJugades(d, jug, on)] : jug.map((id: string) => botoAccio(d, id, on));
  if (marcat) {
    const mate = companyProper(a), paret = !!mate && distancia(mate, a) < tune.paret_dist;
    for (const id of ['regat', ...(paret ? ['paret'] : []), 'passada_forcada']) { const b = botoAccio(d, id, on); if (ACT[id].wall && !companysEleccio(a, true).length) b.enabled = false; items.push(b); }
    items.push(botoXutar(d, on), ...tecniques);
    if ((d.embranzida || 0) > 0.5) items[0].sub += ` · ${T.embranzida(Math.round(tune.ritme_bonus_regat * d.embranzida * 100))}`;   // hi arriba llançat: el regat té premi
  }
  else {
    const davant = a.team === 0 ? a.y < 20 : a.y > 20;
    items.push(botoAccio(d, 'p_rasa', on));
    if (davant) items.push(botoXutar(d, on));
    items.push(...tecniques);
    if (d.manual && !d.def) items.push({ label: T.menuAvancar, sub: '', enabled: true, accent: '', on: tancaMenu });
  }
  return { title: a.name, sub: marcat && o && d.tell ? textPista(o, d.tell, d.defLlegit) : '', actor: a, accent: marcat ? 'DEFENSE' : 'DRIBBLE', headline: '', items };
}
/** Submenú «Jugades >» amb una llista concreta de tècniques (quan n'hi ha més d'una). */
function submenuJugades(d: Duel, ids: string[], on: (id: string) => void) {
  return { label: T.menuTecniques, sub: '', enabled: ids.some((id: string) => potUsar(d.att, id)), accent: 'SHOOT', on: () => empenyMenu({ title: T.menuTitolTecnica, sub: d.att.name, actor: d.att, accent: 'SHOOT', items: ids.map((id: string) => botoJugada(d, id, on)) }) };
}
export function menuXuts(d: Duel, bonus?: boolean) {
  const m = menuXutar(d, triaAtac.bind(null, d));
  return { ...m, title: `${d.att.name} #${d.att.number}`, sub: bonus ? T.res.free2 : (d.special === 'penal' ? T.penal : T.free), headline: '' };
}
export function menuEspecial(d: Duel) {
  if (d.special === 'penal') return menuXuts(d, false);
  const dr = ['regat'].concat(d.att.sig.filter((s: string) => ACT[s].cat === 'DRIBBLE'));
  return { title: `${d.att.name} #${d.att.number}`, sub: T.freeSub, actor: d.att, accent: 'SHOOT', headline: '', items: [
    { label: T.freeDribble, sub: T.freeDribbleSub, enabled: true, accent: 'DRIBBLE', on: () => empenyMenu({ title: T.driblarPorter, sub: d.att.name, actor: d.att, accent: 'DRIBBLE', items: dr.map(id => botoAccio(d, id, triaAtac.bind(null, d))) }) },
    { label: T.freeShoot, sub: T.freeShootSub, enabled: true, accent: 'SHOOT', on: () => empenyMenu(menuXuts(d, false)) },
  ] };
}
/**
 * Menú cara a cara amb el porter (el portador de l'usuari l'ha arribat a tocar): Xutar · Driblar · Passar · Aixeca i pica.
 * Tot passa amb `d.special = 'cara'`: el xut i el regat es resolen contra el porter (regat guanyat → xut de bonus); la passada surt del cara a cara.
 */
export function menuPorteria(d: Duel) {
  const a = d.att, on = alTriarAtac(d), dr = ['regat'].concat(a.sig.filter((s: string) => ACT[s].cat === 'DRIBBLE'));
  const passa = (id: string) => { d.special = null; on(id); };   // la passada és una passada normal: surt del cara a cara
  return { title: a.name, sub: T.menuTitolCara, actor: a, accent: 'SHOOT', headline: '', items: [
    botoXutar(d, on),
    { label: T.menuDriblar, sub: T.freeDribbleSub, enabled: true, accent: 'DRIBBLE', on: () => empenyMenu(menuLlista(d, dr, T.driblarPorter, 'DRIBBLE')) },
    botoAccio(d, 'p_rasa', passa),
    botoAccio(d, 'x_aixeca', on),
  ] };
}
export function menuDefensa(d: Duel) {
  const p = d.def;
  return { title: `${p.name}`, sub: `${ACT[d.atkAct].name}!`, subHot: true, actor: p, accent: 'DEFENSE', headline: '',
    items: POOL_DEF.filter(id => !(d.intercepta && id === 'd_entrada')).concat(p.sig.filter((s: string) => ACT[s].cat === 'DEFENSE' && !(d.intercepta && ACT[s].base === 'd_entrada'))).map(id => ({ label: ACT[id].name, sub: `${costTxt(ACT[id].cost)} · ${ACT[id].hint}`, enabled: potUsar(p, id), accent: 'DEFENSE', on: () => defensorDecideix(d, id) })) };
}
/** Pronòstic en tres nivells d'una probabilitat d'èxit (per als subtítols dels menús): difícil, igualat o favorable. */
export const pronostic = (p: number): string => p < 0.3 ? T.pronostic.dificil : p < 0.55 ? T.pronostic.igualat : T.pronostic.favorable;
/**
 * Menú del jugador de camp de l'usuari que és a la línia d'un xut rival: desviar-lo (més fàcil, la pilota queda solta),
 * quedar-se la pilota (més difícil) o deixar-ho al porter. Si falla, el xut continua i tria el porter.
 */
export function menuBloqueigXut(d: Duel) {
  const p = d.blocador as Jugador, B = T.bloqueigXut;
  const it = (mode: 'desvia' | 'queda') => ({ label: B[mode], sub: `${costTxt(tune.bloc_cost)} · ${pronostic(probBloqueigXut(d, p, mode))}`, enabled: true, accent: 'DEFENSE', on: () => blocadorDecideix(d, mode) });
  return { title: `${p.name}`, sub: B.titol(ACT[d.atkAct].name), subHot: true, actor: p, accent: 'DEFENSE', headline: '',
    items: [it('desvia'), it('queda'), { label: B.deixa, sub: B.deixaSub, enabled: true, accent: '', on: () => blocadorDecideix(d, 'deixa') }] };
}
export function menuPorter(d: Duel) {
  const p = d.def, ids = POOL_PORTER.concat(p.sig.filter((s: string) => ACT[s].cat === 'GOALKEEPER'));
  return { title: `${p.name}`, sub: `${ACT[d.atkAct].name}!`, subHot: true, actor: p, accent: 'GOALKEEPER', headline: '',
    items: ids.map(id => ({ label: ACT[id].name, sub: `${costTxt(ACT[id].cost)} · ${ACT[id].hint}`, enabled: potUsar(p, id), accent: 'GOALKEEPER', on: () => defensorDecideix(d, id) })) };
}
/**
 * Menú del duel per la pilota solta (rebot, fora) o per una passada rival en vol: lluitar-la cara a cara, arribar-hi primer
 * o, només contra una passada, interceptar-la. «Deixa-ho» no fa res i el joc continua. El resultat el resol `resolPilota`.
 */
export function menuPilota(d: Duel) {
  const P = T.pilota, items: any[] = [
    { label: P.lluita, sub: P.lluitaSub, enabled: true, accent: 'DRIBBLE', on: () => resolPilota(d, 'lluita') },
    { label: P.arriba, sub: P.arribaSub, enabled: true, accent: 'PASS', on: () => resolPilota(d, 'arriba') },
  ];
  if (d.pas) items.push({ label: P.intercepta, sub: P.interceptaSub, enabled: true, accent: 'DEFENSE', on: () => resolPilota(d, 'intercepta') });
  items.push({ label: P.deixa, sub: P.deixaSub, enabled: true, accent: '', on: () => { tancaMenu(); state.duelCool = tune.duel_cooldown; } });
  return { title: d.pas ? P.titolPassada : P.titol, sub: d.att.name, actor: d.att, accent: 'DEFENSE', headline: '', items };
}
/**
 * Menú de la segona decisió després d'un rebot a la tanca (core/RebotsTanca.ts): control i sortir regatejant, passada de primeres o xut de rebot
 * (només a prop de la porteria rival). El resultat el resol `resolRebot` amb les estadístiques de sempre.
 */
export function menuRebotTanca(d: Duel) {
  const R = T.rebotTanca, p = d.att, ops = opcionsRebot(p), mate = companyDePrimera(p);
  const it = (id: 'controla' | 'primera' | 'xut', accent: string) => ({ label: R[id], sub: id === 'primera' && mate ? `${R.primeraSub} · ${mate.name}` : R[`${id}Sub` as 'controlaSub'], enabled: ops.includes(id), accent, on: () => resolRebot(d, id) });
  return { title: R.titol, sub: `${p.name} · ${R.rival(d.def.name)}`, actor: p, accent: 'DEFENSE', headline: '', items: [it('controla', 'DRIBBLE'), it('primera', 'PASS'), it('xut', 'SHOOT')] };
}
export function menuTactica() {
  const tm = state.teams[0];
  const items = FORM_ORDER.map(f => ({ label: T.formations[f], sub: f === tm.formation ? T.tacticaActual : T.canviaPosicio, enabled: true, accent: 'PASS', on: () => { tm.formation = f; emet('TACTICA', { f }); tancaMenu(); } }));
  items.push({ label: T.continue, sub: T.continueSub, enabled: true, accent: '', on: tancaMenu });
  return { title: T.tacticsTitle, sub: tm.name, actor: state.ctrl, accent: 'PASS', headline: '', items };
}
/** Botó «ACCIÓ / PAUSA»: amb bola obre el menú d'atac; sense bola, la tàctica de l'equip. */
/** Hi ha alguna acció per triar ara: l'usuari té la pilota amb el jugador que controla (passar, xutar, regatejar...). */
export function accioPossible(): boolean {
  const b = state.ball; return state.mode === 'PATINATGE' && !!b.carrier && b.carrier.team === 0 && !b.carrier.keeper && b.carrier === state.ctrl;
}
export function obreMenuAccio() {
  if (state.mode !== 'PATINATGE') return;
  const b = state.ball;
  if (b.carrier && b.carrier.team === 0 && !b.carrier.keeper) {
    const o = rivalProper(b.carrier);
    iniciaDuel(b.carrier, o && dist(o, b.carrier) < tune.duel_radius * 1.5 ? o : null, true);
  }   // sense la possessió no s'obre cap menú (el menú de tàctica s'ha tret)
}

/** L'usuari ha tocat un company al mapa: es llança la passada cap a ell. */
export function triaCompany(p: Jugador) {
  const e = state.eligeixCompany; if (!e) return;
  state.eligeixCompany = null; e.d.target = p;
  const tall = ACT[e.id].sig || ACT[e.id].wall ? null : rivalTallaPassada(e.d.att, p, tune.intercepta_radi);
  if (tall) empenyMenu(menuTipusPassada(e.d, e.id, tall)); else triaAtac(e.d, e.id);
}
/**
 * Un rival és a la línia de la passada: l'usuari tria com la fa. Rasa (la que anava a fer), aixecada (supera l'estic del qui bloqueja) o a la tanca
 * (rebot que l'esquiva), cada una amb el seu pronòstic contra el que es pot esperar del rival (bloqueig).
 */
export function menuTipusPassada(d: Duel, id: string, tall: Jugador) {
  const ids = [id, 'p_aixecada', 'p_tanca'];
  const items = ids.map(x => { const p = probExit(d, x, 'd_bloqueig', tall); return { label: ACT[x].name, pron: { p, nivell: p < 0.35 ? 0 : p < 0.6 ? 1 : 2 }, sub: `${costTxt(ACT[x].cost)} · ${ACT[x].hint}`, enabled: true, accent: 'PASS', on: () => triaAtac(d, x) }; });
  return { title: T.menuTitolPassar, sub: T.passadaTall(tall.name), subHot: true, actor: d.att, accent: 'PASS', items };
}
/** Cancel·la l'elecció del company i torna al menú. */
export function cancelaEleccio() { state.eligeixCompany = null; emet('MENU_ENRERE'); }
