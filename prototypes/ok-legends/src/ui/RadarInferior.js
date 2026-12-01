// PROTOTYPE - NOT FOR PRODUCTION
// Question: És divertit llegir el duel i triar bé la jugada en un partit curt?
// Date: 2026-12-01
// Meitat inferior (45%): radar tàctic de la pista 2:1, targetes d'informació, botons i la finestra
// de menús JRPG, amb animacions (entrada esglaonada, rebot en prémer). Port: src/ui/BottomRadarView.ts.
'use strict';

const RADAR = { x: 225, y: 712, w: 270, h: 540, k: 13.5 };           // 13,5 px per metre (pista 20 x 40 m)
const ptRadar = (x, y) => ({ x: RADAR.x + x * RADAR.k, y: RADAR.y + y * RADAR.k });
const metresDeRadar = (px, py) => ({ x: (px - RADAR.x) / RADAR.k, y: (py - RADAR.y) / RADAR.k });
const dinsRadar = (px, py) => px >= RADAR.x - 6 && px <= RADAR.x + RADAR.w + 6 && py >= RADAR.y - 6 && py <= RADAR.y + RADAR.h + 6;
const BOTONS = {
  act: { id: 'act', x: 14, y: 1108, w: 196, h: 142 },
  tac: { id: 'tac', x: 14, y: 722, w: 196, h: 76 },
  pau: { id: 'pau', x: 510, y: 722, w: 196, h: 76 },
};
const dinsBoto = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

/** Boto amb efecte de "premut" (s'encongeix) i opcionalment polsant per cridar l'atenció. */
function dibuixaBoto(b, etiqueta, sub, c1, c2, pols) {
  const pr = J.premut[b.id] || 0, e = 1 - 0.1 * pr + (pols ? 0.025 * Math.sin(state.t * 8) : 0);
  ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(e, e); ctx.translate(-b.w / 2, -b.h / 2);
  const g = ctx.createLinearGradient(0, 0, 0, b.h); g.addColorStop(0, c1); g.addColorStop(1, c2);
  rect(0, 0, b.w, b.h, 18); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = CONTORN; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.28)'; rect(8, 6, b.w - 16, b.h * 0.22, 10); ctx.fill();   // brillantor
  if (sub) { ctx.font = `bold 20px ${FONT_COS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(sub, b.w / 2, b.h * 0.3); }
  textComic(etiqueta, b.w / 2, sub ? b.h * 0.64 : b.h / 2, etiqueta.length > 9 ? 27 : 32, '#fff', CONTORN, 'center', 0, 1, false);
  ctx.restore();
}
function barraEnergia(x, y, w, h, p) {
  const f = clamp(p.stamina / p.maxStamina, 0, 1), col = f > 0.55 ? '#58e07a' : f > 0.28 ? '#ffb43b' : '#ff4d5e';
  rect(x, y, w, h, h / 2); ctx.fillStyle = '#0b0d1a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = CONTORN; ctx.stroke();
  if (f > 0.01) { rect(x + 2, y + 2, (w - 4) * f, h - 4, (h - 4) / 2); ctx.fillStyle = col; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; rect(x + 4, y + 3, (w - 8) * f, (h - 4) * 0.35, 3); ctx.fill(); }
}
function textCos(s, x, y, mida, col, al, negreta) {
  ctx.font = `${negreta === false ? '' : 'bold '}${mida}px ${FONT_COS}`; ctx.textAlign = al || 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = col || '#fff'; ctx.fillText(s, x, y);
}

// ---------------------------------------------------------------- radar
function glifJugador(p, esControl) {
  const q = ptRadar(p.x, p.y), kit = state.teams[p.team].kit, R = FORMA_ROL[p.role], a = state.t;
  ctx.save(); ctx.translate(q.x, q.y);
  if (esControl) { // anell pulsant del jugador que mous
    ctx.strokeStyle = '#35c4ff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(0, 0, 17 + Math.sin(a * 9) * 2, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#35c4ff'; ctx.beginPath(); ctx.moveTo(0, -30 - Math.sin(a * 9) * 3); ctx.lineTo(-7, -40 - Math.sin(a * 9) * 3); ctx.lineTo(7, -40 - Math.sin(a * 9) * 3); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (p.stun > 0) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const aa = a * 8 + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(aa) * 14, -12 + Math.sin(aa) * 5, 3, 0, TAU); ctx.stroke(); } }
  ctx.rotate(p.hd + Math.PI / 2);
  const w = p.keeper ? 11 : R.w * 0.2;
  ctx.lineWidth = 2.5; ctx.strokeStyle = CONTORN;
  ctx.fillStyle = '#2b2b3a'; ctx.fillRect(-w * 0.75, 4, 4, 8); ctx.fillRect(w * 0.75 - 4, 4, 4, 8);       // patins
  if (p.role === 'ALA_ESQUERRE') { ctx.strokeStyle = '#5a2d1c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(5, 15, 1, 19); ctx.stroke(); ctx.strokeStyle = CONTORN; ctx.lineWidth = 2.5; }
  ctx.fillStyle = p.keeper ? kit.keeper : kit.shirt; ctx.beginPath(); ctx.ellipse(0, 0, w, 6.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = kit.trim; ctx.fillRect(-w * 0.9, -1, w * 1.8, 2.5);
  if (p.keeper) { ctx.fillStyle = '#f4f4f8'; ctx.fillRect(-w - 2, -10, 6, 12); ctx.strokeRect(-w - 2, -10, 6, 12); ctx.fillRect(w - 4, -10, 6, 12); ctx.strokeRect(w - 4, -10, 6, 12); }
  ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(0, -2, p.keeper ? 5.5 : 4.6, 0, TAU); ctx.fill(); ctx.stroke();
  if (p.keeper) { ctx.fillStyle = '#f4f4f8'; ctx.beginPath(); ctx.arc(0, -2, 5.5, Math.PI, TAU); ctx.fill(); ctx.stroke(); }
  if (p.role === 'ALA_DRET') { ctx.fillStyle = kit.trim; ctx.fillRect(-4.6, -4, 9.2, 2.4); }
  if (p.role === 'PIVOT') { ctx.fillStyle = '#2a1a14'; ctx.beginPath(); ctx.arc(0, -0.5, 4.2, 0.2, Math.PI - 0.2); ctx.fill(); }
  ctx.strokeStyle = '#caa05a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w - 1, -3); ctx.lineTo(w + 9, -13); ctx.stroke();  // estic
  ctx.strokeStyle = '#3a3a4a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(w + 9, -13); ctx.lineTo(w + 14, -14); ctx.stroke();
  ctx.restore();
}
function dibuixaRadar(atenua) {
  const { x, y, w, h, k } = RADAR, R = tune.corner_radius * k;
  ctx.fillStyle = '#0d1020'; ctx.fillRect(0, 704, 720, 576);
  trama(0, 704, 720, 576, 'rgba(120,130,255,.07)', 14);
  rect(x - 9, y - 9, w + 18, h + 18, R + 9); ctx.fillStyle = '#5a3418'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = CONTORN; ctx.stroke();   // tanca de fusta
  ctx.save(); rect(x, y, w, h, R); ctx.clip();
  const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#e2aa66'); g.addColorStop(1, '#c98d4b'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(110,60,20,.22)'; ctx.lineWidth = 1; for (let i = 1; i < 20; i++) { ctx.beginPath(); ctx.moveTo(x + i * k, y); ctx.lineTo(x + i * k, y + h); ctx.stroke(); }
  // marques oficials: línia de mig, cercle central, àrees 9 x 5,40, semicercle del porter, punts de 5,40 i 7,40
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 3 * k, 0, TAU); ctx.stroke();
  for (const dalt of [true, false]) {
    const gl = (dalt ? 3 : 37) * k + y, s = dalt ? 1 : -1, ax = x + 5.5 * k;
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(ax, dalt ? gl : gl - 5.4 * k, 9 * k, 5.4 * k); ctx.strokeRect(ax, dalt ? gl : gl - 5.4 * k, 9 * k, 5.4 * k);
    ctx.beginPath(); ctx.arc(x + w / 2, gl, 3 * k, dalt ? 0 : Math.PI, dalt ? Math.PI : TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, gl); ctx.lineTo(x + w, gl); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + w / 2, gl + s * 5.4 * k, 3.2, 0, TAU); ctx.fill();     // punt de penal
    ctx.fillRect(x + w / 2 - 6, gl + s * 7.4 * k - 1.5, 12, 3);                                                // punt de lliure directe
    ctx.fillStyle = 'rgba(255,60,80,.35)'; ctx.fillRect(x + (10 - 0.85) * k, dalt ? gl - 0.8 * k : gl, 1.7 * k, 0.8 * k);  // porteria
    ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 3; ctx.strokeRect(x + (10 - 0.85) * k, dalt ? gl - 0.8 * k : gl, 1.7 * k, 0.8 * k); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.2;
  }
  ctx.restore();
  rect(x, y, w, h, R); ctx.lineWidth = 3; ctx.strokeStyle = '#3a2210'; ctx.stroke();
  const b = state.ball, c = b.carrier;
  // zona d'enfrontament i alerta de perill al voltant del portador
  if (c && !c.keeper && state.mode === 'PATINATGE') {
    const q = ptRadar(c.x, c.y), o = rivalProper(c), prop = o ? dist(o, c) : 99, pe = prop < tune.duel_radius * 2.4;
    ctx.setLineDash([6, 6]); ctx.lineWidth = pe ? 3 : 1.5; ctx.strokeStyle = pe ? `rgba(255,${80 + 80 * Math.sin(state.t * 14)},80,.95)` : 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.arc(q.x, q.y, tune.duel_radius * k, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    if (pe && c.team === 0) textComic('!', q.x + 18, q.y - 30, 34, '#ffd23f', CONTORN, 'center', 0.2, 1 + 0.15 * Math.sin(state.t * 14));
  }
  // objectiu tocat: dianes que es contrauen
  if (state.target && state.ctrl) {
    const q = ptRadar(state.target.x, state.target.y), r = 10 + 5 * Math.sin(state.t * 10);
    ctx.strokeStyle = '#35c4ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(q.x - r - 5, q.y); ctx.lineTo(q.x + r + 5, q.y); ctx.moveTo(q.x, q.y - r - 5); ctx.lineTo(q.x, q.y + r + 5); ctx.stroke();
  }
  // passada en vol: feix cap al receptor
  if (!b.carrier && b.recv) { const a = ptRadar(b.x, b.y), z = ptRadar(b.recv.x, b.recv.y); ctx.setLineDash([4, 6]); ctx.strokeStyle = 'rgba(125,255,154,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(z.x, z.y); ctx.stroke(); ctx.setLineDash([]); }
  // jugadors (primer els rivals, després els meus, per veure el control)
  for (const p of state.players) if (!p.out && !p.bench && p.team === 1) glifJugador(p, false);
  for (const p of state.players) if (!p.out && !p.bench && p.team === 0) glifJugador(p, p === state.ctrl && state.mode === 'PATINATGE');
  // estela i bola
  for (let i = 0; i < J.estela.length; i++) { const e = J.estela[i], f = i / J.estela.length; ctx.fillStyle = `rgba(255,240,180,${f * 0.5})`; ctx.beginPath(); ctx.arc(e.x, e.y, 2 + 4 * f, 0, TAU); ctx.fill(); }
  const pb = ptRadar(b.x, b.y); dibuixaBola(pb.x, pb.y, 5.5);
  if (atenua) { ctx.fillStyle = `rgba(6,8,20,${atenua})`; ctx.fillRect(0, 704, 720, 576); }
}

// ---------------------------------------------------------------- targetes d'informació
function dibuixaInterficieInferior() {
  const c = state.ctrl, tm0 = state.teams[0], tm1 = state.teams[1];
  dibuixaBoto(BOTONS.tac, tm0.formation ? T.formations[tm0.formation] : '', T.tactic, '#4a63e7', '#2a3a9a', false);
  dibuixaBoto(BOTONS.pau, T.pause, '', '#555a78', '#33364f', false);
  const prop = c && state.ball.carrier && state.ball.carrier.team === 1 && rivalProper(state.ball.carrier) ? dist(c, state.ball.carrier) < 5 : false;
  const teva = state.ball.carrier === c && c && rivalProper(c) && dist(rivalProper(c), c) < 5;
  dibuixaBoto(BOTONS.act, T.action, '', '#ff5470', '#c2142f', prop || teva);
  // targeta del jugador que controles
  if (c) {
    rect(14, 812, 196, 280, 16); ctx.fillStyle = 'rgba(22,26,52,.92)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = CONTORN; ctx.stroke();
    ctx.fillStyle = state.teams[0].kit.shirt; ctx.fillRect(14, 812, 196, 8);
    textComic(`#${c.number}`, 52, 850, 36, '#fff', CONTORN, 'center', -0.08, 1);
    textCos(c.name, 84, 842, 24, '#fff'); textCos(T.roles[c.role], 84, 868, 18, '#b8c0e8', 'left', false);
    textCos(c.personality, 26, 900, 18, '#ffd23f', 'left', false);
    textCos(T.energy, 26, 934, 20, '#fff'); barraEnergia(26, 950, 172, 20, c);
    textCos(`${Math.round(c.stamina)} / ${c.maxStamina}`, 26, 990, 18, '#b8c0e8', 'left', false);
    textCos(c.stick.name, 26, 1030, 17, '#b8c0e8', 'left', false); textCos(c.skates.name, 26, 1056, 17, '#b8c0e8', 'left', false);
  }
  // targeta de faltes, targetes i power play (dreta)
  rect(510, 812, 196, 280, 16); ctx.fillStyle = 'rgba(22,26,52,.92)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = CONTORN; ctx.stroke();
  textCos(T.fouls, 524, 840, 20, '#ffd23f');
  for (const [i, tm] of [tm0, tm1].entries()) {
    const f = tm.fouls, ob = proximaFalta(f), y = 872 + i * 54, calent = ob - f <= 1;
    ctx.fillStyle = tm.kit.shirt; ctx.fillRect(524, y - 12, 12, 24); ctx.strokeStyle = CONTORN; ctx.lineWidth = 2; ctx.strokeRect(524, y - 12, 12, 24);
    textCos(tm.name.length > 11 ? tm.name.slice(0, 11) : tm.name, 544, y - 10, 17, '#b8c0e8', 'left', false);
    textCos(`${f} / ${ob}`, 544, y + 12, 22, calent ? (Math.sin(state.t * 10) > 0 ? '#ff4d5e' : '#fff') : '#fff');
  }
  const pp = equipPowerPlay();
  if (pp >= 0) { rect(520, 990, 176, 40, 10); ctx.fillStyle = '#ff4d5e'; ctx.fill(); ctx.stroke(); textCos(T.powerPlay, 608, 1010, 17, '#fff', 'center'); }
  const sus = [...tm0.players, ...tm1.players].filter(p => p.out);
  if (sus.length) textCos(`${sus.length}  ${T.suspes}`, 524, 1056, 18, '#ffd23f', 'left', false);
  else textCos(T.cap + ' ' + T.suspes.toLowerCase(), 524, 1056, 17, '#6f77a0', 'left', false);
}
const proximaFalta = f => (f < tune.free_hit_from ? tune.free_hit_from : tune.free_hit_from + Math.ceil((f - tune.free_hit_from + 1) / tune.free_hit_every) * tune.free_hit_every);

// ---------------------------------------------------------------- finestra de menús JRPG
function dibuixaMenu() {
  const m = menuActual(); if (!m) return;
  if (J.menuRef !== m) { J.menuRef = m; J.menuT = 0; }
  const t = J.menuT, col = COLOR_CAT[m.accent || ''];
  const alt = 556, desl = (1 - surt(clamp(t / 0.25, 0, 1))) * alt;
  ctx.save(); ctx.translate(0, desl);
  rect(8, 716, 704, alt, 22); ctx.fillStyle = 'rgba(10,12,32,.96)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = col; ctx.stroke();
  ctx.save(); rect(8, 716, 704, alt, 22); ctx.clip(); ctx.fillStyle = col; ctx.globalAlpha = 0.16; ctx.beginPath(); ctx.moveTo(8, 716); ctx.lineTo(420, 716); ctx.lineTo(330, 842); ctx.lineTo(8, 842); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; ctx.restore();
  if (m.headline) textCos(m.headline, 28, 735, 20, col, 'left');
  textComic(m.title, 28, 768, 34, '#fff', CONTORN, 'left', 0, 1);
  const calent = m.subHot ? (0.6 + 0.4 * Math.sin(t * 9)) : 1;
  textCos(m.sub || '', 28, 798, 21, m.subHot ? `rgba(255,${190 + 60 * calent | 0},80,1)` : '#b8c0e8', 'left', !!m.subHot);
  if (m.actor && !m.actor.out) { textCos(T.energy, 560, 736, 20, '#fff', 'left'); barraEnergia(560, 746, 140, 18, m.actor); }
  // tira de torns (estil JRPG): qui actua ara, qui respon després i el resultat
  const dd = state.duel;
  if (dd && dd.att) {
    const cadena = [dd.att, dd.def, null].filter((q, i) => q || i === 2);
    cadena.forEach((q, i) => {
      const x = 702 - (cadena.length - i) * 104, actiu = q && m.actor === q, y = 814 + (actiu ? Math.sin(t * 9) * 1.5 : 0);
      rect(x, y, 98, 30, 10); ctx.fillStyle = actiu ? '#fff' : '#1c2244'; ctx.fill(); ctx.lineWidth = actiu ? 4 : 3; ctx.strokeStyle = actiu ? col : CONTORN; ctx.stroke();
      if (q) { ctx.fillStyle = state.teams[q.team].kit.shirt; ctx.fillRect(x + 4, y + 5, 7, 20); }
      textAjustat(q ? q.name : T.resultat, x + (q ? 15 : 49), y + 16, q ? 78 : 90, 19, actiu ? '#14121f' : '#b8c0e8', q ? 'left' : 'center');
    });
  }
  const items = botonsMenu(m), rs = rectanglesMenu(m);
  items.forEach((it, i) => {
    const r = rs[i], te = clamp((t - 0.08 - i * 0.045) / 0.22, 0, 1), dx = (1 - surt(te)) * -420, pr = J.premut['m' + i] || 0;
    const sc = 1 - 0.07 * pr, ac = COLOR_CAT[it.accent || ''], ok = it.enabled !== false;
    ctx.save(); ctx.translate(r.x + r.w / 2 + dx, r.y + r.h / 2); ctx.scale(sc, sc); ctx.translate(-r.w / 2, -r.h / 2);
    const g = ctx.createLinearGradient(0, 0, r.w, 0); g.addColorStop(0, ok ? '#2c3566' : '#1a1d2e'); g.addColorStop(1, ok ? '#1c2244' : '#14161f');
    rect(0, 0, r.w, r.h, 14); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = ok ? CONTORN : '#0c0d14'; ctx.stroke();
    ctx.fillStyle = ok ? ac : '#444a66'; rect(0, 0, 14, r.h, 7); ctx.fill();
    ctx.fillStyle = ok ? 'rgba(255,255,255,.13)' : 'rgba(255,255,255,.04)'; rect(18, 6, r.w - 26, r.h * 0.26, 6); ctx.fill();
    ctx.fillStyle = ok ? ac : '#444a66'; ctx.beginPath(); ctx.arc(r.w - 26, 24, 15, 0, TAU); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = CONTORN; ctx.stroke();
    textCos(String(i + 1), r.w - 26, 25, 20, '#14121f', 'center');
    textCos(it.label, 28, r.h * 0.36, r.w > 400 ? 26 : 22, ok ? '#fff' : '#6f77a0', 'left');
    textCos(ok ? it.sub : (it.sub ? 'Sense energia · ' + it.sub : ''), 28, r.h * 0.76, 19, ok ? '#b8c0e8' : '#7a5260', 'left', false);
    ctx.restore();
  });
  ctx.restore();
}

// ---------------------------------------------------------------- presentació del duel (cartell VS d'anime)
function dibuixaPresentacioDuel() {
  const d = state.duel; if (!d || !d.att || state.introT <= 0) return;
  const p = clamp(1 - state.introT / 0.9, 0, 1), e = surt(clamp(p / 0.35, 0, 1)), sortida = p > 0.82 ? (p - 0.82) / 0.18 : 0;
  const A = d.att, D = d.def, kA = state.teams[A.team].kit, kD = D ? state.teams[D.team].kit : state.teams[1 - A.team].kit;
  ctx.save(); ctx.globalAlpha = 1 - sortida;
  ctx.fillStyle = 'rgba(6,8,22,.78)'; ctx.fillRect(0, 0, 720, 1280);
  ctx.fillStyle = kA.shirt; ctx.beginPath(); ctx.moveTo(-720 + 720 * e, 330); ctx.lineTo(500 * e + 40, 330); ctx.lineTo(380 * e - 80, 960); ctx.lineTo(-720 + 720 * e, 960); ctx.closePath(); ctx.fill();
  ctx.fillStyle = kD.shirt; ctx.beginPath(); ctx.moveTo(1440 - 720 * e, 960); ctx.lineTo(1440 - 500 * e - 40, 960); ctx.lineTo(1440 - 380 * e + 80, 330); ctx.lineTo(1440 - 720 * e, 330); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = CONTORN; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.rect(0, 330, 720, 630); ctx.clip(); ctx.fillStyle = '#fff'; liniesVelocitat(360, 645, 0.9, 'rgba(255,255,255,.55)'); ctx.restore();
  const xa = -300 + (360 - 70 + 300) * e, xd = 1020 - (1020 - 360 - 70) * e;
  textComic(A.name.toUpperCase(), xa - 40, 560, 52, '#fff', CONTORN, 'center', -0.12, 1, true);
  textComic(`#${A.number} · ${T.roles[A.role]}`, xa - 40, 612, 24, '#ffd23f', CONTORN, 'center', -0.12, 1);
  if (D) { textComic(D.name.toUpperCase(), xd + 40, 740, 52, '#fff', CONTORN, 'center', -0.12, 1, true); textComic(`#${D.number} · ${T.roles[D.role]}`, xd + 40, 792, 24, '#ffd23f', CONTORN, 'center', -0.12, 1); }
  textComic('VS', 360, 650, 120, '#ffd23f', '#c2142f', 'center', -0.1, sobrepassa(clamp((p - 0.15) / 0.3, 0, 1)), true);
  textComic(T.duelVs, 360, 380, 64, '#fff', '#c2142f', 'center', 0.06, sobrepassa(clamp((p - 0.1) / 0.3, 0, 1)));
  ctx.restore();
}
