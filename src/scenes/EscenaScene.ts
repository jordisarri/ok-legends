// Novel·la visual del mode història: fons a pantalla completa, un o dos retrats, caixa de diàleg a baix amb el text lletra a lletra,
// opcions, il·lustracions i efectes. Llegeix les escenes de data/historia/dialegs.ca.md (core/GuioParser.ts). Un toc o Enter avança;
// SALTA (o Esc) salta l'escena sencera després de confirmar. `dades.conversa`: conversa opcional (es marca com a vista i torna al mapa).
// `dades.derrota`: escena de derrota (data/historia.json `derrota`, `derrota_final`); en acabar es torna a jugar el capítol indicat.
import * as Phaser from 'phaser';
import dialegs from '../../data/historia/dialegs.ca.md?raw';
import { W, H, COL, PAL, estilText, panellTallat, posaCamera } from '../ui/Estil';
import { T } from '../i18n/ca';
import { escena } from '../escena';
import { taps, pressed, hit, enganxaPunter } from '../input';
import { dins, textEn, type Rect } from '../ui/Menus';
import { Focus } from '../ui/Focus';
import { musicaEscena, musicaPas } from '../ui/Sfx';
import { retratEscena, carregaEscenaHistoria } from '../ui/ArtRetrats';
import { parseGuio, type Escena, type Ordre, type Parla } from '../core/GuioParser';
import { sessio, avanca, guarda } from '../core/HistoriaSessio';
import { marcaConversa, type Moment } from '../core/Historia';
import { vesAlMoment } from './HistoriaScene';

export const GUIO = parseGuio(dialegs);
/** Lletres per segon del text de la caixa de diàleg. */
const CPS = 55;
const CAIXA: Rect = { x: 12, y: 488, w: 336, h: 140 };
const SALTA: Rect = { x: 284, y: 8, w: 68, h: 24 };
const OPCIO = (i: number, n: number): Rect => ({ x: 24, y: 330 - (n - 1) * 26 + i * 52, w: 312, h: 44 });
type Banda = 'E' | 'D';

export class EscenaScene extends Phaser.Scene {
  private id = ''; private conversa = false; private moment: Moment = 'cami'; private esc: Escena | null = null;
  private acabada = false; private carregades: string[] = []; private cine: string[] = []; private cineI = 0;   // plans de la cinemàtica en curs
  private idx = 0; private espera: 'tap' | 'opcio' | 'res' = 'tap';
  private fons?: Phaser.GameObjects.Container; private imatge?: Phaser.GameObjects.Container; private g!: Phaser.GameObjects.Graphics;
  private nomT!: Phaser.GameObjects.Text; private textT!: Phaser.GameObjects.Text; private pasT!: Phaser.GameObjects.Text; private saltaT!: Phaser.GameObjects.Text;
  private plena = ''; private n = 0; private narracio = false; private caixa = false;
  private banda: Record<Banda, { nom: string; expr: string; obj: Phaser.GameObjects.Container | Phaser.GameObjects.Image } | null> = { E: null, D: null };
  private parlant: Banda | null = null; private foc = new Focus(); private opcions: { r: Rect; act: () => void }[] = []; private opT: Phaser.GameObjects.Text[] = [];
  private confirmaSalt = 0; private t = 0; private musica: string | null = null; private fosa?: Phaser.GameObjects.Rectangle;
  constructor() { super('escena'); }

  /** Capítol a rejugar després d'una escena de derrota (`dades.derrota`), o null. */
  private derrota: number | null = null;
  init(d: { id: string; conversa?: boolean; derrota?: number }): void { this.id = d.id; this.conversa = !!d.conversa; this.derrota = d.derrota ?? null; this.moment = sessio.progres?.moment ?? 'cami'; }

  /** Carrega només les imatges d'aquesta escena (fons, il·lustracions i plans de cinemàtica) i les allibera en sortir. */
  preload(): void {
    const e = GUIO.escenes[this.id]; if (!e) return;
    const fons = [e.fons ?? 'vestidor'], imatges: string[] = [], cines: string[] = [];
    for (const o of e.ordres) { if (o.t === 'fons') fons.push(o.clau); else if (o.t === 'imatge' && o.clau) imatges.push(o.clau); else if (o.t === 'cine') cines.push(o.clau); }
    this.carregades = carregaEscenaHistoria(this.load, this.textures, fons, imatges, cines);
    this.events.once('shutdown', () => { for (const k of this.carregades) if (this.textures.exists(k)) this.textures.remove(k); });
  }
  create(): void {
    escena.nom = 'escena'; posaCamera(this.cameras.main, 0, 0, W, H, 0, 0); this.cameras.main.setBackgroundColor(0x05060f);
    this.idx = 0; this.n = 0; this.plena = ''; this.banda = { E: null, D: null }; this.parlant = null; this.opcions = []; this.opT = []; this.fons = this.imatge = undefined; this.cine = []; this.cineI = 0; this.acabada = false; this.caixa = false;
    this.esc = GUIO.escenes[this.id] ?? null; this.t = 0; this.confirmaSalt = 0; this.musica = null;
    this.g = this.add.graphics().setDepth(10);
    this.nomT = this.add.text(CAIXA.x + 16, CAIXA.y + 14, '', estilText(7, COL.groc)).setDepth(11);
    this.textT = this.add.text(CAIXA.x + 16, CAIXA.y + 36, '', estilText(8, COL.blanc, { wordWrap: { width: CAIXA.w - 32 }, lineSpacing: 4 })).setDepth(11);
    this.pasT = this.add.text(CAIXA.x + CAIXA.w - 14, CAIXA.y + CAIXA.h - 12, '', estilText(7, COL.groc)).setOrigin(1, 1).setDepth(11);
    this.saltaT = textEn(this, SALTA, T.historia.salta, COL.gris, 6).setDepth(11);
    enganxaPunter(this); taps.length = 0; hit.clear(); this.foc = new Focus();
    if (!this.esc) { this.textT.setText(`[${this.id}]`); this.caixa = true; this.plena = `[${this.id}]`; this.n = this.plena.length; return; }   // escena que falta: es pot saltar igualment
    this.setFons(this.esc.fons ?? 'vestidor'); this.setMusica(this.esc.musica); this.seguent();
  }

  // ---------------------------------------------------------------- ordres
  private seguent(): void {
    const e = this.esc!;
    for (;;) {
      const o: Ordre | undefined = e.ordres[this.idx++];
      if (!o) { this.fi(); return; }
      if (o.t === 'dialeg') { this.parla(o, false); return; }
      if (o.t === 'narra') { this.narra(o.text); return; }
      if (o.t === 'fons') this.setFons(o.clau);
      else if (o.t === 'musica') this.setMusica(o.clau);
      else if (o.t === 'efecte') this.efecte(o.clau);
      else if (o.t === 'imatge') { this.treuImatge(); if (o.clau) { this.mostraImatge(o.clau, false); this.espera = 'tap'; return; } }
      else if (o.t === 'cine') { this.treuImatge(); this.iniciaCine(o.clau); this.espera = 'tap'; return; }
      else if (o.t === 'opcions') { this.mostraOpcions(o); return; }
    }
  }
  private parla(p: Parla, resposta: boolean): void {
    const c = GUIO.repartiment[p.nom], banda = this.assigna(p.nom, c?.retrat ?? null, c?.mostra ?? p.nom, p.expr);
    this.parlant = banda; this.narracio = false; this.caixa = true; this.nomT.setText((c?.mostra ?? p.nom).toUpperCase());
    this.escriu(p.text); this.espera = resposta ? 'res' : 'tap';
  }
  private narra(text: string): void { this.parlant = null; this.narracio = true; this.caixa = true; this.nomT.setText(''); this.escriu(text); this.espera = 'tap'; }
  private escriu(t: string): void { this.plena = t; this.n = 0; this.textT.setText(''); }
  private fi(): void {
    if (this.acabada) return; this.acabada = true;
    musicaEscena(null);
    if (this.conversa) { if (sessio.progres) guarda(marcaConversa(sessio.progres, this.id)); this.scene.start('historia'); return; }
    if (this.derrota != null) { hit.clear(); taps.length = 0; this.scene.start('match', { historia: true, capitol: this.derrota }); return; }   // derrota: es torna a jugar el mateix partit, sense tocar el progrés
    const encadena = this.moment === 'proleg' || this.moment === 'cami' || this.moment === 'abans';
    hit.clear(); taps.length = 0;
    const p = avanca();
    if (this.moment === 'epileg') { this.scene.start('credits'); return; }   // després de l'epíleg, els crèdits
    if (encadena) vesAlMoment(this, p); else this.scene.start('historia');
  }

  // ---------------------------------------------------------------- fons, imatges, efectes
  private setFons(clau: string): void {
    this.fons?.destroy();
    const c = this.add.container(0, 0).setDepth(0), k = `hfons_${clau}`;
    if (this.textures.exists(k)) { const im = this.add.image(W / 2, H / 2, k); im.setScale(Math.max(W / im.width, H / im.height)); c.add(im); }
    else {   // provisional: degradat del color del lloc i el seu nom, mentre no hi ha il·lustració
      let h = 0; for (const ch of clau) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const base = Phaser.Display.Color.HSVToRGB((h % 360) / 360, 0.45, 0.42) as Phaser.Types.Display.ColorObject, col = Phaser.Display.Color.GetColor(base.r, base.g, base.b);
      const g = this.add.graphics(); g.fillGradientStyle(col, col, 0x05060f, 0x05060f, 1); g.fillRect(0, 0, W, H); c.add(g);
      c.add(this.add.text(W / 2, 150, T.historia.llocs[clau] ?? clau.toUpperCase(), estilText(12, COL.gris, { alpha: 0.6 })).setOrigin(0.5).setAlpha(0.6));
    }
    const ombra = this.add.graphics(); for (let i = 0; i < 24; i++) { ombra.fillStyle(0x000000, 0.5 * (i / 24)); ombra.fillRect(0, 380 + i * 10, W, 10); } c.add(ombra);   // la franja de baix, més fosca: hi va el diàleg
    this.fons = c;
  }
  private mostraImatge(clau: string, cine: boolean): void {
    const c = this.add.container(0, 0).setDepth(8), k = `himg_${clau}`;
    c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.92));
    if (this.textures.exists(k)) { const im = this.add.image(W / 2, H / 2 - 20, k); im.setScale(Math.min((W - 24) / im.width, (H - 120) / im.height)); c.add(im); }
    else c.add(this.add.text(W / 2, H / 2 - 20, `${cine ? T.historia.cinematica + ': ' : ''}${clau.replace(/_/g, ' ').toUpperCase()}`, estilText(10, COL.groc, { wordWrap: { width: 280 }, align: 'center' })).setOrigin(0.5));
    this.imatge = c; this.caixa = false; this.nomT.setText(''); this.textT.setText(''); this.plena = ''; this.parlant = null; this.dimBandes();
  }
  /** Cinemàtica especial: els plans `himg_cine_<clau>_1..n` un darrere l'altre (un toc per passar), amb zoom lent i un flaix entre plans; el tercer pla fa tremolar la pantalla. Sense art, el marcador de sempre. */
  private iniciaCine(clau: string): void {
    this.cine = []; this.cineI = 0;
    for (let i = 1; this.textures.exists(`himg_cine_${clau}_${i}`); i++) this.cine.push(`himg_cine_${clau}_${i}`);
    if (!this.cine.length) { this.mostraImatge(clau, true); return; }
    this.mostraPla();
  }
  private mostraPla(): void {
    this.treuImatge();
    const c = this.add.container(0, 0).setDepth(8), k = this.cine[this.cineI];
    c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 1));
    const im = this.add.image(W / 2, H / 2, k); const base = Math.max(W / im.width, H / im.height); im.setScale(base); c.add(im);
    this.tweens.add({ targets: im, scale: base * 1.12, duration: 9000, ease: 'Sine.easeOut' });   // Ken Burns
    if (this.cineI === 2) this.cameras.main.shake(600, 0.014);
    this.imatge = c; this.caixa = false; this.nomT.setText(''); this.textT.setText(''); this.plena = ''; this.parlant = null; this.dimBandes();
  }
  private treuImatge(): void { this.imatge?.destroy(); this.imatge = undefined; }
  private setMusica(clau: string | null): void { this.musica = clau; }
  private efecte(clau: string): void {
    if (clau === 'flaix') { const f = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 1).setDepth(20); this.tweens.add({ targets: f, alpha: 0, duration: 450, onComplete: () => f.destroy() }); }
    else if (clau === 'tremolor') this.cameras.main.shake(500, 0.012);
    else { this.fosa?.destroy(); const f = this.fosa = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0).setDepth(20); this.tweens.add({ targets: f, alpha: 1, duration: 400, yoyo: true, hold: 200, onComplete: () => f.destroy() }); }
  }

  // ---------------------------------------------------------------- retrats
  /** Tria la banda del personatge: la mateixa si ja hi és; si no, l'oposada a l'última que ha parlat (i substitueix qui hi era). El retrat es refà si canvia l'expressió. */
  private assigna(nom: string, retrat: string | null, mostra: string, expr: string): Banda {
    let b: Banda | null = (['E', 'D'] as Banda[]).find(x => this.banda[x]?.nom === nom) ?? null;
    if (b && this.banda[b]!.expr === expr) return b;
    if (!b) b = this.parlant === 'E' ? 'D' : this.parlant === 'D' ? 'E' : !this.banda.E ? 'E' : 'D';
    this.banda[b]?.obj.destroy();
    this.banda[b] = { nom, expr, obj: this.creaRetrat(retrat, nom, mostra, b, expr) };
    return b;
  }
  private creaRetrat(clau: string | null, nom: string, mostra: string, b: Banda, expr: string): Phaser.GameObjects.Container | Phaser.GameObjects.Image {
    const x = b === 'E' ? 96 : 264, y = CAIXA.y + 14;
    const k = retratEscena(this, clau, expr);
    if (k) { const im = this.add.image(x, y, k).setOrigin(0.5, 1).setDepth(3); im.setScale(236 / im.width); if (b === 'D') im.setFlipX(true); return im; }
    const c = this.add.container(x, y).setDepth(3);   // sense art encara: silueta amb la inicial
    let h = 0; for (const ch of nom) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const col = Phaser.Display.Color.GetColor(...Object.values(Phaser.Display.Color.HSVToRGB((h % 360) / 360, 0.35, 0.55) as any).slice(0, 3) as [number, number, number]);
    const g = this.add.graphics(); g.fillStyle(col, 1); g.fillRoundedRect(-70, -240, 140, 240, 18); g.fillStyle(0x000000, 0.25); g.fillCircle(0, -170, 42); g.fillRoundedRect(-52, -120, 104, 120, 16);
    c.add([g, this.add.text(0, -150, mostra.slice(0, 1).toUpperCase(), estilText(20, COL.blanc)).setOrigin(0.5)]); return c;
  }
  private dimBandes(): void {
    for (const b of ['E', 'D'] as Banda[]) {
      const o = this.banda[b]?.obj; if (!o) continue;
      const actiu = this.parlant === b && !this.imatge; (o as any).setAlpha?.(actiu ? 1 : 0.55);
      if ((o as Phaser.GameObjects.Image).setTint) { if (actiu) (o as Phaser.GameObjects.Image).clearTint(); else (o as Phaser.GameObjects.Image).setTint(0x7a7a99); }
    }
  }

  // ---------------------------------------------------------------- opcions
  private mostraOpcions(o: Extract<Ordre, { t: 'opcions' }>): void {
    this.parlant = null; this.narracio = true; this.caixa = true; this.nomT.setText(''); this.escriu(o.pregunta); this.espera = 'opcio';
    this.opcions = o.opcions.map((op, i) => ({
      r: OPCIO(i, o.opcions.length),
      act: () => {
        if (sessio.progres) guarda({ ...sessio.progres, decisions: { ...sessio.progres.decisions, [`${this.id}#${o.linia}`]: op.text } });
        this.netejaOpcions(); this.parla(op.resposta, true);
      },
    }));
    this.opT = this.opcions.map((it, i) => textEn(this, it.r, o.opcions[i].text, COL.blanc, 7).setDepth(11).setWordWrapWidth(290).setAlign('center'));
    this.foc = new Focus();
  }
  private netejaOpcions(): void { this.opT.forEach(t => t.destroy()); this.opT = []; this.opcions = []; }

  // ---------------------------------------------------------------- bucle
  update(_t: number, dtMs: number): void {
    if (this.acabada) return;   // l'escena ja ha ordenat el canvi: un segon toc no ha de tocar objectes que es destrueixen
    const dt = dtMs / 1000; this.t += dt; this.confirmaSalt = Math.max(0, this.confirmaSalt - dt);
    if (this.musica) { musicaEscena(this.musica as any); musicaPas(); }
    if (!this.esc) { if (taps.length || pressed('Enter') || pressed('Space') || pressed('Escape')) { taps.length = 0; this.fi(); } return; }
    const encaraEscriu = this.n < this.plena.length;
    if (encaraEscriu) { this.n = Math.min(this.plena.length, this.n + dt * CPS); this.textT.setText(this.plena.slice(0, Math.floor(this.n))); }
    this.dimBandes(); this.dibuixa();
    this.saltaT.setText(this.confirmaSalt > 0 ? T.historia.segurSalta : T.historia.salta).setColor(this.confirmaSalt > 0 ? COL.groc : COL.gris);
    if (pressed('Escape')) { hit.clear(); this.intentaSaltar(); return; }
    if (this.espera === 'opcio' && this.opcions.length) this.foc.update(this.opcions);
    const tecla = this.espera !== 'opcio' && (pressed('Enter') || pressed('Space'));
    while (taps.length) {
      const p = taps.shift()!;
      if (dins(SALTA, p)) { this.intentaSaltar(); taps.length = 0; hit.clear(); return; }
      if (this.espera === 'opcio') { const it = this.opcions.find(i => dins(i.r, p)); if (it) { taps.length = 0; hit.clear(); it.act(); return; } continue; }
      taps.length = 0; this.avancaToc(); hit.clear(); return;
    }
    if (tecla) { hit.clear(); this.avancaToc(); return; }
    hit.clear();
  }
  /** Un toc: acaba la línia que s'està escrivint o passa a la següent. */
  private avancaToc(): void {
    if (this.n < this.plena.length) { this.n = this.plena.length; this.textT.setText(this.plena); return; }
    if (this.imatge && this.cine.length > this.cineI + 1) { this.cineI++; this.efecte('flaix'); this.mostraPla(); return; }   // següent pla de la cinemàtica
    this.cine = [];
    if (this.imatge) { this.treuImatge(); this.caixa = true; }
    this.seguent();
  }
  private intentaSaltar(): void { if (this.confirmaSalt > 0) this.fi(); else this.confirmaSalt = 2; }
  private dibuixa(): void {
    const g = this.g; g.clear();
    g.fillStyle(0x000000, 0.35); g.fillRoundedRect(SALTA.x, SALTA.y, SALTA.w, SALTA.h, 6); g.lineStyle(1.5, 0x5a6078, 1); g.strokeRoundedRect(SALTA.x, SALTA.y, SALTA.w, SALTA.h, 6);
    const visible = this.caixa && !this.imatge;
    this.nomT.setVisible(visible); this.textT.setVisible(visible); this.pasT.setVisible(visible);
    if (visible) {
      panellTallat(g, CAIXA.x, CAIXA.y, CAIXA.w, CAIXA.h, { accent: this.narracio ? PAL.gris : PAL.groc, cut: 12 });
      this.textT.setFontStyle(this.narracio ? 'italic bold' : 'bold');
      if (this.n >= this.plena.length && this.espera !== 'opcio' && Math.floor(this.t * 3) % 2) this.pasT.setText('>>'); else this.pasT.setText('');
    }
    if (this.espera === 'opcio') { this.opcions.forEach(o => panellTallat(g, o.r.x, o.r.y, o.r.w, o.r.h, { accent: PAL.blau, cut: 8 })); this.foc.dibuixa(this.opcions, g); }
  }
}
