// Obertura de la retransmissió (abans de la sacada inicial): cronologia, expressions dels capitans, alineació curta i control de salt.
// Aquí hi ha només la LÒGICA, sense Phaser ni dibuix (ho fa ui/Obertura.ts) perquè es pugui provar: cap estat de joc no es toca.

/** Cronologia de l'obertura, en segons: la presentació dels equips (capitans amb cara serena i després tensa) i el tancament. Sense cartell «EN DIRECTE». */
export const OBERTURA = {
  directeFi: 0,        // ja no hi ha cartell «EN DIRECTE»: la presentació dels equips comença de seguida
  tensaIni: 2.0,       // els capitans passen de la cara serena a la desafiadora
  fraseIni: 0.4,       // el comentarista comença a parlar
  total: 5.0,          // durada total (la frase sencera queda a la vista una estona abans del final)
  cps: 24,             // lletres per segon de la frase del comentarista
} as const;

export type FaseObertura = 'directe' | 'equips' | 'fi';
export type ExprCapita = 'decidida';

/** Fase en què és l'obertura al segon `t`. */
export function faseObertura(t: number): FaseObertura { return t < OBERTURA.directeFi ? 'directe' : t < OBERTURA.total ? 'equips' : 'fi'; }
/** Expressió dels capitans: sempre agressiva (`decidida`, mirada desafiant); la d'esforç semblava que estiguessin fent força. */
export function exprCapita(_t: number): ExprCapita { return 'decidida'; }
/** El moment de tensió (línies, sacsejada i flaix) comença a `tensaIni`. */
export function tensioCapitans(t: number): boolean { return t >= OBERTURA.tensaIni; }
/** Nombre de lletres de la frase que ja s'han escrit al segon `t`. */
export function lletresVistes(frase: string, t: number): number { return Math.max(0, Math.min(frase.length, Math.floor((t - OBERTURA.fraseIni) * OBERTURA.cps))); }

type Jug = { name: string; number?: number; role?: string; keeper?: boolean; capita?: boolean };
/** Capità de l'equip: el marcat amb `capita` a data/equips.json (l'Arnau a l'Alpicat); si no n'hi ha, el pivot; si no, el primer jugador de camp. */
export function capita<J extends Jug>(eq: { players: J[] }): J {
  return eq.players.find(p => p.capita && !p.keeper) ?? eq.players.find(p => p.role === 'PIVOT' && !p.keeper) ?? eq.players.find(p => !p.keeper) ?? eq.players[0];
}
/**
 * Els dos capitans que es mostren: el de cada equip és el pivot, però l'art de cares és limitat i dos jugadors poden compartir cara; si passa, el
 * segon equip tria (pivot, tanca, ales) el primer jugador de camp la cara del qual (`cara(j)`) és diferent de la del capità del primer.
 */
export function capitans<J extends Jug>(a: { players: J[] }, b: { players: J[] }, cara: (j: J) => string): [J, J] {
  const ca = capita(a), cb = capita(b);
  if (cara(ca) !== cara(cb)) return [ca, cb];
  const ordre = ['PIVOT', 'TANCA', 'ALA_DRET', 'ALA_ESQUERRE'], camp = b.players.filter(p => !p.keeper && p !== cb).sort((x, y) => ordre.indexOf(String(x.role)) - ordre.indexOf(String(y.role)));
  return [ca, camp.find(p => cara(p) !== cara(ca)) ?? cb];
}
/** Alineació curta: dorsal i nom en majúscules, el porter primer i la resta en l'ordre de la plantilla. */
export function alineacio(eq: { players: Jug[] }): { dorsal: string; nom: string }[] {
  const porter = (p: Jug): number => (p.keeper || p.role === 'PORTER' ? 1 : 0);
  return [...eq.players].sort((a, b) => porter(b) - porter(a)).map(p => ({ dorsal: p.number == null ? '' : String(p.number), nom: String(p.name).toUpperCase() }));
}
/** Color de fons d'un equip a partir de la samarreta (`#rrggbb`): el negre no es veuria sobre el fons, així que s'aixeca fins a un gris fosc blavós. */
export function colorFonsEquip(shirt: string, reserva = 0x20242f): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(shirt ?? '')); if (!m) return reserva;
  const n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 < 40 ? reserva : n;
}

/**
 * Control de l'obertura d'un partit: el temps, si segueix activa i el salt. Una instància per partit: un cop acabada o saltada no es reactiva.
 */
export class ControlObertura {
  t = 0; actiu = true;
  /** Avança `dt` segons; amb `salta` (clic o tecla) acaba a l'acte. Torna cert mentre l'obertura segueix activa. */
  pas(dt: number, salta = false): boolean {
    if (!this.actiu) return false;
    if (salta) { this.actiu = false; return false; }
    this.t += Math.max(0, dt);
    if (this.t >= OBERTURA.total) this.actiu = false;
    return this.actiu;
  }
}
