// Marcador estil Captain Tsubasa: el resultat dalt a l'esquerra i el rellotge dalt a la dreta, en
// xifres blanques amb contorn, i el nom dels equips a sota. Té la seva càmera per ser sempre a sobre.
import * as Phaser from 'phaser';
import { COL, W, MARGE, estilText, posaCamera } from './Estil';
import { state } from '../core/rt';
import { equipPowerPlay } from '../core/MatchEngine';
import { T } from '../i18n/ca';

export class Hud {
  readonly cam: Phaser.Cameras.Scene2D.Camera;
  private score: Phaser.GameObjects.Text; private clock: Phaser.GameObjects.Text; private part: Phaser.GameObjects.Text;
  private n0: Phaser.GameObjects.Text; private n1: Phaser.GameObjects.Text; private pp: Phaser.GameObjects.Text; private frz: Phaser.GameObjects.Text;
  private g: Phaser.GameObjects.Graphics;
  private punch = 0; private ultim = '';

  constructor(scene: Phaser.Scene) {
    this.cam = scene.cameras.add(0, 0, 10, 10); posaCamera(this.cam, 0, 0, W, 76, 0, 0);
    this.g = scene.add.graphics().setDepth(900);
    this.score = scene.add.text(MARGE, 14, '00-00', estilText(16, COL.blanc, { strokeThickness: 5 })).setDepth(910);
    this.clock = scene.add.text(W - MARGE, 14, '03:00', estilText(16, COL.blanc, { strokeThickness: 5 })).setOrigin(1, 0).setDepth(910);
    this.part = scene.add.text(W / 2, 18, '', estilText(8, COL.groc)).setOrigin(0.5, 0).setDepth(910);
    this.n0 = scene.add.text(MARGE, 52, '', estilText(8, COL.blanc)).setDepth(910);
    this.n1 = scene.add.text(W - MARGE, 52, '', estilText(8, COL.blau)).setOrigin(1, 0).setDepth(910);
    this.frz = scene.add.text(W / 2, 36, '', estilText(8, COL.blau)).setOrigin(0.5, 0).setDepth(910);
    this.pp = scene.add.text(W / 2, 54, '', estilText(8, COL.roig)).setOrigin(0.5, 0).setDepth(910);
  }
  cop(): void { this.punch = 1; }
  actualitza(dt: number): void {
    const [a, b] = state.score, sec = Math.max(0, Math.ceil(state.golden ? state.goldenT : state.clock));
    const s = `${String(a).padStart(2, '0')}-${String(b).padStart(2, '0')}`;
    if (s !== this.ultim) { this.score.setText(s); this.ultim = s; }
    this.punch *= Math.pow(0.003, dt); this.score.setScale(1 + 0.4 * this.punch);
    const pol = !state.golden && sec <= 10 && state.mode === 'PATINATGE';
    this.clock.setText(`${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`).setColor(pol && Math.floor(state.t * 8) % 2 ? COL.roig : COL.blanc);
    this.part.setText(state.golden ? T.golden : (state.half === 1 ? T.half1 : T.half2));
    this.n0.setText(state.teams[0].name.toUpperCase().slice(0, 14)); this.n1.setText(state.teams[1].name.toUpperCase().slice(0, 13));
    const c = state.ctrl; this.frz.setText(c ? `FRZ ${Math.round(c.stamina)}` : '').setColor(c && c.stamina < 100 ? COL.roig : COL.blau);
    this.pp.setText(equipPowerPlay() >= 0 && Math.floor(state.t * 4) % 2 ? T.powerPlay : '');
    this.g.clear(); this.g.fillGradientStyle(0x0a0f24, 0x0a0f24, 0x0a0f24, 0x0a0f24, 0.85, 0.85, 0, 0); this.g.fillRect(0, 0, W, 78);
  }
}
