// PROTOTYPE - NOT FOR PRODUCTION
// Question: És divertit llegir el duel i triar bé la jugada en un partit curt?
// Date: 2026-12-01
// Meitat superior (55%): visor cinemàtic 2D amb paral·laxi. Mostra el portador patinant, el cara a
// cara del duel i les cinemàtiques (regat, passada, xut, gol) amb barres de xoc, onomatopeies,
// línies de manga i fotogrames d'impacte. Port: src/ui/TopCinematicView.ts.
'use strict';

const TERRA = 610; // línia de terra dels patinadors al visor
const OBJ_XUT = { x_pala: [520, 590], x_cullera: [660, 490], x_fuetada: [590, 545], x_revers: [505, 545], x_pati: [560, 590] };
const figura = (p, x, y, s, cara, extra) => dibuixaPatinador(x, y, s, opcionsJugador(p, Object.assign({ cara }, extra || {})));
function textAjustat(s, x, y, ample, mida, col, al) {
  ctx.font = `bold ${mida}px ${FONT_COS}`; const w = ctx.measureText(s).width, m = w > ample ? Math.max(19, Math.floor(mida * ample / w)) : mida;
  textCos(s, x, y, m, col, al);
}

// ---------------------------------------------------------------- marcador (HUD superior)
function dibuixaMarcador() {
  const [a, b] = state.score, t0 = state.teams[0], t1 = state.teams[1];
  rect(8, 8, 704, 96, 16); ctx.fillStyle = 'rgba(8,10,24,.88)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = CONTORN; ctx.stroke();
  ctx.fillStyle = t0.kit.shirt; ctx.fillRect(18, 24, 12, 26); ctx.strokeRect(18, 24, 12, 26);
  ctx.fillStyle = t1.kit.shirt; ctx.fillRect(690, 24, 12, 26); ctx.strokeRect(690, 24, 12, 26);
  textAjustat(t0.name, 38, 38, 190, 24, '#fff', 'left'); textAjustat(t1.name, 682, 38, 190, 24, '#fff', 'right');
  const sc = 1 + 0.35 * J.puntPunch;
  textComic(`${a} - ${b}`, 360, 52, 58, '#fff', CONTORN, 'center', 0, sc, true);
  const part = state.golden ? T.golden : (state.half === 1 ? T.half1 : T.half2);
  textCos(part, 360, 21, 20, '#ffd23f', 'center');
  const sec = Math.ceil(state.golden ? state.goldenT : state.clock), pol = !state.golden && sec <= 10 && state.mode === 'PATINATGE';
  textCos(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, 360, 90, 28, pol && Math.sin(state.t * 12) > 0 ? '#ff4d5e' : '#fff', 'center');
  textCos(`${T.fouls} ${t0.fouls}/${proximaFalta(t0.fouls)}`, 24, 88, 21, '#b8c0e8', 'left'); textCos(`${T.fouls} ${t1.fouls}/${proximaFalta(t1.fouls)}`, 696, 88, 21, '#b8c0e8', 'right');
  const pp = equipPowerPlay();
  if (pp >= 0) { const e = 1 + 0.05 * Math.sin(state.t * 8); ctx.save(); ctx.translate(360, 126); ctx.scale(e, e); rect(-110, -16, 220, 32, 12); ctx.fillStyle = '#ff4d5e'; ctx.fill(); ctx.stroke(); textCos(T.powerPlay, 0, 1, 19, '#fff', 'center'); ctx.restore(); }
}

// ---------------------------------------------------------------- patinatge normal
function dibuixaVisorJoc() {
  const b = state.ball;
  let c = b.carrier; if (!c) { let bd = 1e9; for (const p of state.players) { if (p.out || p.bench) continue; const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < bd) { bd = d; c = p; } } }
  const eq = c.team, vel = Math.hypot(c.vx, c.vy), fa = avant(eq);
  dibuixaPavello(state.scroll);
  const llista = jugadorsPista(1 - eq).map(p => ({ p, rel: (p.y - c.y) * fa, lat: p.x - c.x })).filter(o => o.rel > -6 && o.rel < 15).sort((x, y) => Math.abs(y.lat) - Math.abs(x.lat));
  for (const o of llista) {
    const s = clamp(1 - 0.035 * Math.abs(o.lat), 0.62, 1), x = 250 + o.rel * 38, y = TERRA - Math.abs(o.lat) * 3.6;
    figura(o.p, x, y, s, o.rel > 0 ? -1 : 1, { fase: state.t * (3 + vel), ajup: 0.4, inclina: 0.1, enfadat: o.rel < 3 && o.rel > 0 });
  }
  const tremol = Math.sin(state.t * 13) * vel * 0.8;
  figura(c, 250, TERRA + tremol * 0.2, 1.15, 1, { fase: state.t * (2.2 + vel * 1.3), inclina: 0.15 + vel * 0.035, ajup: 0.35 + vel * 0.03, barra: Math.sin(state.t * 6) * 0.35, abast: vel * 2 });
  if (b.carrier) dibuixaBola(250 + 96 + Math.sin(state.t * 13) * 3, TERRA - 8 - Math.abs(Math.sin(state.t * 8)) * 6, 9);
  if (vel > 2.5 && Math.floor(state.t * 30) !== J.darrerPols) { J.darrerPols = Math.floor(state.t * 30); esclat(230 - 20 * fa * 0 + fxRang(-10, 0), TERRA - 4, 1, { forma: 'pols', col: 'rgba(255,255,255,.7)', vmin: 20, vmax: 90, angle: Math.PI, obertura: 0.5, g: -20, vida: 0.4, mmin: 3, mmax: 6 }); }
  if (vel > 3.5) { ctx.save(); ctx.globalAlpha = Math.min(0.5, (vel - 3.5) * 0.25); liniesVelocitat(250, 520, 0.2, '#fff'); ctx.restore(); }
  const poss = c.team === 0 ? T.possession + ': ' + state.teams[0].name : T.possession + ': ' + state.teams[1].name;
  textCos(poss, 360, 684, 19, state.teams[c.team].kit.shirt === '#f4f1ea' ? '#fff' : '#fff', 'center');
}

/** Cara a cara del duel mentre el jugador tria (mirades d'anime, línies de concentració). */
function dibuixaVisorDuel() {
  const d = state.duel; dibuixaPavello(state.scroll * 0.3, 'rgba(10,6,30,.45)');
  if (!d || !d.att) return;
  ctx.fillStyle = '#fff'; liniesVelocitat(360, 400, 0.7, 'rgba(255,255,255,.5)'); trama(0, 330, 360, 260, 'rgba(255,255,255,.12)', 14);
  const respira = Math.sin(state.t * 3) * 3;
  figura(d.att, 190, TERRA + respira, 1.3, 1, { fase: state.t * 1.5, ajup: 0.5, inclina: 0.2, enfadat: true, barra: Math.sin(state.t * 2) * 0.2 });
  if (d.def) figura(d.def, 530, TERRA - respira, 1.3, -1, { fase: state.t * 1.5 + 2, ajup: 0.5, inclina: 0.2, enfadat: true, barra: Math.sin(state.t * 2 + 1) * 0.2 });
  dibuixaBola(190 + 110, TERRA - 8, 10);
}

// ---------------------------------------------------------------- cinemàtiques de jugada
function dibuixaPorteria(rip) {
  const x0 = 470, x1 = 690, top = 470;
  ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(x0, top, x1 - x0, TERRA - top);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5;
  for (let x = x0; x <= x1; x += 16) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, TERRA); ctx.stroke(); }
  for (let y = top; y <= TERRA; y += 16) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
  if (rip && rip.t > 0) { ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - rip.t)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(rip.x, rip.y, 14 + rip.t * 90, 0, TAU); ctx.stroke(); }
  ctx.strokeStyle = CONTORN; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x0, TERRA); ctx.lineTo(x0, top); ctx.lineTo(x1, top); ctx.lineTo(x1, TERRA); ctx.stroke();
  ctx.strokeStyle = '#f4f4f8'; ctx.lineWidth = 8; ctx.stroke();
}
function posPorter(c, t) { // moviment del porter durant el xut segons la seva resposta
  const d = c.d, k = d.def, A = ACT[d.defAct] || ACT.k_angle, base = A.base || d.defAct, tg = OBJ_XUT[ACT[d.atkAct].base || d.atkAct] || [560, 560];
  const e = suau(seg(t, 0.9, 1.5)), erra = d.res === 'goal' || d.res === 'anul', cap = (erra ? 1170 - tg[0] : tg[0]) - 585;
  const r = { x: 585, y: TERRA, rot: 0, ajup: 0.2, barra: 0, inclina: 0.0 };
  if (base === 'k_guant') { r.x += cap * 0.5 * e; r.rot = Math.sign(cap || -1) * 1.1 * e; r.y -= 36 * e; }
  else if (base === 'k_guardes') { r.ajup = 0.2 + 0.8 * e; r.x -= 10 * e; }
  else if (base === 'k_angle') { r.x -= 70 * e; r.ajup = 0.2 * (1 - e); }
  else { r.barra = Math.sin(e * 3) * 1.2; r.x -= 20 * e; }
  return r;
}
function dibuixaBarresXoc(c, d) {
  const t = c.t, p = suau(seg(t, 0.85, 1.25)); if (p <= 0) return;
  const va = clamp(d.vatk / 140, 0, 1.15) * 300 * p, vd = clamp(d.vdef / 140, 0, 1.15) * 300 * p, y = 262;
  const bx = (x, w, col, dreta) => { rect(dreta ? x - w : x, y, Math.max(8, w), 26, 13); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = CONTORN; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.35)'; rect((dreta ? x - w : x) + 4, y + 3, Math.max(0, w - 8), 8, 4); ctx.fill(); };
  bx(30, va, '#ff5470', false); if (d.defAct) bx(690, vd, '#35c4ff', true);
  textCos(T.atac, 30, y - 14, 19, '#ff8fa3', 'left'); if (d.defAct) textCos(d.def && d.def.keeper ? T.porter : T.defensa, 690, y - 14, 19, '#7fd1ff', 'right');
  if (t > 1.25) { textComic(String(Math.round(d.vatk)), 30 + va - 10, y + 56, 40, '#fff', '#c2142f', 'right', 0, sobrepassa(seg(t, 1.25, 1.55))); if (d.defAct) textComic(String(Math.round(d.vdef)), 690 - vd + 10, y + 56, 40, '#fff', '#1d6fb3', 'left', 0, sobrepassa(seg(t, 1.25, 1.55))); }
}
function bocadillo(s, x, y, w, col) {
  ctx.save(); rect(x, y, w, 40, 14); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = CONTORN; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 24, y + 38); ctx.lineTo(x + 38, y + 56); ctx.lineTo(x + 50, y + 38); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(x + 27, y + 34, 21, 6);
  textAjustat(s, x + 14, y + 21, w - 28, 22, col || '#14121f', 'left'); ctx.restore();
}
function dibuixaCine(c) {
  if (c.kind === 'goal') return dibuixaCineGol(c);
  if (c.kind === 'banner') return dibuixaBanner(c);
  const d = c.d, t = c.t, A = ACT[d.atkAct], D = d.defAct ? ACT[d.defAct] : null, att = d.att, def = d.def;
  dibuixaPavello(t * 70, 'rgba(8,4,24,.25)');
  const pre = seg(t, 0, 0.9), choc = seg(t, 0.9, 1.5), res = seg(t, 1.5, 2.7);
  const brilla = t > 0.95 && t < 1.35; if (brilla || t < 0.9) { ctx.save(); ctx.fillStyle = '#fff'; liniesVelocitat(360, 440, brilla ? 1 : pre * 0.6, brilla ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.4)'); ctx.restore(); }
  ctx.save(); ctx.beginPath(); ctx.rect(0, 280, 720, 40); ctx.restore(); trama(480, 150, 240, 120, 'rgba(255,255,255,.1)', 12);
  if (c.kind === 'dribble') cineRegat(c, d, A, att, def, pre, choc, res);
  else if (c.kind === 'pass') cinePassada(c, d, A, att, def, pre, choc, res);
  else cineXut(c, d, A, att, def, pre, choc, res);
  // textos: bocadillos de l'atac i la defensa, barres de xoc, onomatopeia i resultat
  if (t > 0.05) bocadillo(T.atkLine(att.name, A.name), 20 - (1 - surt(seg(t, 0.05, 0.3))) * 500, 118, 560, state.teams[att.team].kit.shirt === '#f4f1ea' ? '#14121f' : '#14121f');
  if (D && def && t > 0.5) bocadillo(T.defLine(def.name, D.name), 140 + (1 - surt(seg(t, 0.5, 0.75))) * 500, 176, 560, '#14121f');
  dibuixaBarresXoc(c, d);
  const ono = T.ono[A.cat === 'GOALKEEPER' ? 'GOALKEEPER' : A.cat] || T.ono.SHOOT;
  if (t > 0.95 && t < 1.7) textComic(ono[Math.floor(hash(d.att.id + d.vatk) * ono.length)], 360 + Math.sin(t * 40) * 3, 360, 110, '#ffe14a', '#c2142f', 'center', -0.12, sobrepassa(seg(t, 0.95, 1.2)) * (1 - seg(t, 1.5, 1.7)), true);
  if (t > 1.9) {
    const guany = d.win || d.clauRes === 'goal' || d.clauRes === 'save' && false;
    const bo = d.clauRes === 'goal' || d.win && d.clauRes !== 'anul' || d.clauRes === 'save' && att.team === 1;
    const col = d.clauRes === 'anul' || d.clauRes === 'falta' ? '#ffcf33' : (bo ? '#7dff9a' : '#ff6b7d');
    let txt = textResultat(d); const k = seg(t, 1.9, 2.15);
    textComic(txt, 360, 420, txt.length > 20 ? 50 : 66, col, CONTORN, 'center', -0.05, sobrepassa(k) * (1 - seg(t, 3.3, 3.6)), true);
    if (d.card) textComic(T.cartes[d.card], 360, 490, 44, d.card === 'red' ? '#ff4d5e' : '#35c4ff', CONTORN, 'center', 0.04, sobrepassa(seg(t, 2.3, 2.55)));
  }
}
function textResultat(d) { return T.res[d.clauRes] || ''; }

function cineRegat(c, d, A, att, def, pre, choc, res) {
  const t = c.t, win = d.win, e = suau;
  let ax = 190 + 70 * e(pre) + 120 * e(choc), dx = 540 - 40 * e(pre) - 80 * e(choc), arot = 0, drot = 0, ay = TERRA, dy = TERRA;
  if (res > 0) { if (win) { ax += 210 * e(res); drot = 1.35 * e(res); dy -= 6 * Math.sin(res * 3.14) * 40; dx += 90 * e(res); } else { arot = -1.2 * e(res); ax -= 60 * e(res); dx -= 40 * e(res); ay -= 20 * Math.sin(res * 3.14) * 3; } }
  if (win && res > 0.2) for (let i = 1; i <= 3; i++) figura(att, ax - i * 50 * (1 - res * 0.5), ay, 1.25, 1, { alfa: 0.18 / i, inclina: 0.4, ajup: 0.7 }); // imatges residuals de la velocitat
  figura(att, ax, ay, 1.25, 1, { fase: t * 6, ajup: 0.4 + 0.5 * pre, inclina: 0.1 + 0.3 * choc, barra: -1.1 * pre + 2 * choc, abast: 20 * choc, rot: arot, enfadat: true, esclafa: choc * (1 - res) * 0.3, crit: choc > 0.5 && res < 0.2 });
  if (def) figura(def, dx, dy, 1.25, -1, { fase: t * 5, ajup: 0.5, inclina: 0.25 * choc, barra: 1.4 * choc, abast: 24 * choc, rot: drot, enfadat: true, crit: res > 0.2 && win });
  const portaAtac = !(res > 0 && !win && def);
  dibuixaBola(portaAtac ? ax + 100 : dx - 100, TERRA - 8 - (portaAtac ? 0 : 0), 10);
}
function cinePassada(c, d, A, att, def, pre, choc, res) {
  const t = c.t, tg = d.target, ok = d.win || !def;
  figura(att, 150, TERRA, 1.2, 1, { fase: 0, ajup: 0.5 * pre, barra: -1 * pre + 2.2 * choc, abast: 24 * choc, inclina: 0.2 });
  if (tg) figura(tg, 600, TERRA, 1.05, -1, { fase: t * 3, ajup: 0.3, bracosAlt: false, barra: Math.sin(t * 3) * 0.3 });
  if (def) figura(def, 385, TERRA, 1.15, -1, { fase: t * 5, ajup: 0.5, abast: 30 * suau(seg(t, 1.2, 1.7)), barra: 1.2 * suau(seg(t, 1.2, 1.7)), enfadat: true });
  const u = seg(t, 1.0, 2.0); let bx = 260, by = TERRA - 20;
  if (A.bank) { if (u < 0.5) { const k = u * 2; bx = lerp(260, 380, k); by = lerp(TERRA - 20, 460, k); } else { const k = (u - 0.5) * 2; bx = lerp(380, 575, k); by = lerp(460, TERRA - 30, k); } }
  else if (A.wall) { const k = u < 0.5 ? u * 2 : 2 - u * 2; bx = lerp(260, 575, k); by = TERRA - 30 - 50 * Math.sin(k * 3.14); }
  else { bx = lerp(260, ok ? 575 : 395, u); by = TERRA - 30 - 50 * Math.sin(u * 3.14); }
  if (t < 1.0) { bx = 255; by = TERRA - 8; }
  for (let i = 1; i <= 5; i++) { ctx.fillStyle = `rgba(255,240,180,${0.5 - i * 0.09})`; ctx.beginPath(); ctx.arc(bx - i * 14 * (A.bank ? 0.6 : 1), by + i * 2, 8 - i, 0, TAU); ctx.fill(); }
  dibuixaBola(bx, by, 10);
  if (A.bank && u >= 0.5 && u < 0.7) { esclat(380, 470, 1, { col: '#ffe9a8', vmin: 100, vmax: 300, vida: 0.3, g: 0 }); }
}
function cineXut(c, d, A, att, def, pre, choc, res) {
  const t = c.t, tg = OBJ_XUT[A.base || d.atkAct] || [560, 560], rip = { t: seg(t, 1.5, 2.2), x: tg[0], y: tg[1] };
  dibuixaPorteria(d.res === 'goal' || d.res === 'anul' ? rip : null);
  figura(att, 150, TERRA, 1.35, 1, { fase: 0, ajup: 0.6 * pre, inclina: 0.1 + 0.4 * choc - 0.3 * pre, barra: -1.3 * pre + 2.6 * choc, abast: 40 * choc, enfadat: true, crit: choc > 0.4 && res < 0.3, esclafa: choc * 0.25 });
  const pp = posPorter(c, t);
  if (def) figura(def, pp.x, pp.y, 1.25, -1, { fase: 0, ajup: pp.ajup, rot: pp.rot, barra: pp.barra, enfadat: true });
  const u = seg(t, 1.0, 1.5); let bx, by;
  if (t < 1.0) { bx = 265; by = TERRA - 8; }
  else if (u < 1 || d.res === 'goal' || d.res === 'anul') { bx = lerp(265, tg[0], u); by = lerp(TERRA - 8, tg[1], u) - 40 * Math.sin(u * 3.14) * (A.base === 'x_cullera' || A.id === 'x_cullera' ? 1 : 0.2); }
  if (t >= 1.5 && (d.res === 'save')) { bx = pp.x - 30; by = pp.y - 70; }
  if (t >= 1.5 && d.res === 'rebound') { const k = seg(t, 1.5, 2.2); bx = lerp(tg[0], 390, k); by = lerp(tg[1], TERRA - 10, k) - 110 * Math.sin(k * 3.14); }
  if (t >= 1.5 && (d.res === 'goal' || d.res === 'anul')) { bx = tg[0] + 12; by = tg[1] + 14 + 30 * seg(t, 1.6, 2.1); }
  for (let i = 1; i <= 6 && t > 1.0 && u < 1; i++) { ctx.fillStyle = `rgba(255,255,255,${0.55 - i * 0.08})`; ctx.fillRect(bx - i * 22, by - 3, 20, 6); }
  dibuixaBola(bx, by, 11);
}
function dibuixaCineGol(c) {
  const t = c.t, tm = state.teams[c.team], f = Math.floor(t * 10) % 2;
  dibuixaPavello(t * 40, f ? 'rgba(255,215,60,.18)' : 'rgba(255,80,120,.18)');
  ctx.fillStyle = '#fff'; liniesVelocitat(360, 400, 0.8, 'rgba(255,255,255,.55)');
  const salt = Math.abs(Math.sin(t * 7)) * 70;
  const sc = c.scorer || jugadorsPista(c.team)[0];
  for (const [dx, s, ph] of [[-200, 0.9, 1], [200, 0.9, 2.2]]) { const comp = jugadorsPista(c.team).filter(p => p !== sc)[ph > 2 ? 1 : 0]; if (comp) figura(comp, 360 + dx, TERRA - Math.abs(Math.sin(t * 7 + ph)) * 50, s, dx < 0 ? 1 : -1, { bracosAlt: true, crit: true, ajup: 0 }); }
  figura(sc, 360, TERRA - salt, 1.5, 1, { bracosAlt: true, crit: true, ajup: 0, inclina: -0.05 });
  const k = sobrepassa(seg(t, 0, 0.35));
  textComic(T.res.goal, 360, 270 + Math.sin(t * 20) * 3, 150, '#ffe14a', '#c2142f', 'center', -0.08, k * (1 + 0.04 * Math.sin(t * 14)), true);
  textComic(tm.name.toUpperCase(), 360, 400, 44, '#fff', CONTORN, 'center', 0.03, sobrepassa(seg(t, 0.3, 0.6)));
  if (sc) textComic(`${sc.name} #${sc.number}`, 360, 460, 36, '#7dff9a', CONTORN, 'center', 0.03, sobrepassa(seg(t, 0.5, 0.8)));
}
function dibuixaBanner(c) {
  const t = c.t, B = T.banner[c.clau], k = sobrepassa(seg(t, 0, 0.3)), sortida = 1 - seg(t, c.dur - 0.3, c.dur);
  dibuixaPavello(t * 20, 'rgba(8,6,28,.55)');
  ctx.fillStyle = '#fff'; liniesVelocitat(360, 380, 0.5, 'rgba(255,255,255,.35)');
  ctx.save(); ctx.globalAlpha = sortida; ctx.fillStyle = c.color; ctx.beginPath(); ctx.moveTo(-40, 290); ctx.lineTo(760, 250); ctx.lineTo(760, 430); ctx.lineTo(-40, 470); ctx.closePath(); ctx.globalAlpha = 0.9 * sortida; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = CONTORN; ctx.stroke(); ctx.globalAlpha = sortida;
  textComic(B.t, 360, 350, B.t.length > 14 ? 64 : 84, '#fff', CONTORN, 'center', -0.05, k, true);
  const sub = typeof B.s === 'function' ? B.s(state.score[0], state.score[1], state.teams[0].name, state.teams[1].name) : B.s;
  textAjustat(sub, 360, 538, 660, 26, '#fff', 'center');
  ctx.restore();
}

/** Efectes sincronitzats amb la línia de temps de la cinemàtica (una sola vegada cada un). */
function disparadorsCine(c) {
  if (c.kind === 'goal' || c.kind === 'banner' || !c.d) return;
  const f = c.fx || (c.fx = {}), d = c.d, t = c.t;
  if (t > 0.05 && !f.a) { f.a = 1; so('whoosh'); J.zoom = 0.03; }
  if (t > 1.0 && !f.b) {
    f.b = 1; J.impacte = 0.09; tremola(26); congela(0.1); so('xoc'); vibra(35); flaixa('#fff', 0.5);
    const p = c.kind === 'shot' ? [575, 520] : [400, 530]; esclat(p[0], p[1], 26, { cols: ['#ffe14a', '#fff', '#ff8a3d'], vmin: 200, vmax: 700, vida: 0.5, g: 200 }); anell(p[0], p[1], '#fff', 160, 12);
  }
  if (t > 1.9 && !f.c) {
    f.c = 1; const guany = d.win && !d.foul;
    if (d.foul) { so('xiulet'); flaixa('#ffd23f', 0.4); tremola(14); }
    else if (d.res === 'goal') { so('estrelles'); esclat(575, 520, 30, { forma: 'estrella', cols: ['#ffe14a', '#fff'], vmin: 150, vmax: 520, vida: 0.9, g: 0 }); tremola(22); }
    else if (d.res === 'anul') { so('buzzer'); tremola(14); }
    else if (d.res === 'save' || d.res === 'rebound') { so('parada'); esclat(560, 520, 18, { col: '#ffe9a8', vmin: 150, vmax: 420, vida: 0.4, g: 300 }); tremola(18); }
    else if (guany) { so('ding'); esclat(480, 520, 22, { forma: 'estrella', cols: ['#ffe14a', '#fff', '#7dff9a'], vmin: 150, vmax: 520, vida: 0.8, g: 0 }); }
    else { so('baix'); esclat(300, 540, 12, { forma: 'pols', col: 'rgba(255,255,255,.8)', vmin: 60, vmax: 200, vida: 0.7, g: -30 }); }
  }
}
