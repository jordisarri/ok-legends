import type { Jugador, Duel } from './types';
import { state, tune, rng, setSeed, resetState, CONFIG, seedFrom } from './rt';
import { T } from '../i18n/ca';
import { defensaPorteriaY, atacPorteriaY, avant } from './types';
import { clamp, lerp, dist, pick, emet } from './util';
import { comprovaGuio, comprovaXoc, pasGuio, saltaGuio } from './EsdevenimentsGuio';
import { comprovaHistoria, comprovaHistoriaDuel, comprovaHistoriaDefensa, registraJugada } from './ReglesHistoria';
import { rivalALiniaDeXut, rivalTallaPassada, jugadorsPista, porterDe, efectiva, factorEnergia, teBola, rivalProper, fondariaBola } from './consultes';
export { jugadorsPista, porterDe, efectiva, factorEnergia, teBola, rivalProper, fondariaBola }; // compatibilitat
export { clamp, lerp, dist, pick, emet }; // compatibilitat: abans eren aquí
import { pasBola } from './PhysicsRadar';
import { jugadaRepetida, velocitatIA, nivellIA, colocaEquip, movimentIA, planificaAtacIA, triaDefensaIA, preveuDefensaIA } from './TacticsAI';
import { POOL_DEF, POOL_PORTER, resolBloqueigXut, triaBloqueigIA, avalua, clauResultat, decideixFalta, nombreBeats, alcadaXut, puntRebotTanca } from './DuelResolver';
import { beatPla, finalAuto } from './Beats';
import { plansJugada, plansGol, plansPilota, duradaTotal } from './Plans';
import { ACT, COUNTER } from '../data/accions';
import { TEAMS, RIVAL, type Equip } from '../data/equips';
import { EQUIP, kitPropi, kitRivalTriat, COLORS_PER_DEFECTE, COLORS_RIVAL_DEFECTE } from '../data/equipament';
import { statsRival, ambOfset, type ConfigPartit } from './Historia';
import { defecte, nomEquip, type Opcions, type EquipCfg } from './ConfigEquip';
import { momentPendent, marcaMoment, registraXutMoment } from './MomentsClau';
import { obrePlantejament, factorRecuperaPlantejament } from './Plantejament';
import { obreMenuAccio, empenyMenu, menuPorteria, menuAtac, menuXuts, menuEspecial, menuDefensa, menuPorter, menuPilota, menuBloqueigXut } from './MenuModels';

// Màquina d'estats del partit: PATINATGE (temps real al radar), DUEL (temps congelat, menú JRPG)
// i CINEMATICA (el visor superior resol la jugada). També gols, parts, faltes i lliures directes.
//
// REGLA D'OR PER AL PORT A PHASER: aquest nucli no toca el DOM ni el canvas ni l'àudio. Només
// llegeix/escriu `state` i emet esdeveniments amb emet() perquè la capa visual els converteixi
// en animacions i sons. Dependències globals: state, tune, rng, params, CONFIG (injectables).
// Port: src/core/MatchEngine.ts.

/** Nom de l'equip i colors de l'equipació (samarreta, pantalons, mitgetes) triats al títol. */
/** Opcions de la portada: noms de l'equip propi i del rival, i noms i dorsals dels jugadors. */
export const OPCIONS: Opcions = defecte();

/** Cua d'esdeveniments cap a la capa visual (tremolor, partícules, sons...). */

// ---------------------------------------------------------------- jugadors i consultes
export function creaEquip(idx: number, dades: any, kit: any, nom: string, cfg?: EquipCfg) {
  const players = dades.players.map((d: any, i: number) => ({
    id: idx * 10 + i, team: idx, i, role: d.role, name: cfg?.jugadors[i]?.nom || d.name, nomBase: d.name, number: cfg?.jugadors[i]?.dorsal ?? d.number, look: cfg?.jugadors[i], cara: (d as any).cara ?? 0, personality: d.personality, comodi: d.comodi, cabell: d.cabell, art: d.art,
    stats: { ...d.stats }, stick: (EQUIP.sticks as any)[d.stick], skates: (EQUIP.skates as any)[d.skates],
    maxStamina: d.maxStamina, stamina: d.maxStamina, sig: d.sig.slice(), arq: d.arq || '', ritme: 0,
    x: 10, y: 20, vx: 0, vy: 0, hd: idx === 0 ? -Math.PI / 2 : Math.PI / 2,
    keeper: d.role === 'PORTER', slot: i >= 1 && i <= tune.jugadors_pista ? i - 1 : null, pos: typeof d.pos === 'number' ? d.pos : undefined, capita: !!d.capita,
    blue: 0, susp: 0, out: false, red: false, bench: i === 5 || i > tune.jugadors_pista, stun: 0, noPick: 0, act: 0, hold: 0,
    skin: '#d9a273', // tots els jugadors tenen la mateixa cara i pell; només l'estrella (ala esquerra) es distingeix pel cabell
  }));
  return { idx, name: nom, kit, formation: dades.formation, estil: dades.estil || 'equilibrat', players, fouls: 0, subTimer: 0, esperit: 0, esperitJugades: 0 };
}
/** Equipacions del partit: fixes. L'Alpicat juga sempre amb la titular i el rival amb la seva (`kit` a data/equips.json). */
export function triaEquipacions(rival: Equip = RIVAL) {
  return { kit0: kitPropi(COLORS_PER_DEFECTE), kit1: kitRivalTriat({ ...COLORS_RIVAL_DEFECTE, ...rival.kit }) };
}
/**
 * Crea un partit nou. L'estat és un objecte pla (serialitzable) per facilitar tests i el port.
 * Sense `cfg` és el partit amistós (rival de l'adreça, opcions de l'usuari). Amb `cfg` (mode història, `core/Historia.ts`):
 * el rival i les estadístiques les dicta el capítol, l'Alpicat només té les tècniques ja guanyades i
 * `state.historia` / `state.iaInici` porten les regles del capítol a la resta del motor.
 */
export function nouPartit(cfg?: ConfigPartit) {
  setSeed(seedFrom(CONFIG.seed));
  const rival = cfg ? TEAMS[cfg.rival] : RIVAL;
  const { kit0, kit1 } = triaEquipacions(rival);
  // els noms i dorsals que l'usuari ha editat al rival són de la Llista Grisa: un altre rival (comodins) juga amb els seus
  const propi = !cfg && RIVAL === TEAMS.olimpic;
  const t0 = creaEquip(0, TEAMS.alpicat, kit0, cfg ? TEAMS.alpicat.name : nomEquip(OPCIONS, 0), cfg ? undefined : OPCIONS);
  const t1 = creaEquip(1, rival, kit1, propi ? nomEquip(OPCIONS, 1) : rival.name, propi ? OPCIONS.rival : undefined);
  if (cfg) {
    t0.players.forEach((p: Jugador) => { p.stats = ambOfset(p.stats, cfg.ofsetPropi); p.sig = p.sig.filter((x: string) => cfg.tecniquesPropi.includes(x)); });
    const st = statsRival(rival, TEAMS.olimpic, cfg.ofsetRival);
    t1.players.forEach((p: Jugador, i: number) => { p.stats = st[i] as any; });
  }
  resetState({
    t: 0, mode: 'PATINATGE', half: 1, clock: tune.minuts_part * 60, tickT: 0, golden: false, goldenT: 0, playT: 0,
    score: [0, 0], teams: [t0, t1], players: [...t0.players, ...t1.players],
    ball: { x: 10, y: 20, vx: 0, vy: 0, carrier: null, skate: false, lastTeam: 0, recv: null },
    ctrl: null, target: null, duel: null, cine: null, menu: null, duelCool: 0, introT: 0, cineSpeed: 1,
    scroll: 0, gained: '', winner: null, sceneReq: null, lastShooter: null, fxq: [],
    stats: { xuts: [0, 0], duelsGuanyats: [0, 0], robades: [0, 0] },
    historia: cfg ? { capitol: cfg.capitol, regles: cfg.regles, tecnicaNova: cfg.tecnicaNova, protagonistaTots: cfg.protagonista === 'tots', esperit: cfg.esperit } : null, iaInici: cfg?.iaInici ?? 0,
    vistes: {},   // tècniques ja vistes en aquest partit (la cinemàtica llarga només surt el primer cop)
  });
  sacada(0);
}

// ---------------------------------------------------------------- posicions i possessió
export function donaBola(p: Jugador) {
  const b = state.ball; if (b.lastTeam !== p.team) { state.recuperacioEquip = p.team; state.recuperacioT = state.t; }   // recuperació de la pilota (plantejament «Contraatac»)
  if (!p.keeper) state.lastShooter = p; /* l'últim jugador de camp amb la pilota és el golejador si entra sola */ b.carrier = p; b.recv = null; b.skate = false; b.lastTeam = p.team; b.vx = b.vy = 0; p.act = 0;
  state.rebotTanca = null; state.menuOferit = false; // possessió nova: es tornarà a oferir el menú
  state.duelCool = Math.max(state.duelCool || 0, tune.pickup_cool); // després de rebre la bola, 1-2 s de patinatge abans de res més
  if (p.team === 0 && !p.keeper) donaGracia(tune.gracia_possessio_s);
  else if (p.team === 1 && !p.keeper) state.graciaRival = Math.max(state.graciaRival || 0, tune.gracia_rival_s); // el rival recupera: avança una mica abans de xutar o passar // l'usuari rep o recupera la pilota: uns segons per patinar sol
  if (p.keeper) p.hold = 1.1; else miraAtac(p); // qui recupera la pilota queda encarat cap a la porteria rival
}
/**
 * Temps de gràcia (`state.gracia`, segons): mentre dura no s'obre cap duel automàtic, la IA no pressiona el portador
 * de l'usuari i el portador rival no força jugades. Es pot patinar sol; el botó ACCIÓ continua obrint el menú.
 * Només allarga la gràcia en curs, mai l'escurça. Ex.: `donaGracia(tune.gracia_jugada_s)`.
 */
export function donaGracia(s: number): void { state.gracia = Math.max(state.gracia || 0, s); state.graciaRival = Math.max(state.graciaRival || 0, Math.min(s, tune.gracia_rival_s)); }
/** Gràcia del rival (`state.graciaRival`, més curta, `gracia_rival_s`): mentre dura el rival amb pilota avança però no xuta ni passa. */
/** Orienta el jugador cap a la porteria que ataca el seu equip (l'equip 0 ataca cap a y = 0, el rival cap a y = 40). */
export function miraAtac(p: Jugador): void { if (!p.keeper) p.hd = p.team === 0 ? -Math.PI / 2 : Math.PI / 2; }
export function sacada(equip: any) {
  const b = state.ball; b.x = 10; b.y = 20; b.vx = b.vy = 0; b.skate = false; b.recv = null; b.carrier = null;
  colocaEquip(0, true); colocaEquip(1, true);
  const fs = jugadorsPista(equip);
  const c = fs.find((p: Jugador) => p.role === 'ALA_ESQUERRE') || fs[0];
  c.x = 10; c.y = 20 + (equip === 0 ? 0.5 : -0.5);
  donaBola(c);
  for (const p of state.players) p.stamina = Math.min(p.maxStamina, p.stamina + 100); // a cada sacada es recupera una mica
  state.ctrl = null; state.target = null; state.duelCool = 1.2;
  actualitzaControl();
  emet('SACADA', { equip });
}

/**
 * Sacada de centre OFICIAL: col·loca els equips (sacada) i obre la cinemàtica de l'inici, amb UN SOL jugador a la pantalla:
 * el sacador, l'àrbitre xiula, un clic i el sacador toca la pilota enrere; llavors la vista passa a un altre jugador (el
 * company que la rep) i, a partir d'allà, l'usuari el mou i controla el partit (3 beats; core/Beats.ts).
 * `motiu`: inici | segona | gol | daurat.
 */
export function sacadaOficial(equip: number, motiu: string = 'inici'): void {
  sacada(equip);
  const b = state.ball, c: Jugador | null = b.carrier;
  const comp = c ? jugadorsPista(equip).filter((p: Jugador) => p !== c && !p.keeper) : [];
  if (!c || !comp.length) { state.mode = 'PATINATGE'; return; }
  const enrere = equip === 0 ? 1 : -1; // «enrere» = cap a la pròpia porteria (l'equip 0 ataca cap a y = 0)
  const mate = comp.sort((p: Jugador, q: Jugador) => (q.y - p.y) * enrere)[0];
  state.mode = 'CINEMATICA'; state.duel = null; state.menu = null;
  const d = { sacada: true, att: c, target: mate, def: null as any, motiu, fi: mate };
  state.cine = { kind: 'sacada', t: 0, d, beat: 0, bt: 0, nBeats: 3, complet: false, forcaText: false, despres: () => {
    mate.x = 10 - 1.5; mate.y = clamp(c.y + enrere * 6, 1.5, 38.5); mate.vx = mate.vy = 0; // el company és a 6 m enrere: el sacador ja no surt a la vista
    donaBola(mate); state.mode = 'PATINATGE'; state.duelCool = Math.max(state.duelCool || 0, tune.pickup_cool); actualitzaControl();
    state.calma = tune.calma_sacada_s; // un instant de calma després de la sacada (sense interrupcions); després tothom es mou
  } };
  emet('XIULET_SACADA', { equip, motiu });
}

/** Comença el partit: el menú de plantejament (si `plantejament_menu`) i després la sacada inicial de l'equip de l'usuari. */
export function iniciPartit(): void {
  if (tune.plantejament_menu > 0) obrePlantejament('inici', () => sacadaOficial(0, 'inici')); else sacadaOficial(0, 'inici');
}

/** Qui controla l'usuari: el portador si l'equip té la bola, si no el jugador més proper a la bola. */
export function actualitzaControl() {
  const b = state.ball, meus = jugadorsPista(0);
  if (b.carrier && b.carrier.team === 0 && !b.carrier.keeper) {
    if (state.ctrl !== b.carrier) { state.ctrl = b.carrier; state.target = null; emet('CONTROL', { p: b.carrier }); }
    return;
  }
  const ref = b.carrier || b;
  if ((state.ctrlBloqueig || 0) > 0 && state.ctrl && !state.ctrl.out && !state.ctrl.bench && state.ctrl.team === 0) return;   // canvi manual recent: l'automàtic no el desfà
  const ordre = candidatsControl(ref), millor = ordre[0] ?? null, bd = millor ? puntsControl(millor, ref) : 1e9;
  const c = state.ctrl;
  // mentre l'usuari té el dit posat (joystick) no se li canvia el jugador: si no, el que movia s'atura i un altre corre cap al dit
  if (!c || c.out || c.bench || c.team !== 0 || (!state.dit && millor !== c && puntsControl(c, ref) - bd > 2.0)) {
    state.ctrl = millor; state.target = null; if (millor) emet('CONTROL', { p: millor });
  }
}
/** Puntuació per triar qui controla l'usuari sense pilota: la distància a la pilota (o al portador), amb +4 si és darrere del portador rival (el que li pot tallar el pas és el que és davant, cap a la porteria pròpia). */
function puntsControl(p: Jugador, ref: { x: number; y: number }): number {
  const darrere = state.ball.carrier && state.ball.carrier.team === 1 && (p.y - ref.y) * avant(1) < -0.5;
  return Math.hypot(p.x - ref.x, p.y - ref.y) + (darrere ? 4 : 0);
}
/** Jugadors de l'usuari ordenats del que més convé controlar al que menys. */
function candidatsControl(ref: { x: number; y: number }): Jugador[] { return jugadorsPista(0).filter((p: Jugador) => !p.keeper).sort((a: Jugador, c: Jugador) => puntsControl(a, ref) - puntsControl(c, ref)); }
/** Canvi manual de jugador (tecla Tab/Q o toc al mapa): passa al següent més convenient (o a `a`) i l'automàtic no el desfà durant `control_bloqueig_s`. */
export function canviaControl(a?: Jugador): void {
  const b = state.ball; if (b.carrier && b.carrier.team === 0) return;   // amb la pilota ja controles qui la porta
  const ref = b.carrier || b, ordre = candidatsControl(ref); if (!ordre.length) return;
  const nou = a ?? ordre[(Math.max(0, ordre.indexOf(state.ctrl)) + 1) % ordre.length];
  if (nou === state.ctrl) return;
  state.ctrl = nou; state.target = null; state.ctrlBloqueig = tune.control_bloqueig_s; emet('CONTROL', { p: nou });
}
export function velocitat(p: Jugador) {
  let s = (tune.speed_base + tune.speed_stat * efectiva(p, 'PAT') / 100) * tune.vel_global; // vel_global: ritme pausat de tothom
  if (p.team === 1) s *= velocitatIA();
  if (state.ball.carrier === p) s *= tune.carry_penalty;
  if (p.stun > 0) s *= 0.35;
  return s * (1 + tune.ritme_bonus * (p.ritme || 0));   // embranzida: patinar seguit i recte dona velocitat extra
}
/**
 * Embranzida del jugador que porta l'usuari (`p.ritme`, 0..1): puja en `ritme_puja_s` segons mentre patina seguit cap on apunta el dit,
 * cau de cop si gira en rodó i baixa en `ritme_baixa_s` quan deixa d'empènyer. Dona velocitat (`ritme_bonus`) i avantatge al regat
 * (`ritme_bonus_regat`): patinar bé té premi. Ex.: 1,8 s patinant recte → ritme 1 → +35 % de velocitat.
 */
export function actualitzaRitme(c: Jugador, dt: number): void {
  const t = state.target, v = Math.hypot(c.vx, c.vy), r = c.ritme || 0;
  let alineat = 0, lluny = false;
  if (t) { const dx = t.x - c.x, dy = t.y - c.y, d = Math.hypot(dx, dy); lluny = d > 1.2; if (d > 0.01 && v > 0.3) alineat = (dx * c.vx + dy * c.vy) / (d * v); }
  if (c.stun > 0) c.ritme = 0;
  else if (lluny && alineat > 0.6 && v > 1) c.ritme = Math.min(1, r + dt / tune.ritme_puja_s);
  else if (lluny && alineat < -0.2) c.ritme = r * Math.exp(-dt * 8);   // mitja volta: perd l'embranzida
  else if (!lluny) c.ritme = Math.max(0, r - dt / tune.ritme_baixa_s);
}
/** Mou un jugador cap a un punt amb acceleració suau, dins dels límits de la pista. */
export function mouA(p: Jugador, tx: number, ty: number, dt: number, vel: number, accel = 0) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  let dvx = 0, dvy = 0;
  if (d > 0.2) { const s = Math.min(vel, d * 4); dvx = dx / d * s; dvy = dy / d * s; }
  const k = accel > 0 ? 1 - Math.exp(-accel * dt) : Math.min(1, 9 * (1 / 60));   // amb `accel` (1/s): inèrcia de patins, independent dels fotogrames
  p.vx += (dvx - p.vx) * k; p.vy += (dvy - p.vy) * k;
  p.x = clamp(p.x + p.vx * dt, 1, 19); p.y = clamp(p.y + p.vy * dt, 1.2, 38.8);
  if (Math.hypot(p.vx, p.vy) > 0.4 && state.ball.carrier !== p) p.hd = Math.atan2(p.vy, p.vx); // el portador sempre mira cap a la porteria rival, amb la pilota davant
}

// ---------------------------------------------------------------- pas de simulació
export function pasPartit(dt: number) {
  const s = state;
  s.t += dt;
  if (s.mode === 'CINEMATICA') { s.patinaT = 0; pasCinematica(dt); return; }
  if (s.mode === 'DUEL') { s.patinaT = 0; s.introT = Math.max(0, s.introT - dt); return; }
  // ---- PATINATGE: temps real
  s.playT += dt; s.patinaT = (s.patinaT ?? 0) + dt;   // segons patinant des de l'última jugada o menú
  s.scroll += (Math.hypot(s.ball.carrier ? s.ball.carrier.vx : 1, s.ball.carrier ? s.ball.carrier.vy : 1) * 60 + 30) * dt;
  s.ctrlBloqueig = Math.max(0, (s.ctrlBloqueig || 0) - dt); s.duelCool = Math.max(0, s.duelCool - dt); s.calma = Math.max(0, (s.calma || 0) - dt); s.gracia = Math.max(0, (s.gracia || 0) - dt); s.graciaRival = Math.max(0, (s.graciaRival || 0) - dt);
  actualitzaControl();
  const c = s.ctrl;
  if (c) actualitzaRitme(c, dt);
  if (c && s.target) mouA(c, s.target.x, s.target.y, dt, velocitat(c), tune.patina_accel);
  else if (c) { // sense empènyer: llisca sobre els patins i es va frenant a poc a poc
    const f = Math.exp(-tune.patina_lliscada * dt); c.vx *= f; c.vy *= f;
    c.x = clamp(c.x + c.vx * dt, 1, 19); c.y = clamp(c.y + c.vy * dt, 1.2, 38.8);
  }
  movimentIA(dt);
  for (const p of s.players) {
    if (p.out || p.bench) continue;
    p.stun = Math.max(0, p.stun - dt); p.noPick = Math.max(0, p.noPick - dt);
    if (p !== c && p.ritme) p.ritme = Math.max(0, p.ritme - dt / tune.ritme_baixa_s);
    const patina = Math.hypot(p.vx, p.vy) > 1; // la FRZ baixa lentament en patinar i es recupera quan s'atura
    p.stamina = clamp(p.stamina + (patina ? -tune.frz_patinar : tune.frz_recupera * factorRecuperaPlantejament(p.team)) * dt, 0, p.maxStamina);
  }
  pasBola(dt);
  if (s.mode !== 'PATINATGE') return;
  const k = s.ball.carrier;
  if (k && k.keeper) { k.hold -= dt; if (k.hold <= 0) porterRepartix(k); }
  if (s.mode === 'PATINATGE') comprovaDuel();
  if (s.mode === 'PATINATGE') comprovaPilotaSolta();
  // el menú d'acció surt sol quan hi ha un rival a prop (comprovaDuel); sense rivals només s'obre amb el botó ACCIÓ
  temporitzadorsTargetes(dt);
  if (s.mode !== 'PATINATGE') return;
  comprovaGuio(); if (s.mode !== 'PATINATGE') return;   // esdeveniments de guió (core/EsdevenimentsGuio.ts)
  comprovaHistoria(); if (s.mode !== 'PATINATGE') return;   // regles del capítol del mode història (core/ReglesHistoria.ts)
  if (tune.moments_max > 0) { const mc = momentPendent(); if (mc) { marcaMoment(mc.m); iniciaBanner({ clau: mc.m, dur: tune.moments_dur_s, color: '#ffcf33', jug: mc.jug }); return; } }   // moment clau (core/MomentsClau.ts): títol, retrat i frase
  // rellotge continu: baixa segon a segon mentre es patina (queda aturat durant duels, cinemàtiques i menús)
  if (s.golden) { s.goldenT += dt; if (s.goldenT >= tune.golden_cap) acabaPartit(); }
  else { s.clock = Math.max(0, s.clock - dt * tune.minuts_part * 60 / tune.durada_part_s); if (s.clock <= 0) acabaPart(); }
}
/**
 * Duel automàtic: s'obre en el moment que un rival és a prop del portador (dins de `duel_radius`), vingui d'on vingui (davant, costat o darrere),
 * perquè el joc s'aturi i surti el menú d'acció, tant si el portador és de l'usuari (menú d'atac) com del rival (menú de defensa). No s'obre
 * durant `duelCool` ni durant el temps de gràcia (`state.gracia`).
 */
export function comprovaDuel() {
  const c = state.ball.carrier;
  if (!c || c.keeper) return;
  if (c.team === 0 && state.mode === 'PATINATGE') { // arribar al porter rival (o travessar la línia de porteria): menú cara a cara; el porter no es pot traspassar mai, ni durant el temps de gràcia o l'enfriament
    const pt = porterDe(1), gl = atacPorteriaY(0), passada = c.y <= gl + 2.5;   // la franja de la línia de gol (tota l'amplada de la zona de porteria) tampoc es pot travessar sense menú
    if (pt && !pt.out && (Math.hypot(c.x - pt.x, c.y - pt.y) < tune.cara_porter_radi || (passada && Math.abs(c.x - 10) < tune.cara_porter_ample))) { iniciaCaraAPorter(c, pt); return; }
  }
  if (c.stun > 0) return;
  if (state.duelCool > 0 || (state.gracia || 0) > 0) { // durant la gràcia no hi ha menú, però tampoc es pot patinar al costat d'un rival: els rivals es retiren fins fora del radi de duel
    // excepció: un rival A TOCAR (`duel_toc_radi`) obre el menú igualment, passat el marge mínim `duel_toc_cool` des de l'última jugada
    if ((state.patinaT ?? Infinity) >= tune.duel_toc_cool) { const o = rivalATocar(c); if (o) { iniciaDuel(c, o, false); return; } }
    for (const p of jugadorsPista(1 - c.team)) {
      const d = dist(p, c); if (p.keeper || d >= tune.duel_radius + 0.4) continue;
      const k = 0.09 / Math.max(0.1, d); p.x += (p.x - c.x) * k; p.y += (p.y - c.y) * k;
    }
    return;
  }
  if (c.team === 0 && c === state.ctrl && tune.zona_xut_auto_radi > 0 && Math.hypot(c.x - 10, c.y - atacPorteriaY(0)) < tune.zona_xut_auto_radi) { // a prop de la porteria rival el menú d'acció surt sol, encara que no hi hagi cap rival a la vora
    const o = rivalProper(c); iniciaDuel(c, o && dist(o, c) < tune.duel_radius * 1.5 ? o : null, true); return;
  }
  // rivals a l'abast: si n'hi ha dos, es veuen tots dos a la cinemàtica i es decideix primer pel de l'esquerra (el menys avançat cap a l'atac); si el primer et talla la jugada, el segon s'ignora
  const prop = jugadorsPista(1 - c.team).filter((p: Jugador) => !p.keeper && p.stun <= 0 && dist(p, c) < tune.duel_radius)
    .sort((x: Jugador, y: Jugador) => (x.y - c.y) * avant(c.team) - (y.y - c.y) * avant(c.team));
  if (prop.length) { iniciaDuel(c, prop[0], false); if (prop[1] && state.duel) state.duel.def2 = prop[1]; }
}
/**
 * El rival de pista (no porter, no atordit) més proper al portador `c` si és a tocar (a menys de `duel_toc_radi` metres), o null.
 * Ex.: rival a 1,5 m amb `duel_toc_radi` = 2 → aquest rival; a 2,8 m → null.
 */
export function rivalATocar(c: Jugador): Jugador | null {
  let o: Jugador | null = null, od = tune.duel_toc_radi;
  for (const p of jugadorsPista(1 - c.team)) { if (p.keeper || p.stun > 0) continue; const d = dist(p, c); if (d < od) { od = d; o = p; } }
  return o;
}
/** El portador de l'usuari és davant del porter: s'obre el menú cara a cara (xutar, driblar, passar, aixeca i pica) i la pilota es juga contra ell. */
export function iniciaCaraAPorter(att: Jugador, porter: Jugador): void {
  const d: Duel = { kind: 'dribble', att, def: porter, atkAct: null, defAct: null, target: null, manual: false, special: 'cara', phase: 1 };
  state.duel = d; state.mode = 'DUEL'; state.menu = { stack: [] }; state.introT = 0.45;
  emet('DUEL', { att, def: porter, manual: false });
  llegeixRival(d);
  empenyMenu(menuPorteria(d));
  if (!comprovaXoc(att, porter)) comprovaHistoriaDuel(att, true);   // primer duel de l'estrella contra el porter: diàleg abans de triar (o consell del tutorial)
}
/**
 * Pilota solta (rebot, fora) o passada del rival en vol: quan el jugador que controla l'usuari i un rival són a menys de
 * `pilota_solta_radi` metres de la pilota, s'obre el duel per la pilota (els dos surten a la vista de dalt amb les opcions).
 * Si no hi ha cap rival a prop, la pilota s'ha d'anar a buscar patinant.
 */
export function comprovaPilotaSolta(): void {
  const b = state.ball, c = state.ctrl;
  if (b.carrier || !c || c.keeper || c.out || state.duelCool > 0 || c.stun > 0 || c.noPick > 0 || b.recv === c || (b.recv && b.recv.team === 0)) return;
  const R = tune.pilota_solta_radi;
  if (Math.hypot(c.x - b.x, c.y - b.y) > R) return;
  let o: Jugador | null = null, od = 1e9;
  for (const p of jugadorsPista(1 - c.team)) { if (p.stun > 0 || p.noPick > 0) continue; const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < od) { od = d; o = p; } }
  if (o && od <= R) iniciaDuelPilota(c, o);
}
/** Obre el duel per la pilota solta (o per una passada rival en vol) entre `a` (usuari) i `r` (rival). */
export function iniciaDuelPilota(a: Jugador, r: Jugador): void {
  const b = state.ball, pas = !!b.recv && b.recv.team !== a.team;
  const d: Duel = { kind: 'pilota', att: a, def: r, pas, manual: true };
  state.duel = d; state.mode = 'DUEL'; state.menu = { stack: [] }; state.introT = 0.45;
  a.vx = a.vy = r.vx = r.vy = 0; state.target = null;
  emet('DUEL', { att: a, def: r, manual: true });
  empenyMenu(menuPilota(d));
}
/**
 * Resol l'opció triada pel duel per la pilota: `lluita` (control d'estic, REG), `arriba` (velocitat, PAT) o `intercepta`
 * (només contra una passada: defensa i bloqueig contra la velocitat del receptor). El rival rep una mica d'atzar igual que
 * l'usuari; qui guanya es queda la pilota, qui perd queda aturat un instant.
 */
export function resolPilota(d: Duel, id: string): void {
  const a = d.att, r = d.def as Jugador, b = state.ball;
  const sua = (j: Jugador, k: string) => efectiva(j, k) * factorEnergia(j) * (1 + (rng() * 2 - 1) * tune.variance);
  const recv: Jugador | null = d.pas ? b.recv : null;
  let va: number, vr: number;
  if (id === 'intercepta') { va = (sua(a, 'ENT') + sua(a, 'BLQ')) / 2; vr = sua(recv || r, 'PAT'); }
  else if (id === 'arriba') { va = sua(a, 'PAT'); vr = sua(r, 'PAT'); }
  else { va = sua(a, 'REG'); vr = sua(r, 'REG'); }
  const guanya = va >= vr, w: Jugador = guanya ? a : (recv && id === 'intercepta' ? recv : r), l: Jugador = guanya ? r : a;
  const plans = plansPilota();
  if (!plans) { aplicaPilota(d, id, guanya, w, l); return; }
  // cinemàtica curta: van a per la pilota, se la disputen i surt qui se l'endú; el resultat s'aplica en acabar
  d.plans = plans; d.win = guanya; d.guanyador = w; d.opcio = id; state.menu = null; state.mode = 'CINEMATICA';
  state.cine = { kind: 'pilota', t: 0, d, beat: 0, bt: 0, nBeats: plans.length, complet: false, forcaText: false, despres: () => aplicaPilota(d, id, guanya, w, l) };
}
/** Aplica el resultat del duel per la pilota: qui guanya arriba a la pilota i se l'endú; qui perd es queda uns instants a terra. */
function aplicaPilota(d: Duel, id: string, guanya: boolean, w: Jugador, l: Jugador): void {
  const a = d.att, b = state.ball;
  state.cine = null; state.duel = null; state.menu = null; state.mode = 'PATINATGE'; state.duelCool = tune.duel_cooldown; donaGracia(tune.gracia_jugada_s);
  w.x = clamp(b.x, 1, 19); w.y = clamp(b.y, 1.2, 38.8); // qui guanya arriba a la pilota; qui perd es queda uns instants a terra
  l.stun = 0.8; l.noPick = 0.8;
  donaBola(w);
  if (guanya && d.pas) state.stats.robades[a.team]++;
  emet(guanya ? 'RECOLLIDA' : 'ROBADA', { p: w, robada: true, intercepta: id === 'intercepta' && !!d.pas, interceptor: id === 'intercepta' && d.pas ? w : null });
  actualitzaControl();
}
export function porterRepartix(k: Jugador) {
  let millor = null, ms = -1e9;
  for (const p of jugadorsPista(k.team)) { const sc = (k.team === 0 ? -p.y : p.y) - dist(p, k) * 0.1; if (sc > ms) { ms = sc; millor = p; } }
  if (millor) llancaPassada(k, millor, ACT.p_rasa);
}
export function temporitzadorsTargetes(dt: number) {
  for (const t of [0, 1]) {
    const tm = state.teams[t];
    for (const p of tm.players) {
      if (p.out && !p.red && p.susp > 0) { p.susp -= dt; if (p.susp <= 0) { p.out = false; p.x = 1.5; p.y = 20; p.stun = 0; emet('RETORN', { p }); } }
    }
    if (tm.subTimer > 0) { // després d'una vermella entra el suplent
      tm.subTimer -= dt;
      if (tm.subTimer <= 0) {
        const sub = tm.players.find((p: Jugador) => p.bench), usats = tm.players.filter((p: Jugador) => p.slot != null && !p.out).map((p: Jugador) => p.slot);
        if (sub) { sub.bench = false; sub.slot = [0, 1, 2, 3].find(s => !usats.includes(s)); sub.x = 1.5; sub.y = 20; emet('RETORN', { p: sub }); }
      }
    }
  }
}
/** Equip amb més jugadors de pista que el rival (power play), o -1. */
export function equipPowerPlay() {
  const a = jugadorsPista(0).length, b = jugadorsPista(1).length;
  return a > b ? 0 : (b > a ? 1 : -1);
}

// ---------------------------------------------------------------- gols, parts i final
export function golMarcat(equip: number, perPati: boolean) {
  const b = state.ball; b.carrier = null; b.vx = b.vy = 0; b.recv = null;
  if (perPati) { // regla del patí: gol anul·lat, lliure indirecte per al porter rival
    emet('GOL_ANULAT', { equip });
    iniciaBanner({ clau: 'anul', dur: 2.6, color: '#ffcf33', despres: () => reiniciaAmbPorter(porterDe(1 - equip)) });
    return;
  }
  state.score[equip]++;
  const altre = state.teams[1 - equip];
  if (equipPowerPlay() === equip) { // un gol en power play allibera un jugador suspès
    const p = altre.players.find((q: Jugador) => q.out && !q.red && q.susp > 0);
    if (p) { p.out = false; p.susp = 0; p.x = 1.5; p.y = 20; emet('RETORN', { p }); }
  }
  emet('GOL', { equip, score: state.score.slice() });
  state.mode = 'CINEMATICA';
  const plansG = plansGol();   // celebració per plans (celebra, cara del golejador, graderia) o, amb plans_gol a 0, la imatge única antiga
  state.cine = { kind: 'goal', t: 0, dur: plansG ? duradaTotal(plansG) : tune.plans_gol_fallback_s, plans: plansG, team: equip, scorer: state.lastShooter && state.lastShooter.team === equip ? state.lastShooter : (jugadorsPista(equip)[0] ?? state.teams[equip].players[0]), despres: () => {
    if (state.golden) { acabaPartit(); return; }
    if (equip === 1 && tune.plantejament_menu > 0) obrePlantejament('gol', () => sacadaOficial(0, 'gol'));   // ens han marcat: es pot canviar el plantejament
    else sacadaOficial(1 - equip, 'gol');
  } };
}
export function reiniciaAmbPorter(k: Jugador) {
  colocaEquip(0, false); colocaEquip(1, false);
  const b = state.ball; b.x = k.x; b.y = k.y; donaBola(k); k.hold = 1.0;
  state.mode = 'PATINATGE'; state.duelCool = 1.0; state.ctrl = null; actualitzaControl();
}
export function iniciaBanner(o: any) {
  state.mode = 'CINEMATICA';
  state.cine = { kind: 'banner', t: 0, dur: o.dur || 2.4, clau: o.clau, color: o.color || '#fff', despres: o.despres, jugs: o.jugs, guanya: o.guanya, jug: o.jug };
  emet('BANNER', { clau: o.clau });
}
/**
 * Bully (faceoff, art. 13 del reglament): l'àrbitre atura el joc i un jugador de cada equip es disputa la bola
 * cara a cara. Guanya qui té més control d'estic (REG) amb una mica d'atzar. Es mostra com un bàner curt.
 */
export function iniciaBully(x: number, y: number): void {
  const cx = clamp(x, 2, 18), cy = clamp(y, 2, 38);
  const mesProper = (t: number): Jugador | null => { let m: Jugador | null = null, md = 1e9; for (const p of jugadorsPista(t)) { const dd = Math.hypot(p.x - cx, p.y - cy); if (dd < md) { md = dd; m = p; } } return m; };
  const a = mesProper(0), r = mesProper(1); if (!a || !r) return;
  const b = state.ball; b.carrier = null; b.recv = null; b.skate = false; b.x = cx; b.y = cy; b.vx = b.vy = 0;
  a.x = cx - 0.5; a.y = cy; r.x = cx + 0.5; r.y = cy; a.vx = a.vy = r.vx = r.vy = 0; a.stun = r.stun = 0;
  for (const p of state.players) { // la resta, a 3 m del lloc del bully
    if (p === a || p === r || p.out || p.bench || p.keeper) continue;
    const dd = Math.hypot(p.x - cx, p.y - cy); if (dd < 3) { p.x = clamp(cx + (p.x - cx) / (dd || 1) * 3.2, 1, 19); p.y = clamp(cy + (p.y - cy) / (dd || 1) * 3.2, 1, 39); }
  }
  state.stats.bullies = (state.stats.bullies || 0) + 1;
  iniciaBanner({ clau: 'bully', dur: 1.6, color: '#ffe14a', jugs: [a, r], despres: () => {   // després del bàner, el minijoc: el jugador prem el botó tan de pressa com pugui
    const fi = (guanya: Jugador): void => {
      donaBola(guanya); state.mode = 'PATINATGE'; state.duelCool = tune.duel_cooldown; donaGracia(tune.gracia_jugada_s);
      iniciaBanner({ clau: guanya.team === 0 ? 'bullyGuanyat' : 'bullyPerdut', dur: 1.4, color: guanya.team === 0 ? '#7dffa8' : '#ff8a8a', jugs: [a, r], guanya });
    };
    const forca = Math.max(0.8, Math.min(1.25, efectiva(r, 'REG') / Math.max(1, efectiva(a, 'REG'))));   // un rival més hàbil empeny una mica més fort
    state.mode = 'CINEMATICA'; state.cine = { kind: 'bully', t: 0, dur: tune.bully_dur_s, toc: 0, puls: 0, forca, clau: 'bullyPrem', color: '#ffe14a', jugs: [a, r], fi: (g: boolean) => fi(g ? a : r) };
  } });
}
/** Un toc del botó del bully: la tira avança cap al jugador. */
export function bullyToc(): void { const c = state.cine; if (c && c.kind === 'bully') { c.toc = Math.min(1, c.toc + tune.bully_toc); c.puls = 1; state.stats.bullyToc = (state.stats.bullyToc || 0) + 1; } }
/** Un pas del minijoc del bully: el rival fa recular la tira (amb onades) i acaba en arribar a un extrem o quan s'acaba el temps (empat: guanya el rival). */
function pasBully(dt: number): void {
  const c = state.cine!; c.t += dt; c.puls = Math.max(0, c.puls - dt * 6);
  c.toc = Math.max(-1, c.toc - tune.bully_rival * c.forca * (1 + 0.35 * Math.sin(c.t * 3.1)) * dt);
  if (c.toc >= 1 || c.toc <= -1 || c.t >= c.dur) { const f = c.fi, g = c.toc > 0; state.cine = null; f(g); }
}
export function acabaPart() {
  if (state.half === 1) {
    emet('PART', { half: 1 });
    iniciaBanner({ clau: 'descans', dur: 2.0, color: '#7fd1ff', despres: () => {
      state.half = 2; state.clock = tune.minuts_part * 60; for (const p of state.players) p.stamina = p.maxStamina; // el descans recupera tota la FRZ
      state.teams[0].fouls = 0; state.teams[1].fouls = 0;
      state.teams[1].formation = 'PRESSIO_ALTA'; // el rival aprieta a la 2a part
      if (tune.plantejament_menu > 0) obrePlantejament('segona', () => sacadaOficial(1, 'segona')); else sacadaOficial(1, 'segona');
      state.sceneReq = 'halftime';
    } });
  } else if (state.score[0] === state.score[1]) { // empat: gol d'or
    state.golden = true; state.goldenT = 0;
    iniciaBanner({ clau: 'golDor', dur: 2.6, color: '#ffcf33', despres: () => { sacadaOficial(1, 'daurat'); } });
  } else acabaPartit();
}
export function acabaPartit() {
  const [a, b] = state.score;
  state.winner = a > b ? 0 : (b > a ? 1 : -1);
  state.gained = state.winner === 0 ? 'victoria' : (state.winner === 1 ? 'derrota' : 'empat');
  emet('FINAL', { winner: state.winner });
  iniciaBanner({ clau: 'final', dur: 2.2, color: '#fff', despres: () => { state.sceneReq = 'results'; state.mode = 'PATINATGE'; } });
}

// ---------------------------------------------------------------- duels
/** Obre un duel. `forcat` ('shot'|'pass') força el tipus quan el rival juga sense defensor a prop. */
export function iniciaDuel(att: Jugador, def: Jugador | null, manual?: boolean, forcat?: boolean | string) {
  const d: Duel = { kind: 'dribble', att, def, atkAct: null, defAct: null, target: null, manual, special: null, phase: 1, forcat, embranzida: att.ritme || 0 };
  state.duel = d; state.mode = 'DUEL'; state.menu = { stack: [] }; state.introT = 0.45;
  emet('DUEL', { att, def, manual });
  if (att.team === 0) { llegeixRival(d); empenyMenu(menuAtac(d)); if (!comprovaXoc(att, def)) comprovaHistoriaDuel(att); return; }
  planificaAtacIA(d);
  atacantDecideix(d);
}
/**
 * Lectura del rival («tell»): quan l'usuari ataca, el defensor i el porter rivals ja han decidit com respondran (segons el seu arquetip) i
 * l'usuari en veu la postura. La lectura és certa amb probabilitat `tell_base` + (millor de REG/PAS − 65)·`tell_per_punt` − `tell_ia`·nivell de la IA,
 * entre `tell_min` i `tell_max`; si no, veu una altra resposta. Escriu a `d`: defPrevista/defPrevistaDe/tell i porterPrevist/tellPorter.
 */
export function llegeixRival(d: Duel): void {
  const att = d.att, pOk = clamp(tune.tell_base + (Math.max(efectiva(att, 'REG'), efectiva(att, 'PAS')) - 65) * tune.tell_per_punt - tune.tell_ia * nivellIA(), tune.tell_min, tune.tell_max);
  const veu = (real: string, pool: string[]): string => { if (rng() < pOk) return real; const altres = pool.filter(a => a !== real); return altres[Math.floor(rng() * altres.length)] || real; };
  d.defPrevista = null; d.defPrevistaDe = null; d.tell = null;
  d.defLlegit = false; d.porterLlegit = false;
  const llegida = (p: Jugador, prev: string, pool: string[]) => { const r = jugadaRepetida(p.keeper ? 'porter' : 'camp'); return p.team === 1 && !!r && prev === pool.reduce((m, a) => (((COUNTER[r] || {})[a] || 0) < ((COUNTER[r] || {})[m] || 0) ? a : m), pool[0]); };
  if (d.def && !d.def.keeper) { d.defPrevistaDe = d.def; d.defPrevista = preveuDefensaIA(d.def, POOL_DEF); d.defLlegit = llegida(d.def, d.defPrevista, POOL_DEF); d.tell = d.defLlegit ? d.defPrevista : veu(d.defPrevista, POOL_DEF); }   // si t'ha llegit, ho veus clar
  const k = porterDe(1 - att.team);
  d.porterPrevist = k && !k.out ? preveuDefensaIA(k, POOL_PORTER) : null; d.porterLlegit = !!d.porterPrevist && llegida(k!, d.porterPrevist, POOL_PORTER); d.tellPorter = d.porterPrevist ? (d.porterLlegit ? d.porterPrevist : veu(d.porterPrevist, POOL_PORTER)) : null;
}
/** L'atacant ha triat: paga l'energia i fixa el defensor. El rival respon sol o li toca a l'usuari. */
export function atacantDecideix(d: Duel) {
  const A = ACT[d.atkAct], att = d.att;
  att.stamina = Math.max(0, att.stamina - A.cost);
  if (att.team === 0) { const b = A.base || d.atkAct; if (COUNTER[b]) (state.histAtac ??= []).push(b); }   // el rival recorda les jugades de l'usuari (TacticsAI.jugadaRepetida)
  if (A.kind === 'shot') {
    d.def = porterDe(1 - att.team);
    // un rival de camp enmig del xutador i la porteria pot desviar el xut o quedar-se la pilota abans que arribi al porter
    d.blocador = d.special ? null : rivalALiniaDeXut(att, tune.bloc_xut_radi); d.blocat = null; d.blocadorFalla = null;
    if (d.blocador && d.blocador.team === 0) { d.esperant = 'bloqueig'; empenyMenu(menuBloqueigXut(d)); return; }   // és de l'usuari: tria què intenta
    if (d.blocador) resolBloqueigXut(d, triaBloqueigIA(d, d.blocador));
  }
  else if (A.kind === 'pass' && d.target && !A.wall) { // la passada es pot tallar mentre viatja per la pista (com a Tsubasa); la paret es juga contra qui et marca
    const tallador = rivalTallaPassada(att, d.target, tune.intercepta_radi);
    d.intercepta = !!tallador;
    d.def = tallador;   // la passada només es pot tallar si hi ha un rival al mig de la trajectòria; si no, és sempre correcta
  }
  else if (!d.def && d.target) { const o = rivalProper(att); d.def = o && dist(o, att) < 4 ? o : null; }
  continuaDefensa(d);
}
/** Després de l'acció de l'atacant (i de l'intent de tallar el xut, si n'hi ha): respon el defensor o el porter, usuari o IA, i es llança la jugada. */
export function continuaDefensa(d: Duel) {
  const att = d.att;
  if (d.blocat) { d.defAct = null; llancaJugada(d); return; }   // xut tallat: el porter no hi intervé
  if (att.team === 1) { // l'usuari defensa: veu què prepara el rival (tira de torns del GDD)
    if (!d.def) { llancaJugada(d); return; }
    empenyMenu(d.kind === 'shot' ? menuPorter(d) : menuDefensa(d)); comprovaHistoriaDefensa();
  } else {
    if (d.special && d.kind === 'dribble') d.defAct = 'k_bloca';
    else if (d.kind === 'shot') d.defAct = d.porterPrevist || triaDefensaIA(d.def, d.atkAct, POOL_PORTER);   // el porter fa el que ja tenia pensat (i que l'usuari ha pogut llegir)
    else if (d.def) {
      const pool = d.intercepta ? POOL_DEF.filter(a => a !== 'd_entrada') : POOL_DEF;
      d.defAct = d.defPrevista && d.def === d.defPrevistaDe && pool.includes(ACT[d.defPrevista].base || d.defPrevista) ? d.defPrevista : triaDefensaIA(d.def, d.atkAct, pool);
    }
    if (d.def && d.defAct) d.def.stamina = Math.max(0, d.def.stamina - ACT[d.defAct].cost); // el rival també paga la seva defensa
    llancaJugada(d);
  }
}
/** L'usuari ha triat què fa el seu jugador de la línia de xut: 'desvia', 'queda' o 'deixa' (no s'hi posa i ho deixa al porter). */
export function blocadorDecideix(d: Duel, mode: 'desvia' | 'queda' | 'deixa') {
  state.menu.stack = []; d.esperant = null;
  if (mode === 'deixa') d.blocador = null; else resolBloqueigXut(d, mode);
  continuaDefensa(d);
}
export function defensorDecideix(d: Duel, did: string) {
  d.defAct = did; d.def.stamina = Math.max(0, d.def.stamina - ACT[did].cost);
  llancaJugada(d);
}
/** Resol el duel i obre la cinemàtica (la capa visual dibuixa la seqüència). */
export function llancaJugada(d: Duel, ajusta?: (d: Duel) => void) {
  { // esperit d'equip: l'equip que el té encès juga aquesta jugada amb bonus (valorsDuel el llegeix de l'equip) i en gasta una
    const ta = state.teams[d.att.team], td = d.def ? state.teams[d.def.team] : null;
    d.esperitAtt = ta.esperitJugades > 0; d.esperitDef = !!td && td.esperitJugades > 0;
    avalua(d); registraJugada(d); registraXutMoment(d);
    if (d.esperitAtt) ta.esperitJugades--; if (d.esperitDef && td) td.esperitJugades--;
  }
  if (ajusta) ajusta(d);
  if (d.foul) decideixFalta(d);
  d.clauRes = clauResultat(d);
  d.plans = plansJugada(d);   // xut, passada i regat es compten amb plans curts (data/plans.json); amb l'interruptor a 0 (plans_xut, plans_passada, plans_regat), amb els beats antics
  state.mode = 'CINEMATICA'; state.menu = null;
  state.cine = { kind: ACT[d.atkAct].kind, t: 0, d, beat: 0, bt: 0, nBeats: nombreBeats(d), complet: false, forcaText: false, despres: () => aplicaResultat(d) };
  if (ACT[d.atkAct].kind === 'shot') state.stats.xuts[d.att.team]++;
  emet('JUGADA', { d });
}
/** Instant on la celebració del gol s'atura esperant el clic: acabat el pla de la celebració i el de la cara amb el nom del golejador. */
const esperaGol = (c: any): number => (c.plans ? c.plans.slice(0, 2).reduce((a: number, q: { dur: number }) => a + q.dur, 0) : c.dur) - 0.001;
export function pasCinematica(dt: number) {
  const c = state.cine; if (!c) { state.mode = 'PATINATGE'; return; }
  if (c.kind === 'guio') return pasGuio(c, dt);
  if (c.d) { // una jugada: els beats quiets esperen un clic; els de pilota en vol avancen sols (core/Beats.ts)
    c.bt += dt; const pl = beatPla(c.kind, c.beat, finalAuto(c), c.d);
    if (pl.auto && c.bt >= pl.dur) passaBeat(c);
    else if (c.kind === 'sacada' && c.beat === 0 && c.d.att.team === 1 && c.bt >= tune.sacada_ia_s) passaBeat(c);   // la sacada de la IA és automàtica; la de l'usuari espera el seu toc
    return;
  }
  if (c.kind === 'bully') return pasBully(dt);
  c.t += dt;
  if (c.kind === 'goal' && !c.clicat) { const espera = esperaGol(c); if (c.t >= espera) c.t = espera; return; }   // la celebració avança sola (pose de celebració i nom del golejador) i s'espera el clic només per reprendre el joc
  if (c.t >= c.dur) { const f = c.despres; state.cine = null; f && f(); }
}
/**
 * Clic (o Espai/Enter) durant la cinemàtica d'una jugada: si la frase del narrador encara s'està escrivint,
 * la mostra sencera; si ja és completa, passa al beat següent (o acaba la jugada).
 */
export function avancaCinematica() {
  const c = state.cine; if (!c) return;
  if (c.kind === 'bully') { bullyToc(); return; }
  if (c.kind === 'guio') { saltaGuio(c); return; }
  if (c.kind === 'goal') { // la celebració espera el clic del jugador: el primer surt de la celebració (segueixen la cara i la graderia), el segon la salta
    if (c.t >= esperaGol(c) - 0.01) { c.clicat = true; c.t = c.dur; }   // només es pot reprendre quan ja s'ha vist la celebració i el nom
    return;
  }
  if (!c.d) return;
  if (c.d.plans) { // jugada per plans: abans del resultat un clic només completa la frase (per saltar hi ha el botó SALTA); al resultat, passa
    const res = c.d.plans.findIndex((q: { pla: string }) => q.pla === 'resultat');
    if (res > c.beat) { c.forcaText = true; return; }
    if (c.beat >= c.nBeats - 1 || c.complet) passaBeat(c); else c.forcaText = true;
    return;
  }
  if (beatPla(c.kind, c.beat, finalAuto(c), c.d).auto) { if (c.beat >= c.nBeats - 1) passaBeat(c); return; } // pilota en vol: ni s'atura ni s'accelera; el beat del resultat, que va sol, sí que es pot saltar amb un clic
  if (!c.complet) { c.forcaText = true; return; }
  passaBeat(c);
}
/**
 * Botó SALTA (en un extrem del visor): salta la cinemàtica fins al RESULTAT, que es continua veient i esperant el clic de sempre.
 * Jugada per plans → pla `resultat`; jugada per beats o sacada → últim beat; gol i bàners → acaben; esdeveniment de guió → se salta.
 * Si ja és al resultat, l'acaba. Al minijoc del bully no fa res. Ex.: un xut al pla 2 → `saltaCinematica()` → pla del resultat.
 */
export function saltaCinematica(): void {
  const c = state.cine; if (!c || c.kind === 'bully') return;
  if (c.kind === 'guio') { saltaGuio(c); return; }
  if (!c.d) { c.clicat = true; c.t = c.dur; return; }
  const res = c.d.plans ? c.d.plans.findIndex((q: { pla: string }) => q.pla === 'resultat') : -1;
  const fi = res >= 0 ? res : c.nBeats - 1;
  if (c.beat < fi) { c.beat = fi; c.bt = 0; c.complet = false; c.forcaText = false; emet('BEAT'); return; }
  passaBeat(c);
}
/** Passa al beat següent (o acaba la jugada si era l'últim). */
function passaBeat(c: any): void {
  c.beat++; c.bt = 0; c.complet = false; c.forcaText = false; emet('BEAT');
  if (c.beat >= c.nBeats) { const f = c.despres; state.cine = null; f && f(); }
}

// ---------------------------------------------------------------- aplicar el resultat al partit
export function llancaPassada(des: Jugador, a: Jugador, A: any) {
  const b = state.ball, S = tune.pass_speed;
  b.carrier = null; b.x = des.x; b.y = des.y; b.recv = a; b.skate = !!A.skate; b.lastTeam = des.team;
  let tx = a.x + a.vx * 0.4, ty = a.y + a.vy * 0.4;
  if (A.bank) { const paret = a.x < 10 ? 0 : 20; tx = paret === 0 ? -tx : 40 - tx; } // passada a la tanca: apunta al mirall
  const dx = tx - b.x, dy = ty - b.y, dd = Math.hypot(dx, dy) || 1;
  b.vx = dx / dd * S; b.vy = dy / dd * S;
  des.noPick = 0.6;
  emet('PASSADA', { from: des, to: a, bank: !!A.bank, skate: !!A.skate });
}
/**
 * Després de guanyar un regat (o una paret) el jugador continua AVANÇANT cap a la porteria rival: s'esborra el punt de
 * destí que l'usuari havia tocat abans del duel (si era enrere, el jugador es girava i corria cap a la seva porteria)
 * i se li dona un petit impuls cap a l'atac, amb la mirada cap allà.
 */
function avancaSol(p: Jugador): void {
  if (p === state.ctrl) state.target = null;
  p.vx = 0; p.vy = avant(p.team) * 3; p.hd = p.team === 0 ? -Math.PI / 2 : Math.PI / 2;
}
export function aplicaResultat(d: Duel) {
  state.duel = null; state.cine = null; state.mode = 'PATINATGE'; state.duelCool = tune.duel_cooldown;
  donaGracia(tune.gracia_jugada_s); // després de cada jugada: uns segons de patinatge sense duels automàtics ni pressió
  const A = ACT[d.atkAct], att = d.att, def = d.def;
  sumaEsperitJugada(d);
  if (d.foul) {
    att.stun = 0; if (def && !def.out) def.stun = 1.4;
    if (d.after === 'penal' || d.after === 'free') iniciaEspecial(d.after, att.team);
    return;
  }
  if (d.special) { aplicaEspecial(d); return; }
  if (d.res === 'embolicada') { iniciaBully(att.x, att.y); return; } // jugada embolicada: bully al lloc
  if (A.kind !== 'shot' && def) state.stats.duelsGuanyats[d.win ? att.team : def.team]++;
  if (A.kind === 'dribble') {
    if (d.win) {
      const f = avant(att.team), pas = d.atkAct === 'conduir' ? 1.6 : 2.8;
      att.y = clamp(att.y + f * pas, 1.5, 38.5);
      avancaSol(att);
      if (def) { att.x = clamp(att.x + (att.x < def.x ? -1 : 1) * 0.9, 1.5, 18.5); def.stun = 1.8; }
    } else if (def) { donaBola(def); att.stun = 1.5; state.stats.robades[def.team]++; emet('ROBADA', { p: def }); }
  } else if (A.kind === 'pass') {
    if (A.wall) { // paret: el company torna la bola i el portador guanya metres
      if (d.win) { att.y = clamp(att.y + avant(att.team) * 4.2, 1.5, 38.5); avancaSol(att); if (def) def.stun = 1.6; }
      else if (def) { donaBola(def); att.stun = 1.2; state.stats.robades[def.team]++; emet('ROBADA', { p: def }); }
    } else if (d.win || !def) { // la passada arriba: la pilota és al receptor (on l'ha vist la cinemàtica)
      donaBola(d.target); miraAtac(att); emet('PASSADA', { from: att, to: d.target, bank: !!A.bank, skate: !!A.skate });
      if (A.remat) rematadaDePrimera(d.target, A.remat, att);   // passa i remata: el receptor xuta sense parar la pilota
    }
    else { donaBola(def); att.stun = 1.2; state.stats.robades[def.team]++; emet('ROBADA', { p: def, intercepta: !!d.interceptor, interceptor: d.interceptor || null }); }
  } else resultatXut(d);
}
/**
 * Esperit d'equip (0..100): puja amb les jugades guanyades (`esperit_duel`), les robades i xuts tallats (`esperit_robada`), les aturades
 * (`esperit_aturada`), els gols (`esperit_gol`) i també, una mica, quan te'n fan un (`esperit_gol_rebut`: la remuntada). En arribar a 100 s'encén:
 * les `esperit_jugades` jugades següents de l'equip tenen +`esperit_bonus` i la barra torna a zero.
 */
export function sumaEsperit(equip: number, n: number): void {
  const t = state.teams[equip]; if (!t || n <= 0) return;
  if (equip === 0 && state.historia && !state.historia.esperit) return;   // mode història: l'Alpicat no té esperit d'equip fins al capítol 6
  t.esperit = Math.min(100, (t.esperit || 0) + n);
  if (t.esperit >= 100) { t.esperit = 0; t.esperitJugades = tune.esperit_jugades; emet('ESPERIT', { equip }); }
}
function sumaEsperitJugada(d: Duel): void {
  const A = ACT[d.atkAct], a = d.att.team, def = d.def;
  if (d.foul || d.res === 'embolicada') return;
  if (A.kind === 'shot') {
    if (d.res === 'goal') { sumaEsperit(a, tune.esperit_gol); sumaEsperit(1 - a, tune.esperit_gol_rebut); }
    else if (d.res === 'blocat') sumaEsperit(1 - a, tune.esperit_robada);
    else if (d.res === 'save' || d.res === 'rebound') sumaEsperit(1 - a, tune.esperit_aturada);
  } else if (def && d.defAct) sumaEsperit(d.win ? a : def.team, d.win ? tune.esperit_duel : tune.esperit_robada);
}
/**
 * Rematada de primera: `p` acaba de rebre la passada de `de` i xuta sense parar la pilota amb l'acció `act` (`x_primera` o la rematada d'una combinació).
 * El porter no té temps de col·locar-se (`remat_bonus` a V_atk) i l'usuari no tria res entremig; si defensa, sí que tria amb el seu porter (o amb el jugador que és a la línia de xut).
 */
export function rematadaDePrimera(p: Jugador, act: string, de: Jugador): void {
  const d: Duel = { kind: 'shot', att: p, def: null, atkAct: act, defAct: null, target: null, special: null, phase: 1, primera: true, assistent: de };
  state.duel = d; state.mode = 'DUEL'; state.menu = { stack: [] }; state.introT = 0.3; state.gracia = 0;
  if (p.team === 0) state.ctrl = p;
  emet('DUEL', { att: p, def: null, manual: false });
  atacantDecideix(d);
}
export function resultatXut(d: Duel) {
  const att = d.att, def = d.def, b = state.ball;
  att.stun = 0.6; state.lastShooter = att;
  if (d.res === 'blocat') { // tallat per un jugador de camp: se la queda (robada) o la desvia i queda solta al seu costat
    const bl = d.blocador as Jugador;
    if (d.blocat === 'queda') { donaBola(bl); state.stats.robades[bl.team]++; emet('ROBADA', { p: bl, intercepta: true, interceptor: bl }); return; }
    const costat = rng() < 0.5 ? -1 : 1, enrere = -avant(att.team);
    b.carrier = null; b.recv = null; b.skate = false; b.lastTeam = bl.team;
    b.x = clamp(bl.x + costat * 0.8, 1, 19); b.y = clamp(bl.y + enrere * 0.5, 1.2, 38.8); b.vx = costat * (2.5 + rng() * 2); b.vy = enrere * (1 + rng() * 2.5);
    att.noPick = 0.5; bl.noPick = 0.4; att.stun = 0;
    emet('REBOT_VIU', { x: b.x, y: b.y });
    return;
  }
  if (d.res === 'goal' || d.res === 'anul') {
    b.carrier = null; b.x = 10; b.y = atacPorteriaY(att.team) + (att.team === 0 ? -0.4 : 0.4); b.vx = b.vy = 0;
    b.skate = ACT[d.atkAct].skate; golMarcat(att.team, d.res === 'anul');
  } else if (d.res === 'fora') { // surt fora: rebota a la tanca del fons i torna viva a la pista (sense sacada ni aturada)
    const t = d.tanca || puntRebotTanca(att); d.tanca = t;
    b.carrier = null; b.recv = null; b.skate = false; b.lastTeam = att.team;
    b.x = t.x; b.y = t.y; b.vx = t.vx; b.vy = t.vy;
    att.noPick = 0.4; if (def) def.noPick = 0.4; att.stun = 0;
    emet('FORA', { x: t.x, y: t.y, vx: t.vx, vy: t.vy, equip: att.team, p: att });
  } else if (d.res === 'save') {
    emet('ATURADA', { p: def });
    if (d.bully) { const gl = defensaPorteriaY(def.team), endins = def.team === 0 ? -1 : 1; iniciaBully(b.x < 10 ? 5.5 : 14.5, gl + endins * 1.5); } // retinguda a les guardes: bully a la cantonada de l'àrea
    else donaBola(def); // el porter la treu amb l'estic
  }
  else { // rebot viu: rebutjada endavant, dins l'àrea de 9 x 5,40 (pot caure a un atacant); desviada, a la banda o darrere la porteria
    const gl = defensaPorteriaY(def.team), endins = def.team === 0 ? -1 : 1;
    b.carrier = null; b.recv = null; b.skate = false; b.lastTeam = def.team;
    if (d.desvia === 'darrere') { // desviada darrere la porteria: queda viva al passadís del fons, lluny de la boca de gol
      const costat = rng() < 0.5 ? -1 : 1; b.x = 10 + costat * (1.2 + rng() * 2); b.y = gl - endins * (1.2 + rng() * 0.8); b.vx = costat * (1 + rng()); b.vy = 0;
    } else if (d.desvia === 'banda') { // desviada a la banda: cap a la tanca lateral, a prop de la línia de gol
      const costat = rng() < 0.5 ? -1 : 1; b.x = 10 + costat * (7 + rng() * 2); b.y = gl + endins * (1 + rng() * 3); b.vx = costat * (1.5 + rng()); b.vy = endins * rng();
    } else { b.x = 10 + (rng() * 2 - 1) * 3.5; b.y = gl + endins * (1.5 + rng() * 3.5); b.vx = (rng() * 2 - 1) * 2.5; b.vy = endins * (1 + rng() * 2); }
    att.noPick = 0.5; def.noPick = 0.5; att.stun = 0;
    emet('REBOT_VIU', { x: b.x, y: b.y });
  }
}

// ---------------------------------------------------------------- lliure directe i penal
export function iniciaEspecial(tipus: string, equip: number) {
  const fs = jugadorsPista(equip);
  let xutador = fs[0]; for (const p of fs) if (efectiva(p, 'XUT') > efectiva(xutador, 'XUT')) xutador = p;
  const gl = atacPorteriaY(equip), endins = equip === 0 ? 1 : -1, porter = porterDe(1 - equip);
  const puntY = gl + endins * (tipus === 'penal' ? 5.4 : 7.4);
  let a = 0;
  for (const p of fs) { if (p === xutador) continue; p.x = 4 + a * 6; p.y = 20; p.vx = p.vy = 0; a++; }
  a = 0; for (const p of jugadorsPista(1 - equip)) { p.x = 3 + a * 4.5; p.y = 21; p.vx = p.vy = 0; a++; }
  xutador.x = 10; xutador.y = puntY; xutador.vx = xutador.vy = 0; xutador.hd = equip === 0 ? -Math.PI / 2 : Math.PI / 2; xutador.stun = 0;
  porter.x = 10; porter.y = gl + endins * 0.8; porter.vx = porter.vy = 0;
  donaBola(xutador);
  emet(tipus === 'penal' ? 'PENAL' : 'LLIURE_DIRECTE', { equip });
  const d: Duel = { kind: 'shot', att: xutador, def: porter, atkAct: null, defAct: null, target: null, special: tipus, phase: 1, manual: false };
  state.duel = d; state.duelCool = 1.5; state.ctrl = equip === 0 ? xutador : state.ctrl;
  iniciaBanner({ clau: tipus === 'penal' ? 'penal' : 'lliure', dur: 1.8, color: '#ffcf33', despres: () => {
    state.mode = 'DUEL'; state.cine = null; state.menu = { stack: [] }; state.introT = 0.5;
    if (equip === 0) empenyMenu(menuEspecial(d));
    else { planificaAtacIA(d); atacantDecideix(d); }
  } });
}
/**
 * Regat guanyat al porter (cara a cara): l'atacant el deixa enrere i xuta sol. Entra amb probabilitat `regat_porter_gol` (70 %); si no, el porter
 * encara hi arriba (aturada) o el xut surt fora, segons el que hagi tret el càlcul normal del xut.
 */
function xutAutoPorter(d: Duel): void {
  const att = d.att;
  d.kind = 'shot'; d.atkAct = 'x_ras'; d.special = null; d.phase = 2; d.foul = false; d.def = porterDe(1 - att.team); d.defAct = 'k_bloca'; d.win = false; d.portaBuida = true;   // porter superat: el xut va a porta buida
  att.y = clamp(att.y + avant(att.team) * 2, 1.5, 38.5);
  llancaJugada(d, (q: Duel) => {
    q.res = 'goal'; q.win = true; q.pal = false; q.bully = false; q.parada = null; q.alcada = null; q.reflexos = false;   // porta buida: gol segur, el porter no torna a aparèixer
    q.clauRes = clauResultat(q);
  });
}
export function aplicaEspecial(d: Duel) {
  const A = ACT[d.atkAct], att = d.att, def = d.def;
  if (A.kind === 'dribble') { // primer torn del lliure directe: arrencar i driblar el porter
    if (d.win && d.special === 'cara') { xutAutoPorter(d); return; }   // cara a cara: regat guanyat → xut automàtic
    if (d.win) {
      d.phase = 2; d.atkAct = null; d.defAct = null; d.foul = false;
      state.duel = d; state.mode = 'DUEL'; state.menu = { stack: [] }; state.introT = 0.4;
      att.y += avant(att.team) * 3.2;
      if (att.team === 0) empenyMenu(menuXuts(d, true));
      else { planificaAtacIA(d); atacantDecideix(d); }
      return;
    }
    donaBola(def); att.stun = 1; emet('ATURADA', { p: def }); return;
  }
  d.special = null; resultatXut(d);
}
