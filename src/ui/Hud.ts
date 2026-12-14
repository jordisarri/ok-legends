// Marcador del pavelló, a la franja de 36 px sota l'acció: a l'esquerra l'equip de l'usuari (etiqueta del color de la
// samarreta, nom, esperit i faltes), al centre dues plaques crema amb els gols i el rellotge entremig, i a la dreta el rival
// (estil «la tanca del pavelló», ui/Fusta.ts). Té la seva càmera per ser sempre a sobre. Només dibuixa: no decideix res.
import * as Phaser from 'phaser';
import { COL, W, MARGE, BARRA_Y, BAIX_Y, FONT_TITOL, estilUI, posaCamera, clampN } from './Estil';
import { FUSTA, placa, solc } from './Fusta';
import { state, tune } from '../core/rt';
import { equipPowerPlay } from '../core/MatchEngine';
import { T } from '../i18n/ca';
import { proximaFalta } from './BottomRadarView';

const HEX = (s: string): number => parseInt(s.replace('#', ''), 16);

export class Hud {
  readonly cam: Phaser.Cameras.Scene2D.Camera;
  private score: Phaser.GameObjects.Text; private gol0: Phaser.GameObjects.Text; private gol1: Phaser.GameObjects.Text; private clock: Phaser.GameObjects.Text; private part: Phaser.GameObjects.Text;
  private n0: Phaser.GameObjects.Text; private n1: Phaser.GameObjects.Text; private f0: Phaser.GameObjects.Text; private f1: Phaser.GameObjects.Text;
  private g: Phaser.GameObjects.Graphics;
  private punch = 0; private ultim = '';

  constructor(scene: Phaser.Scene) {
    this.cam = scene.cameras.add(0, 0, 10, 10); posaCamera(this.cam, 0, BARRA_Y, W, BAIX_Y - BARRA_Y, 0, 0); // franja petita sota l'acció: el marcador no tapa res
    this.g = scene.add.graphics().setDepth(900);
    const f = (px: number, col: string, ox: number, extra: any = {}): Phaser.GameObjects.Text => scene.add.text(0, 0, '', estilUI(px, col, extra)).setOrigin(ox, 0.5).setDepth(910);
    const tit = { fontFamily: FONT_TITOL, strokeThickness: 3 }, plac = { fontFamily: FONT_TITOL, strokeThickness: 0, shadow: { offsetX: 0, offsetY: 0, color: '#0000', blur: 0 } };
    this.n0 = f(12, COL.blanc, 0, tit); this.n1 = f(12, COL.blanc, 1, tit);
    this.score = f(22, COL.blanc, 0.5, { strokeThickness: 4 }).setVisible(false);   // es manté per al pic del gol; els números són a les plaques
    this.gol0 = f(19, '#2a1d12', 0.5, plac); this.gol1 = f(19, '#2a1d12', 0.5, plac); this.clock = f(16, COL.blanc, 0, { strokeThickness: 3 }); this.part = f(13, COL.groc, 1);
    this.f0 = f(13, COL.blanc, 0); this.f1 = f(13, COL.blanc, 1);   // les faltes s'han de llegir al mòbil: mida gran i blanc
  }
  /** Pic d'escala del resultat quan hi ha gol. */
  cop(): void { this.punch = 1; }
  actualitza(dt: number): void {
    const [a, b] = state.score, sec = Math.max(0, Math.ceil(state.golden ? state.goldenT : state.clock)), t = state.t, [t0, t1] = state.teams;
    const s = `${String(a).padStart(2, '0')}-${String(b).padStart(2, '0')}`;
    if (s !== this.ultim) { this.score.setText(s); this.gol0.setText(String(a)); this.gol1.setText(String(b)); this.ultim = s; }
    this.punch *= Math.pow(0.003, dt); this.gol0.setScale(1 + 0.3 * this.punch); this.gol1.setScale(1 + 0.3 * this.punch);
    const pol = !state.golden && sec <= 10 && state.mode === 'PATINATGE', roig = pol && Math.floor(t * 8) % 2 === 1, pp = equipPowerPlay() >= 0 && Math.floor(t * 4) % 2 === 1;
    this.clock.setText(`${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`).setColor(roig ? COL.roig : COL.blanc);
    this.part.setText(pp ? T.powerPlay : (state.golden ? T.golden : (state.half === 1 ? T.half1 : T.half2))).setColor(pp ? COL.roig : COL.groc);
    this.n0.setText(t0.name.slice(0, 13)); this.n1.setText(t1.name.slice(0, 12));
    this.f0.setText(`${T.fouls} ${t0.fouls}/${proximaFalta(t0.fouls)}`); this.f1.setText(`${T.fouls} ${t1.fouls}/${proximaFalta(t1.fouls)}`);

    const g = this.g; g.clear(); const alt = BAIX_Y - BARRA_Y, cx = W / 2;
    // fons de la franja: el marcador del pavelló, una caixa fosca amb el cantell de fusta a baix
    g.fillStyle(0x1d1b19, 1); g.fillRect(0, 0, W, alt); g.fillStyle(FUSTA.vora, 1); g.fillRect(0, alt - 3, W, 3); g.fillStyle(0xffffff, 0.08); g.fillRect(0, 0, W, 1);
    // dues plaques crema amb els gols i el rellotge entremig (vermell als últims segons)
    placa(g, cx - 51, 3, 28, 27); placa(g, cx + 23, 3, 28, 27);   // plaques una mica separades: el rellotge i la part, grans, hi caben entremig
    this.gol0.setPosition(cx - 37, 16); this.gol1.setPosition(cx + 37, 16);
    this.clock.setOrigin(0.5, 0.5).setPosition(cx, 10.5); this.part.setOrigin(0.5, 0.5).setPosition(cx, 27);
    this.part.setScale(Math.min(1, 44 / Math.max(1, this.part.width)));   // «Superioritat» o «Gol d'or» s'encongeixen per no tocar les plaques
    // blocs d'equip: etiqueta inclinada del color de la samarreta, nom, barra d'esperit i faltes (punts fins al proper lliure directe)
    for (const [i, tm] of [t0, t1].entries()) {
      const dreta = i === 1, kit = HEX(tm.kit.shirt), x0 = dreta ? W - MARGE : MARGE;
      const w = 74, bx = dreta ? x0 - w : x0, ences = (tm.esperitJugades || 0) > 0, fe = ences ? 1 : clampN((tm.esperit || 0) / 100, 0, 1);
      const tx = dreta ? x0 - 4 : x0 - 1; g.fillStyle(FUSTA.crema, 0.9); g.fillRect(tx - 1, 3, 7, 13); g.fillStyle(kit, 1); g.fillRect(tx, 4, 5, 11);   // etiqueta del color de l'equip
      // esperit: ranura fina amb degradat taronja (bateg groc quan hi ha bonus)
      const senseEsperit = i === 0 && state.historia && !state.historia.esperit;   // capítols 1-5: l'Alpicat encara no té esperit d'equip
      if (!senseEsperit) {
      const col = ences ? (Math.floor(t * 8) % 2 ? 0xffd23f : 0xd0802a) : 0xd0802a;
      solc(g, bx, 18, w, 5, fe, col);
      }
      // faltes: punts (omplerts en vermell) fins al proper lliure directe
      const prox = proximaFalta(tm.fouls), base = prox - (prox === tune.free_hit_from ? tune.free_hit_from : tune.free_hit_every), n = Math.max(1, prox - base), plens = clampN(tm.fouls - base, 0, n);
      for (let k = 0; k < n; k++) {
        const px = dreta ? x0 - 3 - k * 8 : x0 + 3 + k * 8, ple = k < plens;
        g.fillStyle(ple ? 0xc8312c : 0x3a2c20, 1); g.fillCircle(px, 29.5, 3); g.lineStyle(1, ple ? FUSTA.crema : 0x6b4a2c, 1); g.strokeCircle(px, 29.5, 3);   // punt pintat: vermell si la falta ja compta
      }
      (dreta ? this.f1 : this.f0).setPosition(dreta ? x0 - n * 8 - 4 : x0 + n * 8 + 4, 29.5);
    }
    this.n0.setPosition(MARGE + 9, 9.5); this.n1.setPosition(W - MARGE - 9, 9.5);
  }
}
