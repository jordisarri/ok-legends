// Navegació amb teclat de les pantalles de botons (títol, editors): les fletxes salten al botó més a prop en aquella direcció,
// Enter/Espai l'activa (com un toc al seu centre) i el botó amb el focus es dibuixa amb un marc blanc.
import * as Phaser from 'phaser';
import { pressed, taps } from '../input';
import type { Rect } from './Menus';

export interface Item { r: Rect; act?: () => void }
export class Focus {
  private i: number;
  /** `inici`: botó que té el focus en començar (per defecte el primer). */
  constructor(inici = 0) { this.i = inici; }
  /** Índex del botó que té el focus. */
  get actual(): number { return this.i; }
  /** Cal cridar-ho a cada `update`, abans de processar els `taps`. Torna fals si s'està escrivint en un camp de text (no es navega). */
  update(items: Item[]): boolean {
    if (!items.length) return false;
    if (this.i >= items.length) this.i = items.length - 1;
    const actiu = document.activeElement as HTMLElement | null;
    if (actiu && actiu.tagName === 'INPUT') { if (pressed('Escape') || pressed('Enter')) actiu.blur(); return false; }
    const dir: [number, number] | null = pressed('ArrowLeft') ? [-1, 0] : pressed('ArrowRight') ? [1, 0] : pressed('ArrowUp') ? [0, -1] : pressed('ArrowDown') ? [0, 1] : null;
    if (dir) {
      const c = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 }), a = c(items[this.i].r);
      let millor = -1, md = 1e9;
      items.forEach((it, k) => {
        if (k === this.i) return; const q = c(it.r), dx = q.x - a.x, dy = q.y - a.y, d = Math.hypot(dx, dy) || 1e-3, cosA = (dx * dir[0] + dy * dir[1]) / d;
        if (cosA < 0.3) return; const cost = d * (2.2 - cosA); if (cost < md) { md = cost; millor = k; }
      });
      if (millor >= 0) this.i = millor;
    }
    if (pressed('Enter') || pressed('Space')) { const it = items[this.i]; if (it.act) it.act(); else taps.push({ x: it.r.x + it.r.w / 2, y: it.r.y + it.r.h / 2 }); }
    return true;
  }
  /** Marc blanc al botó amb el focus (després de `g.clear()`). */
  dibuixa(items: Item[], g: Phaser.GameObjects.Graphics): void {
    if (!items.length) return; const r = items[Math.min(this.i, items.length - 1)].r;
    g.lineStyle(3, 0xffffff, 0.6 + 0.4 * Math.sin(Date.now() / 140)); g.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
  }
}
