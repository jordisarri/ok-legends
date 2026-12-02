# OK Legends — Art i cinemàtiques (estat real)

Document de referència sobre **com es veu el joc**, escrit llegint el codi (`src/ui/TopCinematicView.ts`, `PanelSlot.ts`, `Fons.ts`,
`Sprites.ts`, `VectorArt.ts`, `Recolor.ts`, `Narrator.ts`, `Juice.ts`, `Estil.ts`, `core/Beats.ts`, `data/equipament.ts`, `data/config.json`),
els assets de `assets/art/manga/` i `docs/ok-legends/PROMPTS_SPRITES.md` (la guia per generar sprites; aquest document n'és el complement
«què hi ha realment»). Només s'hi diu el que hi ha al codi o ho ha dit l'usuari; la resta va marcada **(per confirmar)**.

**Llegenda d'estat:** `[FET]` implementat i coherent amb la regla · `[PROVISIONAL]` funciona però és de reserva o s'ha de repassar · `[PENDENT]` no existeix encara.

---

## 0. Regles de disseny (de l'usuari, s'han de complir SEMPRE)

| # | Regla | Estat al codi |
|---|---|---|
| R1 | Les cinemàtiques respecten la **direcció d'atac**: usuari a la dreta, rival a l'esquerra (mirall). | `[FET]` `dir`, `N()`, `spn()`, `camN()` (el roll també es mirallitza). |
| R2 | **Interceptor a la línia de la pilota**: el defensa que talla és just a la trajectòria. | `[FET]` passada: `posInterc` es calcula des de la posició de la pilota a `WI = 0.34` i la punta de la pose `defensa`. |
| R3 | **Xut = escena del xutador sense porteria**, la pilota en surt, **un sol tall** a la porteria amb porter. | `[FET]` per als xuts laterals (pala, cullera, signatura). `[PROVISIONAL]` els xuts «des de darrere» mostren la porteria a la mateixa escena (vegeu §4.6 i dubtes). |
| R4 | El **narrador mai congela l'escena** mentre vola la pilota. | `[FET]` beats de vol automàtics (`Beats.ts`); la frase s'escriu dins del 70 % de la durada del beat. |
| R5 | **Perspectives d'anime** (roll/zoom). | `[FET]` totes les escenes declaren `roll`, `zoom`, `dx`, `dy` (`PanelSlot.camera`). |
| R6 | **Cap text ni opció a menys de 22 px dels marges.** | `[FET]` `MARGE = MARGE_BAIX = 22` (`Estil.ts`); narrador dins de la zona segura. `[PROVISIONAL]` no s'ha comprovat el text de bàner/«GOL» del visor superior contra el marge (per confirmar). |
| R7 | **Només jugadors essencials** a cada escena. | `[FET]` 1–3 jugadors per cinemàtica; a la vista de joc, només els 2 més propers a la pilota de cada equip + porters. |
| R8 | **Àrbitre només com a retrat al quadre del narrador**, mai a pista. | `[FET]` `Narrator.arbitreParla()`. El retrat és vectorial `[PROVISIONAL]`. |
| R9 | **Un sol clic al resultat**, la resta de beats automàtics. | `[FET]` regat, passada, xut. `[FET]` la **sacada** també (1 clic, beat 0), vegeu §4.1. |
| R10 | **Ritme lent i calmat.** | `[FET]` beats de 1,5 s, vols de 0,9–1,3 s, `vel_global` 0,65 (valors a `data/config.json`). |
| R11 | **Equip personalitzable**: nom, samarreta, pantalons, mitgetes, porter. | `[FET]` recolor per colors clau (§3). La pantalla és `TitleScene.ts`. |
| R12 | **Una sola cara per a tothom** excepte l'estrella (Arnau, núm. 2; rival Dante); **porter Adam ros**. | `[PENDENT]` verificar als PNG (només existeix una carpeta `jugador/`: no hi ha PNG propis d'Arnau/Dante/Adam; per confirmar). |
| R13 | **Sense suplents.** | `[FET]` el codi salta `p.bench`; equips = porter + 4 (PROMPTS §3). |
| R14 | **Sprites sense pilota ni línies de velocitat**; pilota i efectes per codi. | `[FET]` pilota = `spriteBola` + `bolaAnime`; efectes a `PanelSlot.ratlles`, `Juice`, `flaix()`. |
| R15 | **Sprite de patinar fix amb petit balanceig.** | `[FET]` `cadencia()` sempre retorna `patina_2`; balanceig `sin(t·7 + x·0.04)·1,3·min(1, s/2)` px. |
| R16 | **Passada guanyada = pilota al receptor.** | `[FET]` `ok` → la pilota acaba a `carril(0.97)`, davant el receptor, i el defensa queda fora del carril. |
| R17 | **Números als discs del radar.** | `[FET]` `BottomRadarView.numero()` (discs de radi 8,5). |
| R18 | **Porter d'hoquei patins ajupit, no es llança** (treu una mà o un peu), **més gran que la porteria**. | `[FET]` el porter es desplaça uns passos (`kxT`) i canvia a `k_atrapa` (alt) o `k_guardes` (baix). Mida: `ks = 3,7` lateral; frontal `ks = gh·1,3/48`. `k_dive` existeix com a PNG però **cap cinemàtica el fa servir**. |
| R19 | **Fons en perspectiva a l'alçada dels ulls**, que **es mouen ràpid durant l'acció**. | `[PROVISIONAL]` terra projectat fila a fila amb horitzó a `y = 76`; la velocitat va per `pista(v)` (80–220 u/s) i `ratlles()`; el terra encara es veu **punteat** (artefactes de mostreig a `projectaTerra`). |

---

## 1. Estil artístic

- **Manga esportiu dels 90 (*Captain Tsubasa*, *Slam Dunk*) adaptat a hoquei patins**, amb proporcions exagerades (cames molt llargues, mans i patins grossos, ulls amb brillantor), contorn gruixut, ombra plana a dos tons i llum de contorn. **No** pixel art, fotorealisme ni 3D; **no** hoquei gel (PROMPTS §0–1). `[FET]` com a norma; l'art actual són PNG generats amb AutoSprite (PROMPTS §9).
- **Equipament d'esport:** patins de 4 rodes (rodes blanques o negres), genolleres grosses, guants, estic de fusta curt, **pilota SEMPRE negra**.
- **Pantalla:** lògica 360 × 640 (vertical 9:16), renderitzada a `Z = 2`. Visor superior `TOP_H = 352` (55 %); la resta és narrador, menú i radar (`Estil.ts`).
- **Tipografia:** Rajdhani negreta (text) i Bangers (títols, mida ≥ 16), amb contorn fosc `#0a0f24`.
- **Panells (`finestra`)**: degradat blau fosc `#1b2a63→#0a1030`, vora de color d'accent i triangle de manga a la cantonada.

### 1.1 Paleta i rols de color (`Estil.COL`, `COLOR_CAT`)

| Rol | Color | Ús |
|---|---|---|
| Blanc | `#ffffff` | text base, línies de pista, xarxa |
| Groc | `#ffe14a` | accent del narrador, «toca per continuar», confeti, rebot viu |
| Roig | `#ff5470` | alertes |
| Blau cel | `#7fd1ff` | vora del tall diagonal, línies de velocitat especials |
| Verd | `#7dff9a` | passada normal (anell) |
| Gris | `#a9b2d6` | text secundari |
| Negre/blau nit | `#14121f` / `#0a0f2c` | contorns, tall diagonal, fons de bàner |
| Or | `#ffcf33` | destacats |
| Taronja `#ff7a2a` | | marc de porteria (stroke 3 px, sobre contorn `#14121f`) |

Categories d'acció (menú): regat `#35c4ff`, passada `#5ee08a`, xut `#ff6b3d`, defensa `#ffd23f`, porter `#ff9ff3`.
Colors de barra d'energia: verd `#4ee07a` > 55 %, taronja `#ffb43b` > 28 %, roig `#ff4d5e`.
Paret del pavelló: blaus nit `#26325e → #161d3c`; tanca i parquet: fusta càlida (colors per pista a `data/pistes.ts`).

---

## 2. Catàleg de sprites i poses

Tots els PNG són **512 × 512, fons transparent, peus a la línia base 92 % (y = 471 px)**. El joc els tracta com a quadre de **56 unitats lògiques** (`QUADRE`, `PX = 512/56 ≈ 9,14`), amb origen **(0,5 ; 0,92)** (centre horitzontal, peus). L'escala `s` de cada escena multiplica aquest quadre (p. ex. `s = 3,8` ⇒ el quadre fa ≈ 213 unitats de pantalla). Les poses sense `customData` pròpia cauen a origen `(0,42 ; 0,93)` (només vectors de reserva). `[FET]`

El rival i qualsevol mirall es fan per **flip** per codi (cap sprite mirant a l'esquerra). Les poses `cau`, `esquena`, `esq_xut*` i `kf*` es centren a `ox = 0,5`; `cau` té `oy = 1`.

### 2.1 Jugador de pista (`assets/art/manga/jugador/`, 21 PNG) `[FET]`

| Pose de codi | PNG | Ús | Punta de pala (px PNG 512) |
|---|---|---|---|
| `idle` | `idle` | espera, sacada, receptor, xutador de duel | (412, 437) |
| `corre1`/`corre3` (= **`patina_2`**) | `patina_2` | **única pose de patinar usada** (`cadencia()`) | (459, 308) |
| `corre0`, `corre2` | `patina_1`, `patina_3` | existeixen a l'ALIAS però **no s'usen** (decisió: sprite fix) | (502,378) / (502,355) |
| `driblat` | `driblat` | regat, passada fallida | (415, 458) |
| `defensa` | `defensa` | defensor, intercepció, embolicada | (503, 442) |
| `cau` | `cau` | caiguda per regat/falta | — (sense pilota) |
| `celebra` | `celebra` | gol | — |
| `carrega` / `copeja` | `xut_ras_carrega` / `xut_ras_copeja` | passada i sacada (alias del xut ras) | (420,455) / (505,425) |
| `xut_<v>_carrega` / `_copeja` | variants `pala`, `ras`, `reves`, `giro`, `lliscant` | xut lateral (`varXut`) | pala (462,452)/(502,358) · ras (420,455)/(505,425) · revés (445,462)/(400,440) · giro (400,455)/(469,115) · lliscant (430,455)/(487,52) |
| `esquena` | `esquena` | defensor d'esquena en primer pla (duel) | — |
| `esq_xut0` / `esq_xut1` | `esq_xut0` / `esq_xut1` | xutador d'esquena (xut des de darrere) | (464,351) / (443,36) |

- **Variant de xut:** la tria l'acció: `x_slap → pala/giro`, `x_cullera → lliscant/revés`, `x_ras → ras/revés`, la resta totes; s'alterna per `(xuts[0]+xuts[1]+id) % n` (sense atzar).
- **Números:** a `esquena`/`esq_xut*` el número es posa per **codi** al centre de la samarreta (`NUM_ESQUENA`: (245,140), (250,150), (230,141)) amb el color `trim` de l'equipació. Els PNG no porten número. `[FET]`
- **Peus/ancoratge:** peus a (256, 471) de cada PNG; `bbox` i `escala 0,5` de cada pose a `manifest.json`.
- **Punta de pala = on es dibuixa la pilota** (`puntaEstic(pose, cara)` → `x = (t.x−256)/PX·cara`, `y = (t.y−471)/PX`). Poses sense punta fan servir un valor per defecte `(22·cara, −1,5)`. Si es regenera una pose, cal remesurar la punta. `[FET]` (les puntes de `giro_copeja` y=115, `lliscant_copeja` y=52 i `esq_xut1` y=36 són molt altes: només perquè la pilota «surt» cap amunt; **(per confirmar)** que visualment encaixa).

### 2.2 Porter (`assets/art/manga/porter/`, 7 PNG) `[FET]`

| Pose de codi | PNG | Vista | Ús |
|---|---|---|---|
| `k_idle` | `porter_idle` | perfil ajupit | vista de joc, escena de porteria (espera, fora) |
| `k_guardes` | `porter_guardes` | perfil, guardes | para pilota baixa (peu) |
| `k_atrapa` | `porter_atrapa` | perfil, braç alt | para pilota alta (mà); **no agafa la pilota** |
| `k_dive` | `porter_dive` | perfil, estirada | **sense ús actual** a cap cinemàtica |
| `kf0` | `porter_cara` | de cara, braços oberts | porteria frontal (xut des de darrere) |
| `kf1` | `porter_cara_amunt` | de cara, braços amunt | parada alta frontal |
| — | `porter_base` | referència | sense ús al codi |

El color de la samarreta del porter és la **clau verda** (`kit.keeper`), per defecte groc `#f2c200` (HC Alpicat) o verd `#24b070` (rival). El cabell ros d'Adam ha de ser platí clar perquè el recolor de mitgetes no el confongui (PROMPTS §9). Cares/cabells dels porters: **(per confirmar)** als PNG.

### 2.3 Porteries (`assets/art/manga/porteria/`) `[FET]`

| PNG | Ús | Col·locació |
|---|---|---|
| `porteria_34` | xut lateral, escena del porter (tres quarts) | la boca davantera fa 343 px del PNG; es posa perquè caigui a `POR = {x0:60, x1:270, yb:316}` (210 u de pantalla), `z = 150`, mirallada si `dir = −1` |
| `porteria_frontal` | xut des de darrere | boca de 456 px, base a y = 455; creix de `gw = 70` a `150`, `gb` 190 → 214 durant el beat 0 |

Si el PNG no hi és, hi ha un dibuix vectorial de reserva (marc negre+taronja, xarxa translúcida) `[PROVISIONAL]`, no s'usa quan el PNG carrega.

### 2.4 Fons (`assets/art/manga/fons/`) `[PROVISIONAL]` (terra) / `[FET]` (resta)

`pavello_0..3` (públic animat), `pavello` (base), `tanca`, `parquet`, `parquet_pla` (vista zenital, per projectar). Detall a §6.

### 2.5 Carpetes antigues
`assets/art/alpicat/`, `rival/`, `porter/`, `narrador/parla.png` **no es carreguen** (`Sprites.ts` només recull `assets/art/manga/**`). Semblen restes d'una versió anterior; **(per confirmar)** si s'han d'esborrar o si `narrador/parla.png` i `*/portrait.png` serviran per als retrats definitius.

### 2.6 Vectors de reserva (`src/ui/VectorArt.ts`, `TEX = 4`)
`spriteJugador` usa PNG si existeix la pose (`nomPng`); si no, dibuixa amb Canvas (lateral, porter, esquena, porter de cara). **Sempre vectorials encara:** narrador, àrbitre i pilota. `[PROVISIONAL]`

---

## 3. Pipeline de PNG i recolor d'equipacions

1. **Generació** (AutoSprite, `create_character` + `generate_pose`) amb equipació en **colors clau**, **sense pilota ni línies/flaix** (PROMPTS §9).
2. **Preparació:** `python3 tools/sprites/prepare_sprites.py <entrada> <sortida>` (treu fons blanc, neteja halo, iguala escala, alinea peus; `--xarxa porteria` per a porteries). `[FET]`
3. **Càrrega:** `Sprites.ts` fa `import.meta.glob` de `assets/art/manga/**/*.png`; el nom del fitxer és la clau (`fons_` davant si és a `/fons/`) i es carrega com a `png_<nom>`.
4. **Recolor** (`texturaEquip` + `Recolor.recolorEquip`): una textura per combinació de colors, en memòria cau (`png_<nom>_<shirt><shorts><sock><keeper>`).

| Peça | Color clau | To (HSV) | Finestra |
|---|---|---|---|
| Samarreta | magenta `#FF00FF` | 300° | ± 40° |
| Pantalons | cian `#00FFFF` | 180° | ± 22° |
| Mitgetes | groc `#FFFF00` | 60° | ± 22° |
| Samarreta del porter | verd `#00FF00` | 120° | ± 22° |

- Només es toquen píxels amb **S ≥ 0,45 i V ≥ 0,25**; el color nou = color triat × valor del píxel (la zona base queda del color exacte, l'ombra més fosca). Els vorets s'hi barregen. Pell, fusta, negre i blanc no canvien.
- Cap altre element del dibuix pot ser magenta, cian, groc ni verd. Sense números, logotips ni franges a la roba.
- **Equip de l'usuari:** triat a la portada (paleta: `#d7263d` vermell, `#2d6cdf` blau, `#f4f1ea` blanc, `#15151c` negre, `#f2c200` groc, `#24b070` verd, `#ff7a2a` taronja, `#8a3fd1` lila); per defecte HC Alpicat: samarreta vermella, pantaló i mitgetes negres, porter groc. `kitPropi` tria `trim` blanc o fosc segons la claror de la samarreta.
- **Rival:** `kitRival` (blau/blanc/blau, porter verd) i **canvia sol** si la samarreta de l'usuari és massa propera (distància < 150) o si el color del porter coincideix (< 120). `[FET]`

---

## 4. Cinemàtiques una per una

**Convencions comunes.** Les escenes es dibuixen en **coordenades normalitzades** (atac sempre cap a +x) i es mirallitzen si ataca el rival. La càmera és `camN(roll, zoom, fx, fy)`; `roll` positiu = horari cap a l'atac. Visor 360 × 352, centre (180, 176). El temps de cada beat és `p = bt / dur` (suavitzat amb `ease`). Només l'**últim beat** (resultat) espera clic (`tune.beat_s = 1,4` fa de base del seu progrés). Durades (`config.json`): `beat_auto_s = 1,5 s`, `vol_xut_s = 0,9`, `vol_porteria_s = 1,2`, `vol_passada_s = 1,3`. Sons per beat a `sons()`; l'efecte visual fort (tremolor 3 + flaix blanc 0,3) només hi és als **xuts especials** (`!!A.sig || base === 'x_slap'`) i als gols.

Selecció d'escena (`cine`): `goal` → gol; `banner` → bàner; altrament `sacada | dribble | pass | shot`.

### 4.1 Sacada de centre `[FET]` (amb la nota de clics)

Apareix **un sol jugador cada vegada** (l'àrbitre mai a pista). Cercle central i línia de mig dibuixats per codi. 3 beats:

| Beat | Durada | Càmera (roll / zoom / focus) | Què passa |
|---|---|---|---|
| 0 xiulet | **clic** | 0° / 1,0→1,15 / (150,200) | només el sacador, pilota al centre (punta de `idle`); so `xiulet`; **retrat de l'àrbitre** al quadre |
| 1 passada enrere | 1,3 s | 0→−3° / 1,15 / (140, 200→250) | el sacador toca enrere (`copeja`); la pilota surt volant cap a la càmera i ell ja no es veu |
| 2 el company la rep | 1,2 s | 0° / 1,3 / (170, 270) | **canvi de jugador**: el company, sol i mirant cap a l'atac, rep la pilota; en acabar el controla l'usuari |

Sacador (118, 296, s 2,9); company (150, 318, s 3,4). Només hi ha **un clic** (beat 0), tal com demana la regla R9; `calma_sacada_s` (3,5 s) deixa quiets rivals i companys just després de la sacada. Ja no hi ha variant «entre dos».

### 4.2 Regat (`dribble`) `[FET]`

Persecució baixa → el defensa creix → primer pla de peus → resultat. Fons: `pista(80)` (150 si el resultat és guanyat); línies de velocitat (`fons 'linies'`) al beat 2 si és especial.

| Beat | Durada | Càmera | Què passa |
|---|---|---|---|
| 0 avança | 1,5 s | −5° / 1,15 / (150,190) | atacant patina amb pilota (s 3,2); defensa minúscul al fons (s 1,45→1,7) |
| 1 es troba | 1,5 s | −5→+5° / 1,15→1,4 | el defensa creix (s →3,3) cap a la càmera; passa a `defensa` al final |
| 2 jugada | 1,5 s | −10° / **2,0** / (215,292) | **primer pla extrem** de peus i pilota; pilota oscil·la `sin(p·11)·9` |
| 3 resultat | **clic** | segons resultat | **falta:** atacant `cau`, defensa `defensa` (−6° / 1,35); retrat de l'àrbitre. **Embolicada:** tots dos `defensa`, pilota entre estics (0° / 1,45). **Guanya:** surt cap a la dreta amb gir (2→9° / 1,2), defensa `cau`. **Perd:** el defensa se l'endú cap a la seva porteria (−3→−9° / 1,3) |

### 4.3 Passada (`pass`) `[FET]`

Perspectiva forçada en diagonal: el qui passa és **enorme i a prop** (`carril(0)`: x 40, y 336, s 3,9) i el receptor **petit i al fons** (`carril(1)`: x 292, y 276, s 2,0). La pilota va **arran de terra**; només `p_aixecada` fa arc (−40 px) i la passada a tanca (`bank`) rebota (−118 px).

| Beat | Durada | Càmera | Què passa |
|---|---|---|---|
| 0 busca | 1,35 s | −5° / 1,0 / (180,176) | passador `idle`; receptor s'hi apropa patinant |
| 1 passa | 1,05 s | −9° / 1,5 / (P0.x+70, 270) | passador `carrega`→`copeja`; pilota a la punta |
| 2 vol | 1,3 s | −9→+4° / 1,5→1,1 | la pilota **avança sola** (estirada 0,8 en la seva direcció); si és tallada, només arriba al 34 % del carril |
| 3 resultat | **clic** | +5° / 1,35–1,4 | **bona:** pilota al receptor (R16), defensa fora del carril (200,290). **Tallada:** defensa a `posInterc` amb la pilota a la punta del seu estic, passador `driblat`. **Falta:** passador `cau`, defensa a prop (−6° / 1,3); retrat de l'àrbitre |

### 4.4 Xut lateral (pala, cullera i especials) `[FET]`

Es veu «de costat en contrapicat». **Escena del xutador SENSE porteria** (beats 0–2), la pilota surt volant cap a +x i **un únic tall diagonal** (`tall()` → `tallSurt()`) porta a la porteria en tres quarts amb porter (beats 3–4). 5 beats:

| Beat | Durada | Càmera | Què passa |
|---|---|---|---|
| 0 s'enfila | 1,5 s | −6° / 1,15 / (nx+20, 205) | patina de x 95→150 i s 3,0→3,5; pilota a la punta; fons `pista(85)` |
| 1 arma | 1,05 s | −6→−13° / 1,3→**1,95** / (170, 240→270) | `xut_<v>_carrega` (s 4,0) a nx 130; si és especial, fons de **línies de velocitat** |
| 2 xuta | 0,9 s | −13→+7° / 1,95→1,2 / → (360, 235) | `xut_<v>_copeja`; pilota **aixafada** el primer 16 % (`aixafa 1`), després **estirada 0,9** a −12°/+12°; flaix blanc 0,55 si especial (p 0,1–0,2); **tall diagonal** de p 0,78. `pista(220)` |
| 3 vol a porteria | 1,2 s | 7→9° / 1,0→1,22 | `tallSurt` al primer 16 %; porteria 3/4 + porter (`k_idle`→`k_atrapa`/`k_guardes`); la pilota hi entra des de l'esquerra normalitzada i s'encongeix (3,4→2,3) |
| 4 resultat | **clic** | 9° / 1,25 / (tgx−20, tgy+10) | **gol:** pilota a la xarxa, anells blancs expansius; **fora:** surt per l'extrem; **pal:** toca i torna (anell); **rebot:** surt cap enrere; **parada:** la pilota queda a la mà o peu del porter |

**Porter (R18):** no es llança; es mou cap a `kxT` (aturada: `tgx+12`; gol: només el 35 % del camí, arriba tard); pilota alta (`tgy < ky−80`) ⇒ `k_atrapa` (mà), baixa ⇒ `k_guardes` (peu). Punts d'impacte per acció a `OBJ_XUT` (ras, cullera, slap, forçat, patí).

### 4.5 Altres xuts (forçat, patí…) — vegeu §4.6

### 4.6 Xut des de darrere (xut ras, forçat, amb el patí) `[PROVISIONAL]`

`perspectivaXut` dóna `darrere` per a `x_ras`, `xut_forcat`, `x_pati` quan **no** són especials. És **una sola escena contínua** amb decorat propi dibuixat per codi (paret, tanca de fusta, parquet amb línies convergents). 5 beats: 1,5 / 1,05 / 0,9 / 1,2 s + clic.

- Xutador **d'esquena** en primer pla (`esq_xut0` → `esq_xut1`, x 100, s 2,8, z 800), porteria frontal al fons que **creix** durant el beat 0, **porter de cara** (`kf0`/`kf1`, mida `1,3·gh/48`), amb petit vaivé `sin(t·3)·5` mentre espera.
- Pilota: aixafada al cop, després estirada 0,7 → 0,2 fins al punt de la porteria, en un únic vol (beats 2 + 3).
- Càmera: recta; roll 0→3→0 només al xut; zoom 1,0→1,35; focus y 250→285→228.
- Resultat: gol (anells a la xarxa), fora, pal, rebot (surt cap a la càmera), parada (a les mans).
- **Tensió amb R3:** aquí la porteria **es veu a la mateixa escena** que el xutador (no hi ha tall). PROMPTS §5 ho defineix així a propòsit; la regla de l'usuari diu «escena del xutador sense porteria + un sol tall». **(per confirmar si s'ha d'unificar tots els xuts al model lateral)**.

### 4.7 Duel (decisió) `[FET]`
Abans de triar acció, escena del duel: atacant al fons i defensa **d'esquena** en primer pla (−5° / 1,12) o, si és xut, només el xutador en contrapicat (−7° / 1,3) sense porteria.

### 4.8 Gol `[FET]` / `[PROVISIONAL]`
`cineGol`: el golejador amb `celebra` (180, 322, s 3,6), càmera −4° / 1,0→1,25 en 0,5 s, text «GOL» a Bangers (16) amb rebot `rebot()` i nom de l'equip a sota. Efectes (`Juice`, esdeveniment `GOL`): so `gol`, tremolor 4, flaix blanc 0,35, vibració `[80,40,120]`, **40 partícules de confeti** (vermell, groc, cian, verd, blanc, rosa). Durada total i clic de sortida: **(per confirmar)**, no es veu a `TopCinematicView`.

### 4.9 Bàner `[FET]`
`cineBanner`: franja de color (70 px d'alçada, alfa 0,9) amb títol Bangers que entra amb rebot. Dos modes: **bully** (dos jugadors cara a cara a 150 i 270, pilota entre estics; el guanyador `idle`, el perdedor `defensa`) i **color pla** `#0a0f2c`. Text del narrador segons `T.banner`.

### 4.10 Faltes `[FET]`
No tenen cinemàtica pròpia: són el **resultat d'un regat o d'una passada** (`d.foul`): el perjudicat `cau`, el defensa `defensa` a prop, pilota al terra. **L'àrbitre surt al quadre del narrador** al darrer beat (`arbitreParla`), i sona `xiulet`. Targetes blava/vermella: **[PENDENT]** (PROMPTS §4.4 les preveu al retrat; no hi ha codi).

---

## 5. Pilota i efectes

- **Pilota** `[PROVISIONAL]`: vector 9 × 9 negre `#0c0c12` amb petit reflex, `TEX = 4`. **Mida tennis:** `BOLA_K = 0,42` ⇒ ≈ **7 % de l'alçada d'un jugador** (abans 14 %). Z-ordre 900 (sempre per sobre).
- **Estirada/aixafada d'anime** (`bolaAnime`, mateixa textura): `sx = s·(1+estira·1,2)·(1−aixafa·0,3)`, `sy = s·(1−estira·0,3)·(1+aixafa·0,35)`; angle = direcció del vol a pantalla. `estira` 0,7–1,2 en vols, `aixafa 1` al moment del cop. `[FET]`
- **Línies de velocitat** (`PanelSlot.ratlles`, 18 línies): horitzontals clares, més llargues/gruixudes/ràpides com més a prop de la càmera (part baixa del terra), actives si `v ≥ 60`. Només pel fons; mai als sprites.
- **Fons de línies** (`fons_linies`): degradat blau `#0f1f6a→#1a3fd0` amb ratlles blanques/cian; **només xuts especials** i regat especial. `[FET]`
- **Tall diagonal** de manga: triangle `#0a0f2c` amb vora cian `#7fd1ff` de 10 px, sense flaix blanc.
- **Flaix** (`flaix(a)`): rectangle blanc a pantalla del visor, 0,55 al xut especial.
- **Juice** (`Juice.ts`, càmera pròpia a pantalla completa, atzar propi): `tremola(a)` (màx. 14, decau 22/s), `flaixa(color, a)`, `congela(s)` (hit-stop, disponible), `fotogramaImpacte()` (parpelleig blanc/negre 0,07 s, disponible), `anell`, `textFlotant`, `esclat` (formes `xispa/estrella/confeti/pols`), `vibra`. Tot **cosmètic**; converteix `state.fxq`: p. ex. `PASSADA` anell verd (groc si rebot a tanca), `REBOT_VIU` estrelles + anell groc, `ROBADA` xispes grogues, `GOL` confeti. Si `congela`/`fotogramaImpacte` s'usen en algun lloc: **(per confirmar)**.
- **Sons** (`Sfx`): `xoc` al cop, `whoosh` als vols, `xiulet`, `ding`, `estrelles` (gol), `buzzer` (gol anul·lat), `fusta` (pal), `parada`.

---

## 6. Fons

Es construeixen a `PanelSlot` (capes darrere dels sprites) amb textures de `Fons.ts` (`FK = 2`, doble resolució). Cada fons s'estén `PAD = 260` px a cada costat perquè una càmera girada o ampliada mai ensenyi vores.

| Capa | Z | Origen | Parallax (`scroll`) |
|---|---|---|---|
| **Paret/públic** | −90 | `pavello_0..3` (crop [0,0,1600,800] → 260×130 u) | ×0,2 |
| **Tanca** de fusta | −89 | `tanca` (360×56 u, y = 130) | ×0,6 |
| **Terra** | −88 | `parquet_pla` projectat (o bandes de `parquet` de reserva) | ×1,0 amb escala per fila |

- **Públic animat `[FET]`:** 4 fotogrames; cicle `[0,1,2,3,2,1]`, **500 ms** per fotograma (`public_ms`). La paret es repeteix en mirall (2 períodes) per evitar costures.
- **Terra projectat en perspectiva `[PROVISIONAL]`:** estil mode 7, fila a fila (`projectaTerra`), amb mipmaps (5 nivells) contra l'aliàsing; `parquet_pla` es duplica en mirall 2×2 (2048²). Horitzó a `y = 76`, terra des de `TERRA_Y = 186`; `avanc` fa «baixar» el terra cap a l'espectador i `lat` el desplaça. **Encara es veu punteat** (pendent de netejar). Reserva: 7 bandes d'alçada creixent (×1,45) amb paral·laxi.
- **Perspectiva a l'alçada dels ulls (R19):** horitzó baix, càmera a ras de pista; el terra, la tanca i la paret van a velocitats diferents; **es mouen ràpid durant l'acció** (`pista(v)`: 80 regat, 150 regat guanyat, 85/220 xut, 60 vol de passada; 0 a sacada i resultats). `[PROVISIONAL]` fins que el terra es vegi net.
- **Línies de velocitat** (`fons('linies')`): vegeu §5.
- **Fons de color pla** per a bàners.
- **Vista de joc** (`patinatge`): el fons fa scroll segons la posició del portador (`S_M = 26` px/m), amb porteries de front (`marc`, blanc translúcid amb vora taronja) quan són a la vista.
- **Decorat de xut des de darrere:** dibuixat per codi (no PNG): paret `#2a3a70`, tanca `#6a3d1c`, parquet degradat `#e6b274→#b67a40`, línies convergents i el cercle `strokeEllipse` del mig. `[PROVISIONAL]`

---

## 7. Narrador i àrbitre

- **Quadre inferior** (`Narrator.ts`): dos panells a y = 358, alçada 260: retrat (100 de ample, vora **groga** pel narrador, **blanca** per l'àrbitre) i text (186 px de ample, Rajdhani 11 → ≈ 18 px, `lineSpacing 6`). Tot dins de `MARGE = 22`. Marca «toca per continuar» (groc, 7) a (232, 598), parpelleja a 2 Hz **només** si el beat espera clic i el text és complet.
- **Escriptura:** lletra a lletra a `tune.cps`; als beats **automàtics** la frase s'escriu **sencera dins del 70 %** de la durada del beat (el narrador no atura mai la pilota, R4). Clic: completa el text; segon clic passa de beat (només on cal).
- **Retrats `[PROVISIONAL]`:** vectorials de 32 × 40 (`narrador(boca)`: americana vermella `#c2142f`, micròfon; `arbitre(boca)`: jersei negre amb dues ratlles grogues, gorra, xiulet i línies de so). Dues versions (boca tancada/oberta) alternades a 8 Hz mentre es parla. **Pendent substituir-los per art manga** (PROMPTS §3: `narrador_1/2.png`, `arbitre_1/2.png`).
- **Àrbitre:** surt al quadre al **beat 0 de la sacada** i al **darrer beat de qualsevol falta**; mai a pista. `[FET]`
- **Nota:** el comentari de capçalera de `Narrator.ts` diu «l'acció NO avança sola…» i és antic; el comportament real és el de `Beats.ts`.

---

## 8. Resum d'estat

| Àrea | Estat |
|---|---|
| Sprites de jugador (21 PNG), porter (7), porteries (2), recolor | `[FET]` |
| Cara única + estrelles (Arnau/Dante) + Adam ros | `[PENDENT]` verificar/crear |
| Sprite de patinar fix + balanceig | `[FET]` |
| Pilota (vector, mida tennis, estirada/aixafada) | `[FET]` el comportament, `[PROVISIONAL]` el vector |
| Cinemàtiques: regat, passada, xut lateral, gol, bàner | `[FET]` |
| Sacada | `[FET]` amb un sol clic i un sol jugador a la pantalla |
| Xut des de darrere | `[PROVISIONAL]` (porteria a la mateixa escena) |
| Faltes | `[FET]` com a resultat; targetes `[PENDENT]` |
| Públic animat 4 fotogrames | `[FET]` |
| Terra projectat en perspectiva | `[PROVISIONAL]` (encara punteat) |
| Narrador i àrbitre | `[PROVISIONAL]` (vectorials) |
| `k_dive` i `patina_1/3` | assets sense ús |
| Carpetes antigues `alpicat/ rival/ porter/ narrador/` | residu, no carregades (per confirmar) |

## 9. Dubtes oberts (per confirmar)

1. Xuts «des de darrere» (ras/forçat/patí): mantenir la porteria visible a la mateixa escena o convertir-los al model «escena del xutador + un sol tall»?
2. Sacada: deixar el clic del beat 0 (el jugador comença quan vol) o fer-la automàtica? Quin paper té `calma_sacada_s`?
3. Durada i clic de sortida de la cinemàtica de **gol** i dels **bàners**.
4. Hi ha PNG propis d'Arnau, Dante i Adam (cabell ros) o tots usen el mateix PNG base?
5. Retrats finals del narrador i l'àrbitre: usar `assets/art/narrador/parla.png` / `*/portrait.png` o regenerar-los?
6. Esborrar les carpetes antigues `assets/art/alpicat|rival|porter|narrador`?
7. Targetes (blava/vermella) al retrat de l'àrbitre: es volen fer?
8. Punteig del terra projectat: quin criteri d'«acceptat» (la càmera a l'alçada dels ulls a `y = 76` és definitiva)?
9. Ús real de `Juice.congela()` i `fotogramaImpacte()`.
10. Comprovar el marge de 22 px de la capçalera «GOL» i els títols de bàner al visor superior.

## Revisió de coherència gràfica (desembre 2026)
- **Sense colzeres:** els jugadors d'hoquei patins no en porten; s'han tret de **les 13 poses de jugador** (generades amb AutoSprite a partir dels PNG existents, mateixa pose i traç; després `prepare_sprites.py` i alineades amb l'original). Els genolls i els guants es mantenen.
- **Sense pilota als sprites:** s'ha esborrat la pilota de `porter_atrapa` i `porter_guardes`; la pilota només es dibuixa per codi (amb vora clara perquè es llegeixi sobre peces negres).
- **Cares per equip:** `Recolor.ts` canvia cabell i pell de l'equip rival (`CARES.rival` a `equipament.ts`). El cabell només es recolora al quart superior de la silueta (el seu color és el mateix que les ombres de genolleres i patins).
- **Negres amb lectura:** un color d'equipació gairebé negre es puja fins a ~#282828 (`TERRA_FOSC`) perquè es continuï veient l'ombrejat de pantalons i mitgetes.
- **Tanca:** `tanca_blava.png` ja està feta (sense el filtre del canvas, que no funciona a tots els navegadors); el radar fa servir `tanca.color` de `data/pistes.ts`.
- **Proporcions reals:** porteria 170 cm d'ample × 105 cm d'alt × 110 cm de fons; jugador i porter ~175 cm. El porter és 1,67 cops l'alçada de la boca de la porteria (`PORTERIA_CM` i `PORTER_K` a `TopCinematicView.ts`).
- **Xut des de darrere:** el seguiment del xut fa servir la vista `esquena` (mira cap a la porteria, no cap a la càmera); el dorsal es dibuixa en lletra de manga amb contorn.
- **Vista de partit:** com a màxim 2 jugadors de camp + el porter només si és a menys de 7 m del portador; la línia de mig i el cercle central es dibuixen de marge a marge de la pista.
