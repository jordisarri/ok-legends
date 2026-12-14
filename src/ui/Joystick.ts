// Joystick virtual: quan el jugador posa el dit i el llisca (fora dels botons), apareix la rodona de control típica dels jocs de
// mòbil al punt on ha tocat; el pom segueix el dit i el jugador controlat patina en aquella direcció. Es dibuixa amb una càmera
// pròpia (afegida l'última) perquè quedi per sobre del quadre de l'acció.
import * as Phaser from 'phaser';
import { W, H, posaCamera } from './Estil';

/** Zona del món on es dibuixa (lluny de la resta d'objectes). */
/** Desplaçament (x de món) de la capa superior: només la veu la càmera del joystick, que pinta per sobre de totes. */
export const OX = -4000;
/** Radi de la base i del pom, en píxels lògics. */
export const RADI_BASE = 38, RADI_POM = 17;

export class Joystick {
  private g: Phaser.GameObjects.Graphics;
  readonly cam: Phaser.Cameras.Scene2D.Camera;
  constructor(scene: Phaser.Scene) {
    this.cam = scene.cameras.add(0, 0, 10, 10); posaCamera(this.cam, 0, 0, W, H, OX, 0);
    this.g = scene.add.graphics().setDepth(5000);
    scene.cameras.main.ignore(this.g);
  }
  /** Dibuixa la base a (x0, y0) i el pom cap a (x, y), limitat al radi de la base; `null` l'amaga. */
  dibuixa(j: { x0: number; y0: number; x: number; y: number } | null): void {
    const g = this.g; g.clear(); if (!j) return;
    let dx = j.x - j.x0, dy = j.y - j.y0; const d = Math.hypot(dx, dy), m = RADI_BASE - 4;
    if (d > m) { dx *= m / d; dy *= m / d; }
    const bx = OX + j.x0, by = j.y0;
    g.fillStyle(0x000000, 0.28); g.fillCircle(bx, by, RADI_BASE);
    g.lineStyle(3, 0xffffff, 0.75); g.strokeCircle(bx, by, RADI_BASE);
    g.lineStyle(1, 0xffffff, 0.35); g.strokeCircle(bx, by, RADI_BASE * 0.55);
    if (d > 6) { const a = Math.atan2(dy, dx); g.fillStyle(0xffe14a, 0.9); for (const s of [-0.22, 0.22]) void s; g.fillTriangle(bx + Math.cos(a) * (RADI_BASE + 9), by + Math.sin(a) * (RADI_BASE + 9), bx + Math.cos(a + 0.3) * (RADI_BASE + 1), by + Math.sin(a + 0.3) * (RADI_BASE + 1), bx + Math.cos(a - 0.3) * (RADI_BASE + 1), by + Math.sin(a - 0.3) * (RADI_BASE + 1)); }
    g.fillStyle(0xffffff, 0.92); g.fillCircle(bx + dx, by + dy, RADI_POM);
    g.lineStyle(3, 0x35c4ff, 1); g.strokeCircle(bx + dx, by + dy, RADI_POM);
  }
}
