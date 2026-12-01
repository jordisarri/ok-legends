// PROTOTYPE - NOT FOR PRODUCTION
// Question: És divertit llegir el duel i triar bé la jugada en un partit curt?
// Date: 2026-12-01
// Menús tàctics JRPG: construeixen el MODEL del menú (títol, botons, què fa cada un) i en calculen
// la disposició per tocar-los. El dibuix és a RadarInferior.js. Port: src/ui/TacticalMenu.ts.
'use strict';

// color d'accent de cada categoria de jugada (clar i consistent a tot el joc)
const COLOR_CAT = { DRIBBLE: '#35c4ff', PASS: '#7dff9a', SHOOT: '#ff6b3d', DEFENSE: '#ffd23f', GOALKEEPER: '#ff9ff3', '': '#9aa3c7' };
const empenyMenu = m => { state.menu.stack.push(m); emet('MENU_OBRE'); };
const tornaEnrere = () => { if (state.menu && state.menu.stack.length > 1) { state.menu.stack.pop(); emet('MENU_ENRERE'); } };
const menuActual = () => (state.menu && state.menu.stack.length ? state.menu.stack[state.menu.stack.length - 1] : null);
function tancaMenu() { state.menu = null; state.duel = null; state.mode = 'PATINATGE'; state.duelCool = 0.5; }

/** Botons del menú actual (afegeix «Enrere» si hi ha submenú). */
function botonsMenu(m) {
  const it = m.items.slice();
  if (state.menu.stack.length > 1) it.push({ label: T.back, sub: '', enabled: true, accent: '', on: tornaEnrere });
  return it;
}
/** Rectangles de cada botó: serveixen per dibuixar i per detectar el toc. */
function rectanglesMenu(m) {
  const items = botonsMenu(m), n = items.length, un = n <= 4, r = [];
  const y0 = 850, w = un ? 672 : 330, h = un ? 84 : 76, sep = 10;
  items.forEach((_, i) => {
    if (un) r.push({ x: 24, y: y0 + i * (h + sep), w, h });
    else r.push({ x: 24 + (i % 2) * (w + 12), y: y0 + Math.floor(i / 2) * (h + sep), w, h });
  });
  return r;
}
function tocMenu(x, y) {
  const m = menuActual(); if (!m || state.introT > 0) return;
  const items = botonsMenu(m), rects = rectanglesMenu(m);
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { escullBoto(items[i], i); return; }
  }
}
function escullBoto(it, i) {
  if (!it || it.enabled === false) { emet('MENU_NO'); return; }
  state.menuTriat = i; emet('MENU_TRIA', { accent: it.accent });
  it.on();
}
function teclaMenu(i) { const m = menuActual(); if (!m || state.introT > 0) return; escullBoto(botonsMenu(m)[i], i); }

// ---------------------------------------------------------------- constructors de menús
const botoAccio = (d, id, on) => {
  const A = ACT[id];
  return { label: A.name, sub: `${T.energy} ${A.cost} · ${A.hint}`, enabled: d.att.stamina >= A.cost, accent: A.cat, on: () => on(id) };
};
function triaAtac(d, id) {
  d.atkAct = id; d.kind = ACT[id].kind;
  if (d.special && d.kind === 'dribble') d.defAct = 'k_angle';
  state.menu.stack = [];
  atacantDecideix(d);
}
function menuObjectiuPassada(d, id) {
  const items = [];
  for (const p of jugadorsPista(d.att.team)) {
    if (p === d.att) continue;
    const m = Math.round(dist(p, d.att)), o = rivalProper(p), lliure = !o || dist(o, p) > 3;
    items.push({ label: `${p.name} #${p.number}`, sub: `${m} m · ${lliure ? T.desmarcat : T.marcat} · ${T.roles[p.role]}`, enabled: true, accent: 'PASS', on: () => { d.target = p; triaAtac(d, id); } });
  }
  return { title: T.choosePass, sub: ACT[id].name, actor: d.att, accent: 'PASS', items };
}
function llistaCategoria(d, cat, salta) {
  const ids = Object.keys(ACT).filter(k => ACT[k].cat === cat && !ACT[k].sig && k !== salta);
  return ids.concat(d.att.sig.filter(s => ACT[s].cat === cat));
}
function alTriarAtac(d) {
  return id => {
    const A = ACT[id];
    if (A.kind === 'pass') {
      if (A.wall) { // la paret va amb el company més proper, sense triar
        d.target = jugadorsPista(d.att.team).filter(p => p !== d.att).sort((a, b) => dist(a, d.att) - dist(b, d.att))[0];
        triaAtac(d, id);
      } else empenyMenu(menuObjectiuPassada(d, id));
    } else triaAtac(d, id);
  };
}
function menuCategoria(d, cat, titol) {
  const ids = llistaCategoria(d, cat, 'conduir').filter(id => !(d.special && ACT[id].skate));
  return { title: titol, sub: `${d.att.name} #${d.att.number}`, actor: d.att, accent: cat, items: ids.map(id => botoAccio(d, id, alTriarAtac(d))) };
}
function menuAtac(d) {
  const a = d.att, items = [botoAccio(d, 'conduir', alTriarAtac(d))];
  items.push({ label: T.menuDribble, sub: T.menuDribbleSub, enabled: true, accent: 'DRIBBLE', on: () => empenyMenu(menuCategoria(d, 'DRIBBLE', T.menuTitolDriblatge)) });
  items.push({ label: T.menuPass, sub: T.menuPassSub, enabled: true, accent: 'PASS', on: () => empenyMenu(menuCategoria(d, 'PASS', T.menuTitolPassada)) });
  items.push({ label: T.menuShoot, sub: T.menuShootSub, enabled: true, accent: 'SHOOT', on: () => empenyMenu(menuCategoria(d, 'SHOOT', T.menuTitolXut)) });
  if (d.manual) items.push({ label: T.continue, sub: T.continueSub, enabled: true, accent: '', on: tancaMenu });
  const o = d.def;
  return { title: `${a.name} #${a.number}`, sub: o ? `${o.name} #${o.number} ${T.pressiona}` : T.noRival, actor: a, accent: 'DRIBBLE', headline: T.yourTurnAtk, items };
}
function menuXuts(d, bonus) {
  const ids = llistaCategoria(d, 'SHOOT').filter(id => !ACT[id].skate);
  return { title: `${d.att.name} #${d.att.number}`, sub: bonus ? T.res.free2 : (d.special === 'penal' ? T.penal : T.free), actor: d.att, accent: 'SHOOT', headline: T.tipusXut, items: ids.map(id => botoAccio(d, id, triaAtac.bind(null, d))) };
}
function menuEspecial(d) {
  if (d.special === 'penal') return menuXuts(d, false);
  const dr = ['ganxo', 'aixecada', 'revers'].concat(d.att.sig.filter(s => ACT[s].cat === 'DRIBBLE'));
  return { title: `${d.att.name} #${d.att.number}`, sub: T.freeSub, actor: d.att, accent: 'SHOOT', headline: T.free, items: [
    { label: T.freeDribble, sub: T.freeDribbleSub, enabled: true, accent: 'DRIBBLE', on: () => empenyMenu({ title: T.driblarPorter, sub: d.att.name, actor: d.att, accent: 'DRIBBLE', items: dr.map(id => botoAccio(d, id, triaAtac.bind(null, d))) }) },
    { label: T.freeShoot, sub: T.freeShootSub, enabled: true, accent: 'SHOOT', on: () => empenyMenu(menuXuts(d, false)) },
  ] };
}
function menuDefensa(d) {
  const p = d.def;
  return { title: `${p.name} #${p.number}`, sub: `${T.rivalPrepares} ${ACT[d.atkAct].name}!`, subHot: true, actor: p, accent: 'DEFENSE', headline: T.yourTurnDef,
    items: POOL_DEF.map(id => ({ label: ACT[id].name, sub: `${T.energy} ${ACT[id].cost} · ${ACT[id].hint}`, enabled: p.stamina >= ACT[id].cost, accent: 'DEFENSE', on: () => defensorDecideix(d, id) })) };
}
function menuPorter(d) {
  const p = d.def, ids = POOL_PORTER.concat(p.sig.filter(s => ACT[s].cat === 'GOALKEEPER'));
  return { title: `${p.name} #${p.number}`, sub: `${T.rivalPrepares} ${ACT[d.atkAct].name}!`, subHot: true, actor: p, accent: 'GOALKEEPER', headline: T.yourTurnKeeper,
    items: ids.map(id => ({ label: ACT[id].name, sub: `${T.energy} ${ACT[id].cost} · ${ACT[id].hint}`, enabled: p.stamina >= ACT[id].cost, accent: 'GOALKEEPER', on: () => defensorDecideix(d, id) })) };
}
function menuTactica() {
  const tm = state.teams[0];
  const items = FORM_ORDER.map(f => ({ label: T.formations[f], sub: f === tm.formation ? T.tacticaActual : T.canviaPosicio, enabled: true, accent: 'PASS', on: () => { tm.formation = f; emet('TACTICA', { f }); tancaMenu(); } }));
  items.push({ label: T.continue, sub: T.continueSub, enabled: true, accent: '', on: tancaMenu });
  return { title: T.tacticsTitle, sub: tm.name, actor: state.ctrl, accent: 'PASS', headline: T.tactic, items };
}
/** Botó «ACCIÓ / PAUSA»: amb bola obre el menú d'atac; sense bola, la tàctica de l'equip. */
function obreMenuAccio() {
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
