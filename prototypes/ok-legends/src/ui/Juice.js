// PROTOTYPE - NOT FOR PRODUCTION
// Question: És divertit llegir el duel i triar bé la jugada en un partit curt?
// Date: 2026-12-01
// "Game juice" estil anime: tremolor de pantalla, hit-stop, flaixos, cops d'impacte (fotograma
// invertit), partícules, ones expansives, textos que apareixen amb rebot, sons sintetitzats (Web
// Audio) i vibració. Tot és cosmètic: té el seu propi generador d'atzar (mai el del joc).
// Rep els esdeveniments del nucli (state.fxq) i els converteix en efectes. Port: src/ui/Juice.ts.
'use strict';

let llavorFx = 987654321;
const fxr = () => { llavorFx = (llavorFx * 1664525 + 1013904223) >>> 0; return llavorFx / 4294967296; };
const fxRang = (a, b) => a + (b - a) * fxr();

const J = {
  tremolor: 0, flaix: 0, flaixCol: '#fff', parada: 0, zoom: 0, impacte: 0,
  part: [], textos: [], anells: [], estela: [], premut: {}, puntPunch: 0, ultimToc: null,
};
const tremola = a => { J.tremolor = Math.min(42, Math.max(J.tremolor, a)); };
const flaixa = (col, a) => { J.flaix = a; J.flaixCol = col; };
const congela = s => { J.parada = Math.max(J.parada, s); };
const vibra = ms => { try { if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(ms); } catch (e) { /* sense vibració */ } };
const anell = (x, y, col, max, gruix) => J.anells.push({ x, y, r: 6, col, max: max || 100, w: gruix || 7, t: 0 });
const textFlotant = (s, x, y, col, mida, vida) => J.textos.push({ s, x, y, col: col || '#fff', mida: mida || 40, t: 0, vida: vida || 1.1, rot: fxRang(-0.12, 0.12) });
const premBoto = id => { J.premut[id] = 1; };

/** Ràfega de partícules. forma: 'xispa' | 'estrella' | 'confeti' | 'pols' | 'punt'. */
function esclat(x, y, n, o) {
  o = o || {};
  for (let i = 0; i < n; i++) {
    const a = o.angle == null ? fxRang(0, TAU) : o.angle + fxRang(-(o.obertura || 0.6), (o.obertura || 0.6));
    const v = fxRang(o.vmin || 120, o.vmax || 420);
    J.part.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g == null ? 500 : o.g, t: 0, vida: fxRang(o.vida || 0.5, (o.vida || 0.5) * 1.6),
      col: o.cols ? o.cols[Math.floor(fxr() * o.cols.length)] : (o.col || '#ffe14a'), forma: o.forma || 'xispa', mida: fxRang(o.mmin || 4, o.mmax || 9), rot: fxRang(0, TAU), vr: fxRang(-9, 9) });
  }
}
function actualitzaJuice(dt) {
  J.tremolor = Math.max(0, J.tremolor - dt * 60); J.flaix = Math.max(0, J.flaix - dt * 2.6);
  J.zoom *= Math.pow(0.0006, dt); J.impacte = Math.max(0, J.impacte - dt); J.puntPunch *= Math.pow(0.002, dt);
  for (const k in J.premut) J.premut[k] = Math.max(0, J.premut[k] - dt * 6);
  for (const p of J.part) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.vx *= 1 - Math.min(1, dt * (p.forma === 'pols' ? 2 : 0.6)); }
  J.part = J.part.filter(p => p.t < p.vida);
  for (const a of J.anells) { a.t += dt; a.r += (a.max - a.r) * Math.min(1, dt * 7); }
  J.anells = J.anells.filter(a => a.t < 0.55);
  for (const t of J.textos) { t.t += dt; t.y -= 38 * dt; }
  J.textos = J.textos.filter(t => t.t < t.vida);
}
/** Càmera: tremolor aleatori i petit cop de zoom al voltant del centre. */
function iniciCamera() {
  ctx.save();
  if (J.tremolor > 0.5) ctx.translate((fxr() - 0.5) * J.tremolor, (fxr() - 0.5) * J.tremolor);
  if (J.zoom > 0.002) { ctx.translate(360, 640); ctx.scale(1 + J.zoom, 1 + J.zoom); ctx.translate(-360, -640); }
}
const fiCamera = () => ctx.restore();

function dibuixaJuice() {
  for (const a of J.anells) { const k = a.t / 0.55; ctx.strokeStyle = a.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = a.w * (1 - k) + 1; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, TAU); ctx.stroke(); }
  ctx.globalAlpha = 1;
  for (const p of J.part) {
    const k = 1 - p.t / p.vida; ctx.globalAlpha = clamp(k * 1.4, 0, 1); ctx.fillStyle = ctx.strokeStyle = p.col;
    if (p.forma === 'xispa') { ctx.lineWidth = p.mida * 0.5 * k + 1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); ctx.stroke(); }
    else if (p.forma === 'estrella') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); const r = p.mida * 1.6 * k + 2; ctx.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.35 : r; ctx.lineTo(Math.cos(i * Math.PI / 4) * rr, Math.sin(i * Math.PI / 4) * rr); } ctx.closePath(); ctx.fill(); ctx.restore(); }
    else if (p.forma === 'confeti') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.abs(Math.sin(p.rot * 2)) + 0.2); ctx.fillRect(-p.mida, -p.mida * 0.5, p.mida * 2, p.mida); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.mida * (p.forma === 'pols' ? 1.6 - k : k) + 1, 0, TAU); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  for (const t of J.textos) { const k = t.t / t.vida; textComic(t.s, t.x, t.y, t.mida, t.col, CONTORN, 'center', t.rot, sobrepassa(Math.min(1, t.t * 6)) * (1 - Math.pow(k, 4))); }
  if (J.flaix > 0.01) { ctx.globalAlpha = Math.min(1, J.flaix); ctx.fillStyle = J.flaixCol; ctx.fillRect(-60, -60, 840, 1400); ctx.globalAlpha = 1; }
  if (J.impacte > 0) { // fotograma d'impacte: colors invertits durant un instant, com en un anime
    ctx.save(); ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = "#fff"; ctx.fillRect(-60, -60, 840, 1400); ctx.restore();
  }
}
/** Línies de concentració radials de manga (a 12 fps, "a dos" com l'anime). */
function liniesVelocitat(cx, cy, intensitat, col) {
  const fr = Math.floor(state.t * 12), n = 46;
  ctx.fillStyle = col || '#fff';
  for (let i = 0; i < n; i++) {
    const a = hash(i * 3.7 + fr * 1.3) * TAU, r0 = 150 + hash(i + fr) * 160, r1 = r0 + 160 + hash(i * 9 + fr) * 360 * intensitat, w = 0.012 + hash(i * 5 + fr * 2) * 0.03;
    ctx.globalAlpha = 0.18 + 0.5 * intensitat * hash(i * 11 + fr);
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1); ctx.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1); ctx.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
/** Trama de punts (screentone) per a fons de manga. */
function trama(x, y, w, h, col, pas) {
  ctx.fillStyle = col; pas = pas || 12;
  for (let j = 0; j * pas < h; j++) for (let i = 0; i * pas < w; i++) { const r = 1 + 3 * (1 - (i / (w / pas))) * (1 - j / (h / pas)); ctx.beginPath(); ctx.arc(x + i * pas + (j % 2) * pas / 2, y + j * pas, r, 0, TAU); ctx.fill(); }
}

// ---------------------------------------------------------------- so (Web Audio sintetitzat)
function nota(f, d, tipus, vol, retard, fins) {
  if (!audio || muted) return; const t = audio.ac.currentTime + (retard || 0), o = audio.ac.createOscillator(), g = audio.ac.createGain();
  o.type = tipus || 'square'; o.frequency.setValueAtTime(f, t); if (fins) o.frequency.exponentialRampToValueAtTime(fins, t + d);
  g.gain.setValueAtTime(vol == null ? 0.2 : vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g).connect(audio.out); o.start(t); o.stop(t + d + 0.02);
}
function soroll(d, f0, f1, vol, retard) {
  if (!audio || muted) return; const ac = audio.ac, t = ac.currentTime + (retard || 0), n = Math.floor(ac.sampleRate * d);
  const buf = ac.createBuffer(1, n, ac.sampleRate), dat = buf.getChannelData(0); for (let i = 0; i < n; i++) dat[i] = fxr() * 2 - 1;
  const s = ac.createBufferSource(); s.buffer = buf; const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = 0.9; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d);
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.connect(fl).connect(g).connect(audio.out); s.start(t);
}
const SONS = {
  clic: () => nota(660, 0.06, 'square', 0.14), enrere: () => nota(300, 0.08, 'square', 0.14), no: () => nota(110, 0.16, 'sawtooth', 0.16),
  alerta: () => { nota(440, 0.12, 'square', 0.2); nota(880, 0.2, 'square', 0.2, 0.1); soroll(0.3, 300, 3000, 0.25); },
  whoosh: () => soroll(0.26, 300, 3200, 0.22), xoc: () => { soroll(0.2, 1800, 200, 0.5); nota(120, 0.2, 'sine', 0.5, 0, 40); },
  fusta: () => { nota(190, 0.1, 'square', 0.22, 0, 100); soroll(0.08, 900, 300, 0.3); },
  xiulet: () => { nota(2300, 0.28, 'sine', 0.22, 0, 2500); nota(2600, 0.22, 'sine', 0.2, 0.12, 2300); },
  ding: () => { nota(880, 0.12, 'triangle', 0.25); nota(1320, 0.25, 'triangle', 0.25, 0.08); }, baix: () => nota(220, 0.3, 'sawtooth', 0.2, 0, 90),
  buzzer: () => nota(110, 0.5, 'sawtooth', 0.28), pop: () => nota(700, 0.07, 'sine', 0.2, 0, 1200),
  gol: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, 0.34, 'square', 0.2, i * 0.09)); soroll(1.4, 700, 1500, 0.3); nota(98, 0.8, 'sine', 0.35, 0, 50); },
  parada: () => { soroll(0.12, 600, 150, 0.5); nota(160, 0.12, 'sine', 0.4, 0, 60); }, estrelles: () => [1200, 1600, 2000].forEach((f, i) => nota(f, 0.14, 'sine', 0.14, i * 0.05)),
};
const so = nom => { const f = SONS[nom]; if (f && audio && !muted) f(); };

// ---------------------------------------------------------------- esdeveniments del nucli
/** Converteix cada esdeveniment de la cua del nucli en efectes visuals i sons. */
function consumeixFx() {
  const q = state.fxq; state.fxq = [];
  for (const e of q) {
    switch (e.t) {
      case 'DUEL': so('alerta'); tremola(10); flaixa('#fff', 0.55); congela(0.09); anell(360, 640, '#ffd23f', 420, 14); J.zoom = 0.05; vibra(40); break;
      case 'JUGADA': so('whoosh'); break;
      case 'PASSADA': so('whoosh'); { const a = ptRadar(e.from.x, e.from.y); anell(a.x, a.y, e.bank ? '#ffd23f' : '#7dff9a', 50, 4); } break;
      case 'REBOT_TANCA': { const p = ptRadar(e.x, e.y); so('fusta'); esclat(p.x, p.y, 8, { col: '#ffe9a8', vmin: 80, vmax: 260, vida: 0.35, g: 0 }); tremola(Math.min(8, e.v * 0.5)); } break;
      case 'RECOLLIDA': { const p = ptRadar(e.p.x, e.p.y); anell(p.x, p.y, '#fff', 36, 3); so('pop'); if (e.robada) { textFlotant('ROBADA!', p.x, p.y - 20, '#ffd23f', 34); tremola(6); } } break;
      case 'ROBADA': { const p = ptRadar(e.p.x, e.p.y); esclat(p.x, p.y, 10, { col: '#ffd23f', vida: 0.4 }); } break;
      case 'CONTROL': { const p = ptRadar(e.p.x, e.p.y); anell(p.x, p.y, '#35c4ff', 40, 4); } break;
      case 'SACADA': so('xiulet'); break;
      case 'GOL': so('gol'); tremola(34); flaixa('#fff', 0.95); congela(0.14); J.puntPunch = 1; J.zoom = 0.08; vibra([80, 40, 120]);
        esclat(360, 380, 90, { forma: 'confeti', cols: ['#d7263d', '#f2c200', '#35c4ff', '#7dff9a', '#fff', '#ff9ff3'], vmin: 200, vmax: 900, g: 700, vida: 2.2, mmin: 5, mmax: 11, angle: -Math.PI / 2, obertura: 1.4 }); break;
      case 'GOL_ANULAT': so('buzzer'); tremola(16); flaixa('#ffcf33', 0.5); break;
      case 'ATURADA': so('parada'); tremola(16); break;
      case 'REBOT_VIU': so('estrelles'); { const p = ptRadar(e.x, e.y); esclat(p.x, p.y, 14, { forma: 'estrella', cols: ['#ffd23f', '#fff'], vida: 0.8, g: 0 }); anell(p.x, p.y, '#ffd23f', 70, 5); } break;
      case 'FALTA': so('xiulet'); flaixa('#ffd23f', 0.4); tremola(12); vibra(60); break;
      case 'BANNER': so(e.clau === 'anul' ? 'buzzer' : 'xiulet'); tremola(10); break;
      case 'PART': case 'FINAL': so('xiulet'); break;
      case 'MENU_OBRE': so('clic'); break; case 'MENU_ENRERE': so('enrere'); break; case 'MENU_NO': so('no'); tremola(4); break;
      case 'MENU_TRIA': so('clic'); vibra(12); break; case 'TACTICA': so('ding'); break;
      case 'PENAL': case 'LLIURE_DIRECTE': so('xiulet'); break;
      default: break;
    }
  }
}
