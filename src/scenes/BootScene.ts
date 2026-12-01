// Escena d'arrencada: carrega l'art i la tipografia de píxels, genera les textures senzilles i passa
// al títol. (GDD: BootScene = càrrega d'assets i generació de textures.)
import * as Phaser from 'phaser';
import { precarrega, postProcessa } from '../ui/Art';
import { generaFons } from '../ui/Fons';
import { W, H, estilText } from '../ui/Estil';
import { manual, params } from '../hook';

export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }
  preload(): void {
    const t = this.add.text(W / 2, H / 2, 'CARREGANT...', estilText(8)).setOrigin(0.5);
    this.load.on('progress', (p: number) => t.setText(`CARREGANT ${Math.round(p * 100)}%`));
    precarrega(this);
  }
  create(): void {
    postProcessa(this); generaFons(this);
    const passa = () => { const demanada = params.get('scene'); this.scene.start(demanada === 'match' || demanada === 'play' ? 'match' : 'title'); if (manual) this.game.loop.sleep(); };
    // la tipografia de píxels ha d'estar llesta abans de crear cap text
    void (document as any).fonts.load('8px "Press Start 2P"').then(passa, passa);
  }
}
