<!-- PROTOTYPE - NOT FOR PRODUCTION -->
<!-- Question: És divertit llegir el duel i triar bé la jugada en un partit curt? -->
<!-- Date: 2026-12-01 -->

# OK Legends — Arquitectura del prototip

Prototip jugable al navegador (JavaScript pla, sense compilació) d'**OK Legends**, un joc d'hoquei patins
tàctic amb duels estil JRPG i cinemàtiques d'anime. S'obre fent doble clic a `index.html` i funciona
sense connexió.

> Estat: prototip (Milestone 1 del GDD). Idioma per defecte: **català**.

## Com jugar

- **Toca el radar** (meitat inferior) i el teu patinador hi va. També pots arrossegar.
- Quan un rival t'atrapa s'obre un **duel**: el temps es congela i tries la jugada al menú.
- **ACCIÓ / PAUSA** obre el menú de jugades quan tens la bola, o la tàctica de l'equip si no la tens.
- Teclat: fletxes per moure, **Espai** per al menú, **1-9** per triar, **Esc** per tornar enrere, **P** pausa, **M** silenci.
- Al títol pots escriure el **nom de l'equip** (per defecte *HC Alpicat*) i triar l'equipació titular o suplent.
- Mantén premut durant una cinemàtica per accelerar-la.

## Estructura de carpetes

```text
prototypes/ok-legends/
├── index.html            Peu del joc: bucle fix, entrada tàctil/teclat, escenes (títol, joc, pausa, descans, final)
├── config.js             TOTS els valors d'ajust (velocitats, dificultat del rival, faltes...)
├── src/
│   ├── core/             NUCLI: regles i simulació. No toca el DOM, el canvas ni l'àudio
│   │   ├── types.js          Tipus del domini (JSDoc) i constants de la pista
│   │   ├── PhysicsRadar.js   Bola: trajectòria, rebots a la tanca, gols, recollida
│   │   ├── TacticsAI.js      IA: formacions, pressió, decisions del rival (dificultat suau)
│   │   ├── DuelResolver.js   Fórmules atac contra defensa, faltes i targetes
│   │   └── MatchEngine.js    Màquina d'estats del partit, duels, gols, parts, lliures directes
│   ├── data/             DADES: res de lògica
│   │   ├── textos.ca.js      Tots els textos visibles, en català
│   │   ├── equipament.js     Equipacions (kits), estics i patins
│   │   ├── accions.js        Catàleg d'accions i taula pedra-paper-tisora
│   │   └── equips.js         Formacions i plantilles dels dos equips
│   └── ui/               CAPA VISUAL: dibuix, animacions, sons, menús
│       ├── Dibuix.js         Patinadors d'anime, bola, pavelló, text de còmic
│       ├── Juice.js          Sacsejada, hit-stop, partícules, sons, vibració
│       ├── MenuTactic.js     Model dels menús JRPG i detecció de tocs
│       ├── RadarInferior.js  Radar 2:1, targetes, botons, finestra de menús, cartell VS
│       └── VisorSuperior.js  Marcador, visor de patinatge i cinemàtiques
├── docs/                 Aquesta documentació
├── evidence/             Captures i registres de les comprovacions (no formen part del joc)
└── brief.md              El brief del joc (còpia de design/game-brief.md)
```

## Regla d'or: nucli separat del dibuix

El nucli (`src/core`) **mai dibuixa ni sona**. Només:

1. llegeix i escriu l'objecte pla `state` (serialitzable);
2. emet esdeveniments amb `emet(tipus, dades)` a la cua `state.fxq`.

La capa visual (`src/ui`) **llegeix** `state` i consumeix la cua (`consumeixFx()` a `Juice.js`) per
convertir cada esdeveniment en tremolor, partícules i sons. Això permet provar el nucli sense pantalla i
portar-lo a Phaser sense reescriure'l (vegeu `PORT_PHASER.md`).

### Estats del partit (`state.mode`)

| Mode | Què passa | Temps |
|---|---|---|
| `PATINATGE` | Moviment en temps real al radar, IA, bola, rellotge | corre |
| `DUEL` | Menú JRPG obert (precedit d'un cartell VS d'anime) | congelat |
| `CINEMATICA` | El visor superior resol i anima la jugada (regat, passada, xut, gol, bàner) | congelat |

### Esdeveniments cap a la capa visual (`state.fxq`)

`DUEL`, `JUGADA`, `PASSADA`, `REBOT_TANCA`, `RECOLLIDA`, `ROBADA`, `ATURADA`, `REBOT_VIU`, `GOL`,
`GOL_ANULAT`, `FALTA`, `BANNER`, `PART`, `FINAL`, `SACADA`, `CONTROL`, `RETORN`, `PENAL`,
`LLIURE_DIRECTE`, `TACTICA`, `MENU_OBRE`, `MENU_ENRERE`, `MENU_TRIA`, `MENU_NO`.

## Fluxos principals

**Un duel.** `comprovaDuel()` detecta un rival dins del radi → `iniciaDuel()` → menú
(`MenuTactic.js`) → `atacantDecideix()` / `defensorDecideix()` → `llancaJugada()` (calcula
`avalua()` amb les fórmules del GDD i obre la cinemàtica) → quan acaba, `aplicaResultat()` canvia el
partit (posició, possessió, bola, gol, falta).

**Fórmules (`DuelResolver.js`).**
`V_atk = ((StatAtac + BonusEquip) × MultAcció) × FactorEnergia × BonusTàctic` i
`V_def = ((StatDef + BonusEquip) × MultDef) × FactorEnergia × FactorDistància`, cadascuna amb ±12 % de
variància. Si `V_atk > V_def` la jugada reïsca; si el porter atura amb un marge estret (< 15) hi ha
**REBOT_VIU**. Un gol impulsat amb el patí s'anul·la (`GOL_ANULAT`).

**Faltes.** Cada falta suma a l'equip. A la 5a (configurable, el GDD diu 10a) i cada 3 més, lliure directe
des de 7,40 m (1v1 contra el porter, amb opció de driblar-lo en dos torns). Dins l'àrea, penal des de
5,40 m. La *Entrada agressiva* pot donar **targeta blava** (suspensió; amb 3, vermella). Un gol en
*power play* allibera un jugador suspès.

**Dificultat suau.** El rival no aprieta fins a `ai_ramp_start` s i arriba a plena pressió en
`ai_ramp_len` s més; a la 2a part sempre va a plena pressió. Veieu `config.js`.

## Configuració i atzar

- **Cap valor d'ajust és dins del codi**: tot és a `config.js` (`valor`, `min`, `max`, `step`).
- L'atzar del joc passa per `rng()` (llavor fixa, `?seed=N` a l'adreça). Els efectes visuals
  tenen el seu propi generador a `Juice.js` perquè no alterin el joc.

## Afegir un idioma (futur multiidioma)

Tots els textos són a `src/data/textos.ca.js`. Per afegir-ne un: copiar-lo com `textos.es.js`,
traduir els valors (les claus no canvien) i carregar-lo en lloc del català. Els noms d'accions i
les pistes (`accions.js`) encara són dins de les dades i caldrà moure'ls a `textos.*.js` en aquest pas.
