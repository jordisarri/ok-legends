// Crèdits del mode història: text que puja sobre fons negre després de l'epíleg. Un toc o Enter tanquen i tornen al mapa.
import * as Phaser from 'phaser';
import { W, H, COL, estilText, posaCamera } from '../ui/Estil';
import { T } from '../i18n/ca';
import { escena } from '../escena';
import { taps, pressed, hit } from '../input';
import { musicaEscena } from '../ui/Sfx';

/** Píxels per segon que puja el text. */
const VELOCITAT = 28;

export class CreditsScene extends Phaser.Scene {
  private bloc!: Phaser.GameObjects.Container; private t = 0;
  constructor() { super('credits'); }
  create(): void {
    escena.nom = 'credits'; posaCamera(this.cameras.main, 0, 0, W, H, 0, 0); this.cameras.main.setBackgroundColor(0x05060f);
    this.t = 0; taps.length = 0; hit.clear(); musicaEscena('emocio');
    this.bloc = this.add.container(W / 2, H);
    this.bloc.add(this.add.text(0, 0, T.historia.credits.titol, estilText(12, COL.groc, { align: 'center', wordWrap: { width: 320 } })).setOrigin(0.5, 0));
    T.historia.credits.linies.forEach((l: string, i: number) => this.bloc.add(this.add.text(0, 60 + i * 26, l, estilText(l === l.toUpperCase() ? 9 : 8, l === l.toUpperCase() ? COL.groc : COL.blanc, { align: 'center' })).setOrigin(0.5, 0)));
    this.add.text(W / 2, 12, T.historia.credits.tocaPerSortir, estilText(6, COL.gris)).setOrigin(0.5, 0).setAlpha(0.7).setDepth(5);
  }
  update(_t: number, dtMs: number): void {
    this.t += dtMs / 1000; this.bloc.y = H - this.t * VELOCITAT;
    const fi = this.bloc.y < -(60 + T.historia.credits.linies.length * 26) || this.t > 4 && (taps.length > 0 || pressed('Enter') || pressed('Escape'));
    if (fi) { musicaEscena(null); taps.length = 0; hit.clear(); this.scene.start('historia'); }
  }
}
