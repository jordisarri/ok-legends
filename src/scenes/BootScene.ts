// Escena d'arrencada: carrega l'art i la tipografia de píxels, genera les textures senzilles i passa
// al títol. (GDD: BootScene = càrrega d'assets i generació de textures.)
import * as Phaser from 'phaser';
import { generaFons } from '../ui/Fons';
import { carregaImatges, preparaTextures } from '../ui/Sprites';
import { carregaAlpicat } from '../ui/ArtAlpicat';
import { carregaComodins } from '../ui/ArtComodins';
import { carregaRetrats, carregaHistoria } from '../ui/ArtRetrats';
import { W, H, Z, estilText, posaCamera } from '../ui/Estil';
import { manual, params } from '../hook';

export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }
  preload(): void {
    posaCamera(this.cameras.main, 0, 0, W, H, 0, 0); const t = this.add.text(W / 2, H / 2, 'CARREGANT...', estilText(8)).setOrigin(0.5);
    carregaImatges(this.load);
    carregaAlpicat(this.load); carregaComodins(this.load); carregaRetrats(this.load); carregaHistoria(this.load);
    this.load.on('progress', (p: number) => t.setText(`CARREGANT ${Math.round(p * 100)}%`));
  }
  create(): void {
    preparaTextures(this); generaFons(this);
    const passa = () => { const demanada = params.get('scene'); this.scene.start(demanada === 'match' || demanada === 'play' ? 'match' : demanada === 'figures' ? 'figures' : 'title'); if (manual) this.game.loop.sleep(); };
    // la tipografia de píxels ha d'estar llesta abans de crear cap text
    void Promise.all([(document as any).fonts.load('700 13px Rajdhani'), (document as any).fonts.load('600 13px Rajdhani'), (document as any).fonts.load('26px Bangers')]).then(passa, passa);
  }
}
