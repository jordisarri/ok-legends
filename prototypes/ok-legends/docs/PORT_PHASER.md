<!-- PROTOTYPE - NOT FOR PRODUCTION -->
<!-- Question: És divertit llegir el duel i triar bé la jugada en un partit curt? -->
<!-- Date: 2026-12-01 -->

# OK Legends — Pla de port a Phaser 3 + TypeScript + Vite

El prototip ja segueix la separació del GDD, de manera que el port consisteix a **moure el nucli tal com
és** i **reescriure només la capa visual**.

## Equivalència de fitxers

| Prototip | Destí al projecte Phaser (GDD, apartat 4.1) |
|---|---|
| `src/core/types.js` | `src/core/types.ts` (convertir els `@typedef` en `interface`) |
| `src/core/PhysicsRadar.js` | `src/core/PhysicsRadar.ts` |
| `src/core/TacticsAI.js` | `src/core/TacticsAI.ts` |
| `src/core/DuelResolver.js` | `src/core/DuelResolver.ts` |
| `src/core/MatchEngine.js` | `src/core/MatchEngine.ts` |
| `src/data/equips.js` | `src/data/teams.json` |
| `src/data/accions.js` | `src/data/actions.json` |
| `src/data/equipament.js` | `src/data/equipment.json` |
| `src/data/textos.ca.js` | `src/i18n/ca.json` |
| `config.js` | `src/data/config.json` (+ panell d'ajust en mode desenvolupament) |
| `index.html` (escenes) | `src/scenes/BootScene.ts`, `MatchScene.ts`, `HalftimeScene.ts` |
| `src/ui/VisorSuperior.js` | `src/ui/TopCinematicView.ts` |
| `src/ui/RadarInferior.js` | `src/ui/BottomRadarView.ts` |
| `src/ui/MenuTactic.js` | `src/ui/TacticalMenu.ts` |
| `src/ui/Juice.js` | `src/ui/Juice.ts` (Phaser té tweens, càmera i partícules propis) |
| `src/ui/Dibuix.js` | `BootScene.ts`: generar textures; o substituir per sprites |

## Passos recomanats

1. **Projecte.** `npm create vite@latest ok-legends -- --template vanilla-ts`, afegir `phaser`.
   `main.ts`: joc de 720×1280, `Scale.FIT`, orientació vertical.
2. **Mou el nucli.** Copia `src/core` i `src/data`. Substitueix les variables globals (`state`, `tune`,
   `rng`, `params`, `CONFIG`) per un objecte de context injectat al constructor de `MatchEngine`.
   Les funcions soltes passen a mètodes. Converteix `ACT`, `COUNTER`, `FORM`, `TEAMS` en JSON tipats.
3. **Prova el nucli sense pantalla** (Vitest): partit amb llavor fixa, comprova duels, regla del patí,
   cicle de faltes i targetes. Funciona perquè el nucli no depèn del DOM.
4. **`MatchScene`.** A `update(time, delta)` crida `engine.pas(dt)` i després drena `state.fxq`:
   cada esdeveniment es converteix en una crida visual (veure la taula de sota).
5. **Visor superior.** Els patinadors es poden mantenir com a `Graphics` o `RenderTexture` generats a
   `BootScene` (sense art extern, com demana el GDD) i animar-los amb tweens. La tira de la cinemàtica
   (`cine.t`) es pot convertir en una `Timeline` de Phaser.
6. **Radar inferior.** `Graphics` per a la pista; `Container` per jugador. L'entrada tàctil és
   `this.input.on('pointerdown')`, com a `entradaJoc()`.
7. **Menús.** `TacticalMenu` rep el mateix model (`{ title, sub, items[] }`) que ja construeix
   `MenuTactic.js`; només canvia com es dibuixa i com es detecta el toc.
8. **Juice.** Equivalències: sacsejada → `cameras.main.shake`; flaix → `cameras.main.flash`;
   zoom → `cameras.main.zoomTo`; hit-stop → `this.time.timeScale` baix uns ms; partícules →
   `add.particles`; sons → WebAudio o `this.sound` amb efectes generats.
9. **i18n.** `ca.json` és la font; afegir `es.json` i `en.json` i un petit `t('clau')`.

## Esdeveniments del nucli → efectes (guia)

| Esdeveniment | Efecte previst |
|---|---|
| `DUEL` | alarma, flaix, zoom, cartell VS, ona expansiva |
| `JUGADA` | inici de la cinemàtica (whoosh, línies de velocitat) |
| `REBOT_TANCA` | cop de fusta, espurnes al radar, sacsejada petita |
| `PASSADA` | feix verd al radar, whoosh |
| `RECOLLIDA` / `ROBADA` | anell al radar, text «ROBADA!» |
| `ATURADA` / `REBOT_VIU` | cop sord, estrelles, anell groc |
| `GOL` | flaix, hit-stop, confeti, fanfàrria, text «GOOOL!» gegant |
| `GOL_ANULAT` | brunzidor, flaix groc |
| `FALTA` | xiulet, flaix groc, vibració |

## Què cal vigilar

- **Determinisme.** Tot l'atzar del joc ha d'anar per un RNG amb llavor (`rng()`), mai `Math.random`.
- **Hit-stop.** Congelar la simulació, no el dibuix (el prototip ho fa a `step()` de `index.html`).
- **Velocitat de cinemàtica.** `state.cineSpeed` ja és entrada del nucli: la capa visual el posa a 3
  si el jugador manté premut.
- **Temps.** El nucli usa passos fixos de 1/60 s; a Phaser acumula `delta` i crida el pas fix.
- **Textos.** Cap text a mà a la lògica: només claus. Els noms i pistes d'accions són a `accions.js`
  i s'han de moure a l'i18n quan es faci multiidioma.
