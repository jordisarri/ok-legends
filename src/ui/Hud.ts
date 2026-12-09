// Marcador estil Captain Tsubasa: el resultat dalt a l'esquerra i el rellotge dalt a la dreta, en
// xifres blanques amb contorn, i el nom dels equips a sota. Té la seva càmera per ser sempre a sobre.
import * as Phaser from 'phaser';
import { COL, W, MARGE, BARRA_Y, BAIX_Y, estilText, posaCamera } from './Estil';
import { state } from '../core/rt';
import { TSUBASA } from '../look';
import { equipPowerPlay } from '../core/MatchEngine';
import { T } from '../i18n/ca';
import { proximaFalta } from './BottomRadarView';

export class Hud {
  readonly cam: Phaser.Cameras.Scene2D.Camera;
  private score: Phaser.GameObjects.Text; private clock: Phaser.GameObjects.Text; private part: Phaser.GameObjects.Text;
  private n0: Phaser.GameObjects.Text; private n1: Phaser.GameObjects.Text; private pp: Phaser.GameObjects.Text; private f0: Phaser.GameObjects.Text; private f1: Phaser.GameObjects.Text; private frz: Phaser.GameObjects.Text;
  private g: Phaser.GameObjects.Graphics;
  private punch = 0; private ultim = '';

  constructor(scene: Phaser.Scene) {
    this.cam = scene.cameras.add(0, 0, 10, 10); posaCamera(this.cam, 0, BARRA_Y, W, BAIX_Y - BARRA_Y, 0, 0); // franja petita sota l'acció: el marcador no tapa res
    this.g = scene.add.graphics().setDepth(900);
    const f = (x: number, y: number, mida: number, col: string, ox: number): Phaser.GameObjects.Text => scene.add.text(x, y, '', estilText(mida, col, { strokeThickness: 3 })).setOrigin(ox, 0).setDepth(910);
    this.n0 = f(MARGE, 1, 8, COL.blanc, 0); this.score = f(W / 2, 0, 11, COL.blanc, 0.5); this.n1 = f(W - MARGE, 1, 8, COL.blau, 1);
    this.part = f(MARGE, 18, 7, COL.groc, 0); this.clock = f(W / 2, 17, 9, COL.blanc, 0.5); this.frz = f(W - MARGE, 18, 7, COL.blau, 1);
    this.pp = f(W / 2, 27, 7, COL.roig, 0.5);
    this.f0 = f(W / 2 - 62, 18, 7, COL.gris, 0.5); this.f1 = f(W / 2 + 62, 18, 7, COL.gris, 0.5);   // faltes per equip (fora del quadre del jugador)
  }
  cop(): void { this.punch = 1; }
  actualitza(dt: number): void {
    const [a, b] = state.score, sec = Math.max(0, Math.ceil(state.golden ? state.goldenT : state.clock));
    const s = `${String(a).padStart(2, '0')}-${String(b).padStart(2, '0')}`;
    if (s !== this.ultim) { this.score.setText(s); this.ultim = s; }
    this.punch *= Math.pow(0.003, dt); this.score.setScale(1 + 0.3 * this.punch);
    const pol = !state.golden && sec <= 10 && state.mode === 'PATINATGE';
    this.clock.setText(`${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`).setColor(pol && Math.floor(state.t * 8) % 2 ? COL.roig : COL.blanc);
    this.part.setText(state.golden ? T.golden : (state.half === 1 ? T.half1 : T.half2));
    this.n0.setText(state.teams[0].name.toUpperCase().slice(0, 14)); this.n1.setText(state.teams[1].name.toUpperCase().slice(0, 13));
    const c = state.ctrl; this.frz.setText(c ? `FRZ ${Math.round(c.stamina)}` : '').setColor(c && c.stamina < 100 ? COL.roig : COL.blau);
    const [t0, t1] = state.teams; this.f0.setText(`${T.fouls.toLowerCase()} ${t0.fouls}/${proximaFalta(t0.fouls)}`); this.f1.setText(`${T.fouls.toLowerCase()} ${t1.fouls}/${proximaFalta(t1.fouls)}`);
    this.pp.setText(equipPowerPlay() >= 0 && Math.floor(state.t * 4) % 2 ? T.powerPlay : '');
    this.g.clear(); this.g.fillStyle(TSUBASA ? 0x000000 : 0x070a1c, 1); this.g.fillRect(0, 0, W, BAIX_Y - BARRA_Y); this.g.fillStyle(0xffffff, 0.18); this.g.fillRect(0, 0, W, 1);
    // esperit d'equip: una barra fina sota cada nom; encesa (les jugades amb bonus) batega en groc
    for (const [i, tm] of [t0, t1].entries()) {
      const w = 64, x = i === 0 ? MARGE : W - MARGE - w, y = 13, ences = (tm.esperitJugades || 0) > 0, f = ences ? 1 : (tm.esperit || 0) / 100;
      this.g.fillStyle(0xffffff, 0.16); this.g.fillRect(x, y, w, 3);
      this.g.fillStyle(ences ? (Math.floor(state.t * 8) % 2 ? 0xffe14a : 0xff8a1f) : 0xff8a1f, 1); this.g.fillRect(i === 0 ? x : x + w * (1 - f), y, w * f, 3);
    }
  }
}
