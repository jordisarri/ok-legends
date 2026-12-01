import { tune } from './rt';
import { dist as distancia } from './MatchEngine';
import { state } from './rt';
import { POOL_DEF, POOL_PORTER } from './DuelResolver';
import { dist, emet, jugadorsPista, rivalProper, iniciaDuel, atacantDecideix, defensorDecideix } from './MatchEngine';
import { ACT } from '../data/accions';
import { FORM_ORDER } from '../data/equips';
import { T } from '../i18n/ca';

// Menús tàctics JRPG: construeixen el MODEL del menú (títol, botons, què fa cada un) i en calculen
// la disposició per tocar-los. El dibuix és a RadarInferior.js. Port: src/ui/TacticalMenu.ts.

// color d'accent de cada categoria de jugada (clar i consistent a tot el joc)
export const COLOR_CAT = { DRIBBLE: '#35c4ff', PASS: '#7dff9a', SHOOT: '#ff6b3d', DEFENSE: '#ffd23f', GOALKEEPER: '#ff9ff3', '': '#9aa3c7' };
export const empenyMenu = m => { state.menu.stack.push(m); emet('MENU_OBRE'); };
export const tornaEnrere = () => { if (state.menu && state.menu.stack.length > 1) { state.menu.stack.pop(); emet('MENU_ENRERE'); } };
export const menuActual = () => (state.menu && state.menu.stack.length ? state.menu.stack[state.menu.stack.length - 1] : null);
export function tancaMenu() { state.menu = null; state.duel = null; state.mode = 'PATINATGE'; state.duelCool = 0.5; }

/** Botons del menú actual (afegeix «Enrere» si hi ha submenú). */
export function botonsMenu(m) {
  const it = m.items.slice();
  if (state.menu.stack.length > 1) it.push({ label: T.back, sub: '', enabled: true, accent: '', on: tornaEnrere });
  return it;
}
export function escullBoto(it, i) {
  if (!it || it.enabled === false) { emet('MENU_NO'); return; }
  state.menuTriat = i; emet('MENU_TRIA', { accent: it.accent });
  it.on();
}
export function teclaMenu(i) { const m = menuActual(); if (!m || state.introT > 0) return; escullBoto(botonsMenu(m)[i], i); }

// ---------------------------------------------------------------- constructors de menús
/** Una acció es pot fer si és bàsica (sempre) o, si és una tècnica especial, si hi ha tota l'energia. */
export const potUsar = (p, id) => !ACT[id].sig || p.stamina >= ACT[id].cost;
export const botoAccio = (d, id, on) => {
  const A = ACT[id];
  return { label: A.name, sub: `${T.energy} ${A.cost} · ${A.hint}`, enabled: potUsar(d.att, id), accent: A.cat, on: () => on(id) };
};
export function triaAtac(d, id) {
  d.atkAct = id; d.kind = ACT[id].kind;
  if (d.special && d.kind === 'dribble') d.defAct = 'k_angle';
  state.menu.stack = [];
  atacantDecideix(d);
}
export function menuObjectiuPassada(d, id) {
  const items = [];
  for (const p of jugadorsPista(d.att.team)) {
    if (p === d.att) continue;
    const m = Math.round(dist(p, d.att)), o = rivalProper(p), lliure = !o || dist(o, p) > 3;
    items.push({ label: `${p.name} #${p.number}`, sub: `${m} m · ${lliure ? T.desmarcat : T.marcat} · ${T.roles[p.role]}`, enabled: true, accent: 'PASS', on: () => { d.target = p; triaAtac(d, id); } });
  }
  return { title: T.choosePass, sub: ACT[id].name, actor: d.att, accent: 'PASS', items };
}
export function alTriarAtac(d) {
  return id => {
    const A = ACT[id];
    if (A.kind === 'pass') {
      const comp = jugadorsPista(d.att.team).filter(p => p !== d.att).sort((x, y) => distancia(x, d.att) - distancia(y, d.att));
      if (A.wall || comp.length === 1) { d.target = comp[0]; triaAtac(d, id); } // amb un sol company no cal triar
      else empenyMenu(menuObjectiuPassada(d, id));
    } else triaAtac(d, id);
  };
}
export function menuLlista(d, ids, titol, accent) {
  return { title: titol, sub: `${d.att.name} #${d.att.number}`, actor: d.att, accent, items: ids.map(id => botoAccio(d, id, alTriarAtac(d))) };
}
/**
 * Menú d'atac. Sense defensa a sobre (lliure): Passar / Xutar (des de mitja pista cap endavant) /
 * Passada a la tanca / Tècnica especial / Avançar. Amb defensa que et marca (duel): Regat, Ganxo,
 * Passada forçada, Xut forçat i la tècnica especial.
 */
export function menuAtac(d) {
  const a = d.att, o = d.def, marcat = !!o && (!d.manual || distancia(o, a) < tune.duel_radius * 1.5), sg = a.sig, on = alTriarAtac(d);
  const items: any[] = [];
  if (marcat) {
    for (const id of ['regat', 'ganxo', 'passada_forcada', 'xut_forcat']) items.push(botoAccio(d, id, on));
    if (sg.length) items.push({ label: T.menuTecnica, sub: T.menuTecnicaSub, enabled: true, accent: 'SHOOT', on: () => empenyMenu(menuLlista(d, sg, T.menuTitolTecnica, 'SHOOT')) });
    items.push(botoAccio(d, 'conduir', on)); // protegir la bola no costa energia: evita quedar-se sense opcions
  } else {
    const davant = a.team === 0 ? a.y < 20 : a.y > 20;
    items.push({ label: T.menuPassar, sub: T.menuPassarSub, enabled: true, accent: 'PASS', on: () => empenyMenu(menuLlista(d, ['p_rasa', 'p_aixecada'], T.menuTitolPassar, 'PASS')) });
    if (davant) items.push({ label: T.menuXutar, sub: T.menuXutarSub, enabled: true, accent: 'SHOOT', on: () => empenyMenu(menuLlista(d, ['x_ras', 'x_slap', 'x_cullera', 'x_pati'], T.menuTitolXutar, 'SHOOT')) });
    items.push(botoAccio(d, 'p_tanca', on));
    if (sg.length) items.push({ label: T.menuTecnica, sub: T.menuTecnicaSub, enabled: true, accent: 'SHOOT', on: () => empenyMenu(menuLlista(d, sg, T.menuTitolTecnica, 'SHOOT')) });
    if (d.manual) items.push({ label: T.menuAvancar, sub: T.menuAvancarSub, enabled: true, accent: '', on: tancaMenu });
  }
  return { title: `${a.name} #${a.number}`, sub: marcat ? T.duelMarcat(o.name) : T.noRival, actor: a, accent: marcat ? 'DEFENSE' : 'DRIBBLE', headline: marcat ? T.headlineDuel : T.yourTurnAtk, items };
}
export function menuXuts(d, bonus?) {
  const ids = ['x_ras', 'x_slap', 'x_cullera'].concat(d.att.sig.filter(s => ACT[s].cat === 'SHOOT'));
  return { title: `${d.att.name} #${d.att.number}`, sub: bonus ? T.res.free2 : (d.special === 'penal' ? T.penal : T.free), actor: d.att, accent: 'SHOOT', headline: T.tipusXut, items: ids.map(id => botoAccio(d, id, triaAtac.bind(null, d))) };
}
export function menuEspecial(d) {
  if (d.special === 'penal') return menuXuts(d, false);
  const dr = ['regat', 'ganxo'].concat(d.att.sig.filter(s => ACT[s].cat === 'DRIBBLE'));
  return { title: `${d.att.name} #${d.att.number}`, sub: T.freeSub, actor: d.att, accent: 'SHOOT', headline: T.free, items: [
    { label: T.freeDribble, sub: T.freeDribbleSub, enabled: true, accent: 'DRIBBLE', on: () => empenyMenu({ title: T.driblarPorter, sub: d.att.name, actor: d.att, accent: 'DRIBBLE', items: dr.map(id => botoAccio(d, id, triaAtac.bind(null, d))) }) },
    { label: T.freeShoot, sub: T.freeShootSub, enabled: true, accent: 'SHOOT', on: () => empenyMenu(menuXuts(d, false)) },
  ] };
}
export function menuDefensa(d) {
  const p = d.def;
  return { title: `${p.name} #${p.number}`, sub: `${T.rivalPrepares} ${ACT[d.atkAct].name}!`, subHot: true, actor: p, accent: 'DEFENSE', headline: T.yourTurnDef,
    items: POOL_DEF.map(id => ({ label: ACT[id].name, sub: `${T.energy} ${ACT[id].cost} · ${ACT[id].hint}`, enabled: potUsar(p, id), accent: 'DEFENSE', on: () => defensorDecideix(d, id) })) };
}
export function menuPorter(d) {
  const p = d.def, ids = POOL_PORTER.concat(p.sig.filter(s => ACT[s].cat === 'GOALKEEPER'));
  return { title: `${p.name} #${p.number}`, sub: `${T.rivalPrepares} ${ACT[d.atkAct].name}!`, subHot: true, actor: p, accent: 'GOALKEEPER', headline: T.yourTurnKeeper,
    items: ids.map(id => ({ label: ACT[id].name, sub: `${T.energy} ${ACT[id].cost} · ${ACT[id].hint}`, enabled: potUsar(p, id), accent: 'GOALKEEPER', on: () => defensorDecideix(d, id) })) };
}
export function menuTactica() {
  const tm = state.teams[0];
  const items = FORM_ORDER.map(f => ({ label: T.formations[f], sub: f === tm.formation ? T.tacticaActual : T.canviaPosicio, enabled: true, accent: 'PASS', on: () => { tm.formation = f; emet('TACTICA', { f }); tancaMenu(); } }));
  items.push({ label: T.continue, sub: T.continueSub, enabled: true, accent: '', on: tancaMenu });
  return { title: T.tacticsTitle, sub: tm.name, actor: state.ctrl, accent: 'PASS', headline: T.tactic, items };
}
/** Botó «ACCIÓ / PAUSA»: amb bola obre el menú d'atac; sense bola, la tàctica de l'equip. */
export function obreMenuAccio() {
  if (state.mode !== 'PATINATGE') return;
  const b = state.ball;
  if (b.carrier && b.carrier.team === 0 && !b.carrier.keeper) {
    const o = rivalProper(b.carrier);
    iniciaDuel(b.carrier, o && dist(o, b.carrier) < 5 ? o : null, true);
  } else {
    state.mode = 'DUEL'; state.duel = { kind: 'tactics' }; state.menu = { stack: [menuTactica()] }; state.introT = 0.25;
    emet('MENU_OBRE');
  }
}
