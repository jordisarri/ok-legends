# OK Legends — documentació completa

Document de traspàs per a una IA (o una persona) que vulgui **entendre, auditar i millorar** el joc. Descriu l'estat real del
codi a la branca `master` (després de la fase F7 del mode història). Tot el joc, els comentaris i els textos són en **català**.
Si una cosa d'aquest document contradiu el codi, mana el codi: indica la ruta perquè es pugui comprovar.

Altres documents que ja existeixen (alguns parteixen del prototip inicial i poden estar desactualitzats; vegeu `docs/ok-legends/GUIA_VS_ACTUAL.md`):
`design/game-brief.md`, `design/analisi-jugabilitat.md`, `design/art-bible.md`, `design/guio-mode-historia.md`,
`production/pla-mode-historia.md`, `production/qa/historia-playtest.md`, `docs/ok-legends/*` (ARQUITECTURA, DISSENY_JOC, UI_I_FLUX, ART_I_CINEMATIQUES...).

---

## 1. Què és

**OK Legends** és un joc d'**hoquei patins** (quatre jugadors + porter per equip) tàctic i cinematogràfic, en català, pensat per a
**mòbil en vertical (9:16)** i també per a ordinador. Estètica **anime esportiu dels 80-90** (referència: *Captain Tsubasa*,
sobretot III i IV). Patines en temps real per un mapa tàctic; quan un rival t'atrapa (o decideixes actuar) el temps s'atura i es
resol un **duel per menús estil JRPG**, que es reprodueix com una **cinemàtica d'anime** per plans amb narrador i comentarista.

- **Pitch:** *llegir el duel i triar bé la jugada en un partit llarg i dramàtic.*
- **Modes:** (1) **Mode història** «El Torneig de l'Estic de Foc»: 8 partits amb novel·la visual entre mig, regles especials per capítol, dificultat creixent. (2) **Partit amistós** Alpicat contra la Llista Grisa (editable: nom d'equip, noms i dorsals).
- **Equip protagonista:** HC **Alpicat** (samarreta vermella, pantalons negres): Arnau (ala esquerra, l'estrella), Teo (tanca), Pol (ala dreta), Kenneth (pivot), Adam (porter). Entrenador: Albert.
- **Rival principal:** la **Llista Grisa** (tot gris, estil pressió) amb Dante com a capità i rival d'Arnau.

### Estat de maduresa (important per a qui millori)
- Partit complet, mode història complet de punta a punta (pròleg → 8 capítols → epíleg → crèdits), art generat, 254 tests unitaris verds, build verd.
- **No s'ha fet cap playtest humà dels capítols.** La dificultat de `data/historia.json` és una estimació; només s'ha comparat amb un robot aleatori (`production/qa/historia-playtest.md`).
- Fa servir **art generat per IA** (Gemini via `spritesheet-studio`) i **àudio sintetitzat** (Web Audio, cap fitxer d'àudio).

---

## 2. Stack, execució i desplegament

| | |
|---|---|
| Motor | **Phaser 4.2.1** (renderer WebGL, escala entera; vegeu `docs/engine-reference/` abans de tocar APIs: el motor és posterior al coneixement habitual dels models) |
| Llenguatge | **TypeScript 7** (`tsc --noEmit` forma part del build), mòduls ES |
| Bundler | **Vite 8** (+ `vite-plugin-singlefile` per al build d'un sol fitxer) |
| Tests | **Vitest 5** (unitaris, `tests/unit`) i **Playwright 1.64** (e2e, `tests/integration`) |
| Tipografies | Rajdhani (text), Bangers (títols còmic), Press Start 2P — `@fontsource` |
| Mida lògica | **360 × 640** (`W`, `H` a `src/ui/Estil.ts`), renderitzada al doble (`Z = 2`) |

Ordres (`package.json`):
```
npm run dev | npm run jugar     # servidor de desenvolupament (Vite)
npm run build                   # tsc --noEmit + vite build → dist/ (rutes relatives)
npm run build:single            # dist-single/index.html (un sol fitxer, file://)
npx vitest run                  # 254 tests unitaris
npm run test:e2e                # build:single + playwright test --trace off
```
Desplegament: `.github/workflows/deploy.yml` desplega `dist/` a **GitHub Pages** a cada push a `master` (també publica
`spritesheet-studio` a `/spritesheet-studio/`). Hi ha `manifest.webmanifest` i `sw.js` (PWA bàsica). **Mai afegir un segon workflow de Pages.**

Paràmetres d'URL útils: `?seed=N` (llavor de l'atzar), `?manual=1` (el motor dorm; només `window.game.step()` avança), `?scene=figures`
(revisió d'art), `?look=classic`. **Només en desenvolupament** (`import.meta.env.DEV`): `?historia=capN` (salta al capítol N amb els anteriors guanyats), `?escena=<id>` (obre una escena de la novel·la).

Ganxo per a proves: `window.game` = `{ scene, state, press(code), hold(code,on), step(n,draw) }` (`src/hook.ts`). `window.game.scene` retorna el nom lògic
(`title`, `play`, `pause`, `halftime`, `results`, `historia`, `escena`, `credits`, `equips`...), que posa `escena.nom`.

---

## 3. Estructura del repositori

```
src/
  main.ts                 Config de Phaser, registre d'escenes, ganxo window.game
  hook.ts, escena.ts, input.ts, look.ts
  core/                   NUCLI DE JOC: lògica pura, sense Phaser ni DOM (provable amb Vitest)
  data/                   Carregadors tipats de data/*.json (accions, equips, equipament, pistes)
  scenes/                 Escenes de Phaser (Boot, Title, Equips, Jugadors, Match, Historia, Escena, Credits, Figures)
  ui/                     Dibuix i presentació (vistes, cinemàtiques, HUD, menús, art, so, retrats)
  i18n/ca.ts              ÚNIC lloc amb text visible (clau `T`)
data/                     Dades de joc (JSON) i guió (`data/historia/dialegs.ca.md`)
assets/art/               PNG/atles generats (alpicat, comodins, llista, tempesta, personatges, historia, manga...)
assets/provenance.yaml    D'on ve cada fitxer d'assets (convenció del projecte)
design/                   Documents de disseny, art bible, guió del mode història
docs/                     Documentació tècnica (docs/ok-legends/* és la del joc; la resta és de la plantilla d'estudi)
production/               Plans, QA (evidències de captures a production/qa/evidence/), logs
tests/unit | integration  Vitest | Playwright
spritesheet-studio/       Eina independent (React + Vite + Worker de Cloudflare) per generar art amb Gemini en lot
tools/                    Utilitats de build
arxiu/                    Codi i art antics, fora del joc
.claude/                  Configuració de l'estudi d'agents (hooks, regles, skills): no és el joc
```
`CLAUDE.md` (arrel i `src/CLAUDE.md`, `design/CLAUDE.md`) fixa les normes de col·laboració i de codi; vegeu §13.

---

## 4. Arquitectura

### 4.1 Capes
1. **Dades** (`data/*.json`) → carregades a `src/data/*.ts` i `src/core/rt.ts` (`CONFIG`, `tune`).
2. **Nucli** (`src/core/*`): estat del partit, regles, IA, resolució de duels, menús com a **models** (no dibuixen), esdeveniments de guió, lògica del mode història. **No depèn de Phaser.** Emet esdeveniments cap a la capa visual amb `emet()` (cua `state.fxq`).
3. **Vistes** (`src/ui/*`): llegeixen `state` i dibuixen. Les cinemàtiques són vistes pures: `TopCinematicView` dibuixa `state.cine`, no el modifica.
4. **Escenes** (`src/scenes/*`): uneixen nucli i vistes, llegeixen l'entrada.

### 4.2 Estat i atzar (`src/core/rt.ts`)
- `state`: **un únic objecte pla** (`any`) que no es reassigna mai (`resetState` el buida i el torna a omplir). `tune`: Proxy sobre `data/config.json` (`tune.minuts_part` = `CONFIG.minuts_part.value`); els valors són editables per dades (173 «tuning knobs»; vegeu §11).
- **Tot l'atzar** passa per `rng()` (mulberry32) amb llavor `setSeed`/`?seed=`. Mai `Math.random` al nucli. Les vistes tenen el seu propi atzar cosmètic (no afecta la simulació). Les funcions de guió i història són deterministes i **no gasten `rng()`**.
- Això permet **repetir partits** idèntics (un test e2e ho comprova) i prepara un **PvP en línia** (`src/core/Commands.ts`: comandes serialitzables `{tipus, jugador, accio, objectiu}`; encara no hi ha xarxa).

### 4.3 Màquina d'estats del partit (`state.mode`)
`PATINATGE` (temps real) → `DUEL` (temps aturat, menú JRPG) → `CINEMATICA` (plans/beats d'anime) → torna a `PATINATGE`.
`state.sceneReq` demana a l'escena capes: `'halftime'`, `'results'`. `state.cine = {kind, ...}` descriu la cinemàtica en curs (`kind`: duel de passada/xut/regat, `goal`, `sacada`, `bully`, `guio`...).

### 4.4 Cicle d'un fotograma (`src/scenes/MatchScene.ts` → `MatchEngine.pasPartit`)
`MatchScene.update` acumula temps i crida `pas(STEP)` a passos fixos de 1/60 s; després `dibuixa`. A `pasPartit(dt)`:
- `CINEMATICA` → `pasCinematica`; `DUEL` → només compta `introT`.
- `PATINATGE`: control de l'usuari (`actualitzaControl`, `mouA` cap a `state.target`), `movimentIA`, FRZ (energia) per jugador, física de la bola (`pasBola`/`PhysicsRadar`), portador-porter reparteix, `comprovaDuel` (rival a prop → duel automàtic), `comprovaPilotaSolta`, targetes/suspensions, **`comprovaGuio`** (esdeveniments de guió), **`comprovaHistoria`** (regles de capítol), i finalment el **rellotge** (`clock`, comptant enrere només mentre es patina; `acabaPart`).
- Estructura del partit: 2 parts de `minuts_part` (20) minuts de joc que duren `durada_part_s` (120 s) de temps real; empat → **gol d'or** (`golden`, màx. `golden_cap` 120 s). La 2a part el rival passa a `PRESSIO_ALTA` i tothom recupera energia.

### 4.5 Flux d'escenes
`Boot` (carrega atles, retrats, tipografia) → `Title` (menú principal: HISTÒRIA / AMISTÓS / PERSONALITZA) →
- Història: `Historia` (mapa) ↔ `Escena` (novel·la visual) ↔ `Match` (`init({historia:true, capitol})`) → … → `Credits` → `Historia`.
- Amistós: `Match` directe. `Equips` → `Jugadors` per personalitzar.
`MatchScene` gestiona també les **capes**: pausa, descans, resultats, i l'obertura de retransmissió (`ui/Obertura.ts`).

---

## 5. Mecànica de joc, al detall

### 5.1 Pista i jugadors
- Pista en **metres**: 20 (x) × 40 (y). Porteries a `y = 3` i `y = 37` (`PISTA` a `core/types.ts`). L'equip 0 (usuari) ataca cap a `y = 0`, el rival cap a `y = 40`. Àrea 9×5,40, punts de penal a 5,40 m i de lliure a 7,40 m (`iniciaEspecial`).
- 4 jugadors de pista + porter (`jugadors_pista`). Rols: `PORTER`, `TANCA`, `ALA_ESQUERRE`, `ALA_DRET`, `PIVOT`. Banqueta: un suplent (entra després d'una vermella).
- Estadístiques base (0-100): `PAT` patinatge, `REG` regat, `PAS` passada, `XUT` xut, `BLQ` bloqueig, `ENT` entrada; porter: `BLC` blocar, `DES` desviar. **Energia (FRZ)** màxima 500 (`maxStamina`): baixa en patinar (`frz_patinar`), es recupera en parar (`frz_recupera`), i **`factorEnergia`** (consultes.ts) en redueix el rendiment. El descans la restaura.
- **Arquetips defensius** (`arq`): `agressiu` (entra sovint), `mur` (bloqueja), `ombra` (aguanta/marca); porter: `mur` (rebutja), `gat` (desvia), `sortidor` (es fa gran). **Personalitats** (text: «L'estrella», «Fred i calculador»...) i **estils d'equip** (`estil`: `equilibrat`, `pressio`, `toc`, `contraatac`) modulen la IA via `ESTILS` (multiplicadors press/passa/xut/paret).
- **Formacions** (`src/data/equips.ts` `FORM`): `QUADRAT_2_2`, `ROMBE_1_2_1`, `PRESSIO_ALTA`, `CONTRAATAC` (posicions relatives lateral/fondària per rol). L'usuari pot canviar formació des del menú.

### 5.2 Patinatge (temps real)
L'usuari controla un jugador (`state.ctrl`): el portador de la bola o, sense pilota, el més convenient/proper (`actualitzaControl`, canvi manual amb Tab/Q/C o tocant el mapa). Accelera cap a `state.target` (`patina_accel`), llisca en deixar d'empènyer (`patina_lliscada`) i acumula **ritme/embranzida** (`actualitzaRitme`, `ritme_*`) que bonifica el regat. Els companys i el rival es mouen per `TacticsAI.movimentIA` (formació, pressió, possessió). Rebot real de la bola a la **tanca** amb cantonades arrodonides; `core/RebotsTanca.ts` ofereix una segona decisió de rebot (desactivada per defecte: `rebots_tanca = 0`).

### 5.3 Duels (el cor del joc)
Un duel s'obre quan un rival entra a `duel_radius` (3,2 m) del portador i dins del con frontal (`duel_angle_frontal`), o manualment amb el botó ACCIÓ, o **cara a cara amb el porter** (`cara_porter_radi`), o per la **pilota solta/passada en vol** (`iniciaDuelPilota`).
Seqüència (`MatchEngine`): `iniciaDuel` → `atacantDecideix` (paga energia, fixa el defensor) → opcionalment l'usuari defensor tria resposta (`continuaDefensa`/`defensorDecideix`), la **línia de xut** (un company pot intentar tallar-lo: `blocadorDecideix`) → `llancaJugada` (`avalua` resol) → cinemàtica → `aplicaResultat`.

**Accions** (`data/accions.json`, 61 entrades: 23 bàsiques i 38 tècniques amb nom o combos marcats `sig`): `regat`, `ganxo`, `conduir`, `passada_forcada`, passades `p_rasa`/`p_aixecada`/`p_tanca`/`p_pati`/`p_remat`, `paret` (una-dos), xuts `xut_forcat`/`x_ras`/`x_slap`(fuetada)/`x_cullera`/`x_aixeca`/`x_pati`/`x_primera`, defensa `d_entrada`/`d_bloqueig`/`d_marcatge`, porter `k_bloca`/`k_desvia`/`k_gran`. Cada acció té `kind` (dribble|pass|shot|def|keeper), `stat`, `cost` (energia), `mult`, `foul` (prob. de falta). Les **bàsiques sempre es poden fer**; les **tècniques amb nom** (`sig`) exigeixen tota l'energia (`cost` ≥ 180) i són «gairebé imparables» o porten un efecte (`effect`, ex. `AIXECADA_IMPARABLE`). Hi ha **combos** de dos jugadors (`combo: [qui passa, qui remata]`) i les accions `skate` (regla del patí: **gol impulsat amb el patí s'anul·la**).

**Pedra-paper-tisora** (`counter`, en %): cada acció té un bonus/penalització contra cada resposta (ex. `regat` vs `d_bloqueig` +15, vs `d_entrada` −15; `p_aixecada` vs `d_bloqueig` +25...). Les tècniques hereten la taula de la seva acció base.

**Fórmules** (`core/DuelResolver.ts`, comentades al codi):
```
V_atk = StatAtac · MultAcció · FactorEnergia · (1 + BonusTàctic/100) · [forçaAtacIA] · [embranzida regat]
        · [esperit] · [remat de primera] · [segon torn lliure] · [xut marcat <3 m]
V_def = StatDef · MultDef · FactorEnergia · FactorDistància · [esperit] · [lectura] · [fer-se gran]
Regat/passada:  guanya si V_atk > V_def (amb variància ±12% a cada banda; `probExit` dóna el pronòstic)
Xut:  fora? (prob. `probFora`: base + distància + precisió PAS + tipus de xut)
      → gol amb prob. logística 1/(1+e^-((Vatk−Vdef)/9))   [regla del patí: anul·lat]
      → si no: parada segons l'acció del porter (rebutja=rebot viu, desvia=banda/darrere, es fa gran=se la queda; bully)
      alçada del xut (`alcadaXut`) decideix si para amb estic, cama o braç
Bloqueig de xut:  pBloc = clamp(bloc_base + (BLQ·E − XUT·mult·E)·bloc_per_punt, min, max)
```
El **menú mostra pronòstic** (barres + %) per a cada opció. L'usuari **llegeix** el rival (`llegeixRival`, `tell_*`: la IA «delata» la jugada amb una probabilitat que creix amb l'estadística de l'usuari).

**Faltes i targetes:** decisió de disseny: **sense targetes**. Cada falta de defensa suma a l'equip; **lliure directe** a la 3a falta i cada 3 (`free_hit_from`, `free_hit_every`); **penal** si la falta és dins l'àrea. Lliure/penal: duel 1v1 contra el porter en dues fases (bonus de segon torn). Existeixen encara `blue_*`/`red_*`/`expulsa`/suplent al nucli (heretats), però el flux actual no en dona.

**Bully** (minijoc de botó): una aturada del porter, una jugada embolicada (regat gairebé empatat) o una pilota retinguda poden acabar en bully: cal clicar ràpid; el rival fa recular la tira (`bully_*`).

**Esperit d'equip** (0-100): puja amb duels guanyats, robades, aturades, gols (i una mica en rebre'n: remuntada). Al 100 s'encén i les `esperit_jugades` (2) jugades següents tenen +20% (`esperit_bonus`). L'IA també en té.

### 5.4 IA (`src/core/TacticsAI.ts`)
Dificultat **suau per disseny**: el rival creix amb el temps: `nivellIA() = lerp(iaInici, 1, rampa(playT))`, sempre 1 a la 2a part. Del nivell depenen `velocitatIA`, `forcaAtacIA` (V_atk), `probLecturaIA` i la força defensiva. Decisions: quan xutar (`ai_shot_dist`), passar (`ai_prob_passada`), usar tècnica (`ai_prob_signatura`), paret/remat, quina defensa triar segons `arq`, rebots de tanca. L'**estil** (`ESTILS`) i els **arquetips** matisen. En mode història `state.iaInici` fixa el punt de partida de la rampa per estrelles (§7).

### 5.5 Esdeveniments de guió (`core/EsdevenimentsGuio.ts`, `ui/EscenesGuio.ts`)
Interrupcions narratives breus durant el partit (desactivables amb `esdeveniments_guio = 0`): **cansament crític** d'un jugador (< `cansament_llindar`), **xoc de rivals** (primer duel de l'estrella contra porter/defensa: diàleg de dues línies amb retrats), **tècnica desbloquejada** (a un minut clau, si l'usuari va per sota). També gestionen el bloqueig de tècniques (`tecnicaBloquejada`, `tecnicaPerDesbloquejar`): al mode història les tècniques «noves» del capítol estan bloquejades fins que es revelen.

### 5.6 Cinemàtiques i presentació
- Una jugada = **llista de plans curts** (`core/Plans.ts` + `data/plans.json`: quins plans té un xut/passada/regat i quant duren; `plans_*`, `plans_min_s`...). Cada pla es dibuixa a `ui/TopCinematicView.ts` (1.691 línies, el fitxer més gran) amb ajudes de càmera a `CamPlans`, `CamRegat`, `CamPassada`, `CamEspecial` (xut especial), `PlansPassada`, `PlansParet`, `CodiColor` (to càlid quan ataca l'usuari, fred el rival).
- **Narrador/comentarista** (`ui/Narrator.ts`, `ui/Frases.ts`, `ui/Guio.ts`): frases condicionals (marcador, minut, ratxa, energia...) que no repeteixen la darrera.
- **Juice** (`ui/Juice.ts`): hit-stop, sacsejada, flaixos, partícules, ones, textos amb rebot; usa el seu propi atzar. **HUD** estil manga (`ui/Hud.ts`). **Obertura de retransmissió** (`ui/Obertura.ts` + `core/Obertura.ts`): «EN DIRECTE», capitans, alineació.
- Pantalla vertical dividida: **visor superior (~55%)** amb l'acció/cinemàtica i **meitat inferior (~45%)** amb el **radar/mapa** (`BottomRadarView`), el menú tàctic (`TacticalMenu`) o el narrador.

### 5.7 Controls
Tàctil amb una mà: tocar/arrossegar el mapa mou el jugador; **joystick virtual** flotant (`ui/Joystick.ts`); toc net al jugador o botó ACCIÓ/PAUSA obre el menú. Teclat: fletxes, Espai/Enter (acció/confirmar), dígits per triar opcions del menú, Esc/P pausa, Tab/Q/C canvi de jugador, M silenci. L'entrada és de la pàgina (`src/input.ts`), no de Phaser, perquè `window.game.press()` i una tecla real arribin igual. Els menús de botons tenen navegació per teclat (`ui/Focus.ts`).

---

## 6. Dades (`data/`)

| Fitxer | Contingut |
|---|---|
| `config.json` | **173 paràmetres d'ajust** `{value, min, max, step, desc}`: velocitats, IA, falta, fora, bully, energia, esperit, plans de cinemàtica, mode història (`historia_tecnica_min`, `llegeix_n`, `llegeix_bonus`, `consell_dur_s`)... Es llegeixen amb `tune.<clau>`. |
| `accions.json` | `accions` (catàleg) + `counter` (taula pedra-paper-tisora). 38 tècniques/combos: `sig_<nom>`, `sig_<nom>2`, `combo_*`. |
| `equips.json` | `equips` (alpicat, olimpic = Llista Grisa, dragons, aurora, legio, onix, fulgor, tempesta, tempesta_final), `arquetips`, `estils`. Cada jugador: `name`, `number`, `role`, `personality`, `stats`, `stick`, `skates`, `maxStamina`, `sig[]`, `arq`, i `art` (atles propi) o `comodi` (+ `cabell`). Cada equip: `formation`, `estil`, `kit` (equipació pròpia). |
| `equips_comodins.json` | Colors de cabell per nom dels comodins. |
| `plans.json` | Guions de plans de les cinemàtiques (durades i seqüències). |
| `historia.json` | Mode història (§7). |
| `historia/dialegs.ca.md` | Guió de la novel·la visual (76 escenes) en un Markdown propi. |

Convenció del projecte: **els valors de joc són data-driven** (mai codificats al codi) i **el text visible només a `src/i18n/ca.ts`**.

---

## 7. Mode història «El Torneig de l'Estic de Foc»

### 7.1 Argument
Cada quatre anys se celebra el torneig; el campió pot jugar el **Repte del Foc** per encendre l'**Estic de Foc** (qui l'encén ha de revelar un secret davant de tothom). Fa trenta anys **La Tempesta** (Cicló=Albert, Llamp=pare d'Arnau, Tro=pare de Dante, Boira=Laia, Gebre=Xavier) el va encendre i es va desfer la mateixa nit. L'Alpicat rep una invitació misteriosa. La **Llista** és un registre secret de jugadors «destinats/esborrats»; el **Titellaire** (Marcel Voss, també esborrat) la mou. Tema: perdre un partit no canvia la trama (tornes a provar). Guió complet: `design/guio-mode-historia.md`; text de les escenes: `data/historia/dialegs.ca.md`.

### 7.2 Capítols (`data/historia.json`)
| Cap | Títol | Rival | ★ | Protagonista · tècnica nova | Regles |
|---|---|---|---|---|---|
| 1 | La sacada | Fulgor Carioca | 1 | Arnau · `sig_arnau` | tutorial (consells de l'Albert), sense esperit |
| 2 | El tren de jade | Dragons de Jade | 2 | Teo · `sig_teo` | sense esperit |
| 3 | La nit blanca | Aurora Boreal | 3 | Pol · `sig_pol` | capità Pol, sense esperit |
| 4 | Ferro i foc | Legió d'Acer | 3 | Kenneth · `sig_kenneth` | lesió del Kenneth a la 2a part (min 8; l'equip acaba amb un de menys), sense esperit |
| 5 | Sota els pals | Reial Ònix | 4 | Adam · `sig_adam` | sense esperit |
| 6 | La Llista Grisa | Llista Grisa | 4 | tots · `sig_teo2/pol2/kenneth2/adam2` | esperit actiu; el rival **llegeix** les jugades repetides |
| 7 | La final emmascarada | La Tempesta | 5 | Arnau | esperit actiu (final amb emmascarats) |
| 8 | L'Estic de Foc | La Tempesta (final) | 5 | Arnau · `sig_arnau2` | esperit actiu; **sense entrenador** (descans «JUNTS») |

Moments d'un capítol (`Historia.ts`): `proleg` (només cap. 1) → `cami` → `abans` → `partit` → `despres` → `nit` (converses opcionals amb l'equip) → següent capítol; després del 8: `epileg` → crèdits. Fases: qualificació, grup, eliminatòries, repte.

### 7.3 Dificultat
- `dificultat` per estrelles: `ofset_stats` (−6, 0, +3, +6, +10) i `ia_inici` (0, .2, .4, .6, .8).
- Estadístiques del rival **no es reescriuen a `equips.json`**: es normalitzen en temps d'execució per `statsRival()` contra l'equip de referència (`olimpic`, ★4: base = olimpic − 6, personatge ±4, + ofset d'estrelles). Així el partit amistós no canvia.
- L'Alpicat comença a −12 d'ofset i guanya +2 per capítol fins a 0 (`alpicat`).
- Derrota o empat: «torna-hi» (reinici del partit); no avança res.

### 7.4 Arquitectura del mode
- `core/Historia.ts` (pur): tipus `Capitol`, `Progres`, `ConfigPartit`; `nouProgres`, `seguent`, `escenaActual`, `configPartit`, `statsRival`, `ambOfset`, desat (`carrega`/`desa`/`esborra`), `marcaConversa`/`conversaVista`.
- `core/HistoriaSessio.ts`: singleton `sessio`, clau de `localStorage` **`okl_historia`**.
- `MatchEngine.nouPartit(cfg?)`: amb `cfg` configura el rival, les stats, les tècniques permeses (`tecniquesPropi`) i `state.historia`/`state.iaInici`; sense `cfg`, el partit és l'amistós intacte.
- `core/ReglesHistoria.ts`: regles per capítol (tutorial, capità, lesió, tècnica nova, lectura de jugades); es crida des de `comprovaHistoria`, `comprovaHistoriaDuel`, `comprovaHistoriaDefensa`, `registraJugada`; `DuelResolver` aplica `bonusLectura`.
- `scenes/HistoriaScene.ts` (mapa del torneig, CONTINUAR, converses, repetir capítols), `scenes/EscenaScene.ts` (novel·la visual), `scenes/CreditsScene.ts`.

### 7.5 Novel·la visual i format del guió
`core/GuioParser.ts` converteix `dialegs.ca.md` en escenes (`## id · Títol | fons: X | musica: Y`). Línies: `PERSONATGE (expressió): text`, `> narració`, `[imatge: clau]`, `[imatge: -]` (la treu), `[cine: clau]`, `[efecte: flaix|tremolor|fosa]`, opcions amb conseqüència. Expressions → variant de retrat (neutral=A, parla=B, crida/sorpresa=C, esforç/trist=D). Màxim 110 caràcters per línia (`MAX_LINIA`). Els errors es recullen amb número de línia. `EscenaScene`: text lletra a lletra (`CPS = 55`), dues bandes de retrat, SALTA amb confirmació, música per escena (`musicaEscena`), cinemàtiques per plans amb zoom lent i flaix. **Les imatges de cada escena es carreguen en entrar i s'alliberen en sortir** (cada una ocupa ~4 MB a la GPU).

---

## 8. Art i pipeline

- **Personatges de joc:** atles exportats per `spritesheet-studio` a `assets/art/<equip>/export` (`alpicat`, `tempesta`, `llista`) amb l'**equipació ja pintada** (camp `art` del jugador a `equips.json`), i **comodins** (`assets/art/comodins`: 11 cossos base amb l'equipació en **colors clau**: samarreta magenta, pantalons cian, mitgetes grogues, porter verd) que `ui/Recolor.ts` pinta amb el `kit` de cada equip i el cabell de cada jugador. Les poses: repòs, patinar A-E, passar, xutar, defensar, caure, celebrar, regat, entrada, esquena, cara (3/4)... `ui/ArtNou.ts` decideix quin fotograma serveix cada pose; `ArtAlpicat.ts`/`ArtComodins.ts` carreguen els atles.
- **Retrats** (`ui/ArtRetrats.ts`): variants A-D per personatge. Jugadors i comodins `*_retrat_[ABCD].png`; personatges de la història `assets/art/personatges/<id>/` (comentarista, titellaire, albert, laia, xavier, vetera).
- **Dante** té art propi (`assets/art/llista/dante`); el porter **Zeno** és `comodi11` (porter emmascarat) amb equipació grisa.
- **Fons i imatges de la història:** `assets/art/historia/fons/*.png` (12 fons 720×1280), `imatges/*.png` (objectes, `cine_cascs_1..4`, `cine_estic_1..3`, `foto_epileg`...). Originals sense escalar a `illus/`.
- **spritesheet-studio:** CLI `tools/batch.ts` (`sheet|pose|frames|export|illus|usage`) amb plans JSON per equip (`plans/alpicat.json`, `tempesta.json`, `comodins.json`, `personatges.json`, `llista.json`, `historia.json`), crida Gemini (`gemini-nano-banana-3`) a través d'un **Worker de Cloudflare** (`worker/worker.js`) que és qui guarda la clau de l'API. Cal una contrasenya del Worker (`STUDIO_TOKEN`) que **no és al repositori**. `tools/treu_forats.py` neteja forats blancs tancats; `export all --scale 0.7` genera els atles. Estil comú: anime 80-90, línia gruixuda variable, una ombra plana. Hi ha límit de crèdit de Gemini (HTTP 402 = esgotat).
- `design/art-bible.md`, `docs/ok-legends/ART_I_CINEMATIQUES.md`, `PROMPTS_*.md` descriuen l'estil i els prompts.

## 9. Àudio
**Cap fitxer d'àudio.** Tot es sintetitza amb Web Audio a `ui/Sfx.ts`: xiulets d'àrbitre realistes (to agut + pèsol), efectes semàntics (`so('clic')`, `so('gol')`, `so('xiulet')`...) i música de fons procedimental per escenes (`calma`, `misteri`, `tensio`, `emocio`; `musicaEscena`, `musicaPas`). L'àudio s'inicia amb el primer gest de l'usuari. Volum: `tune.volume`, `musica_volum`; tecla M silencia. És una àrea clarament millorable (vegeu §14).

## 10. Persistència
`localStorage`: configuració d'equips/jugadors (`core/ConfigEquip.ts`, magatzem injectat) i progrés de la història (`okl_historia`, versionat). Sense servidor ni comptes.

---

## 11. Paràmetres d'ajust destacats (`data/config.json`)
Grups (clau → efecte): **ritme del joc** `speed_base`, `speed_stat`, `patina_accel`, `patina_lliscada`, `ritme_*`; **duels** `duel_radius`, `variance` (0,12), `duel_angle_frontal`, `cara_porter_radi`; **energia** `frz_patinar`, `frz_recupera`; **xut/fora/porter** `fora_*`, `penal_distancia_*`, `bloc_*`, `parada_alcada_*`, `porter_gran_*`, `desvia_darrere_prob`; **faltes** `falta_factor`, `free_hit_from/every`; **bully** `bully_*`; **IA** `ai_*` (rampa, velocitat, atac, lectura), `tell_*`; **esperit** `esperit_*`; **cinemàtiques** `plans_*`, `beat_*`, `vol_*`, `fps_cinema`, `codi_color*`, `impacte_*`; **guió** `cansament_*`, `tecnica_*`, `xoc_linia_s`, `guio_pausa_s`; **història** `historia_tecnica_min`, `llegeix_n`, `llegeix_bonus`, `consell_dur_s`; **durada** `minuts_part` (20), `durada_part_s` (120), `golden_cap`.
(La llista completa, amb min/max/step i descripcions, és el propi fitxer.)

---

## 12. Tests i qualitat
- **254 tests unitaris** (`tests/unit/`, 25 fitxers de test + un ajudant): nucli de partit, esperit i tècniques, esdeveniments de guió, lectura i pronòstic, rebots de tanca, plans, paret, obertura, comandes, configuració d'equip, parser del guió, mode història (progrés, dificultat, no regressió del partit amistós) i regles de capítol; **`partit-sencer.test.ts`** juga 3 partits complets amb un robot de llavor fixa (xarxa de seguretat per a canvis de regles).
- **Playwright** (`tests/integration/boot.spec.ts`): arrencada, partit repetible amb llavor, flux del mode història. **Dos tests (`arrenca al títol…`, `Enter comença el partit…`) fallen abans i després del mode història** per recursos que no es resolen amb `file://` (`net::ERR_FILE_NOT_FOUND`); no s'han tocat.
- **Evidències visuals** a `production/qa/evidence/` (captures per fase). Norma del projecte: un canvi visible s'ha de **llançar i observar** (captura retinguda), no només passar tests.
- Llacunes: cap test de renderitzat; la dificultat del mode història només s'ha mesurat amb un robot aleatori; res no s'ha provat en dispositius mòbils reals.

## 13. Normes de treball (de `CLAUDE.md`)
Idioma: **català** en codi, comentaris, textos i commits. Valors de joc a dades, no al codi. API pública amb comentaris de doc. Proves primer per a sistemes de joc. Injecció de dependències abans que singletons. Commits **Conventional Commits** en català amb línia `Story: ...`. Les decisions grans van a `docs/architecture/`. Mai incloure secrets (la clau de Gemini només és al Worker; `STUDIO_TOKEN` no entra al repositori). Abans d'usar una API de Phaser, comprovar `docs/engine-reference/`.

---

## 14. Problemes coneguts i deute tècnic
1. **Dificultat del mode història no calibrada amb persones** (només robot). Capítols 1-2 guanyables per atzar; del 3 al 8 un robot no guanya. Cal playtest real i ajustar `dificultat`/`alpicat`.
2. **Escenes de derrota escrites però no connectades** (`derrota`, `derrota_cap8` a `dialegs.ca.md`): el joc mostra el «torna-hi» simple.
3. **No verificats en pista**: Dante amb art propi, Zeno gris (recolorat del casc i la reixa), els talls `lesio`/`llegit`, i la cinemàtica `cine.estic` dins del joc; `foto_tempesta_tallada` assumeix que el Llamp és el del mig.
4. **Dos tests e2e antics fallen** per `file://` (§12).
5. **Tipat feble al nucli**: `state`, `tune` i molts objectes són `any`; hi ha desenes de `any` a `src/core`. `core/types.ts` conserva JSDoc heretat del prototip. Pujar el tipat reduiria errors (p. ex. el bug de `MatchScene.ovT` només es va veure en reiniciar l'escena).
6. **Fitxers molt grans**: `ui/TopCinematicView.ts` (1.691 línies) i `core/MatchEngine.ts` (751, línies llarguíssimes) concentren massa responsabilitats; `MatchScene` barreja entrada, capes i història.
7. **Circularitats d'importació** controlades però presents (`ReglesHistoria` ↔ `MatchEngine`, `MenuModels` ↔ `MatchEngine`).
8. **Codi heretat sense ús** al nucli: targetes blaves/vermelles i suplents (el disseny actual no en dona).
9. **Pes dels assets**: ~354 MB a `assets/`; `dist-single` ~189 MB (base64) — massa per a mòbil/primera càrrega. Les imatges d'història ja es carreguen per escena; els atles de personatges (2048²) i els retrats no.
10. **Àudio mínim**: només xiulets i música procedimental simple; sense efectes d'impacte, ambient d'afició ni veu.
11. **Només català**: tot a `ca.ts`, però no hi ha selector d'idioma ni `es`/`en`.
12. **Sense PvP**: la capa `Commands.ts` està preparada però no hi ha xarxa.
13. **Accessibilitat**: no hi ha opcions de mida de text, daltonisme ni reducció de moviment (el joc té molt de screen shake i flaixos).
14. El `game-brief.md` està **desactualitzat** (parla de 2×3 min i regles de targetes); el comportament real és 2×(20 min de joc / 120 s reals) i sense targetes.

## 15. Idees de millora, per prioritat (suggeriments per a la IA superior)

**A. Validar i calibrar (alt valor, baix cost)**
- Fer playtest humà de cada capítol; ajustar `data/historia.json` (ofset i rampa) fins que ★1-2 siguin còmodes i ★5 exigeixi usar tècniques i llegir el rival. Afegir un **bot amb criteri** (tria la millor opció segons `probExit`) per mesurar taxes de victòria per capítol de manera reproduïble (hi ha la base a `partit-sencer.test.ts`).
- Connectar les escenes de derrota; afegir pantalla de resultats del mode història amb estadístiques.
- Arreglar els 2 tests e2e (servir `dist-single` per HTTP) i afegir un test e2e del flux complet de la història (ja es va fer ad hoc amb Playwright; convertir-ho en test).

**B. Qualitat de joc**
- Revisar l'equilibri de les accions (`counter`, `cost`, `mult`) amb simulació massiva; detectar estratègies dominants (p. ex. una acció sempre òptima).
- Fer el **tutorial** del cap. 1 més guiat i comprovar la corba d'aprenentatge dels menús (el pronòstic de %).
- Donar més pes al **patinatge** (ara el duel domina): objectius, passades obertes, pressing visible.
- Rebots a la tanca (`rebots_tanca`) està implementat però desactivat: avaluar-lo.

**C. Presentació**
- So: banc d'efectes (impactes, cops d'estic, afició reactiva, gols) i música composta per escena/capítol.
- Reduir pes (atles, compressió, `webp`/`avif`, càrrega diferida per partit) i fer una primera càrrega ràpida; revisar rendiment en mòbils reals.
- Accessibilitat (text gran, reducció de moviment/flaixos, contrast).
- Pulir la **novel·la visual**: animacions d'entrada dels retrats, expressions més variades, indicadors de qui parla, historial de diàlegs, desat automàtic dins d'escena.

**D. Arquitectura**
- Tipar `state` i els models (`MenuModel`, `Duel`, `Cine`) i eliminar `any`; separar `MatchEngine` en mòduls (possessió, cinemàtica, gols, especials).
- Trencar `TopCinematicView` per famílies de plans; extreure una abstracció «pla» comuna.
- Multi-idioma real (`ca.ts` → carregadors per llengua) i selector.
- Connectar `Commands.ts` a un mode PvP asíncron o local (2 jugadors al mateix dispositiu).

**E. Contingut**
- Més equips/rivals i un mode **lliga/temporada** amb plantilla; progressió d'estadístiques; equipament (`stick`, `skates`) amb modificadors visibles; més tècniques i combos per jugador.
- Més escenes opcionals (`nit`) amb efecte de joc (petits bonus).

---

## 16. Com orientar-se ràpid (guia per a una IA)
1. Llegeix `CLAUDE.md`, aquest document i `src/core/MatchEngine.ts` (capçalera + `pasPartit` + `llancaJugada`).
2. Per canviar **equilibri**: només dades (`data/config.json`, `accions.json`, `equips.json`, `historia.json`). Executa `npx vitest run`.
3. Per canviar **regles**: nucli (`src/core`), amb test a `tests/unit`. L'atzar només via `rng()`; vigila de no gastar-ne en codi de guió/història (trencaria la repetibilitat amb llavor).
4. Per canviar **text**: `src/i18n/ca.ts` (UI) o `data/historia/dialegs.ca.md` (diàlegs; `GuioParser` valida el format).
5. Per veure el joc: `npx vite --port 5199` i Playwright amb `window.game` (esperar `window.game.state.mode`). Per forçar una victòria en un test: `state.score=[3,0]; acabaPartit()` (de `/src/core/MatchEngine.ts`).
6. Per generar art nou: `spritesheet-studio/tools/batch.ts` amb un pla JSON; requereix el Worker i la contrasenya (no inclosa); vigila el crèdit (402).
7. Abans de commitejar: `npx tsc --noEmit`, `npx vitest run`, `npm run build`; captura de pantalla a `production/qa/evidence/` per a canvis visibles; comprova que cap secret no entra al repositori.
