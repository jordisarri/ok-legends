# Revisió UI i control tàctil — OK Legends

Data: 2026-12-02 · Autor: ux-designer (revisió, sense canvis de codi)
Abast: `src/ui/Estil.ts`, `Hud.ts`, `BottomRadarView.ts`, `TacticalMenu.ts`, `Narrator.ts`,
`src/scenes/TitleScene.ts`, `src/scenes/MatchScene.ts`, `docs/ok-legends/UI_I_FLUX.md`
i les captures de `production/qa/evidence/`.

Totes les mides són en px **lògics** (360 x 640). En un mòbil de 390 px d'amplada, 1 px lògic ≈ 1,08 px CSS.
Referència tàctil: 44 pt (Apple) / 48 dp (Android) ≈ **40-44 px lògics**. Mínim de text proposat: **13 px** (escala `estilText` 8) per a tot, i **14-16 px** per a les etiquetes tocables.

---

## 0. Avís previ: falta evidència de l'aspecte Tsubasa

- Les captures de la meitat inferior (`marges-ui-titol-menu-mapa.png`, `art-png-portada-mapa-sacada.png`, `sacada-oficial-*.png`) són de l'aspecte **clàssic** (panells blaus amb degradat). L'aspecte Tsubasa és el predeterminat (`src/look.ts:6`), però **no hi ha cap captura** del menú, del narrador ni del radar en negre amb vora blanca. Aquesta revisió del layout Tsubasa es basa en el codi. Abans d'implementar res, cal fer captures noves de: patinatge, menú de duel (atac, defensa, porter), elecció de company, narrador i portada.
- A les captures `cine-*.png` (les més noves) el marcador surt **sobreposat a dalt de l'acció**, no a la franja de sota. `Hud.ts:19-25` crea els textos a y 0..36 del món, que és la mateixa zona que dibuixa la càmera principal a dalt. Cal confirmar que, al joc real, només la càmera del HUD els pinta (si no, el marcador surt dues vegades o tapa l'acció).
- `docs/ok-legends/UI_I_FLUX.md` §4 està desfasat respecte al codi (diu que el HUD és a y 0..76 i el narrador a 358..618; ara el HUD és a 352..388 i el narrador Tsubasa a 550..634). Cal actualitzar-lo quan es decideixi el layout nou.

---

## 1. Problemes prioritzats

Prioritat: **P1** = bloqueja la claredat del control amb el dit o trenca la zona segura · **P2** = llegibilitat i jerarquia · **P3** = consistència i acabat.

### P1 — Control amb el dit i zona segura

| # | Fitxer:línia | Problema | Proposta concreta |
|---|---|---|---|
| 1.1 | `MatchScene.ts:77-87`, `BottomRadarView.ts:13-17` | **Hi ha tres maneres de moure el jugador i cap és evident**: tocar el radar, arrossegar-hi el dit i les fletxes. El radar fa 308 x 154 i els punts són petits: el dit tapa just el que vols mirar. El joystick nou hi afegirà una quarta manera. | El **joystick** passa a ser el control principal (vegeu §3). El radar queda només per **mirar**, o com a «toc = vés-hi» sense arrossegar. Arrossegar pel radar i fer servir el joystick alhora fa dos models mentals per a una sola acció. Decisió de l'usuari: P-A a §4. |
| 1.2 | `MatchScene.ts:84-85` | **Gest amagat**: un toc net a qualsevol punt de la meitat de dalt (`y < BARRA_Y`) obre el menú d'acció. Ningú no ho sabrà, i si el joystick és flotant o el dit rellisca hi haurà menús que s'obren sense voler. | Treure aquest gest. Si es vol conservar, que només funcioni quan el jugador té la pilota i que surti a l'ajuda inicial. L'única entrada visible ha de ser el botó ACCIÓ. |
| 1.3 | `TacticalMenu.ts:136-140` | **Un sol toc tria i confirma**, sense cap pas previ. Amb files de 32 px i un joystick a 1 cm, és fàcil gastar 180 de FRZ en una tècnica especial per error. A més, l'ajuda de l'opció (`hint`) no es veu mai abans de confirmar (`TacticalMenu.ts:37`, `ajuda` sempre amagat). | Opció recomanada: **un toc tria, un segon toc a la mateixa fila confirma**. Al primer toc, la fila s'il·lumina i l'ajuda surt a la línia d'ajuda. Alternativa: un sol toc per a les opcions bàsiques i dos per a les especials. Mantenir `introT` (0,25 s). Decisió: P-B a §4. |
| 1.4 | `TacticalMenu.ts:18`, `:56-57` | **Files de 32 px** (≈35 px CSS) per sota del mínim tàctil. La 6a fila (y 602..634) deixa el text a y 609..625, **fora de la zona segura** (618). Amb «< Enrere» (`MenuModels.ts:25`) i 2 o més especials es poden arribar a 6 o 7 files. | `FILA = 36` com a mínim (40 si hi cap). **Màxim de 5 files** visibles. «Enrere» surt de la llista i passa a ser un botó fix a la capçalera (vegeu §2). Si hi ha més opcions, cal agrupar-les en un submenú «Especial >» (ja existeix `menuTecnica`). |
| 1.5 | `BottomRadarView.ts:21`, `:110` | **Botó ENRERE** (elecció de company) a x 276..354, y 604..634, de 78 x 30. El text queda centrat a y 619, **fora de la zona segura**, i el botó és massa petit i massa a prop de la cantonada (on hi ha la barra d'inici d'iOS). | `BOTO_ENRERE = { x: 238, y: 566, w: 100, h: 44 }`, text de 13 px (escala 8), i passar-lo per `T.back`. |
| 1.6 | `MatchScene.ts:107-108` | En triar el company, el radi d'encert és de 34 px al voltant de la fitxa. Està bé, però si dos companys són a prop, el toc va al més proper sense avisar. | Quan dos candidats són a menys de 34 px l'un de l'altre, ressaltar el que s'ha triat durant 150 ms abans de passar (anell blanc que s'omple) perquè l'error es vegi. |
| 1.7 | `Narrator.ts:29`, `:73` | **No hi ha cap indicador de «toca per continuar»** (`marca` sempre amagat), tot i que les frases que no són automàtiques esperen un toc (UI_I_FLUX §6). Les dues coses es contradiuen: el jugador no sap si ha d'esperar o tocar. | Posar el **cursor ▼ de Tsubasa** que parpelleja (1,5 Hz) a (334, 606) quan `complet && !auto`. Ha de ser blanc, de 10 x 7 px, dins la finestra del text. És la convenció de Tsubasa i no necessita text. |
| 1.8 | `Narrator.ts:63`, `:70` | En l'aspecte Tsubasa, la finestra del text fa 84 px (550..634) i el text de 18 px amb interlineat de 6 hi cap a **2 línies**. Una frase de 3 línies (72 px) queda a y 556..628: surt de la zona segura i toca la vora. | Finestra 540..634 (94 px); text a y 552, 17 px (escala `estilText(10.5)` o `fontSize` directe), interlineat 5 → hi caben 3 línies fins a y ≈ 612. A més, cal limitar les frases de `Guio.ts` a ~70 caràcters o partir-les en dues pàgines amb ▼. |
| 1.9 | `Hud.ts:24` | `POWER PLAY` és a y 27 (11 px + contorn) dins una franja de 36 px: **queda tallat** per la càmera del HUD (`BAIX_Y - BARRA_Y = 36`). | Treure la fila 3. El POWER PLAY substitueix el text de la part («1a PART») quan està actiu, en vermell, parpellejant a 2 Hz (vegeu §2, HUD). |
| 1.10 | `BottomRadarView.ts:13`, `:66` | La tanca del radar va de y 386 a 548: **trepitja 2 px** la franja del marcador (que acaba a 388) i 2 px els quadres de control (que comencen a 546). | Radar a y 394 (vegeu §2). Deixar sempre 4 px de negre entre blocs: és el «buit» entre finestres típic de Tsubasa. |

### P2 — Llegibilitat i jerarquia

| # | Fitxer:línia | Problema | Proposta concreta |
|---|---|---|---|
| 2.1 | `TacticalMenu.ts:39` | Les etiquetes d'estadística (`VELOCITAT`, `REGAT`...) són de mida 6 → **10 px**, gris. El nom del rival a la capçalera és de mida 7 → 11 px. És el text més petit del joc i és just el que fa falta per decidir. | Mínim 13 px (escala 8) per a les etiquetes i 16 px per als números. Si no hi caben al panell de 126 px, vegeu l'opció B de §2 (l'estadística passa a la fila de l'opció). |
| 2.2 | `TacticalMenu.ts:110-123` | **La comparació és confusa**: la columna del rival porta el seu *nom* com a capçalera, però a cada fila mostra un valor diferent («REGAT 85 | 70», on el 70 és la mitjana de la *defensa* del rival, no el seu regat). A més, la fila VELOCITAT no correspon a cap opció del menú. | Mostrar la comparació **a la fila de cada opció**: «Regat … ▲ 85-70». Així es llegeix «la meva opció contra el que l'atura». Treure VELOCITAT del menú, o posar-la a la capçalera com a «Velocitat 74-58» si influeix en totes les opcions (cal confirmar-ho amb game-designer). |
| 2.3 | `TacticalMenu.ts:120` | Guanyar o perdre es diu **només amb color** (verd/vermell). Això falla per a daltonisme protan i deutan, que és el cas més comú. | Afegir una forma: **▲** si guanyes, **▼** si perds, **=** si empateu, a l'esquerra del número. Fer servir verd `#7dff9a` i vermell `#ff5470` (ja hi són), però el símbol és el que porta la informació. |
| 2.4 | `TacticalMenu.ts:58-59`, `:95` | **No es pot comparar el cost amb l'energia que tens**: cada fila mostra «60», però la barra de l'esquerra no té cap número, i el número `FRZ 500` és al marcador, lluny del menú. A més, el cost es treu amb l'expressió regular `/Energia (\d+)/` sobre el text en català, i es perdria si es tradueix. | Capçalera del menú: barra de 120 x 10 + número «420» a la dreta (13 px). Quan una fila està seleccionada, la barra mostra en **groc parpellejant el tros que gastaràs** (vista prèvia del cost). El cost ha d'arribar al model com a número (`it.cost`), no com a text. |
| 2.5 | `TacticalMenu.ts:57`, `:59`, `:84-85` | Una fila deshabilitada es pinta en gris `#6f77a0` amb el cost en `#a0485a` (contrast ≈ 3:1 sobre negre, per sota de 4,5:1). En tocar-la només sona un error (`MENU_NO`): no diu per què. | Text deshabilitat `#8a90b8` (≈ 6:1). En comptes del cost, posar «falta 40» en vermell `#ff5470`. En tocar-la: sacsejar la fila 4 px durant 0,15 s i mostrar «Et falta energia» a la línia d'ajuda. |
| 2.6 | `Hud.ts:22-25` | La franja de 36 px té **9 textos en 3 files**. El marcador va a 18 px, igual que els noms, i les faltes van a 11 px en gris: no hi ha jerarquia. El resultat, que és el més important, no destaca. | Marcador en Bangers de 22-24 px al centre. Noms de 13 px amb un **quadradet del color de la samarreta** (8 x 8) en comptes del blau fix de l'equip 1 (`COL.blau` no té res a veure amb l'equipació del rival). Faltes amb **punts** (●●○) sota cada nom. Vegeu §2. |
| 2.7 | `Hud.ts:37`, `BottomRadarView.ts:119-120` | L'energia surt **dues vegades amb dos noms diferents**: «FRZ 500» al marcador i «ENERGIA» amb una barra al quadre del jugador. `T.menuTecnicaSub` diu «energia (FRZ)». | Un sol nom, que decideix l'usuari (P-D a §4). Tsubasa en diu «GUTS»; aquí «FORÇA» (FRZ) o «ENERGIA». L'energia ha de sortir **només al costat del jugador** (quadre de control o capçalera del menú), amb barra i número, i no al marcador. |
| 2.8 | `BottomRadarView.ts:41`, `:94` | Les fitxes del radar tenen 8,5 px de radi i un número de 13 px **sense contorn**. Sobre samarretes de colors intermedis (verd `#24b070`, taronja `#ff7a2a`), el blanc o el negre que tria la fórmula de lluminositat queda just al límit. | Radi 9, número de 12 px Rajdhani 700 amb contorn d'1 px del color contrari. L'anell del jugador controlat, a 14 px de radi i 3 px de gruix (ara 12/2,5 i es confon amb el cercle d'enfrontament). |
| 2.9 | `BottomRadarView.ts:109` | La llegenda «verd = lliure · taronja = marcat» és de 11 px, gris, fixa al codi, i depèn del color. | Treure-la: els companys lliures porten un anell sòlid, i els marcats, un anell **discontinu** amb un «!» al costat. Si es manté, que sigui de 13 px i passi per `T`. |
| 2.10 | `BottomRadarView.ts:117-121` | El quadre del jugador (156 x 88) només té el nom, «ENERGIA» i la barra: a sota hi queden ~30 px buits. Amb el joystick, aquest espai fa falta. | Passar el nom i l'energia a una franja d'una línia entre el radar i els controls (vegeu §2). |
| 2.11 | `TitleScene.ts:19`, `:23` | Portada: pestanyes de 150 x **22**, mostres de color de **30 x 22** (≈ 32 x 24 CSS), etiquetes de fila a 13 px enganxades a la mostra (y-9). Són zones tàctils molt petites. | Vegeu el layout de la portada a §2 (selector de peça + una sola fila de mostres de 34 x 34). |

### P3 — Consistència amb Tsubasa i acabat

| # | Fitxer:línia | Problema | Proposta concreta |
|---|---|---|---|
| 3.1 | `TacticalMenu.ts:74`, `Estil.ts:41` | El menú té **dues finestres separades per 4 px** (x 132 i 136): amb la vora blanca de 3 px es veu una doble ratlla gruixuda. A Tsubasa, la llista d'ordres és **una sola finestra** amb el retrat al costat o a sobre. | Una sola finestra de menú (x 6..354), o dues finestres separades per 6-8 px de negre real (mai 4). |
| 3.2 | `TacticalMenu.ts:76-78` | La selecció és un **paral·lelogram de color que parpelleja** (3 Hz), un recurs del manga modern, no de la SNES. La resta de l'aspecte Tsubasa és negre i blanc. | Cursor Tsubasa: triangle ▶ blanc de 10 x 12 a l'esquerra de la fila, que oscil·la 2 px en horitzontal, i fila amb fons `#ffffff` a 15 % d'opacitat. El color de la categoria (`COLOR_CAT`) queda com una **pestanya vertical de 4 px** a l'esquerra de la fila, o com el color del títol. Sense parpelleig de tota la barra. |
| 3.3 | `TacticalMenu.ts:53` | El títol del menú (nom del jugador) és de 24 px, més gran que les opcions, que són el que s'ha de llegir. | Títol de 16 px blanc i opcions de 16-18 px. La jerarquia ha de ser: opcions > cost/comparació > títol. |
| 3.4 | `Narrator.ts:63` | El retrat (70 x 84) i el text estan en finestres separades per 6 px. Està bé per a Tsubasa. Però quan parla l'àrbitre, la vora ja no canvia de color (en l'aspecte Tsubasa no es fa servir l'accent). | Etiqueta amb el nom de qui parla («LOCUTOR» / «ÀRBITRE», 11 → 13 px) a sobre de la vora de la finestra del text, a l'estil de les plaques de nom de Tsubasa. |
| 3.5 | `TitleScene.ts:114` | El botó COMENÇA canvia de vermell a groc contínuament a 2,5 Hz, sense opció per reduir el moviment. | Parpelleig només a la vora i a 1 Hz, o deixar-lo fix. Respectar `prefers-reduced-motion`. |
| 3.6 | `BottomRadarView.ts:53-54` | En prémer ACCIÓ, el botó només baixa 1 px: la resposta és massa feble. | En prémer: farciment blanc al 25 % durant 80 ms + baixar 2 px + vibració de 10 ms (ja existeix a `Juice`). |
| 3.7 | `Hud.ts:36`, `BottomRadarView.ts:110` | Textos fixos fora de `T`: `FRZ`, `ENRERE`, la llegenda verd/taronja, `'Rival Olímpic'` (`TitleScene.ts:89`). | Passar-ho tot per `src/i18n/ca.ts`. |

---

## 2. Layout proposat (aspecte Tsubasa)

Les finestres arriben a 6 px de les vores. **Tot el text i tots els centres tocables** queden a x 22..338 i y ≤ 618.

### 2.1 Patinatge (amb joystick)

```
 0 ┌────────────────────────────────────────┐
   │                                        │
   │          ACCIÓ (vista de dalt)          │  0..352  sense gestos amagats
   │                                        │
352├────────────────────────────────────────┤
   │ ■ALPICAT ●●○   01 - 00   ○○○ OLÍMPIC■ │  352..390 franja marcador (38 px)
   │   1a PART          02:41               │  fila 2: part / POWER PLAY · rellotge
390├────────────────────────────────────────┤
394│ ╭────────────────────────────────────╮ │
   │ │|   ┌─┐      :      ①  ②     ┌─┐  |│ │  radar 288 x 144, x 36..324, y 394..538
   │ │|   │ ├(1)   ◎(7)      ⑥ ⑤   ┤ │  |│ │  k = 7,2 px/m; fitxes r 9
   │ │|   └─┘      :         ⓸     └─┘  |│ │  (només mirar; toc = vés-hi, opcional)
   │ ╰────────────────────────────────────╯ │
542│  7 MARC        ███████░░  420          │  542..560 línia de jugador (13 px)
   │                                        │
   │    .---.                    ╭──────╮   │
   │   /  o  \   joystick        │ACCIÓ │   │  ACCIÓ: cercle Ø76, centre (296, 594)
   │   \     /   base Ø80        ╰──────╯   │  joystick: base Ø80 centre (72, 594)
618│ ─ ─ ─ ─ ─ ─ ─ ─ zona segura ─ ─ ─ ─ ─ ─│
640└────────────────────────────────────────┘
```

Valors:
- **Franja marcador** (`BARRA_Y = 352`, `BAIX_Y = 390`):
  - Fila 1 (y 4): `■` de 8 x 8 del color de la samarreta a x 22 i el nom a x 34 (13 px, 10 caràcters com a màxim); resultat «01 - 00» en Bangers de 24 px centrat a x 180; el rival amb el mateix format alineat a 338.
  - Fila 2 (y 22): punts de falta (Ø6, separats 3 px; tants com `proximaFalta`; omplerts = faltes fetes), sota cada nom; «1a PART» (13 px groc) a x 22, o «POWER PLAY» en vermell quan toca; rellotge de 16 px centrat.
  - Sense FRZ.
- **Radar**: `RADAR = { x: 36, y: 394, w: 288, h: 144, k: 7.2 }`; la tanca acaba a y 542.
- **Línia del jugador** (y 546, alçada 16): «7 MARC» a x 22, 13 px groc; barra de 120 x 10 a x 150; número a x 338 (alineat a la dreta, 13 px; vermell si < 100).
- **Joystick** (zona de control 560..634):
  - Recomanat: **flotant dins la meitat esquerra** (x 0..180, y 560..640). Apareix on es posa el dit, i quan està inactiu es veu una guia fantasma a (72, 594) al 35 % d'opacitat.
  - Base Ø80 (radi 40), polze Ø36. Zona morta de 6 px i desplaçament màxim de 32 px.
  - Direcció → `s.target = ctrl + dir * 4 m` (com les fletxes, `MatchScene.ts:91`). La velocitat no depèn de la distància del polze: es manté el model de «destí».
  - Feedback: el polze s'il·lumina quan supera la zona morta, i al radar es veu la fletxa de direcció.
- **ACCIÓ**: cercle Ø76 centrat a (296, 594) → x 258..334, y 556..632. Zona tàctil de 88 x 80 (x 252..344, y 552..632). Text «ACCIÓ» de 16 px. Parpelleja (vora groga, 2 Hz) quan hi ha un rival a menys de 5 m.

### 2.2 Menú de duel (opció B recomanada: una finestra, comparació a cada fila)

```
388┌────────────────────────────────────────┐
   │ MARC #7          FRZ ██████▒▒░  420    │  y 396: títol 16 px + barra 100x10 + nº
   │ contra DANI #6                [◄ ENRERE]│  y 418: 13 px groc · botó 84x30 (x254..338, y412..442)
446├────────────────────────────────────────┤
   │▌▶ Regat            ▲ 85-70        60   │  fila 36 px: 446..482
   │▌  Passar           ● lliure       60   │  482..518
   │▌  Xutar            ▼ 60-70       130   │  518..554
   │▌  Regat especial   ▼ 60-70   falta 40  │  554..590 (deshabilitada)
   ├────────────────────────────────────────┤
   │ Supera el defensa en curt.  ▼          │  y 594..616 ajuda de la fila (13 px gris)
634└────────────────────────────────────────┘
```

- Finestra única: x 6..354, y 388..634. Text de x 22 a 338.
- Files: `FILA = 36`, `YF = 58` (la primera a 446), **4 files com a màxim + ajuda**, o 5 files sense ajuda si el model en té 5 (la 5a fila, 590..626, té el text centrat a 608).
- Columnes de cada fila: ▌ pestanya de categoria (x 10, 4 x 28, `COLOR_CAT`); cursor ▶ a x 24; etiqueta a x 40 (17 px); comparació a x 190 (▲/▼/= + «85-70», 14 px); cost alineat a 338 (14 px groc).
- **Cal decidir amb game-designer** quins números van a «▲ 85-70»: per a Regat, REG contra la mitjana ENT/BLQ del rival; per a Xutar, XUT contra la parada; per a les passades, potser una paraula («lliure» / «marcat») en comptes de números.
- «◄ ENRERE» com a botó fix a la capçalera (84 x 30, i 44 d'alçada si es vol arribar al mínim). Esc/Retrocés continuen funcionant.
- Què es perd respecte al panell esquerre actual: el panell del jugador (el cos ja no es dibuixa, `TacticalMenu.ts:92`) i la fila VELOCITAT. El nom, l'energia i el rival passen a la capçalera. **Pregunta oberta:** la velocitat compta en el duel? Si compta i no es mostra, el jugador perd informació. Es pot posar «VEL 74-58» a la capçalera, a la línia «contra …».
- Opció A (conservar les dues finestres): panell esquerre x 6..126 i llista x 134..354, files de 36, etiquetes d'estadística de 13 px amb ▲/▼, «Enrere» fora de la llista. Hi caben menys coses i la comparació continua separada de l'opció.

### 2.3 Narrador (aspecte Tsubasa)

```
390│            (radar, 394..538)           │
540├──────────┬─────────────────────────────┤
   │ LOCUTOR  │ Marc i Pau se la passen al  │  placa de 13 px sobre la vora (y 534)
   │  (cara)  │ mig de la pista. Marc       │  text x 96..338, 17 px, 3 línies
   │  70x94   │ controla la pilota.       ▼ │  ▼ a (334, 606), 1,5 Hz
634└──────────┴─────────────────────────────┘
```

### 2.4 Elecció de company

```
542│  TOCA EL COMPANY AL MAPA               │  y 552, 14 px verd, a x 22
   │  ◯ lliure   ◌! marcat     [◄ ENRERE]   │  llegenda amb formes (13 px) · botó 100x44 (238..338, 566..610)
634│                                        │
```

### 2.5 Portada

```
330│ [ EL TEU EQUIP ] [ EQUIP RIVAL ]       │  pestanyes 150 x 32 (y 330..362)
370│ [      HC ALPICAT (input)       ]      │  input 220 x 32 (y 370..402)
414│ SAMARRETA PANTALONS MITGETES PORTER CAB│  selector de peça: 5 x 60 x 32 (x 22..338, y 414..446)
458│ ■ ■ ■ ■ ■ ■ ■ ■                        │  una fila de mostres 34 x 34, gap 6 → 314 px (x 23..337)
   │                                        │
560│ [        COMENÇA EL PARTIT        ]    │  botó 260 x 44 (x 50..310, y 560..604)
```

- Una sola fila de mostres de la peça activa, en comptes de 5 files de 30 x 22. Es passa de 5 x 8 zones petites a 5 + 8 zones grans: es fan servir les fitxes per amagar el que no cal (revelació progressiva).
- Què es perd: veure d'una ullada tots els colors triats. Ho compensa que els jugadors de la portada ja mostren el resultat, i a més cada pestanya de peça pot portar un punt de 8 px amb el color que té ara.

---

## 3. Joystick virtual: punts que cal decidir

1. **Fix o flotant**: fix a (72, 594) és més predictible. Flotant dins x 0..180, y 560..640 perdona més on es posa el dit (és el patró de Brawl Stars o Wild Rift). Recomanació: flotant, amb la guia fantasma visible.
2. **Convivència amb el radar**: si el toc al radar es manté com a «vés-hi», que el joystick tingui prioritat quan està actiu (es descarta el destí del radar) i que el radar no reaccioni mentre s'arrossega. **No s'ha de poder arrossegar pel radar** (`MatchScene.ts:87`) si hi ha joystick.
3. **Polze dret**: amb el joystick a l'esquerra, ACCIÓ queda sota el polze dret. Cal pensar en el mode per a esquerrans (intercanviar els costats) com a opció.
4. **Teclat**: les fletxes continuen fent el mateix (`MatchScene.ts:90-91`). Gamepad: stick esquerre = joystick, A = ACCIÓ, B = enrere (falta tot el suport, UI_I_FLUX §9).
5. **Primer partit**: a la primera sacada, mostrar dues etiquetes de 13 px a sobre del joystick («Mou») i d'ACCIÓ («Juga»), que s'amaguen en fer-los servir la primera vegada.

---

## 4. Decisions per a l'usuari

- **P-A Moviment**: (1) Joystick + radar només per mirar *(recomanat)* · (2) Joystick + toc al radar = vés-hi · (3) Joystick + toc i arrossegament al radar (l'actual).
- **P-B Confirmació al menú**: (1) Dos tocs: tria i confirma *(recomanat)* · (2) Un toc a les bàsiques i dos a les especials · (3) Un toc sempre (l'actual).
- **P-C Layout del menú**: (1) Opció B, una finestra amb la comparació a cada fila *(recomanat)* · (2) Opció A, dues finestres arreglades.
- **P-D Nom de l'energia**: (1) «ENERGIA» a tot arreu *(recomanat, és l'idioma del joc)* · (2) «FRZ» / «FORÇA» a tot arreu, com el GUTS de Tsubasa.

## 5. Accessibilitat (resum de la llista de comprovació)

| Criteri | Estat | Acció |
|---|---|---|
| Només teclat | Parcial | La portada no deixa triar colors amb el teclat |
| Només gamepad | No | Afegir-lo amb el joystick |
| Text a la mida mínima | No | Hi ha textos de 10-11 px (§1, 2.1 i 2.9) → mínim 13 |
| Sense dependre només del color | No | ▲/▼ a les estadístiques, anell discontinu als marcats |
| Sense parpelleigs sense avís | Parcial | Parpelleigs de 2-3 Hz sense opció de moviment reduït |
| Subtítols | n/a | Tot és text |
| Escala correcta | Parcial | Falta l'`env(safe-area-inset-*)` i no hi ha escala de text |

El nivell d'accessibilitat del projecte no està registrat: cal passar `/ux-design accessibility` amb accessibility-specialist abans de tancar les mides mínimes.
