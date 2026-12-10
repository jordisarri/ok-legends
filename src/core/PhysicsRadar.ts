import { state, tune } from './rt';
import { PISTA } from './types';
import { clamp, emet } from './util';
import { donaBola, golMarcat } from './MatchEngine';
import { marcaRebotTanca, passaRebotTanca, interceptaRecollida } from './RebotsTanca';

// Física de la bola al radar: trajectòria, rebots reals contra la tanca (amb cantonades
// arrodonides), xarxa sòlida per darrere i detecció de gol. Port: src/core/PhysicsRadar.ts.

/** Rebot contra la tanca perimetral amb l'angle d'incidència real. */
export function xocTanca(b: any) {
  const R = tune.corner_radius, r = 0.15, e = tune.ball_bounce;
  const abans = Math.hypot(b.vx, b.vy);
  if (b.x < r) { b.x = r; if (b.vx < 0) b.vx = -b.vx * e; }
  if (b.x > 20 - r) { b.x = 20 - r; if (b.vx > 0) b.vx = -b.vx * e; }
  if (b.y < r) { b.y = r; if (b.vy < 0) b.vy = -b.vy * e; }
  if (b.y > 40 - r) { b.y = 40 - r; if (b.vy > 0) b.vy = -b.vy * e; }
  // cantonades arrodonides: la bola rebota contra un quart de cercle
  for (const [cx, cy] of [[R, R], [20 - R, R], [R, 40 - R], [20 - R, 40 - R]]) {
    const dinsX = cx < 10 ? b.x < cx : b.x > cx, dinsY = cy < 20 ? b.y < cy : b.y > cy;
    if (!(dinsX && dinsY)) continue;
    const dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
    if (d <= R - r) continue;
    const nx = dx / d, ny = dy / d;
    b.x = cx + nx * (R - r); b.y = cy + ny * (R - r);
    const vn = b.vx * nx + b.vy * ny;
    if (vn > 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; }
  }
  const despres = Math.hypot(b.vx, b.vy);
  if (abans > 2.5 && Math.abs(abans - despres) > 0.3) { emet('REBOT_TANCA', { x: b.x, y: b.y, v: abans }); marcaRebotTanca(abans); }
}

/** Un pas de la bola: porta-la el jugador, o vola lliure amb fricció, rebots, gol i recollida. */
export function pasBola(dt: number) {
  const b = state.ball;
  if (b.carrier) {
    const c = b.carrier;
    b.x = clamp(c.x + Math.cos(c.hd) * (c.keeper ? 0.5 : 0.75), 0.2, 19.8);
    b.y = clamp(c.y + Math.sin(c.hd) * (c.keeper ? 0.5 : 0.75), 0.2, 39.8);
    b.vx = b.vy = 0; state.rebotTanca = null; return;
  }
  passaRebotTanca(dt);
  const py = b.y;
  b.x += b.vx * dt; b.y += b.vy * dt;
  const f = Math.max(0, 1 - tune.ball_friction * dt); b.vx *= f; b.vy *= f;
  xocTanca(b);
  if (Math.abs(b.x - 10) <= PISTA.mitjaPorteria) { // la bola creua la línia de gol per davant
    if (py > 3 && b.y <= 3 && b.vy < 0) { golMarcat(0, b.skate); return; }
    if (py < 37 && b.y >= 37 && b.vy > 0) { golMarcat(1, b.skate); return; }
  }
  if (Math.abs(b.x - 10) < 0.95) { // la xarxa és sòlida per darrere: no s'hi entra
    if (py <= 2.2 && b.y > 2.2 && b.y < 3) { b.y = 2.2; b.vy = -b.vy * tune.ball_bounce; }
    if (py >= 37.8 && b.y < 37.8 && b.y > 37) { b.y = 37.8; b.vy = -b.vy * tune.ball_bounce; }
  }
  // recollida: el jugador més proper dins del seu radi (el receptor d'una passada, més ampli)
  let millor = null, md = 9;
  for (const p of state.players) {
    if (p.out || p.bench || p.noPick > 0) continue;
    const r = p.keeper ? 1.25 : (b.recv === p ? 1.4 : 1.0);
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < r && d < md) { millor = p; md = d; }
  }
  if (millor && interceptaRecollida(millor)) return;   // rebot a la tanca: segona decisió (core/RebotsTanca.ts)
  if (millor) { const eraRival = b.lastTeam !== millor.team; donaBola(millor); emet('RECOLLIDA', { p: millor, robada: eraRival }); }
}
