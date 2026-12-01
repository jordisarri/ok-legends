// Escena de revisió d'art (?scene=figures): mostra totes les postures dels jugadors, el porter i
// l'esquena dels defenses, per comprovar-ne la silueta i els colors sense jugar un partit.
import * as Phaser from 'phaser';
import { W, estilText, COL } from '../ui/Estil';
import { nouPartit } from '../core/MatchEngine';
import { state } from '../core/rt';
import { spriteJugador, spriteBola, TEX } from '../ui/VectorArt';
import { posaCamera, H } from '../ui/Estil';
import { escena } from '../escena';

const POSES = ['idle', 'corre0', 'corre1', 'corre2', 'corre3', 'carrega', 'copeja', 'driblat', 'defensa', 'celebra', 'cau'];

export class FiguresScene extends Phaser.Scene {
  constructor() { super('figures'); }
  create(): void {
    escena.nom = 'figures'; nouPartit(); posaCamera(this.cameras.main, 0, 0, W, H, 0, 0); this.cameras.main.setBackgroundColor(0x2a3a5a);
    const eq = [state.teams[0], state.teams[1]];
    eq.forEach((tm: any, t: number) => {
      const peces = [tm.players[2], tm.players[1], tm.players[3], tm.players[4]];
      peces.forEach((p: any, r: number) => POSES.forEach((po, i) => {
        const x = 20 + (i % 6) * 58, y = 60 + r * 74 + t * 300 + Math.floor(i / 6) * 0;
        if (i < 6) this.add.image(x + 16, y, spriteJugador(this, p, tm.kit, po)).setOrigin(0.5, 1).setScale(1.3 / TEX);
      }));
    });
    this.add.text(W / 2, 8, 'FIGURES', estilText(8, COL.groc)).setOrigin(0.5, 0);
    const p = state.teams[0].players[2], k = state.teams[0].players[0];
    ['carrega', 'copeja', 'driblat', 'defensa', 'celebra', 'cau'].forEach((po, i) => this.add.image(20 + i * 56, 350 + 0, spriteJugador(this, p, state.teams[0].kit, po)).setOrigin(0.5, 1).setScale(1.3 / TEX));
    ['k_idle', 'k_atrapa', 'k_guardes', 'k_dive'].forEach((po, i) => this.add.image(40 + i * 80, 430, spriteJugador(this, k, state.teams[0].kit, po)).setOrigin(0.5, 1).setScale(1.3 / TEX));
    state.teams[1].players.slice(1, 5).forEach((q: any, i: number) => this.add.image(40 + i * 80, 520, spriteJugador(this, q, state.teams[1].kit, 'esquena')).setOrigin(0.5, 1).setScale(1.3 / TEX));
    state.teams[0].players.slice(1, 5).forEach((q: any, i: number) => this.add.image(40 + i * 80, 600, spriteJugador(this, q, state.teams[0].kit, 'esquena')).setOrigin(0.5, 1).setScale(1.3 / TEX));
    this.add.image(340, 600, spriteBola(this)).setScale(2 / TEX);
  }
}
