// Meitat inferior en patinatge: radar tàctic 2:1 de la pista amb jugadors com a fitxes (estil radar
// de Captain Tsubasa), targeta del jugador que controles, botons i marcador de faltes.
import * as Phaser from 'phaser';
import { COL, estilText, finestra, barra } from './Estil';
import { state, tune } from '../core/rt';
import { equipPowerPlay, rivalProper, jugadorsPista } from '../core/MatchEngine';
import { dist } from '../core/MatchEngine';
import { T } from '../i18n/ca';
import { SUPERFICIES, PISTA_ACTUAL } from '../data/pistes';

/** Radar: 6,5 píxels per metre (pista de 20 x 40 m = 130 x 260). */
export const RADAR = { x: 115, y: 364, w: 130, h: 260, k: 6.5 };
export const ptRadar = (x: number, y: number) => ({ x: RADAR.x + x * RADAR.k, y: RADAR.y + y * RADAR.k });
export const metresDeRadar = (px: number, py: number) => ({ x: (px - RADAR.x) / RADAR.k, y: (py - RADAR.y) / RADAR.k });
export const dinsRadar = (px: number, py: number) => px >= RADAR.x - 4 && px <= RADAR.x + RADAR.w + 4 && py >= RADAR.y - 4 && py <= RADAR.y + RADAR.h + 4;
export const BOTONS = {
  act: { id: 'act', x: 4, y: 548, w: 104, h: 84 },
  tac: { id: 'tac', x: 4, y: 358, w: 104, h: 30 },
  pau: { id: 'pau', x: 252, y: 358, w: 104, h: 30 },
};
export const dinsBoto = (b: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
export const proximaFalta = (f: number): number => (f < tune.free_hit_from ? tune.free_hit_from : tune.free_hit_from + Math.ceil((f - tune.free_hit_from + 1) / tune.free_hit_every) * tune.free_hit_every);

const hexN = (s: string): number => parseInt(s.replace('#', ''), 16);

export class BottomRadarView {
  private g: Phaser.GameObjects.Graphics;
  private txt = new Map<string, Phaser.GameObjects.Text>();
  private visible = true;
  private press: Record<string, number> = {};

  constructor(private scene: Phaser.Scene) { this.g = scene.add.graphics().setDepth(50); }

  premBoto(id: string): void { this.press[id] = 1; }
  mostra(v: boolean): void { this.visible = v; this.g.setVisible(v); if (!v) for (const t of this.txt.values()) t.setVisible(false); }

  private t(id: string, x: number, y: number, s: string, mida = 8, col: string = COL.blanc, ox = 0, oy = 0.5): void {
    let o = this.txt.get(id);
    if (!o) { o = this.scene.add.text(0, 0, '', estilText(mida, col)).setDepth(60); this.txt.set(id, o); }
    if ((o as any)._k !== s + col) { o.setText(s); o.setColor(col); (o as any)._k = s + col; }
    o.setPosition(x, y).setOrigin(ox, oy).setVisible(true);
  }

  private boto(b: { id: string; x: number; y: number; w: number; h: number }, accent: number, pols: boolean): void {
    const pr = this.press[b.id] || 0, dy = pr > 0.4 ? 1 : 0;
    this.g.fillStyle(0x000000, 0.6); this.g.fillRect(b.x + 1, b.y + 2, b.w, b.h);
    finestra(this.g, b.x, b.y + dy, b.w, b.h, pols && Math.floor(state.t * 6) % 2 ? 0xffe14a : accent);
  }

  /** Dibuixa el radar i les targetes (cada fotograma). */
  dibuixa(atenua = 0): void {
    if (!this.visible) return;
    const g = this.g; g.clear();
    for (const k in this.press) this.press[k] = Math.max(0, this.press[k] - 0.1);
    g.fillStyle(0x070a24, 1); g.fillRect(0, 352, 360, 288);
    const sup = SUPERFICIES[PISTA_ACTUAL.superficie], { x, y, w, h, k } = RADAR;
    // radar: tanca, terra i marques oficials (línia de mig, cercle, àrees 9 x 5,40, punts de 5,40 i 7,40)
    g.fillStyle(0x000000, 1); g.fillRect(x - 5, y - 5, w + 10, h + 10);
    g.fillStyle(hexN(sup.tanca.fusta), 1); g.fillRect(x - 4, y - 4, w + 8, h + 8);
    g.fillStyle(hexN(sup.terra.a), 1); g.fillRect(x, y, w, h);
    g.fillStyle(hexN(sup.terra.b), 1); for (let i = 0; i < 20; i += 2) g.fillRect(x + i * k, y, k, h);
    g.fillStyle(0x000000, 1); for (const [cx, cy] of [[x, y], [x + w - 5, y], [x, y + h - 5], [x + w - 5, y + h - 5]]) g.fillRect(cx, cy, 5, 5); // cantonades arrodonides (píxel)
    g.lineStyle(1, 0xffffff, 0.95);
    g.lineBetween(x, y + h / 2, x + w, y + h / 2); g.strokeCircle(x + w / 2, y + h / 2, 3 * k);
    for (const dalt of [true, false]) {
      const gl = dalt ? y + 3 * k : y + 37 * k, s = dalt ? 1 : -1;
      g.strokeRect(x + 5.5 * k, dalt ? gl : gl - 5.4 * k, 9 * k, 5.4 * k); g.lineBetween(x, gl, x + w, gl);
      g.beginPath(); g.arc(x + w / 2, gl, 3 * k, dalt ? 0 : Math.PI, dalt ? Math.PI : Math.PI * 2); g.strokePath();
      g.fillStyle(0xffffff, 1); g.fillRect(Math.round(x + w / 2) - 1, Math.round(gl + s * 5.4 * k) - 1, 3, 3); g.fillRect(Math.round(x + w / 2) - 3, Math.round(gl + s * 7.4 * k), 6, 1);
      g.fillStyle(0xff4d5e, 1); g.fillRect(Math.round(x + (10 - 0.85) * k), dalt ? Math.round(gl - 0.8 * k) : Math.round(gl), Math.round(1.7 * k), Math.max(2, Math.round(0.8 * k)));
    }
    const b = state.ball, c = b.carrier;
    if (c && !c.keeper && state.mode === 'PATINATGE') { // zona d'enfrontament i alerta de perill
      const q = ptRadar(c.x, c.y), o = rivalProper(c), prop = o ? dist(o, c) : 99, pe = prop < tune.duel_radius * 2.4;
      g.lineStyle(1, pe ? (Math.floor(state.t * 8) % 2 ? 0xff5050 : 0xffd23f) : 0xffffff, pe ? 1 : 0.35);
      g.strokeCircle(q.x, q.y, tune.duel_radius * k);
      if (pe && c.team === 0) this.t('alerta', q.x + 9, q.y - 14, '!', 16, COL.groc, 0.5, 0.5); else this.t('alerta', -50, -50, '');
    } else this.t('alerta', -50, -50, '');
    if (state.target && state.ctrl) { const q = ptRadar(state.target.x, state.target.y), r = 4 + (Math.floor(state.t * 8) % 2) * 2; g.lineStyle(1, 0x35c4ff, 1); g.strokeCircle(q.x, q.y, r); g.lineBetween(q.x - r - 2, q.y, q.x + r + 2, q.y); g.lineBetween(q.x, q.y - r - 2, q.x, q.y + r + 2); }
    if (!b.carrier && b.recv) { const a = ptRadar(b.x, b.y), z = ptRadar(b.recv.x, b.recv.y); g.lineStyle(1, 0x7dff9a, 1); g.lineBetween(a.x, a.y, z.x, z.y); }
    // jugadors: fitxes quadrades amb el color de l'equip i una osca de direcció (porter amb proteccions)
    for (const p of state.players) {
      if (p.out || p.bench) continue;
      const q = ptRadar(p.x, p.y), px = Math.round(q.x), py = Math.round(q.y), kit = state.teams[p.team].kit;
      if (p === state.ctrl && state.mode === 'PATINATGE') { g.lineStyle(1, 0x35c4ff, 1); g.strokeRect(px - 8, py - 8, 16, 16); g.fillStyle(0x35c4ff, 1); const bb = Math.floor(state.t * 6) % 2; g.fillTriangle(px, py - 11 - bb, px - 3, py - 15 - bb, px + 3, py - 15 - bb); }
      g.fillStyle(0x000000, 1); g.fillRect(px - 5, py - 5, 11, 11);
      g.fillStyle(hexN(p.keeper ? kit.keeper : kit.shirt), 1); g.fillRect(px - 4, py - 4, 9, 9);
      g.fillStyle(hexN(kit.shorts), 1); g.fillRect(px - 4, py + 1, 9, 4);
      if (p.keeper) { g.fillStyle(0xffffff, 1); g.fillRect(px - 5, py - 2, 2, 5); g.fillRect(px + 4, py - 2, 2, 5); }
      g.fillStyle(0xffffff, 1); g.fillRect(px + Math.round(Math.cos(p.hd) * 5) - 1, py + Math.round(Math.sin(p.hd) * 5) - 1, 3, 3);
      if (p.stun > 0 && Math.floor(state.t * 10) % 2) { g.fillStyle(0xffe14a, 1); g.fillRect(px - 4, py - 8, 2, 2); g.fillRect(px + 3, py - 8, 2, 2); }
    }
    const pb = ptRadar(b.x, b.y); g.fillStyle(0x000000, 1); g.fillRect(Math.round(pb.x) - 3, Math.round(pb.y) - 3, 7, 7); g.fillStyle(0x14121f, 1); g.fillRect(Math.round(pb.x) - 2, Math.round(pb.y) - 2, 5, 5); g.fillStyle(0xffffff, 1); g.fillRect(Math.round(pb.x) - 2, Math.round(pb.y) - 2, 2, 1);
    if (atenua > 0) { g.fillStyle(0x070a24, atenua); g.fillRect(0, 352, 360, 288); }
    if (state.mode !== 'PATINATGE') { this.amagaTextos(); return; }

    // botons i targetes
    const tm0 = state.teams[0], tm1 = state.teams[1], cc = state.ctrl;
    this.boto(BOTONS.tac, 0x4a63e7, false); this.t('tacH', 10, 366, T.tactic, 8, COL.blau); this.t('tacN', 10, 380, T.formations[tm0.formation].toUpperCase().slice(0, 12), 8, COL.blanc);
    this.boto(BOTONS.pau, 0x888cb0, false); this.t('pauT', 304, 373, T.pause, 8, COL.blanc, 0.5);
    const teva = state.ball.carrier === cc && cc && rivalProper(cc) && dist(rivalProper(cc), cc) < 5, rival = c && c.team === 1 && cc && dist(c, cc) < 5;
    this.boto(BOTONS.act, 0xff5470, !!(teva || rival));
    this.t('act1', 56, 576, 'ACCIÓ /', 8, COL.blanc, 0.5); this.t('act2', 56, 596, 'PAUSA', 8, COL.groc, 0.5); this.t('act3', 56, 616, '[ESPAI]', 8, COL.gris, 0.5);
    if (cc) {
      finestra(g, 4, 394, 104, 148);
      g.fillStyle(hexN(tm0.kit.shirt), 1); g.fillRect(6, 396, 100, 3);
      this.t('cNom', 10, 412, `${cc.name.toUpperCase()} #${cc.number}`, 8, COL.groc); this.t('cNum', -80, -80, '');
      this.t('cRol', 10, 428, T.roles[cc.role].toUpperCase().slice(0, 12), 8, COL.gris);
      this.t('cEn', 10, 448, T.energy.toUpperCase(), 8, COL.blau); barra(g, 10, 458, 92, 8, cc.stamina / cc.maxStamina);
      this.t('cEn2', 10, 478, `${Math.round(cc.stamina)}/${cc.maxStamina}`, 8, COL.blanc);
      this.t('cSt', 10, 498, cc.personality.slice(0, 11), 8, COL.gris); this.t('cEq', 10, 514, cc.stick.name.replace('Canya de ', '').toUpperCase(), 8, COL.gris); this.t('cEq2', 10, 528, cc.skates.name.replace('Rodes ', '').toUpperCase(), 8, COL.gris);
    } else for (const id of ['cNom', 'cNum', 'cRol', 'cEn', 'cEn2', 'cSt', 'cEq', 'cEq2']) this.t(id, -80, -80, '');
    finestra(g, 252, 394, 104, 150);
    this.t('fT', 258, 410, T.fouls, 8, COL.groc);
    [tm0, tm1].forEach((tm: any, i: number) => {
      const yy = 436 + i * 32, ob = proximaFalta(tm.fouls), cal = ob - tm.fouls <= 1;
      g.fillStyle(hexN(tm.kit.shirt), 1); g.fillRect(258, yy - 8, 6, 16); g.lineStyle(1, 0x000000, 1); g.strokeRect(258, yy - 8, 6, 16);
      this.t('fN' + i, 270, yy - 6, tm.name.toUpperCase().slice(0, 9), 8, COL.gris);
      this.t('fV' + i, 270, yy + 8, `${tm.fouls}/${ob}`, 8, cal && Math.floor(state.t * 6) % 2 ? COL.roig : COL.blanc);
    });
    const pp = equipPowerPlay();
    if (pp >= 0) { g.fillStyle(0xff4d5e, 1); g.fillRect(258, 472, 92, 14); this.t('pp', 304, 479, '4v3 PP', 8, COL.blanc, 0.5); } else this.t('pp', -80, -80, '');
    const sus = [...tm0.players, ...tm1.players].filter((p: any) => p.out).length;
    this.t('sus', 258, 506, sus ? `${sus} ${T.suspes.toUpperCase()}` : '', 8, COL.groc);
    this.t('bol', 258, 524, T.possession + ':', 8, COL.gris); this.t('bol2', 258, 536, c ? state.teams[c.team].name.toUpperCase().slice(0, 12) : '-', 8, COL.blanc);
  }
  amagaTextos(): void { for (const t of this.txt.values()) t.setVisible(false); }
}
