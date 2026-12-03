// Escena de revisió d'art (?scene=figures): mostra totes les postures dels jugadors, el porter i
// l'esquena dels defenses, per comprovar-ne la silueta i els colors sense jugar un partit.
import * as Phaser from 'phaser';
import { W, estilText, COL } from '../ui/Estil';
import { nouPartit } from '../core/MatchEngine';
import { state } from '../core/rt';
import { spriteJugador, spriteBola, TEX } from '../ui/VectorArt';
import { ajustaSprite } from '../ui/Sprites';
import { posaCamera, H } from '../ui/Estil';
import { escena } from '../escena';
import caps from '../../data/caps.json';

const POSES = ['idle', 'corre0', 'corre1', 'corre2', 'corre3', 'carrega', 'copeja', 'driblat', 'defensa', 'celebra', 'cau'];

export class FiguresScene extends Phaser.Scene {
  constructor() { super('figures'); }
  create(): void {
    escena.nom = 'figures'; nouPartit(); posaCamera(this.cameras.main, 0, 0, W, H, 0, 0); this.cameras.main.setBackgroundColor(0x2a3a5a);
    const q = new URLSearchParams(location.search);
    if (q.get('all')) { this.totesLesPoses(Number(q.get('pag') || 0)); return; }   // ?scene=figures&all=1&pag=N: totes les poses amb cap (revisió dels caps)
    const eq = [state.teams[0], state.teams[1]];
    const peca = (x: number, y: number, clau: string) => { const im = this.add.image(x, y, clau); ajustaSprite(this, im, clau, 1.3, TEX); return im; };
    eq.forEach((tm: any, t: number) => {
      const peces = [tm.players[2], tm.players[1], tm.players[3], tm.players[4]];
      peces.forEach((p: any, r: number) => POSES.forEach((po, i) => {
        const x = 20 + (i % 6) * 58, y = 60 + r * 74 + t * 300 + Math.floor(i / 6) * 0;
        if (i < 6) peca(x + 16, y, spriteJugador(this, p, tm.kit, po));
      }));
    });
    this.add.text(W / 2, 8, 'FIGURES', estilText(8, COL.groc)).setOrigin(0.5, 0);
    const p = state.teams[0].players[2], k = state.teams[0].players[0];
    ['carrega', 'copeja', 'driblat', 'defensa', 'celebra', 'cau'].forEach((po, i) => peca(20 + i * 56, 350 + 0, spriteJugador(this, p, state.teams[0].kit, po)));
    ['k_idle', 'k_atrapa', 'k_guardes', 'k_dive'].forEach((po, i) => peca(40 + i * 80, 430, spriteJugador(this, k, state.teams[0].kit, po)));
    state.teams[1].players.slice(1, 5).forEach((q: any, i: number) => peca(40 + i * 80, 520, spriteJugador(this, q, state.teams[1].kit, 'esquena')));
    state.teams[0].players.slice(1, 5).forEach((q: any, i: number) => peca(40 + i * 80, 600, spriteJugador(this, q, state.teams[0].kit, 'esquena')));
    this.add.image(340, 600, spriteBola(this)).setScale(2 / TEX);
  }
  /** Totes les poses amb cap de data/caps.json, 35 per pàgina (5 columnes), amb jugadors diferents perquè es vegin cabells, barbes i pells. */
  private totesLesPoses(pag: number): void {
    const un = new URLSearchParams(location.search).get('pose');   // &pose=a,b,c: poses concretes en gran (3 per fila)
    const eq = (new URLSearchParams(location.search).get('porter') || '').split(',');   // &porter=casc,guardes,guants (#rrggbb sense #)
    if (un) { un.split(',').forEach((nom, i) => { const kp = nom.startsWith('k_') || nom.startsWith('porter'), p = state.teams[0].players[kp ? 0 : 2], kit = kp && eq.length === 3 ? { ...state.teams[0].kit, casc: '#' + eq[0], guardes: '#' + eq[1], guants: '#' + eq[2] } : state.teams[0].kit, clau = spriteJugador(this, p, kit, nom), im = this.add.image(60 + (i % 3) * 120, 150 + Math.floor(i / 3) * 190, clau); ajustaSprite(this, im, clau, 2.4, TEX); }); return; }
    const noms = Object.keys(caps.poses), pj = [2, 1, 3, 4].map(i => state.teams[0].players[i]), pj2 = [2, 1, 3, 4].map(i => state.teams[1].players[i]);
    noms.slice(pag * 35, pag * 35 + 35).forEach((nom, i) => {
      const x = 36 + (i % 5) * 72, y = 80 + Math.floor(i / 5) * 88, t = i % 2 ? state.teams[1] : state.teams[0], p = (i % 2 ? pj2 : pj)[i % 4];
      const clau = spriteJugador(this, p, t.kit, nom), im = this.add.image(x, y, clau); ajustaSprite(this, im, clau, 1.25, TEX);
      this.add.text(x, y + 6, nom.replace('anim_', 'a_'), estilText(5, COL.groc)).setOrigin(0.5, 0);
    });
  }
}
