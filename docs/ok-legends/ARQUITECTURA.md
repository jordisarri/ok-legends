# OK Legends — Arquitectura i mapa del codi (Phaser 4 + TypeScript + Vite)

Joc d'hoquei patins tàctic amb duels estil JRPG i narració per beats a la manera de Captain Tsubasa III.
Vertical 9:16 (360 x 640 lògics), es juga amb una mà. Idioma per defecte: català.

> El prototip original (JavaScript pla) continua intacte a `prototypes/ok-legends/` (etiqueta git
> `one-shot/ok-legends`). Aquest és el joc de debò, a l'arrel del projecte.
>
> Aquest document descriu **el que hi ha al codi** (revisat el 2026-12-01). El que no s'ha pogut confirmar
> llegint el codi va marcat **(per confirmar)**.

## 1. Com executar-lo

**Més pràctic:** doble clic a `Jugar.bat` (a l'arrel). Fa `npm ci` la primera vegada i després `npm run jugar`
(`vite --open`): obre el joc al navegador i es recarrega sol quan canvies codi. L'`index.html` de l'arrel NO
s'obre directament: carrega `./src/main.ts` (TypeScript).

| Script (`package.json`) | Què fa |
|---|---|
| `npm run dev` / `npm run jugar` | Servidor de desenvolupament Vite (http://localhost:5173); `jugar` també obre el navegador |
| `npm run build` | `tsc --noEmit` + `vite build` → `dist/` (carpeta, rutes relatives) |
| `npm run build:single` | `tsc --noEmit` + `vite build --mode single` → `dist-single/index.html` (un sol fitxer, tot inclòs) |
| `npm run test:unit` | `vitest run` (`tests/unit/**/*.test.ts`) |
| `npm run test:e2e` | `build:single` + `playwright test` (`tests/integration/`) |
| `npm test` | `test:unit` + `test:e2e` |
| `npm run smoke` | `build:single` + només la prova Playwright etiquetada `@boot` |

Node: `^22.12 || ^24 || >=26`. Dependències de producció: `phaser` 4.2.1 i tres tipografies `@fontsource`
(Rajdhani, Bangers, Press Start 2P — aquesta última instal·lada però no importada a `main.ts`; (per confirmar) si
encara es fa servir).

## 2. Estructura de carpetes

```text
index.html                 Pàgina: <div id="joc"><canvas id="game">, <input id="nomEquip"> (nom d'equip a la portada)
data/config.json           TOTS els valors d'ajust {value,min,max,step[,desc]} + "seed"
assets/art/manga/          Art final en PNG 512x512 (jugador/, porter/, porteria/, fons/) + manifest.json per carpeta
assets/art/{alpicat,porter,rival,narrador}/  Pixel art antic (AutoSprite). NO s'importa des de src/ (sense ús)
assets/provenance.yaml     Origen de cada fitxer d'art (no entra a la build)
src/                       Codi del joc (vegeu §3)
tests/unit/                Vitest: core.test.ts (nucli + recolorat)
tests/integration/         Playwright: boot.spec.ts (contra dist-single/index.html)
tools/sprites/             prepare_sprites.py (preparació dels PNG generats)
production/qa/evidence/    Captures de pantalla retingudes com a evidència de QA
.github/workflows/deploy.yml  Desplegament a GitHub Pages
vite.config.ts · playwright.config.ts · tsconfig.json · Jugar.bat
```

## 3. Mapa de `src/` (responsabilitat de cada fitxer)

### Arrel de `src/`

| Fitxer | Responsabilitat |
|---|---|
| `main.ts` | Entrada. Importa tipografies, crea `Phaser.Game` (WebGL si n'hi ha, si no Canvas), registra les escenes `[BootScene, TitleScene, MatchScene, FiguresScene]`, instal·la el ganxo `window.game` (només en `DEV` o amb `?manual=1`) i un temporitzador de rescat de fotogrames (vegeu §9). |
| `hook.ts` | Ganxo de proves: interfície `GameHook`, `params` (URLSearchParams), `manual`, `clock` (injectable via `window.GAME_CLOCK`), `seedFrom`, `audioContext()` (injectable via `window.GAME_AUDIO`), `install()`. |
| `input.ts` | Entrada unificada: conjunts `down` (tecles mantingudes) i `hit` (premudes aquest pas), cua `taps`, estat `ptr`. Escolta els esdeveniments de la **pàgina** (no el teclat de Phaser, que està desactivat) perquè `window.game.press()` i una tecla real arribin igual. `enganxaPunter(scene)` connecta el punter de Phaser (coordenades dividides per `Z`). Inicia l'àudio amb el primer gest. |
| `escena.ts` | `escena.nom`: nom lògic de l'escena (`title`, `play`, `pause`, `halftime`, `results`, `figures`) que llegeix `window.game.scene`. |

### `src/core/` — nucli (regles i simulació; no toca DOM, Phaser ni so)

| Fitxer | Responsabilitat |
|---|---|
| `rt.ts` | Context d'execució: `CONFIG` (= `data/config.json`), `tune` (Proxy: `tune.x` ≡ `CONFIG.x.value`, lectura viva), `state` (objecte pla **que mai es reassigna**; `resetState()` el buida i l'omple), `rng()` mulberry32 amb `setSeed()`, `seedFrom()` (llegeix `?seed=`, segur fora del navegador). |
| `util.ts` | Utilitats pures sense dependències del nucli (`clamp`, `lerp`, `dist`, `pick`) i `emet(t, dades)` que empeny a `state.fxq`. Existeix per trencar cicles d'importació. |
| `consultes.ts` | Consultes pures sobre l'estat (`jugadorsPista`, `porterDe`, `efectiva`, `factorEnergia`, `teBola`, `rivalProper`, `fondariaBola`, `distSegment`, `rivalTallaPassada`). |
| `types.ts` | `PISTA` (20 x 40 m, porteries a y=3 i y=37), helpers de direcció (`atacPorteriaY`, `defensaPorteriaY`, `avant`) i interfícies `Jugador`, `Duel`, `MenuModel` (laxes, amb índex `[k: string]: any`). Conté també JSDoc heretat del prototip. |
| `MatchEngine.ts` | Màquina d'estats del partit (`PATINATGE` / `DUEL` / `CINEMATICA`): `nouPartit`, `pasPartit(dt)`, moviment, possessió, rellotge per tics, sacades (`sacadaOficial`), gols, bully, final de part/partit, duels (`iniciaDuel`, `atacantDecideix`, `defensorDecideix`, `llancaJugada`), cinemàtiques (`pasCinematica`, `avancaCinematica`), `aplicaResultat`, especials. També `OPCIONS` (nom i colors triats a la portada). Reexporta utilitats de `consultes`/`util` per compatibilitat. |
| `Beats.ts` | `beatPla(kind, beat)` → `{auto, dur}`: el pla de ritme de cada beat (vegeu §5). |
| `DuelResolver.ts` | Fórmules atac contra defensa, faltes i targetes (`avalua`, `decideixFalta`, `clauResultat`, `nombreBeats`, `expulsa`), pools d'accions defensives (`POOL_DEF`, `POOL_PORTER`). |
| `TacticsAI.ts` | IA del rival amb rampa de dificultat suau (`nivellIA`, `forcaAtacIA`, moviment per formacions `FORM`). |
| `PhysicsRadar.ts` | Física de la bola al radar: trajectòria, fricció, rebots a la tanca amb cantonades arrodonides, xarxa per darrere, detecció de gol. |
| `MenuModels.ts` | Model del menú tàctic com a dades (pila de pantalles, opcions, costos, disponibilitat), elecció de company al mapa. No dibuixa. |

### `src/data/` — dades del joc en TypeScript

| Fitxer | Contingut |
|---|---|
| `accions.ts` | `ACT` (catàleg d'accions: estadística, cost FRZ, verb del narrador, tipus) i `COUNTER` (pedra-paper-tisora en %). |
| `equips.ts` | `FORM` (formacions) i `TEAMS` (plantilles). |
| `equipament.ts` | `KITS`, `EQUIP` (estics/patins amb modificadors), `PALETA_EQUIP`, `COLORS_PER_DEFECTE`, `kitPropi`/`kitRival`. |
| `pistes.ts` | `SUPERFICIES`, `PAVELLONS`, `PISTA_ACTUAL` (ara només parquet). `Fons.ts` i el radar en llegeixen els colors. |

Nota: aquests fitxers són dades "dures" en TS; els valors **d'ajust numèric** són a `data/config.json` (§7).

### `src/i18n/ca.ts`

`T`: únic lloc amb text visible (incloses funcions de frase del guió, p. ex. `T.guio.fa(a, verb)`). Excepció
coneguda: els noms/verbs d'accions encara són a `src/data/accions.ts`.

### `src/scenes/` — escenes de Phaser

| Fitxer | Clau | Responsabilitat |
|---|---|---|
| `BootScene.ts` | `boot` | `preload`: `carregaImatges()` (tots els PNG manga) amb text de progrés. `create`: `preparaTextures()` + `generaFons()`, espera les tipografies (`document.fonts.load`) i passa a l'escena de `?scene=` (`match`/`play`, `figures`) o a `title`. Amb `?manual=1` adorm el bucle (`game.loop.sleep()`). |
| `TitleScene.ts` | `title` | Portada: nom d'equip (input HTML `#nomEquip`), colors de samarreta/pantalons/mitgetes/porter. Desa i recupera a `localStorage`. |
| `MatchScene.ts` | `match` | Uneix nucli i vistes: pas fix `STEP = 1/60`, entrada, consum de `state.fxq`, capes de pausa/descans/final (a món x=3000, `FX0`). |
| `FiguresScene.ts` | `figures` | Revisió d'art (`?scene=figures`): totes les postures sense jugar. |

### `src/ui/` — capa visual (Phaser)

| Fitxer | Responsabilitat |
|---|---|
| `Estil.ts` | Constants de pantalla (`W=360`, `H=640`, `TOP_H=352`, `Z=2`, marges segurs), colors, `estilText`, `finestra`, `barra`, `posaCamera`, easings, `hashN`. |
| `Sprites.ts` | Carrega els PNG manga (`import.meta.glob`), àlies pose→PNG (`nomPng`), punta de l'estic per pose, `texturaEquip` (recolorat i cache), escala/origen dels PNG. |
| `Recolor.ts` | `recolorEquip()` funció pura sobre `Uint8ClampedArray`: canvia colors clau (magenta/cian/groc/verd) pels de l'equipació conservant l'ombra. Provada a Vitest. |
| `VectorArt.ts` | Personatges vectorials (Canvas 2D a `TEX` vegades la mida lògica) com a **reserva**: `spriteJugador` retorna el PNG recolorat si existeix; si no, dibuixa el vector. També àrbitre, bola i narrador. |
| `Fons.ts` | Genera textures de fons (paret, tanca, terra, línies, color) a partir de `data/pistes.ts`; si hi ha PNG de fons els substitueix (en mirall per evitar costures), 4 fotogrames de públic (`CICLE_PUBLIC`) i el parquet pla amb 5 nivells de mipmap. |
| `PanelSlot.ts` | Visor superior = **càmera pròpia** que mira una zona llunyana del món (x = 1000 + idx·400). Objectes reaprofitats per id estable, càmera d'anime (`roll`, `zoom`, `dx`, `dy`), fons amb paral·laxi i terra projectat fila a fila (§9). |
| `TopCinematicView.ts` | Visor superior: patinatge lateral, cara a cara i cinemàtiques per beats (regles de composició al capçal del fitxer). |
| `BottomRadarView.ts` | Meitat inferior: mapa 2:1 horitzontal, nom/energia, botons ACCIÓ i PAUSA, conversió pantalla↔metres. |
| `TacticalMenu.ts` | Dibuixa el model de `core/MenuModels.ts`; no decideix res. |
| `Narrator.ts` | Finestra del narrador a baix amb text lletra a lletra; llegeix `state.cine` i `beatPla`. |
| `Guio.ts` | `guio(d)`: una frase per beat de cada jugada/sacada (text de `ca.ts`, verbs de `accions.ts`). |
| `Hud.ts` | Marcador, rellotge, part, FRZ, power-play; càmera pròpia (franja de dalt, 76 px). |
| `Juice.ts` | Sacsejada, hit-stop (`parada`), flaixos, partícules, anells, textos flotants, vibració. Càmera pròpia a pantalla completa (món x = 3000). `consumeix(cua)` tradueix esdeveniments del nucli a efectes i sons. Atzar propi (mai `rng()`). |
| `Sfx.ts` | Sons sintetitzats amb Web Audio (sense fitxers); noms semàntics (`so('gol')`), `silenci()`; atzar cosmètic propi. |

## 4. Flux de dades

### Regla d'or: nucli separat del dibuix

El nucli **no dibuixa ni sona**. Llegeix i escriu `state` (un objecte pla) i emet esdeveniments a `state.fxq`
amb `emet('GOL', …)`. La capa visual els converteix en efectes (`Juice.consumeix`). Per això el nucli es prova
sense pantalla (`tests/unit/core.test.ts`) i l'aspecte es pot canviar sense tocar les regles.

Matís real: el nucli importa `src/i18n/ca.ts` (p. ex. `T.nomPerDefecte` a `MatchEngine`) i `src/data/*`, però cap
mòdul de `ui/` ni Phaser. Les vistes, en canvi, llegeixen `state` directament i alguna importa funcions del nucli
(`BottomRadarView`, `Hud`, `TacticalMenu`).

### Bucle d'un fotograma (`MatchScene.update`)

```text
update(dtMs)
  acc += min(dt, 0.25)
  mentre acc >= STEP (1/60):  pas(STEP)
     ├─ si hi ha capa (pausa/descans/final): entradaCapa() i prou
     ├─ si Juice.parada > 0 (hit-stop): només avança state.t
     ├─ si no: entrada()  → taps / ptr / tecles → state.target, menú, avancaCinematica()
     │         pasPartit(dt) → segons state.mode:
     │             CINEMATICA → pasCinematica(dt)   (beats, §5)
     │             DUEL       → només compta introT (espera el menú)
     │             PATINATGE  → moviment, IA, FRZ, pasBola, comprovaDuel, pausa de possessió, targetes, rellotge per tics
     ├─ cua = state.fxq; state.fxq = []; Juice.consumeix(cua)
     ├─ state.sceneReq → mostraCapa('halftime' | 'results')
     └─ hit.clear()
  dibuixa(): TopCinematicView, Hud, BottomRadarView, TacticalMenu, Narrator, sacsejada (scroll de la càmera principal), capes
```

### Estat global (`core/rt.ts`)

- `state` és **un únic objecte** exportat; `nouPartit()` el reinicia amb `resetState({...})` sense canviar la
  referència, de manera que tothom (vistes, `window.game.state`) el pot tenir importat.
- Camps principals: `t`, `mode`, `half`, `clock`, `golden`, `teams`, `players`, `ball`, `ctrl` (jugador controlat),
  `target`, `duel`, `cine`, `menu`, `duelCool`, `score`, `stats`, `fxq`, `sceneReq`, `eligeixCompany`, `menuOferit`…
- Transicions de mode: `PATINATGE → DUEL` (`iniciaDuel`, en entrar un rival al radi o en prémer ACCIÓ) →
  `CINEMATICA` (`llancaJugada`) → `PATINATGE` (`aplicaResultat`). Gols, bànners, sacades i bully també passen per
  `CINEMATICA` amb una funció `despres` que s'executa en acabar.
- Tot l'atzar de la partida passa per `rng()` (mulberry32 amb llavor de `?seed=` o `data/config.json`). `Juice` i
  `Sfx` tenen generadors cosmètics propis perquè els efectes no alterin la partida.

### Esdeveniments (`state.fxq`)

Tipus que consumeix `Juice.consumeix` (no exhaustiu): `DUEL`, `JUGADA`, `PASSADA`, `REBOT_TANCA`, `RECOLLIDA`,
`ROBADA`, `CONTROL`, `SACADA`, `GOL`, `GOL_ANULAT`, `ATURADA`, `FORA`, `REBOT_VIU`, `FALTA`, `BANNER`, `PART`,
`FINAL`, `MENU_OBRE`, `MENU_ENRERE`, `MENU_NO`, `MENU_TRIA`, `TACTICA`, `PENAL`, `LLIURE_DIRECTE`, `BEAT`.
`MatchScene` també reacciona a `GOL` (cop al marcador del `Hud`).

## 5. Sistema de beats (`core/Beats.ts`)

Una jugada (regat, passada, xut, sacada) és una cinemàtica dividida en **beats**; cada beat té una frase del
narrador (`ui/Guio.ts`) i una imatge (`ui/TopCinematicView.ts`).

- `state.cine = { kind, d, beat, bt, nBeats, complet, forcaText, despres }` (creat a `llancaJugada` o
  `sacadaOficial`). `nBeats` ve de `DuelResolver.nombreBeats(d)`.
- `beatPla(kind, beat)` → `{auto: true, dur}` si el beat avança sol, `{auto: false}` si espera clic. Durades
  data-driven:

| `kind` | Beats automàtics (durades) | Espera clic |
|---|---|---|
| `shot` | `beat_auto_s`, `beat_auto_s·0.7`, `vol_xut_s`, `vol_porteria_s` | beat 4 (resultat) |
| `pass` | `beat_auto_s·0.9`, `beat_auto_s·0.7`, `vol_passada_s` | beat 3 (resultat) |
| `sacada` | beat 0 **espera clic** (xiulet), després `vol_passada_s` (passada enrere) i `beat_auto_s·0,8` (el company la rep) | beat 2 (el company la rep) |
| altres (regat) | `beat_auto_s` × 3 | beat 3 (resultat) |

- `pasCinematica(dt)`: si el beat és automàtic i `bt >= dur`, `passaBeat()`; en passar l'últim s'executa `despres`.
- `avancaCinematica()` (clic, Espai, Enter): **ignorat** en beats automàtics (la pilota en vol no s'atura ni
  s'accelera); en un beat d'espera, el primer clic completa la frase (`forcaText`) i el segon passa de beat.
- `Narrator`: en beats automàtics escriu la frase sencera dins del 70% de la durada; en beats d'espera escriu a
  `cps` caràcters/s. `TopCinematicView` usa `beat_s` com a durada de referència de l'animació dels beats d'espera.
- Cinemàtiques sense `d` (gol, bànner) només usen `t`/`dur` i no tenen beats.

Regla de producte (comentada a `Beats.ts` i provada a `core.test.ts`): una jugada es veu sencera sense clics;
només el resultat espera clic. **Atenció:** el comentari de capçal de `ui/Narrator.ts` encara diu que «cada frase
espera un clic»; és obsolet respecte al codi.

## 6. Recursos: càrrega i textures

1. **Descobriment en compilació** — `ui/Sprites.ts`:
   `import.meta.glob('../../assets/art/manga/**/*.png', { eager: true, query: '?url', import: 'default' })`.
   Vite resol cada PNG a una URL (amb hash a `dist/`, data-URI inlined a `dist-single/`). El nom de la imatge és el
   nom del fitxer; els de `fons/` porten prefix `fons_`.
2. **Càrrega** — `BootScene.preload` → `carregaImatges(loader)`: `loader.image('png_' + nom, url)` per a cadascun.
3. **Preparació** — `BootScene.create`:
   - `preparaTextures()` posa `customData = { u: 512/56, ox: 0.5, oy: 0.92 }` a cada textura PNG (quadre lògic de
     56 unitats; peus a la línia base del 92%, la mateixa que `prepare_sprites.py`).
   - `generaFons()` crea textures de fons per Canvas 2D (`FK = 2`) i, si hi ha PNG, les substitueix amb rèpliques en
     mirall; genera `fons_terra_pla` (parquet 2x en mirall als dos eixos) i 5 nivells de mipmap.
4. **Recolorat sota demanda** — `texturaEquip(scene, nom, kit)` copia el PNG a un canvas, aplica `recolorEquip` i
   el registra com a textura `png_<nom>_<colors>` (cache per combinació de colors).
5. **Escala uniforme** — `pxPerUnitat()` llegeix `customData.u`; els vectors fan servir `TEX`. Així una mateixa `s`
   d'escena funciona amb PNG o vector.
6. **Tipografies** — `@fontsource` importat a `main.ts` (empaquetat per Vite); `BootScene` espera `document.fonts.load`
   abans de crear text.

Vite no té `publicDir` (`publicDir: false`): tot recurs ha d'entrar per `import`/`import.meta.glob`, si no, no
s'inclou a `dist-single`.

## 7. Configuració

- **`data/config.json`** — font única dels valors d'ajust, format `{ "clau": { value, min, max, step, desc? } }` més
  `"seed": 1`. S'importa a `core/rt.ts` (via `resolveJsonModule`) i es llegeix amb `tune.clau`. Grups: física i
  velocitats (`speed_*`, `vel_global`, `ball_*`, `pass_speed`), duels (`duel_*`, `variance`), faltes i targetes
  (`free_hit_*`, `blue_*`, `red_seconds`), IA (`ai_*`), ritme i beats (`beat_s`, `beat_auto_s`, `vol_*_s`, `cps`,
  `tick_s`, `minuts_part`, `pickup_cool`, `pausa_possessio`, `calma_sacada_s`), energia (`frz_*`), xuts
  (`dist_*`, `penal_*`, `bonus_segon_torn`), bully, intercepció, `jugadors_pista`.
  `min`/`max`/`step` no els fa servir cap codi del joc (per confirmar si hi ha cap eina d'ajust que els llegeixi).
- **`project.yaml`** — configuració de l'entorn d'agents (CCGS), no del joc. Ara només conté `schema_version` i
  `framework`; **no hi ha cap bloc `engine:`** (el motor no s'ha registrat amb `/setup-engine`), de manera que les
  eines que resolen `engine.code_root` cauen als valors per defecte (per confirmar si cal configurar-lo).
- **`localStorage`** — `TitleScene` desa el nom d'equip i els colors triats (`OPCIONS`).
- **Adreça** — `?manual=1`, `?seed=N`, `?scene=match|play|figures` (§8).

## 8. Ganxo de proves `window.game` (`src/hook.ts` + `src/main.ts`)

Només s'instal·la si `import.meta.env.DEV` o `?manual=1`. El jugador final (build sense `?manual=1`) no el té.

| Membre | Comportament |
|---|---|
| `scene` | `escena.nom` (`title`, `play`, `pause`, `halftime`, `results`, `figures`) |
| `state` | Referència viva a `state` del nucli |
| `press(code)` | Afegeix un `KeyboardEvent.code` a `hit` (prem durant un pas) |
| `hold(code, on)` | Afegeix/treu de `down` |
| `step(n = 1)` | `n` crides a `game.step()` avançant exactament `STEP·1000` ms cadascuna (el paràmetre `draw` de la interfície no s'implementa: sempre dibuixa) |
| `events` | Declarat a la interfície però **no implementat** |

- `?manual=1`: `BootScene` adorm el bucle de Phaser en passar a la primera escena; només `step()` mou el joc, de
  manera determinista. Abans que s'instal·li el ganxo, `window.game` és el `<canvas id="game">` (id = propietat de
  `window`): les proves esperen `typeof window.game.step === 'function'`.
- `?seed=N`: `nouPartit()` fa `setSeed(seedFrom(CONFIG.seed))`. Mateixa llavor + mateixes entrades = mateix partit
  (provat a Vitest i a Playwright).
- `window.GAME_CLOCK` / `window.GAME_AUDIO`: rellotge i `AudioContext` injectables abans d'arrencar.

## 9. Convencions de render i punts fràgils

### Convencions

- **Mida lògica 360 x 640, renderitzada a `Z = 2`** (canvas 720 x 1280). Tota coordenada de joc és lògica;
  `posaCamera()` multiplica per `Z` el viewport i aplica `zoom = Z`. L'entrada es divideix per `Z`.
- **`Scale.FIT` + `CENTER_BOTH`** dins de `#joc` (alçada `100svh`): el llenç sencer cap a la part visible del mòbil
  (barres del navegador incloses) amb el mateix negre a dalt i a baix.
- **`render: { maxTextures: 1 }`** — Motiu documentat a `main.ts`: amb diverses textures per lot, Phaser 4 WebGL
  talla els sprites en triangles quan la càmera d'una cinemàtica gira (`PanelSlot.camera({roll})`), i cada pose i
  cada text és una textura pròpia. Una textura per lot ho evita; amb tan pocs sprites el cost de draw calls és
  negligible. **No pujar aquest valor** sense provar cinemàtiques amb gir.
- `antialias: true`, `roundPixels: false` (imatge suau, no pixel art). `audio.noAudio` (el so és Web Audio propi) i
  `input.keyboard: false` (el teclat ve de `input.ts`).
- **Càmeres per regió del món** (una sola escena, diverses càmeres, ordre d'afegit = ordre de dibuix):

| Càmera | Viewport (lògic) | Zona del món |
|---|---|---|
| principal | 0,0 – 360 x 640 | x 0.. (radar, menú, narrador; el seu scroll fa la sacsejada) |
| `PanelSlot` (visor superior) | 0,0 – 360 x 352 | x = 1000 + idx·400 (només idx 0 en ús) |
| `Hud` | 0,0 – 360 x 76 | x 0, y 0..76 |
| `Juice` | pantalla completa | x = 3000 (`FX0`); les capes de `MatchScene` també hi són |

  Un objecte és visible a una càmera si cau dins de la seva zona del món: per això el contingut del visor viu a
  x ≥ 1000 i els efectes a x = 3000. Els objectes del `Hud` (x 0, y < 76) els veu també la càmera principal per
  sota del visor; la càmera del `Hud` els torna a dibuixar per sobre (per confirmar si és intencionat o redundant).
- `PanelSlot.comenca()` amaga tots els objectes i reinicia la càmera cada fotograma; cada escena declara la seva
  perspectiva. Els fons tenen `PAD = 260` px de marge per a girs i zooms.
- Pas fix `1/60 s` amb acumulador limitat a 0,25 s per fotograma.

### Rendiment i punts fràgils coneguts

- **Terra projectat per files (`PanelSlot.projectaTerra`)** — estil "mode 7" fet amb Canvas 2D a la CPU: per a cada
  fila del canvas del terra (`TOP_H + PAD - 186` = 426 files, de 880 px d'ample en unitats lògiques) fa un
  o més `drawImage` escollint mipmap, i després `refresh()` re-puja la textura a la GPU **cada fotograma** que es
  dibuixa la pista. És el cost de CPU més alt conegut del render; en mòbils modestos és el primer sospitós si cau
  el framerate (per confirmar amb perfil). Si no hi ha `parquet_pla.png`, es fa servir la via antiga de 7 franges
  `TileSprite`.
- **Tall de sprites a WebGL amb càmera girada** — vegeu `maxTextures: 1`. Qualsevol canvi de renderer, de batching
  o de versió de Phaser s'ha de validar amb una cinemàtica amb `roll ≠ 0`.
- **Recolorat a la CPU** — `texturaEquip` processa 512x512 píxels per pose i combinació de colors la primera vegada
  (pot provocar una estrebada puntual en la primera aparició d'una pose; per confirmar si es nota).
- **Mida del build d'un fitxer** — `dist-single/index.html` ≈ 6,7 MB (PNG inlined en base64).
- **Navegadors sense capçalera** — `main.ts` té un `setInterval` de 50 ms que força `game.step()` si fa > 100 ms
  que no arriba cap fotograma en una pàgina visible (excepte amb `?manual=1`).
- **Proxy `tune`** — llegir una clau inexistent llança `TypeError` (`CONFIG[k]` és `undefined`); un error de tecleig
  en una clau peta en temps d'execució, no en compilació.
- **Tipus laxos** — `strict: false` (amb `noImplicitAny`), `state: any`, `T: any`, `ACT: any`: el compilador no
  protegeix gaire l'estat.
- **Cicles d'importació** — `MatchEngine` ↔ `TacticsAI` / `MenuModels` / `PhysicsRadar` s'importen mútuament;
  `util.ts` i `consultes.ts` existeixen per reduir-los. Cal evitar codi a nivell de mòdul que depengui d'un altre
  mòdul del cicle.

## 10. Build

- `vite.config.ts`: `base: './'` (rutes relatives, funciona en qualsevol subcarpeta: GitHub Pages, itch.io),
  `publicDir: false`, `optimizeDeps.entries: ['index.html']` (no escaneja `prototypes/`).
- Mode per defecte → `dist/` (HTML + `assets/` amb hash).
- `--mode single` → `vite-plugin-singlefile` → `dist-single/index.html` amb JS, CSS, tipografies i PNG inlined. És
  el que obren les proves des del disc (`file://`), sense servidor.
- `tsc --noEmit` precedeix sempre la build (TypeScript 7, `moduleResolution: bundler`, `include: ["src"]`; els
  tests no es comproven amb `tsc`).

## 11. Proves

- **Unitàries (Vitest)** — `tests/unit/core.test.ts`: determinisme per llavor, bola dins la pista, fórmules del duel,
  regla del patí, faltes (lliure directe, penal), rellotge per tics, FRZ, `pickup_cool`, xuts fora, beats
  (automàtics vs clic), sacada oficial, passada al mapa i intercepció, bully, equipació i `recolorEquip`/`hsv`.
  S'executen sense navegador (el nucli no toca el DOM).
- **Integració (Playwright)** — `tests/integration/boot.spec.ts` contra `dist-single/index.html?manual=1`:
  `@boot` (arrenca al títol sense errors de consola) i repetició amb `seed=7` (Enter → `play`, marcador idèntic en dues
  execucions). `playwright.config.ts` busca el navegador amb `.claude/scripts/page-shot.sh --which` (o
  `PAGE_SHOT_BROWSER`) i força WebGL per programari (SwiftShader) perquè es dibuixi igual amb GPU o sense.
- **Evidència visual** — captures retingudes a `production/qa/evidence/`.

## 12. Eines

`tools/sprites/prepare_sprites.py` (Python 3, numpy + Pillow):

```text
python3 tools/sprites/prepare_sprites.py <entrada> <sortida> [--size 512] [--centre cau,dive] [--xarxa porteria] [--buit-min N]
```

Treu el fons blanc (flood-fill des de les vores + forats blancs grans), neteja el halo, escala tots els sprites amb el
mateix factor, els col·loca al quadre `size x size` amb els peus a la línia base 0,92 (o centrats per a `--centre`)
i escriu `manifest.json`. `--buit-min 0` per al porter (guardes blanques). La línia base ha de coincidir amb
`BASE` de `ui/Sprites.ts`. El script no s'executa a la build; els PNG resultants es versionen a
`assets/art/manga/`. Origen de l'art: `assets/provenance.yaml`; prompts: `docs/ok-legends/PROMPTS_SPRITES.md`.

## 13. Desplegament

`.github/workflows/deploy.yml` — "Desplega a GitHub Pages":

- Dispara en `push` a `master` i manualment (`workflow_dispatch`).
- Job `construeix` (ubuntu, Node 24, `npm ci`): `npx vitest run` → `npm run build` → `upload-pages-artifact`
  amb `dist/`.
- Job `desplega`: `actions/deploy-pages` a l'entorn `github-pages`. Accions fixades per SHA.
- **No** s'executen les proves Playwright a CI. No hi ha cap workflow de PR. (Per confirmar: que la branca per defecte
  del repositori sigui `master` i que Pages estigui configurat amb "GitHub Actions" com a font.)

## 14. Disseny de joc resumit (referència)

Detall de regles a `src/data/accions.ts`, `src/core/DuelResolver.ts` i `data/config.json`.

- **Rellotge pausat**: baixa de 10 en 10 segons de partit, un tic cada `tick_s` reals; parts de `minuts_part` minuts;
  gol d'or fins a `golden_cap`.
- **Pauses**: ACCIÓ, un defensa dins de `duel_radius`, o una vegada per possessió nova de l'usuari
  (`pausa_possessio`). Després de rebre la bola, `pickup_cool` segons sense duels.
- **FRZ (energia)**: 500 punts; baixa en patinar (`frz_patinar`), es recupera aturat (`frz_recupera`).
- **Estadístiques**: PAT, REG, PAS, XUT, BLQ, ENT; porter BLC i DES.
- **Accions**: atac lliure (passar, xutar, passada a la tanca, tècnica, avançar), duel ofensiu, duel defensiu, porter
  (blocar/desviar). Passades interceptables (`intercepta_radi`). Bully (`bully_*`).
- **Faltes**: a la `free_hit_from`-a falta d'equip, lliure directe; després cada `free_hit_every`.
- **Plantilla**: `jugadors_pista` jugadors de pista + porter per equip; el mapa els mostra tots, el visor només els
  propers a la bola.

## 15. Art i aspecte

- **Art final en PNG estil manga** (`assets/art/manga/`): jugador (17 poses), porter, porteries i fons (pavelló amb
  4 fotogrames de públic, tanca, parquet, parquet pla). Les samarretes/pantalons/mitgetes venen en colors clau i es
  recoloren en temps d'execució (`Recolor.ts`).
- **Vectors com a reserva** (`VectorArt.ts`): s'usen per a poses sense PNG, l'àrbitre, la bola i el narrador.
- **Pixel art antic** (`assets/art/alpicat|porter|rival|narrador`): es conserva però no s'empaqueta.
- Tipografia: Rajdhani (UI) i Bangers (títols). Bola sempre negra al radar; al visor és mida "pilota de tennis"
  (`BOLA_K`). Patins de quatre rodes.

## 16. Pendent / incoherències detectades

- Comentari obsolet a `ui/Narrator.ts` (diu que cada frase espera clic; el codi fa beats automàtics).
- `GameHook.events` i el paràmetre `draw` de `step()` declarats però no implementats.
- `project.yaml` sense bloc `engine` (vegeu §7).
- Noms d'accions a `src/data/accions.ts` en lloc de `src/i18n/ca.ts` (bloqueja afegir idiomes nets).
- Superfícies i pavellons: només parquet.
- Narració de la pilota solta durant el patinatge sense cinemàtica pròpia (el duel per la pilota es resol a l'instant, sense cinemàtica; vegeu `DISSENY_JOC.md` §2.9).
- Sense verificar a mà al joc nou: gol, lliure directe, penal, targetes, descans i pantalla final (heretat de la
  versió anterior d'aquest document; per confirmar si ja s'ha fet).
- No hi ha ADRs a `docs/architecture/` per a les decisions d'aquest document (només `tr-registry.yaml`).
