// PROTOTYPE - NOT FOR PRODUCTION
// Question: És divertit llegir el duel i triar bé la jugada en un partit curt?
// Date: 2026-12-01
// Dibuix vectorial amb estil anime: patinadors de perfil (silueta pròpia per rol), bola, pavelló amb
// paral·laxi i text de còmic. Tot es dibuixa amb formes (cap emoji ni cercles purs per a persones).
// Port a Phaser: aquestes funcions passen a Graphics/RenderTexture a src/ui/ (o a sprites).
'use strict';

const CONTORN = '#14121f';                 // traç gruixut de manga
const FONT_COMIC = 'Impact, "Arial Black", "Trebuchet MS", sans-serif';
const FONT_COS = '"Trebuchet MS", Verdana, sans-serif';
const TAU = Math.PI * 2;
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const suau = t => t * t * (3 - 2 * t);                          // ease in-out
const surt = t => 1 - Math.pow(1 - t, 3);                        // ease out
const sobrepassa = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }; // overshoot (pop)
const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** Forma del cos per rol: així es distingeixen per la silueta. */
const FORMA_ROL = {
  PORTER: { w: 46, h: 0.95, cap: 15 }, TANCA: { w: 42, h: 1.0, cap: 13 },
  ALA_ESQUERRE: { w: 30, h: 1.07, cap: 12 }, ALA_DRET: { w: 32, h: 1.03, cap: 12 }, PIVOT: { w: 46, h: 0.96, cap: 14 },
};

// ---------------------------------------------------------------- text de còmic
/** Text amb contorn gruixut, cursiva i rotació/escala opcionals (per als cartells anime). */
function textComic(s, x, y, mida, omple, contorn, alineacio, rot, escala, ombra) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(escala == null ? 1 : escala, escala == null ? 1 : escala);
  ctx.font = `italic ${mida}px ${FONT_COMIC}`; ctx.textAlign = alineacio || 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  if (ombra) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillText(s, 5, 6); }
  ctx.lineWidth = mida * 0.2; ctx.strokeStyle = contorn || CONTORN; ctx.strokeText(s, 0, 0);
  ctx.fillStyle = omple || '#fff'; ctx.fillText(s, 0, 0);
  ctx.restore();
}
function rect(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ---------------------------------------------------------------- patinador de perfil
function membre(a, b, c, w, col) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); if (c) ctx.lineTo(c[0], c[1]);
  ctx.strokeStyle = CONTORN; ctx.lineWidth = w + 6; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
}
function patiDibuix(fx, fy) { // bota + xassís + 4 rodes en paral·lel (patí quad)
  ctx.lineWidth = 3; ctx.strokeStyle = CONTORN; ctx.fillStyle = '#2b2b3a';
  ctx.beginPath(); ctx.rect(fx - 8, fy - 20, 26, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c8ccd8'; ctx.fillRect(fx - 9, fy - 7, 30, 4); ctx.strokeRect(fx - 9, fy - 7, 30, 4);
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(fx - 5 + i * 8.5, fy - 3.5, 4.2, 0, TAU); ctx.fillStyle = '#f2f2f5'; ctx.fill(); ctx.stroke(); }
}
function ullAnime(x, y, r, enfadat, crit) { // ull gran d'anime amb brillantor
  ctx.fillStyle = '#fff'; ctx.strokeStyle = CONTORN; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.38, r * 0.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1b1530'; ctx.beginPath(); ctx.ellipse(x + r * 0.08, y + 1, r * 0.22, r * 0.34, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + r * 0.14, y - r * 0.12, r * 0.09, 0, TAU); ctx.fill();
  ctx.strokeStyle = CONTORN; ctx.lineWidth = 3; ctx.beginPath(); // celles: més caigudes si està enfadat
  ctx.moveTo(x - r * 0.35, y - r * (enfadat ? 0.62 : 0.78)); ctx.lineTo(x + r * 0.4, y - r * (enfadat ? 0.82 : 0.76)); ctx.stroke();
  if (crit) { ctx.fillStyle = '#7a1230'; ctx.beginPath(); ctx.ellipse(x + r * 0.2, y + r * 0.9, r * 0.28, r * 0.2, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
}

/**
 * Dibuixa un patinador de perfil. Opcions (o): rol, kit, cara (1 dreta / -1 esquerra), fase (cicle de
 * passa), inclina (lean), ajup, barra (balanceig de l'estic), abast, porter, pell, rot, alfa,
 * bracosAlt, esclafa (squash i stretch), enfadat, crit, cinta (color de la cinta del cap).
 */
function dibuixaPatinador(x, y, s, o) {
  const R = FORMA_ROL[o.rol] || FORMA_ROL.TANCA, k = o.kit, ph = o.fase || 0, aj = o.ajup || 0;
  const lean = o.inclina == null ? 0.12 : o.inclina, esc = o.esclafa || 0;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 3, 40 * s, 8 * s, 0, 0, TAU); ctx.fill();
  ctx.rotate(o.rot || 0); ctx.scale((o.cara || 1) * s * (1 + esc * 0.2), s * (1 - esc * 0.2));
  if (o.alfa != null) ctx.globalAlpha = o.alfa;
  const mallot = o.porter ? k.keeper : k.shirt;
  const hipY = -66 * R.h * (1 - 0.2 * aj), hipX = -lean * 20, tors = 54 * R.h * (1 - 0.1 * aj);
  const shX = hipX + Math.sin(lean) * tors, shY = hipY - Math.cos(lean) * tors;
  // cames i patins (primer la de darrere)
  const sa = Math.sin(ph) * 24, lA = Math.max(0, Math.cos(ph)) * 7, lB = Math.max(0, -Math.cos(ph)) * 7;
  for (const [fx, fy] of [[-sa, -lB], [sa, -lA]]) {
    const kx = (hipX + fx) / 2 + 10 + 8 * aj, ky = (hipY + fy) / 2;
    membre([hipX, hipY], [kx, ky], null, 17, k.shorts); membre([kx, ky], [fx, fy - 10], null, 13, k.sock);
    if (o.porter) { ctx.fillStyle = '#f4f4f8'; ctx.strokeStyle = CONTORN; ctx.lineWidth = 3; ctx.fillRect(kx - 10, ky - 8, 22, 44); ctx.strokeRect(kx - 10, ky - 8, 22, 44); ctx.fillStyle = mallot; ctx.fillRect(kx - 10, ky + 6, 22, 6); }
    patiDibuix(fx, fy);
  }
  // tors: samarreta amb franja de detall
  const w = R.w;
  ctx.beginPath(); ctx.moveTo(hipX - w * 0.5, hipY); ctx.lineTo(hipX + w * 0.5, hipY); ctx.lineTo(shX + w * 0.46, shY); ctx.lineTo(shX - w * 0.46, shY); ctx.closePath();
  ctx.fillStyle = mallot; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = CONTORN; ctx.stroke();
  ctx.fillStyle = k.trim; ctx.fillRect(hipX - w * 0.5, hipY - 9, w, 6);               // franja inferior
  ctx.beginPath(); ctx.moveTo(shX - w * 0.2, shY); ctx.lineTo(shX + w * 0.2, shY); ctx.lineTo(shX, shY + 12); ctx.closePath(); ctx.fillStyle = k.trim; ctx.fill(); // coll
  // braços i estic
  const S = [shX, shY + 6];
  let h1, h2;
  if (o.bracosAlt) { h1 = [shX + 18, shY - 50]; h2 = [shX - 14, shY - 54]; }
  else {
    h1 = [shX + 24, shY + 22]; const B = [shX + 24 + 38 + (o.abast || 0) + Math.sin(o.barra || 0) * 34, -3];
    h2 = [h1[0] + (B[0] - h1[0]) * 0.38, h1[1] + (B[1] - h1[1]) * 0.38];
    membre(h1, B, null, 5, '#caa05a');                                                       // canya de fusta
    ctx.lineCap = 'round'; ctx.strokeStyle = CONTORN; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(B[0] - 2, B[1]); ctx.lineTo(B[0] + 20, B[1] - 1); ctx.stroke(); // pala
    ctx.strokeStyle = '#3a3a4a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(B[0] - 2, B[1]); ctx.lineTo(B[0] + 20, B[1] - 1); ctx.stroke();
  }
  membre(S, [(S[0] + h1[0]) / 2 - 4, (S[1] + h1[1]) / 2 + 10], h1, 12, mallot);
  membre(S, [(S[0] + h2[0]) / 2 - 4, (S[1] + h2[1]) / 2 + 10], h2, 12, mallot);
  ctx.fillStyle = o.porter ? '#2b2b3a' : '#f2f2f5'; ctx.strokeStyle = CONTORN; ctx.lineWidth = 3; // guants
  for (const h of [h1, h2]) { ctx.beginPath(); ctx.arc(h[0], h[1], o.porter ? 11 : 7, 0, TAU); ctx.fill(); ctx.stroke(); }
  // cap: pell, cabell i accessori segons el rol
  const hx = shX + Math.sin(lean) * (R.cap + 4), hy = shY - Math.cos(lean) * (R.cap + 4) - 2;
  if (o.rol === 'ALA_ESQUERRE') { ctx.strokeStyle = CONTORN; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(hx - 8, hy - 6); ctx.quadraticCurveTo(hx - 34, hy + 4 + Math.sin(ph * 2) * 5, hx - 30, hy + 30); ctx.stroke(); ctx.strokeStyle = '#5a2d1c'; ctx.lineWidth = 7; ctx.stroke(); }
  ctx.fillStyle = o.pell || '#f0c8a0'; ctx.strokeStyle = CONTORN; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(hx, hy, R.cap, 0, TAU); ctx.fill(); ctx.stroke();
  const cab = '#2a1a14';
  if (o.rol === 'TANCA') { ctx.fillStyle = cab; ctx.beginPath(); ctx.moveTo(hx - R.cap, hy - 2); ctx.lineTo(hx - R.cap + 2, hy - R.cap - 4); ctx.lineTo(hx + R.cap - 2, hy - R.cap - 2); ctx.lineTo(hx + R.cap, hy - 4); ctx.arc(hx, hy, R.cap, -0.1, Math.PI + 0.1, true); ctx.fill(); ctx.stroke(); }
  if (o.rol === 'ALA_DRET') { ctx.fillStyle = cab; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(hx - 12 + i * 8, hy - R.cap + 3); ctx.lineTo(hx - 8 + i * 8, hy - R.cap - 12); ctx.lineTo(hx - 3 + i * 8, hy - R.cap + 3); ctx.fill(); ctx.stroke(); } ctx.fillStyle = k.trim; ctx.fillRect(hx - R.cap, hy - 6, R.cap * 2, 5); ctx.strokeRect(hx - R.cap, hy - 6, R.cap * 2, 5); }
  if (o.rol === 'ALA_ESQUERRE') { ctx.fillStyle = '#5a2d1c'; ctx.beginPath(); ctx.arc(hx, hy, R.cap, Math.PI * 1.05, Math.PI * 2.1); ctx.lineTo(hx + 4, hy - 4); ctx.fill(); ctx.stroke(); }
  if (o.rol === 'PIVOT') { ctx.fillStyle = cab; ctx.beginPath(); ctx.arc(hx + 2, hy + 3, R.cap - 1, 0.15, Math.PI - 0.15); ctx.fill(); ctx.stroke(); }
  if (o.porter) { // casc blanc amb reixa metàl·lica
    ctx.fillStyle = '#f4f4f8'; ctx.beginPath(); ctx.arc(hx, hy - 2, R.cap + 4, Math.PI, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#9aa3c7'; ctx.lineWidth = 2.5; for (let i = -1; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(hx + 4 + i * 5, hy - 10); ctx.lineTo(hx + 4 + i * 5, hy + R.cap - 2); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(hx + 4, hy + 2, R.cap - 2, -0.9, 0.9); ctx.stroke();
  }
  ullAnime(hx + R.cap * 0.42, hy - 1, R.cap, o.enfadat, o.crit);
  ctx.restore();
}
/** Mateixes opcions per a un jugador del nucli. */
function opcionsJugador(p, extra) {
  const kit = state.teams[p.team].kit;
  return Object.assign({ rol: p.role, kit, porter: p.keeper, pell: p.skin }, extra || {});
}

/** Bola negra de goma amb brillantor i costura. */
function dibuixaBola(x, y, r) {
  ctx.fillStyle = '#16161e'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#4a4a5c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0.6, 2.6); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.18, -0.6, 0, TAU); ctx.fill();
}

// ---------------------------------------------------------------- pavelló
let publicCanvas = null;
function creaPublic() { // grada: es dibuixa una vegada i després només s'arrossega
  publicCanvas = document.createElement('canvas'); publicCanvas.width = 720; publicCanvas.height = 210;
  const c = publicCanvas.getContext('2d');
  const colors = ['#e94560', '#f2c200', '#35c4ff', '#7dff9a', '#ff9ff3', '#ffffff', '#ff8a3d'];
  for (let f = 0; f < 5; f++) {
    c.fillStyle = `rgba(10,12,28,${0.25 + f * 0.1})`; c.fillRect(0, f * 42, 720, 42);
    for (let i = 0; i < 40; i++) {
      const hx = ((i * 18 + f * 9 + hash(i + f * 50) * 8) % 700) + 10, hy = f * 42 + 22 + hash(i * 3 + f) * 6;
      c.fillStyle = colors[Math.floor(hash(i * 7 + f * 13) * colors.length)];
      c.fillRect(hx - 8, hy + 6, 16, 18);                               // samarreta
      c.fillStyle = ['#f0c8a0', '#d9a273', '#b57b4f', '#8a5a3a'][Math.floor(hash(i + f * 31) * 4)];
      c.beginPath(); c.arc(hx, hy, 6.5, 0, TAU); c.fill();              // cap
    }
  }
}
/** Pavelló en 5 capes amb paral·laxi: grada, fanals, rètols, tanca i parquet. `sc` és el desplaçament. */
function dibuixaPavello(sc, tint) {
  if (!publicCanvas) creaPublic();
  const g = ctx.createLinearGradient(0, 0, 0, 704); g.addColorStop(0, '#10162e'); g.addColorStop(0.55, '#1c2a58'); g.addColorStop(1, '#0e1220');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 704);
  const o1 = Math.floor((sc * 0.12) % 720);
  ctx.drawImage(publicCanvas, o1, 0, 720 - o1, 210, 0, 120, 720 - o1, 210); if (o1 > 0) ctx.drawImage(publicCanvas, 0, 0, o1, 210, 720 - o1, 120, o1, 210);
  ctx.fillStyle = 'rgba(255,240,180,.85)'; // llums del sostre
  for (let i = 0; i < 6; i++) { const lx = ((i * 150 - sc * 0.2) % 900 + 900) % 900 - 90; ctx.fillRect(lx, 108, 60, 8); const gl = ctx.createRadialGradient(lx + 30, 118, 2, lx + 30, 118, 90); gl.addColorStop(0, 'rgba(255,240,180,.35)'); gl.addColorStop(1, 'rgba(255,240,180,0)'); ctx.fillStyle = gl; ctx.fillRect(lx - 60, 100, 180, 140); ctx.fillStyle = 'rgba(255,240,180,.85)'; }
  const o2 = ((sc * 0.35) % 720 + 720) % 720;
  const rot = ['#d7263d', '#2d6cdf', '#f2c200', '#24b070', '#ff8a3d', '#8a4bff'];
  for (let i = -1; i < 7; i++) { const bx = i * 120 - o2 + 720 * 0; for (const off of [0, 720]) { const x = bx + off; if (x > -130 && x < 730) { ctx.fillStyle = rot[((i % 6) + 6) % 6]; ctx.fillRect(x + 4, 336, 112, 70); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x + 14, 352, 60, 8); ctx.fillRect(x + 14, 370, 84, 5); ctx.fillRect(x + 14, 384, 40, 5); } } }
  const o3 = ((sc * 0.7) % 144 + 144) % 144;
  ctx.fillStyle = '#6b3f1d'; ctx.fillRect(0, 420, 720, 100);
  for (let x = -o3; x < 760; x += 144) { ctx.fillStyle = '#7d4a22'; ctx.fillRect(x + 3, 432, 138, 76); ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 3; ctx.strokeRect(x + 3, 432, 138, 76); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(x + 12, 446, 70, 7); }
  ctx.fillStyle = '#f0e2b8'; ctx.fillRect(0, 418, 720, 12); ctx.fillStyle = '#2a1608'; ctx.fillRect(0, 506, 720, 14);
  const f = ctx.createLinearGradient(0, 520, 0, 704); f.addColorStop(0, '#e0a862'); f.addColorStop(1, '#b6773a');
  ctx.fillStyle = f; ctx.fillRect(0, 520, 720, 184);
  ctx.strokeStyle = 'rgba(80,40,10,.35)'; ctx.lineWidth = 2;
  const o4 = ((sc * 1.0) % 90 + 90) % 90;
  for (let x = -o4; x < 800; x += 90) { ctx.beginPath(); ctx.moveTo(x, 520); ctx.lineTo(x - (x - 360) * 0.5, 704); ctx.stroke(); }
  for (let i = 0; i < 6; i++) { const y = 520 + Math.pow(i / 5, 1.6) * 184; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(720, y); ctx.stroke(); }
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, 720, 704); }
}
