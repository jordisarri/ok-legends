// Marcador estil manga esportiu, a la franja de 36 px sota l'acció: a l'esquerra l'equip de l'usuari
// (etiqueta del color de la samarreta, nom, esperit i faltes), al centre una placa inclinada amb el resultat i el
// rellotge, i a la dreta el rival. Té la seva càmera per ser sempre a sobre. Només dibuixa: no decideix res.
import * as Phaser from 'phaser';
import { COL, W, MARGE, BARRA_Y, BAIX_Y, PAL, estilUI, franja, barreja, posaCamera, clampN, fp, sp } from './Estil';
import { state, tune } from '../core/rt';
import { equipPowerPlay } from '../core/MatchEngine';
import { T } from '../i18n/ca';
import { proximaFalta } from './BottomRadarView';

const HEX = (s: string): number => parseInt(s.replace('#', ''), 16);
const PLACA = { x: 112, w: 136 };   // placa central del marcador

export class Hud {
  readonly cam: Phaser.Cameras.Scene2D.Camera;
  private score: Phaser.GameObjects.Text; private clock: Phaser.GameObjects.Text; private part: Phaser.GameObjects.Text;
  private n0: Phaser.GameObjects.Text; private n1: Phaser.GameObjects.Text; private f0: Phaser.GameObjects.Text; private f1: Phaser.GameObjects.Text;
  private g: Phaser.GameObjects.Graphics;
  private punch = 0; private ultim = '';

  constructor(scene: Phaser.Scene) {
    this.cam = scene.cameras.add(0, 0, 10, 10); posaCamera(this.cam, 0, BARRA_Y, W, BAIX_Y - BARRA_Y, 0, 0); // franja petita sota l'acció: el marcador no tapa res
    this.g = scene.add.graphics().setDepth(900);
    const f = (px: number, col: string, ox: number, extra: any = {}): Phaser.GameObjects.Text => scene.add.text(0, 0, '', estilUI(px, col, extra)).setOrigin(ox, 0.5).setDepth(910);
    this.n0 = f(14, COL.blanc, 0); this.n1 = f(14, COL.blau, 1);
    this.score = f(22, COL.blanc, 0.5, { strokeThickness: 4 }); this.clock = f(12, COL.blanc, 0, { strokeThickness: 3 }); this.part = f(10, COL.groc, 1);
    this.f0 = f(9, COL.gris, 0); this.f1 = f(9, COL.gris, 1);
  }
  /** Pic d'escala del resultat quan hi ha gol. */
  cop(): void { this.punch = 1; }
  actualitza(dt: number): void {
    const [a, b] = state.score, sec = Math.max(0, Math.ceil(state.golden ? state.goldenT : state.clock)), t = state.t, [t0, t1] = state.teams;
    const s = `${String(a).padStart(2, '0')}-${String(b).padStart(2, '0')}`;
    if (s !== this.ultim) { this.score.setText(s); this.ultim = s; }
    this.punch *= Math.pow(0.003, dt); this.score.setScale(1 + 0.3 * this.punch);
    const pol = !state.golden && sec <= 10 && state.mode === 'PATINATGE', roig = pol && Math.floor(t * 8) % 2 === 1, pp = equipPowerPlay() >= 0 && Math.floor(t * 4) % 2 === 1;
    this.clock.setText(`${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`).setColor(roig ? COL.roig : COL.blanc);
    this.part.setText(pp ? T.powerPlay : (state.golden ? T.golden : (state.half === 1 ? T.half1 : T.half2))).setColor(pp ? COL.roig : COL.groc);
    this.n0.setText(t0.name.toUpperCase().slice(0, 14)); this.n1.setText(t1.name.toUpperCase().slice(0, 13));
    this.f0.setText(`${T.fouls} ${t0.fouls}/${proximaFalta(t0.fouls)}`); this.f1.setText(`${T.fouls} ${t1.fouls}/${proximaFalta(t1.fouls)}`);

    const g = this.g; g.clear(); const alt = BAIX_Y - BARRA_Y, cx = W / 2;
    // fons de la franja: negre amb degradat suau i filet de llum a dalt
    g.fillGradientStyle(0x0b1030, 0x0b1030, 0x02030a, 0x02030a, 1); g.fillRect(0, 0, W, alt); g.fillStyle(0xffffff, 0.22); g.fillRect(0, 0, W, 1);
    // placa central inclinada: marcador a dalt, rellotge i part a baix
    franja(g, PLACA.x - 2, 0, PLACA.w + 4, alt - 1, 0xffffff, 0.9, 8);
    franja(g, PLACA.x, 1, PLACA.w, alt - 3, 0x070b20, 1, 8);
    g.fillStyle(0x101a42, 1); fp(g, [{ x: PLACA.x + 8, y: 1 }, { x: PLACA.x + PLACA.w, y: 1 }, { x: PLACA.x + PLACA.w - 2, y: 14 }, { x: PLACA.x + 3, y: 14 }], true);
    this.score.setPosition(cx, 12);
    this.clock.setPosition(PLACA.x + 22, 27); this.part.setPosition(PLACA.x + PLACA.w - 12, 27);
    g.fillStyle(roig ? PAL.roig : PAL.groc, 0.9); g.fillRect(cx - 12, 21, 1, 12);   // separador fi entre el rellotge i la part
    // blocs d'equip: etiqueta inclinada del color de la samarreta, nom, barra d'esperit i faltes (punts fins al proper lliure directe)
    for (const [i, tm] of [t0, t1].entries()) {
      const dreta = i === 1, kit = HEX(tm.kit.shirt), x0 = dreta ? W - MARGE : MARGE;
      const w = 74, bx = dreta ? x0 - w : x0, ences = (tm.esperitJugades || 0) > 0, fe = ences ? 1 : clampN((tm.esperit || 0) / 100, 0, 1);
      const tx = dreta ? x0 - 4 : x0 - 1; franja(g, tx - 1, 3, 7, 13, 0xffffff, 0.9, 2); franja(g, tx, 4, 5, 11, kit, 1, 2);   // etiqueta inclinada del color de l'equip
      // esperit: ranura fina amb degradat taronja (bateg groc quan hi ha bonus)
      const senseEsperit = i === 0 && state.historia && !state.historia.esperit;   // capítols 1-5: l'Alpicat encara no té esperit d'equip
      if (!senseEsperit) {
      g.fillStyle(0x000000, 0.7); g.fillRect(bx, 18, w, 4); g.fillStyle(0xffffff, 0.14); g.fillRect(bx + 0.5, 18.5, w - 1, 3);
      const col = ences ? (Math.floor(t * 8) % 2 ? PAL.groc : PAL.taronja) : PAL.taronja, fw = (w - 1) * fe;
      g.fillStyle(barreja(col, 0xffffff, 0.15), 1); g.fillRect(dreta ? bx + w - 0.5 - fw : bx + 0.5, 18.5, fw, 3); g.fillStyle(0xffffff, 0.3); g.fillRect(dreta ? bx + w - 0.5 - fw : bx + 0.5, 18.5, fw, 1);
      }
      // faltes: punts (omplerts en vermell) fins al proper lliure directe
      const prox = proximaFalta(tm.fouls), base = prox - (prox === tune.free_hit_from ? tune.free_hit_from : tune.free_hit_every), n = Math.max(1, prox - base), plens = clampN(tm.fouls - base, 0, n);
      for (let k = 0; k < n; k++) {
        const px = dreta ? x0 - 3 - k * 8 : x0 + 3 + k * 8, ple = k < plens;
        g.fillStyle(ple ? PAL.roig : 0x232a55, 1); fp(g, [{ x: px, y: 26 }, { x: px + 3.5, y: 29.5 }, { x: px, y: 33 }, { x: px - 3.5, y: 29.5 }], true);
        g.lineStyle(1, ple ? 0xffffff : 0x6f77a0, 1); sp(g, [{ x: px, y: 26 }, { x: px + 3.5, y: 29.5 }, { x: px, y: 33 }, { x: px - 3.5, y: 29.5 }], true);
      }
      (dreta ? this.f1 : this.f0).setPosition(dreta ? x0 - n * 8 - 4 : x0 + n * 8 + 4, 29.5);
    }
    this.n0.setPosition(MARGE + 9, 9.5); this.n1.setPosition(W - MARGE - 9, 9.5);
  }
}
