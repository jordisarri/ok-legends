// Meitat inferior en patinatge: radar tàctic 2:1 de la pista amb fitxes numerades, targeta del jugador
// que controles, botons i marcador de faltes. Tot vectorial i esquemàtic (estil manga esportiu).
import * as Phaser from 'phaser';
import { COL, estilText, finestra, barra, Z } from './Estil';
import { state, tune } from '../core/rt';
import { equipPowerPlay, rivalProper, dist } from '../core/MatchEngine';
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
  mostra(v: boolean): void { this.visible = v; this.g.setVisible(v); if (!v) this.amagaTextos(); }
  amagaTextos(): void { for (const t of this.txt.values()) t.setVisible(false); }

  private t(id: string, x: number, y: number, s: string, mida = 8, col: string = COL.blanc, ox = 0, oy = 0.5): void {
    let o = this.txt.get(id);
    if (!o) { o = this.scene.add.text(0, 0, '', estilText(mida, col)).setDepth(60); this.txt.set(id, o); }
    if ((o as any)._k !== s + col) { o.setText(s); o.setColor(col); (o as any)._k = s + col; }
    o.setPosition(x, y).setOrigin(ox, oy).setVisible(s !== '');
  }
  private boto(b: { id: string; x: number; y: number; w: number; h: number }, accent: number, pols: boolean): void {
    const dy = (this.press[b.id] || 0) > 0.4 ? 1 : 0;
    finestra(this.g, b.x, b.y + dy, b.w, b.h, pols && Math.floor(state.t * 6) % 2 ? 0xffe14a : accent);
  }

  /** Dibuixa el radar i les targetes (cada fotograma). */
  dibuixa(atenua = 0): void {
    if (!this.visible) return;
    const g = this.g; g.clear();
    for (const k in this.press) this.press[k] = Math.max(0, this.press[k] - 0.1);
    g.fillStyle(0x070a24, 1); g.fillRect(0, 352, 360, 288);
    const sup = SUPERFICIES[PISTA_ACTUAL.superficie], { x, y, w, h, k } = RADAR;
    // radar: tanca arrodonida, parquet amb franges i marques oficials (mig, cercle, àrees 9 x 5,40, punts de 5,40 i 7,40)
    g.fillStyle(0x000000, 0.45); g.fillRoundedRect(x - 4, y - 2, w + 8, h + 8, 14);
    g.fillStyle(hexN(sup.tanca.fusta), 1); g.fillRoundedRect(x - 5, y - 5, w + 10, h + 10, 14);
    g.fillStyle(hexN(sup.terra.a), 1); g.fillRoundedRect(x, y, w, h, 10);
    g.fillStyle(hexN(sup.terra.b), 0.55); for (let i = 0; i < 20; i += 2) g.fillRect(x + i * k, y + 8, k, h - 16);
    g.lineStyle(1.5, 0xffffff, 0.95);
    g.lineBetween(x, y + h / 2, x + w, y + h / 2); g.strokeCircle(x + w / 2, y + h / 2, 3 * k);
    for (const dalt of [true, false]) {
      const gl = dalt ? y + 3 * k : y + 37 * k, s = dalt ? 1 : -1;
      g.strokeRect(x + 5.5 * k, dalt ? gl : gl - 5.4 * k, 9 * k, 5.4 * k); g.lineBetween(x, gl, x + w, gl);
      g.beginPath(); g.arc(x + w / 2, gl, 3 * k, dalt ? 0 : Math.PI, dalt ? Math.PI : Math.PI * 2); g.strokePath();
      g.fillStyle(0xffffff, 1); g.fillCircle(x + w / 2, gl + s * 5.4 * k, 2); g.fillRect(x + w / 2 - 4, gl + s * 7.4 * k - 0.5, 8, 1.2);
      g.fillStyle(0xff4d5e, 0.9); g.fillRoundedRect(x + (10 - 0.85) * k, dalt ? gl - 0.9 * k : gl, 1.7 * k, 0.9 * k, 1.5);
    }
    const b = state.ball, c = b.carrier;
    if (c && !c.keeper && state.mode === 'PATINATGE') { // zona d'enfrontament i avís de perill
      const q = ptRadar(c.x, c.y), o = rivalProper(c), prop = o ? dist(o, c) : 99, pe = prop < tune.duel_radius * 2.4;
      g.lineStyle(1.5, pe ? (Math.floor(state.t * 8) % 2 ? 0xff5050 : 0xffd23f) : 0xffffff, pe ? 1 : 0.4); g.strokeCircle(q.x, q.y, tune.duel_radius * k);
      this.t('alerta', q.x + 12, q.y - 14, pe && c.team === 0 ? '!' : '', 16, COL.groc, 0.5, 0.5);
    } else this.t('alerta', -50, -50, '');
    if (state.target && state.ctrl) { const q = ptRadar(state.target.x, state.target.y), r = 4 + (Math.floor(state.t * 6) % 2) * 1.5; g.lineStyle(1.5, 0x35c4ff, 1); g.strokeCircle(q.x, q.y, r); g.lineBetween(q.x - r - 2, q.y, q.x + r + 2, q.y); g.lineBetween(q.x, q.y - r - 2, q.x, q.y + r + 2); }
    if (!b.carrier && b.recv) { const a = ptRadar(b.x, b.y), z = ptRadar(b.recv.x, b.recv.y); g.lineStyle(1.5, 0x5ee08a, 0.9); g.lineBetween(a.x, a.y, z.x, z.y); }
    // jugadors: fitxes rodones amb el color de l'equip i el número (el porter amb proteccions blanques)
    let n = 0;
    for (const p of state.players) {
      if (p.out || p.bench) { this.t('n' + p.id, -50, -50, ''); continue; }
      const q = ptRadar(p.x, p.y), kit = state.teams[p.team].kit, ctl = p === state.ctrl && state.mode === 'PATINATGE';
      if (ctl) { g.lineStyle(2, 0x35c4ff, 1); g.strokeCircle(q.x, q.y, 10 + (Math.floor(state.t * 6) % 2)); g.fillStyle(0x35c4ff, 1); g.fillTriangle(q.x, q.y - 13, q.x - 4, q.y - 19, q.x + 4, q.y - 19); }
      g.fillStyle(0x000000, 0.4); g.fillCircle(q.x + 1, q.y + 2, 7);
      g.fillStyle(hexN(p.keeper ? kit.keeper : kit.shirt), 1); g.fillCircle(q.x, q.y, 6.6); g.lineStyle(1.5, 0xffffff, 1); g.strokeCircle(q.x, q.y, 6.6);
      const ang = p.hd; g.fillStyle(0xffffff, 1); g.fillCircle(q.x + Math.cos(ang) * 8, q.y + Math.sin(ang) * 8, 1.6);
      if (p.stun > 0 && Math.floor(state.t * 10) % 2) { g.fillStyle(0xffe14a, 1); g.fillCircle(q.x - 4, q.y - 10, 1.4); g.fillCircle(q.x + 4, q.y - 10, 1.4); }
      const clar = kit.shirt === '#f4f1ea' || p.keeper;
      this.t('n' + p.id, q.x, q.y + 0.5, String(p.number), 7, clar ? '#14121f' : '#ffffff', 0.5, 0.5); const tx = this.txt.get('n' + p.id)!; tx.setStyle(estilText(7, clar ? '#14121f' : '#ffffff', { strokeThickness: 0, fontSize: '10px' })); n++;
    }
    void n;
    const pb = ptRadar(b.x, b.y); g.fillStyle(0x000000, 1); g.fillCircle(pb.x, pb.y, 3.4); g.fillStyle(0xffffff, 0.5); g.fillCircle(pb.x - 1, pb.y - 1, 0.9);
    if (atenua > 0) { g.fillStyle(0x070a24, atenua); g.fillRect(0, 352, 360, 288); }
    if (state.mode !== 'PATINATGE') { for (const [id, t] of this.txt) if (!id.startsWith('n')) t.setVisible(false); return; }

    // botons i targetes
    const tm0 = state.teams[0], tm1 = state.teams[1], cc = state.ctrl;
    this.boto(BOTONS.tac, 0x4a63e7, false); this.t('tacH', 11, 367, T.tactic, 7, COL.blau); this.t('tacN', 11, 380, T.formations[tm0.formation].toUpperCase(), 7, COL.blanc);
    this.boto(BOTONS.pau, 0x8890c0, false); this.t('pauT', 304, 373, T.pause, 8, COL.blanc, 0.5);
    const teva = state.ball.carrier === cc && cc && rivalProper(cc) && dist(rivalProper(cc), cc) < 5, rival = c && c.team === 1 && cc && dist(c, cc) < 5;
    this.boto(BOTONS.act, 0xff5470, !!(teva || rival));
    this.t('act1', 56, 580, 'ACCIÓ /', 8, COL.blanc, 0.5); this.t('act2', 56, 600, 'PAUSA', 8, COL.groc, 0.5); this.t('act3', 56, 620, '[ESPAI]', 7, COL.gris, 0.5);
    if (cc) {
      finestra(g, 4, 394, 104, 148, hexN(tm0.kit.shirt));
      this.t('cNom', 12, 412, `${cc.name.toUpperCase()} #${cc.number}`, 8, COL.groc); this.t('cRol', 12, 428, T.roles[cc.role].toUpperCase(), 7, COL.gris);
      this.t('cEn', 12, 448, T.energy.toUpperCase(), 7, COL.blau); barra(g, 12, 456, 88, 8, cc.stamina / cc.maxStamina);
      this.t('cEn2', 12, 478, `${Math.round(cc.stamina)}/${cc.maxStamina}`, 7, COL.blanc);
      this.t('cSt', 12, 498, cc.personality, 7, COL.gris); this.t('cEq', 12, 514, cc.stick.name.replace('Canya de ', '').toUpperCase(), 7, COL.gris); this.t('cEq2', 12, 528, cc.skates.name.replace('Rodes ', '').toUpperCase(), 7, COL.gris);
    } else for (const id of ['cNom', 'cRol', 'cEn', 'cEn2', 'cSt', 'cEq', 'cEq2']) this.t(id, -80, -80, '');
    finestra(g, 252, 394, 104, 150, 0xffd23f);
    this.t('fT', 260, 410, T.fouls, 8, COL.groc);
    [tm0, tm1].forEach((tm: any, i: number) => {
      const yy = 438 + i * 32, ob = proximaFalta(tm.fouls), cal = ob - tm.fouls <= 1;
      g.fillStyle(hexN(tm.kit.shirt), 1); g.fillRoundedRect(260, yy - 9, 7, 18, 2); g.lineStyle(1, 0xffffff, 0.8); g.strokeRoundedRect(260, yy - 9, 7, 18, 2);
      this.t('fN' + i, 272, yy - 6, tm.name.toUpperCase().slice(0, 13), 7, COL.gris);
      this.t('fV' + i, 272, yy + 8, `${tm.fouls} / ${ob}`, 8, cal && Math.floor(state.t * 6) % 2 ? COL.roig : COL.blanc);
    });
    const pp = equipPowerPlay();
    if (pp >= 0) { g.fillStyle(0xff4d5e, 1); g.fillRoundedRect(260, 474, 88, 16, 8); this.t('pp', 304, 482, 'POWER PLAY', 7, COL.blanc, 0.5); } else this.t('pp', -80, -80, '');
    const sus = [...tm0.players, ...tm1.players].filter((p: any) => p.out).length;
    this.t('sus', 260, 506, sus ? `${sus} ${T.suspes.toUpperCase()}` : '', 7, COL.groc);
    this.t('bol', 260, 522, T.possession.toUpperCase() + ':', 7, COL.gris); this.t('bol2', 260, 535, c ? state.teams[c.team].name.toUpperCase().slice(0, 14) : '-', 7, COL.blanc);
  }
}
void Z;
