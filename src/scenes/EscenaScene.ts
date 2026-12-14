// Escena del mode història (provisional fins a F3: la novel·la visual). Mostra la clau de l'escena i, amb un toc, la dona per vista.
// `dades.conversa`: conversa opcional (es marca com a vista i es torna al mapa sense avançar el progrés).
import * as Phaser from 'phaser';
import { W, H, COL, estilText, posaCamera } from '../ui/Estil';
import { T } from '../i18n/ca';
import { escena } from '../escena';
import { taps, pressed } from '../input';
import { enganxaPunter } from '../input';
import { sessio, avanca, guarda } from '../core/HistoriaSessio';
import { marcaConversa, type Moment } from '../core/Historia';
import { vesAlMoment } from './HistoriaScene';

export class EscenaScene extends Phaser.Scene {
  private id = ''; private conversa = false; private moment: Moment = 'cami';
  constructor() { super('escena'); }
  init(d: { id: string; conversa?: boolean }): void { this.id = d.id; this.conversa = !!d.conversa; this.moment = sessio.progres?.moment ?? 'cami'; }
  create(): void {
    escena.nom = 'escena'; posaCamera(this.cameras.main, 0, 0, W, H, 0, 0); this.cameras.main.setBackgroundColor(0x05060f);
    this.add.text(W / 2, H / 2 - 20, `[${this.id}]`, estilText(10, COL.groc)).setOrigin(0.5);
    this.add.text(W / 2, H / 2 + 30, T.historia.tocaContinua, estilText(7, COL.gris)).setOrigin(0.5);
    enganxaPunter(this); taps.length = 0;
  }
  update(): void {
    if (!taps.length && !pressed('Enter') && !pressed('Space')) return;
    taps.length = 0; this.acaba();
  }
  /** Fi de l'escena: una conversa torna al mapa; una escena de la història avança i, de camí a vestidor i partit, encadena la següent. */
  private acaba(): void {
    if (this.conversa) { if (sessio.progres) guarda(marcaConversa(sessio.progres, this.id)); this.scene.start('historia'); return; }
    const encadena = this.moment === 'proleg' || this.moment === 'cami' || this.moment === 'abans';
    const p = avanca();
    if (encadena) vesAlMoment(this, p); else this.scene.start('historia');
  }
}
