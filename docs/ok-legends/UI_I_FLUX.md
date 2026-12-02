# OK Legends — Interfície i flux de pantalles

Document descriptiu: recull el que fa el codi actual (`src/ui/*`, `src/scenes/*`, `src/input.ts`, `src/i18n/ca.ts`, `index.html`). No és un disseny nou. Els dubtes porten "(per confirmar)". Els problemes i buits estan marcats amb **[PROBLEMA]** i **[BUIT]** i recollits a la secció 12.

## 1. Resum tècnic de la pantalla

- Mida lògica 360 x 640 (vertical 9:16): `W`, `H` a `src/ui/Estil.ts`. Es renderitza al doble (`Z = 2`, llenç de 720 x 1280) per tenir vectors i text nítids.
- Phaser 4, `Scale.FIT` amb `autoCenter: CENTER_BOTH` dins `#joc` (`src/main.ts`). El llenç sempre es veu sencer, amb franges negres si la pantalla no és 9:16.
- Totes les coordenades de la UI són lògiques (0..360 x 0..640). L'entrada divideix per `Z` (`src/input.ts`).
- Tota la UI és dibuixada amb Phaser (Graphics + Text). L'únic element HTML és el camp `#nomEquip` de la portada.

## 2. Mapa de pantalles i transicions

Escenes registrades a `src/main.ts`: `boot`, `title`, `match`, `figures`.

```
BootScene ("CARREGANT n%")
   |  (fonts Rajdhani 600/700 i Bangers carregades)
   v
TitleScene  --[Enter | toc a COMENÇA EL PARTIT]-->  MatchScene
   (personalització)                                   |
                                                       |-- capa 'pause'    (P / Esc / botó PAUSA)  --> torna al joc
                                                       |-- capa 'halftime' (automàtica a la mitja part) --> 2a part
                                                       '-- capa 'results'  (automàtica al final)  --> nou partit directe

?scene=figures --> FiguresScene (només revisió d'art; no enllaçada des del joc)
```

Detall de `BootScene` (`src/scenes/BootScene.ts`):
- Mostra el text fix `CARREGANT...` / `CARREGANT n%` i genera textures.
- Passa a `title` per defecte. Amb `?scene=match` o `?scene=play` va directe a `match`; amb `?scene=figures` a `figures`.
- Espera `document.fonts.load` de Rajdhani 700/600 i Bangers. Si falla, continua igualment (`passa` com a error handler).

Transicions de `MatchScene` (estats de `state.mode`: `PATINATGE`, `DUEL`, `CINEMATICA`):
- La capa és `this.ovl` (`''`, `pause`, `halftime`, `results`). Mentre hi ha capa, la simulació està aturada (`entradaCapa`, només avança `state.t`).
- `halftime` i `results` s'activen via `state.sceneReq` (posat pel nucli a `MatchEngine.ts`: mitja part ~línia 269, final ~línia 281, després del bàner `final`).
- `results` -> toc o Enter: `nouPartit()` + `sacadaOficial(0,'inici')` i es torna a jugar, **sense passar per la portada**.
- `escena.nom` canvia a `title`, `play`, `pause`, `halftime`, `results` (l'usen els tests).

**[BUIT]** No hi ha cap camí de la partida a la portada (ni des de pausa ni des de resultats): per canviar colors o nom cal recarregar la pàgina.
**[BUIT]** No hi ha menú principal, opcions ni crèdits. La portada és l'única pantalla prèvia.
**[BUIT]** No hi ha opció de sortir, reiniciar o abandonar des de la pausa.

## 3. Portada i personalització d'equip (`TitleScene`)

Disposició (coordenades lògiques):

| Element | Posició |
|---|---|
| Fons: paret (0..130), tanca (130..186), terra (186..330) | tileSprites |
| Títol `T.title` ("OK LEGENDS"), Bangers, groc, escala x1,5 | centre, y 64 |
| Subtítol `T.subtitle` en majúscules | centre, y 112 |
| Dos jugadors (equip usuari 'idle' a x110, rival 'defensa' girat a x255), y 322, escala 3,4 | |
| Etiqueta "NOM DE L'EQUIP" | y 344 |
| Camp HTML `#nomEquip` | x 70, y 354, 220 x 30 (lògics) |
| Quatre files de mostres (samarreta, pantalons, mitgetes, porter) | etiquetes a FILA_Y-9; files a y 410, 456, 502, 548 |
| Botó COMENÇA EL PARTIT | x 50, y 580, 260 x 36 |

- Mostres: 8 colors (`PALETA_EQUIP` a `src/data/equipament.ts`), cada una 30 x 24 amb separació 8, centrades horitzontalment (`X0`). Total 8*30+7*8 = 296 px de 360, o sigui marge lateral de 32 px.
- Mostra triada: contorn blanc de 4 px; la resta, contorn negre de 1,5 px. Cap altre indicador (ni marca de verificació).
- El botó parpelleja entre groc (`0xffe14a`) i rosa (`0xff5470`) cada ~0,1 s (`floor(t*5)%2`) i baixa 1 px en prémer-lo.
- El camp de nom és un `<input>` HTML (`maxlength=22`, `text-transform: uppercase`, placeholder "HC Alpicat", `autocomplete=off`, `spellcheck=false`). Cada fotograma es reposiciona i s'escala segons el `getBoundingClientRect` del llenç. Font: Rajdhani 700, `14 * k` px (`k` = escala del llenç).

### Valors per defecte i persistència

- Nom per defecte: `T.nomPerDefecte` = "HC Alpicat". Si el nom coincideix amb el per defecte, el camp es mostra buit (es veu el placeholder).
- Colors per defecte (`COLORS_PER_DEFECTE`, la titular de l'HC Alpicat): samarreta `#d7263d`, pantalons `#15151c`, mitgetes `#15151c`, porter `#f2c200`.
- Paleta (8): `#d7263d` vermell, `#2d6cdf` blau, `#f4f1ea` blanc trencat, `#15151c` negre, `#f2c200` groc, `#24b070` verd, `#ff7a2a` taronja, `#8a3fd1` morat.
- Persistència: `localStorage['okl_equip']` = JSON `{ name, colors: { shirt, shorts, sock, keeper } }`.
  - Es llegeix a `create()` (`recupera`): el nom s'accepta si és `string`; cada color només si és a `PALETA_EQUIP`.
  - Es desa en triar una mostra (`refrescaEquip`) i en començar (`comenca`). El nom, només en començar.
  - Errors de `localStorage` (mode privat, bloquejat) s'ignoren en silenci.
- El nom surt del camp amb `trim()`; si és buit, "HC Alpicat". **[PROBLEMA]** `maxlength=22` al camp però el HUD talla a 14 caràcters, el resultat de mitja part/final a 12 pel rival i el bàner de gol a 18 (veure 5 i 7). Un nom llarg es veu tallat al HUD. L'equip de l'usuari al resultat de mitja part/final no es talla (`state.teams[0].name.toUpperCase()` sense `slice`): possible desbordament (per confirmar).
- El rival escull colors automàticament: `kitRival()` tria blau per defecte, o el color més diferent si la samarreta de l'usuari s'hi assembla (distància RGB < 150), i evita que els porters coincideixin (distància >= 120).
- Detall: `kitPropi()` posa la vora/número blanc o fosc segons la lluminositat de la samarreta (llindar 150).

### Interacció a la portada

- Toc a una mostra: tria el color, torna a muntar l'equip i actualitza els dos jugadors; so `clic`.
- Toc al botó o Enter: comença. Enter funciona també amb el camp de nom enfocat (`input.ts` deixa passar Enter del `#nomEquip`).
- Ho processa `update` consumint `taps`. No hi ha navegació per teclat de les mostres. **[BUIT]** Les mostres i el botó no són accessibles per teclat ni gamepad.
- `T.startKey` ("Enter: comença") existeix a `ca.ts` però no es mostra a la portada (per confirmar si és intencionat). Passa igual amb `T.kit`, `T.kitHome` i `T.kitAway`: no s'usen a `TitleScene`.

## 4. Layout del partit (`MatchScene`)

Pantalla dividida en dos blocs fixos:

| Zona | y lògica | Contingut |
|---|---|---|
| HUD (càmera pròpia) | 0..76 (fons degradat fins a 78) | marcador, rellotge, part, noms |
| Visor superior de joc (`TOP_H = 352`) | 0..352 | vista cinemàtica estil manga (`TopCinematicView` + `PanelSlot`) |
| Meitat inferior | 352..640 (fons `0x070a24`) | radar, menú tàctic o narrador, segons el mode |
| Capa d'efectes (`Juice`, càmera a x=3000) | 0..640 | partícules, flaix blanc, textos flotants; sempre a sobre |

Constants (`src/ui/Estil.ts`):
- `MARGE = 22` (lateral), `MARGE_BAIX = 22`. `SEGUR = { x: 22, w: 316, y1: 618 }`.
- La meitat inferior respecta la zona segura: x de 22 a 338 i fins a y 618. El HUD i el visor superior ocupen tota l'amplada (HUD amb text a MARGE).
- **[BUIT]** No hi ha marge superior equivalent: el marcador comença a y 14 i es pot enganxar al notch/Dynamic Island (veure 11).

### 4.1 HUD (`src/ui/Hud.ts`)

| Element | Posició | Estil |
|---|---|---|
| Marcador `AA-BB` (2 dígits amb zero) | (22, 14), esquerra | Bangers 27 px, blanc, contorn 5; "pic" d'escala (x1,4) en gol |
| Rellotge `MM:SS` | (338, 14), dreta | Bangers 27 px; vermell parpellejant els últims 10 s en `PATINATGE` (no en gol d'or) |
| Part (`1a PART` / `2a PART` / `GOL D'OR`) | centre, y 18 | Rajdhani, groc |
| Nom equip 0 | (22, 52), màx. 14 car. | blanc |
| Nom equip 1 | (338, 52) dreta, màx. 13 car. | blau |
| `FRZ n` (energia del jugador controlat) | centre, y 36 | blau; vermell si < 100 |
| `POWER PLAY` | centre, y 54 | vermell, parpelleja a 2 Hz |

- Rellotge: a gol d'or mostra `goldenT`; si no, `clock`. Arrodonit amb `ceil`.
- **[PROBLEMA]** `FRZ` és text fix al codi (no passa per `T`) i l'abreviatura no té llegenda al HUD (a `T.menuTecnicaSub` es diu "FRZ" entre parèntesis).
- **[PROBLEMA]** `POWER PLAY` (centre, y 54) i els noms d'equip (y 52) comparteixen fila; amb noms llargs es poden solapar a 360 px (per confirmar visualment).
- El marcador és de fet "equip 0 - equip 1"; no hi ha indicador de qui és l'usuari més enllà del color blanc/blau dels noms.

### 4.2 Radar inferior (`src/ui/BottomRadarView.ts`)

Visible en mode `PATINATGE` i durant l'elecció de company. Amagat en `DUEL` (menú) i `CINEMATICA` (narrador).

- Mapa horitzontal: `RADAR = { x: 26, y: 362, w: 308, h: 154, k: 7.7 px/m }`. La pista de 40 x 20 m es gira: l'atac de l'usuari va cap a la **dreta**; la porteria pròpia és a l'esquerra. `ptRadar(x,y) = (26 + (40-y)*7,7, 362 + x*7,7)`.
- Zona tàctil del radar: `dinsRadar` amb 4 px de tolerància.
- Marques de pista: mig, cercle central (3 m), àrees 9 x 5,4 m, arcs, punts de penal (5,4 m) i lliure (7,4 m), porteries (blau esquerra, vermell dreta). Colors del terra i la tanca vénen de `SUPERFICIES[PISTA_ACTUAL.superficie]` (`src/data/pistes.ts`).

Fitxes (discs):
- Cercle de radi 8,5 px amb vora blanca de 2 px i ombra. Color = `kit.shirt` de l'equip; el **porter** usa `kit.keeper`.
- Número (`p.number`) al centre, Rajdhani de 6*1,6 = ~10 px, sense contorn; negre (`#14121f`) si la lluminositat del color de fons > 150, blanc si no.
- Jugador controlat: anell blau cian `0x35c4ff` (radi 12 pulsant) i fletxa triangular a sobre.
- Jugadors fora de pista o a la banqueta no es dibuixen.
- Atordit (`stun > 0`): dos punts grocs que parpellegen sobre la fitxa.
- Pilota: disc negre de 4,4 px amb reflex blanc.
- Línia verda entre pilota i receptor mentre la pilota és en vol.
- Destí del jugador (`state.target`): creu + anell cian que pulsa.
- Cercle d'enfrontament al voltant del portador (radi `duel_radius`): blanc tènue; **vermell/groc parpellejant** si el rival més proper és a < 2,4 x `duel_radius`.

Elecció de company (`state.eligeixCompany`):
- Els companys (no el que passa) s'il·luminen amb anell de 15-17 px i farciment: **verd** (`0x5ee08a`) si estan lliures; **taronja** (`0xffb43b`) si un rival és a < 3 m.
- Els números es mostren (`amagaTextos(false)`).
- Quadre inferior (x 22, y 530, 316 x 88) amb `T.triaCompany` ("TOCA EL COMPANY AL MAPA") i una llegenda fixa `verd = lliure · taronja = marcat`.
- Botó ENRERE (x 260, y 584, 78 x 30).
- **[PROBLEMA]** Les cadenes `verd = lliure · taronja = marcat` i `ENRERE` són fixes al codi (no passen per `T`; existeix `T.back` = "< Enrere" però no s'usa aquí). A més, la distinció verd/taronja depèn només del color (veure 9).

Controls inferiors en `PATINATGE`:
- Quadre jugador (x 22, y 530, 140 x 88): vora del color de la samarreta de l'usuari. Nom (11 car. màx., groc), "ENERGIA" i barra (120 x 9), i `faltes f0/proxima · f1/proxima` (7*1,6 = ~11 px, gris).
- Botó ACCIÓ (x 166, y 530, 172 x 56): vora rosa; **parpelleja groc** quan l'usuari té la pilota amb un rival a < 5 m, o quan el rival porta la pilota a < 5 m del controlat.
- Botó PAUSA (x 166, y 592, 172 x 26), gris.
- Barra d'energia (`barra` a `Estil.ts`): verd > 55%, taronja > 28%, vermell. Llindars sense etiqueta numèrica a la barra (el número és a `FRZ` del HUD).

### 4.3 Narrador (`src/ui/Narrator.ts`)

Visible només amb cinemàtica (`state.cine`). Ocupa el mateix lloc que el radar/menú.

- Dos quadres (`finestra`): retrat a x 22, y 358, 100 x 260 (vora groga, o blanca quan parla l'àrbitre) i text a x 126, 358, 212 x 260 (vora blanca).
- Retrat: sprite del narrador (o de l'àrbitre en sacada beat 0 i en faltes) de x = 72, base y 590, escala 3,0/TEX. Boca oberta/tancada alternada a 4 Hz mentre escriu.
- Text: x 138, y 376, Rajdhani 11*1,6 = ~18 px, ample d'embolcall 186, interlineat 6.
- Efecte màquina d'escriure a `tune.cps` caràcters/s (`data/config.json`: **40**, rang 10-120). So `text` cada 3 lletres.
- Marcador "toca per continuar" (`T.tocaContinua`, groc, y 598, x 232) parpelleja a 1 Hz quan el text és complet i el beat no és automàtic.
- Beats automàtics (pilota en vol): el text s'escriu sencer dins del 70% de la durada del beat i avança sol.
- Frases: `src/ui/Guio.ts` + `T.guio`, `T.narra`, `T.sacada`, `T.banner` (bàners de gol anul·lat, descans, gol d'or, final, lliure, penal, bully).

## 5. Menú tàctic (`src/ui/TacticalMenu.ts`, model a `src/core/MenuModels.ts`)

El dibuix **només mostra el model**; no decideix res. S'activa quan `state.mode === 'DUEL'` i hi ha menú (i no s'està triant company).

Disposició:
- Panell esquerre del jugador: x 22, y 358, 110 x 260. Cos sencer del jugador (mai la cara), nom (10 car. màx.), "ENERGIA" + barra, quadre d'estadístiques.
- Panell dret de la llista: x 136, y 358, 202 x 260. Títol (Bangers 22 px), subtítol groc, files de 32 px (`FILA`), primera fila a y+58 (fins a ~6 files: (260-58)/32 = 6,3).
- Color d'accent segons la categoria (`COLOR_CAT`): DRIBBLE `#35c4ff`, PASS `#5ee08a`, SHOOT `#ff6b3d`, DEFENSE `#ffd23f`, GOALKEEPER `#ff9ff3`, sense categoria `#9aa3c7`.
- Fila seleccionada: paral·lelogram de color d'accent amb text fosc i triangle indicador; parpelleig d'alfa a 3 Hz. Entrada amb lliscament vertical de 0,18 s.
- Fila deshabilitada: text gris-blau `#6f77a0`, cost en vermellós `#a0485a`. Es salta amb el teclat.
- A cada fila, a la dreta, es mostra només el **número** de cost d'energia (extret amb regex `Energia (\d+)` de la subcadena). La resta de la subcadena (`hint`) no es mostra a la llista. **[PROBLEMA]** El camp `ajuda` (`this.ajuda`) es crea però queda amagat i buit: l'ajuda de cada opció no es veu enlloc. La regex depèn del literal català "Energia" (`T.energy`): si es canvia l'idioma, el cost desapareix.
- Estadístiques (esquerra), amb color: verd = tu guanyes, vermell = perds, blanc = igual o sense rival. Atac: Velocitat, Regat, Passada, Xut vs. defensa (entrada+bloqueig)/2 del rival; defensa: Velocitat, Defensa vs. atac mitjà; porter: Parada i Reflexos vs. xut del rival. Dreta, en gris, el valor del rival; nom del rival (9 car.).
- **[PROBLEMA]** Estadístiques amb text de 6-8 en escala històrica (~10-13 px); la capçalera del rival, 6*1,6 = ~10 px. És el text més petit de la UI (veure 8).

### 5.1 Arbre d'opcions

El menú que apareix depèn del context. Quan l'usuari prem ACCIÓ (`obreMenuAccio`):

```
ACCIÓ
 |- Usuari amb la pilota (jugador de pista)  -> iniciaDuel -> menuAtac
 |       - Marcat (rival a prop):
 |            Regat | Passada forçada | Xut forçat | [tècniques especials]
 |       - Lliure (cap rival tancant):
 |            Passar (p_rasa)
 |            Xutar >            (només si és a la meitat rival; submenú: x_ras, x_slap)
 |            [tècniques especials]
 |            Avançar            (tanca el menú i continua patinant; només si el duel és manual)
 |            (+ "< Enrere" a cada submenú)
 |- Altrament (sense pilota / porter amb pilota) -> menuTactica
 |       4 formacions (Quadrat 2-2, Rombe 1-2-1, Pressió alta, Contraatac)
 |       + "Continua el joc"
```

Menús que s'obren sols (duel automàtic):
- `menuDefensa` (usuari defensa): llista `POOL_DEF` (sense `d_entrada` si `d.intercepta`); cada opció mostra cost d'energia.
- `menuPorter` (usuari és el porter): `POOL_PORTER` + tècniques especials de categoria GOALKEEPER.
- `menuXuts` / `menuEspecial` (lliure directe, penal): lliure -> "Arrencar i driblar el porter >" (Regat + tècniques DRIBBLE) o "Xut directe >" (Ras, Pala, + tècniques SHOOT). Penal: xuts directes.
- `menuObjectiuPassada`: definit al model (llista de companys), però **en la pràctica la passada tria company tocant el radar** (`state.eligeixCompany`). **[PROBLEMA]** `menuObjectiuPassada` sembla codi no usat (per confirmar).
- Una acció és seleccionable si és bàsica o, si és tècnica especial (`sig`), l'energia és suficient (`potUsar`). Les passades queden deshabilitades amb menys de 2 jugadors en pista.
- Passades: si només hi ha 1 company o l'acció és "paret" (`wall`), es tria el company més proper automàticament; si no, apareix el mode d'elecció (veure 4.2).

Característiques d'interacció:
- Tocar una fila **la tria i la confirma d'un sol toc** (`toc`), sense pas de selecció prèvia.
- Mentre `state.introT > 0` (0,25-0,5 s en obrir el menú) les files no responen (toc, Enter ni dígits).
- Teclat: ↑/↓ mouen el cursor; Enter/Espai confirmen; Digit1..Digit9 trien la fila per posició (incloent "Enrere"); Esc/Retrocés = enrere (`tornaEnrere`).
- **[BUIT]** El menú de tàctica (sense pilota) no es pot tancar amb Esc/Retrocés si només té un nivell (`tornaEnrere` només actua amb pila > 1); cal triar "Continua el joc". Les files deshabilitades al tàctil emeten només so d'error (`MENU_NO`), sense text explicatiu de per què. **[BUIT]** Sense visualització del número de tecla (1..9) a les files.
- **[PROBLEMA]** Zona tàctil de fila: 32 px lògics d'alçada. En un mòbil de ~390 px d'amplada (escala ~1,08) són ~35 px css, una mica per sota dels ~44 px recomanats (per confirmar a dispositius reals).

## 6. Controls

Entrada unificada a `src/input.ts`: `taps[]` (premut), `ptr` (estat), `down` (tecles mantingudes), `hit` (tecles premudes un pas). Les tecles s'agafen per `event.code`, no pel connector de teclat de Phaser (`input: { keyboard: false }`).

| Context | Tàctil / ratolí | Teclat |
|---|---|---|
| Portada | toc a mostra / botó | Enter |
| Patinatge | toc/arrossegar al radar = destí del jugador; ACCIÓ; PAUSA | Fletxes (destí a 4 m del jugador), Espai/Enter = ACCIÓ, P/Esc = pausa |
| Menú tàctic (DUEL) | toc a fila | ↑/↓, Enter/Espai, 1..9, Esc/Retrocés |
| Elecció de company | toc a company (radi 34 px) o ENRERE | Esc/Retrocés |
| Cinemàtica | toc a qualsevol lloc | Espai/Enter |
| Pausa | toc | P, Esc |
| Mitja part / final | toc | Enter |
| Silenci | — | M (a tot moment del partit) |

### Quan cal clic i quan és automàtic

- **Cal acció del jugador**: començar el partit; avançar cada frase del narrador i cada beat no automàtic (primer toc completa el text, segon passa de frase: `c.complet`); triar jugada, defensa o parada; triar company; sortir de pausa/mitja part/resultats.
- **Automàtic**: beats amb la pilota en vol (`beatPla(...).auto`), bàners, sacada, transicions de mode, mort sobtada, moviment dels rivals i dels companys no controlats, i el canvi a mitja part (la capa surt sola però demana toc per continuar).
- Mentre `ptr.down` sobre el radar es refresca el destí (arrossegament); un toc fora del radar i dels botons no fa res.
- **[PROBLEMA]** Dos tocs seguits sobre el narrador poden saltar frases sense llegir-les (primer toc completa i el segon avança); no hi ha opció per saltar la cinemàtica sencera (per confirmar).
- Àudio: el primer `keydown`/`pointerup` activa Web Audio (`iniciaAudio`). Només hi ha tecla de silenci (M); **[BUIT]** no hi ha botó tàctil de silenci ni control de volum a la UI (`tune.volume` a `config.json`).

### Hook de test

`src/main.ts` instal·la `window.game` només en desenvolupament (`import.meta.env.DEV`) o amb `?manual=1`:
- `scene` (nom d'`escena.nom`), `state`, `press(code)` (afegeix a `hit`), `hold(code, on)` (a `down`), `step(n)` (n fotogrames de 1/60 s).
- URL: `?manual=1` (el bucle dorm; només `step()` el mou), `?scene=match|play|figures`, `?seed=n` (`seedFrom` a `src/hook.ts`; per confirmar on s'usa).
- El hook només injecta teclat; **no pot simular tocs** (`taps`) (per confirmar si els tests fan servir un altre mecanisme).
- Un temporitzador a 50 ms empeny un fotograma si no n'ha arribat cap en 100 ms amb la pàgina visible (cas headless).

## 7. Textos i localització

- Fitxer únic: `src/i18n/ca.ts`, objecte `T` (tipus `any`). Només català. El comentari diu que per a multiidioma hi haurà un fitxer per llengua amb la mateixa forma; **no hi ha selector ni detecció d'idioma** (`<html lang="ca">`). Les claus tenen forma mixta (català i anglès: `title`, `start`, `pause`, `back`...).
- Contingut: etiquetes, bàners (`t`/`s`, `s` pot ser funció), resultats, frases del narrador (funcions amb noms) i el guió (`T.guio`, `T.sacada`).
- Noms d'accions i `hint` venen de `src/data/accions.ts` (`ACT[id].name`, `.hint`): **text en català fora de `T`** (per confirmar com es localitzaria).
- Noms de jugadors i formacions: noms de jugador a `src/data/equips.ts`; formacions a `T.formations`.

### Cadenes fixes al codi (fora de `T`)

| Fitxer | Cadena |
|---|---|
| `src/ui/Hud.ts` | `FRZ`, valors inicials `00-00` / `03:00` |
| `src/ui/BottomRadarView.ts` | `verd = lliure · taronja = marcat`, `ENRERE`; format de faltes `${T.fouls.toLowerCase()} f0/p · f1/p` |
| `src/ui/Guio.ts` | `'El porter'` |
| `src/scenes/BootScene.ts` | `CARREGANT...`, `CARREGANT n%` |
| `src/scenes/FiguresScene.ts` | `FIGURES` (escena de revisió) |
| `index.html` | `placeholder="HC Alpicat"`, `<title>OK Legends</title>` |
| `src/ui/TacticalMenu.ts` | regex `/Energia (\d+)/` (acopla el codi al text català) |
| `src/ui/Hud.ts` | `slice(0, 14)` / `slice(0, 13)` per als noms (límits fixos) |

Això incompleix la regla de `.claude/rules/ui-code.md` ("tot el text d'UI passa pel sistema de localització").
Formats de nombre/temps: només `MM:SS` i `AA-BB`, sense localització de format.

## 8. Tipografies i mides mínimes

- Fonts (`@fontsource`, importades a `src/main.ts`): **Rajdhani** 600 i 700 (UI i text), **Bangers** (títols i xifres del HUD).
- `estilText(mida, color, extra)` (`Estil.ts`): escala "històrica" `mida` -> px: `mida < 16` Rajdhani negreta a `mida*1,6` px; `mida >= 16` Bangers a `mida*1,7` px. Contorn fosc `#0a0f24` (3 px text, 5 px títol). `resolution: Z`.

Mides efectives (px lògics, es multipliquen per l'escala FIT del dispositiu; ~1,08 en un mòbil de 390 px):

| Escala | px | Ús |
|---|---|---|
| 6 | ~10 | números de les fitxes del radar, capçalera del rival al menú |
| 7 | ~11 | etiquetes (ENERGIA, faltes), subtítols de menú, text de l'ajuda, PAUSA, ENRERE, "toca per continuar", llegenda de colors |
| 8 | ~13 | text base: etiquetes, HUD, estadístiques, "FRZ", noms |
| 9 | ~14 | nom del jugador controlat, pista del radar |
| 10 | ~16 | files del menú tàctic |
| 11 | ~18 | text del narrador, botó ACCIÓ |
| 16 (Bangers) | ~27 | HUD marcador/rellotge, títol de la portada (x1,5) |
| 22 (Bangers) | 22 | títol del menú tàctic |

- No hi ha un mínim declarat al codi. **[PROBLEMA]** Els textos de 10-11 px lògics (escala 6-7) són els menors, sobretot les faltes (`f0/p · f1/p`), la llegenda verd/taronja i els números de fitxa.
- Estil `Estil.ts` també defineix la mida del camp de nom: 14 * k.
- Els textos del visor superior (cinemàtica) usen `PanelSlot.text` amb la mateixa funció `estilText` (bàners a 16, nom de l'equip al gol a 8, números dels jugadors a 10).
- Les mides **no són escalables per l'usuari**.

## 9. Accessibilitat

Referència: `.claude/rules/ui-code.md` (text escalable i mode daltònic "obligatoris"; animacions saltables i que respectin les preferències de moviment; teclat/ratolí **i** gamepad; sons per sistema d'esdeveniments; textos localitzats; proves a resolució mínima i màxima).

| Requisit | Estat | Detall |
|---|---|---|
| Text escalable | **Falta** | cap opció; mides fixes (secció 8). Només l'escala FIT del llenç |
| Mode daltònic | **Falta** | cap paleta alternativa ni opció (grep sense resultats) |
| Contrast | Parcial | contorn fosc a tots els textos i fons fosc dels quadres ajuden; text gris `#a9b2d6` sobre fons `#0a1030` i deshabilitat `#6f77a0` són de contrast baix (valors no mesurats) (per confirmar) |
| No només color | Parcial | tria de color d'equip i radar fan servir blau/vermell/verd; la fila seleccionada té forma (paral·lelogram + triangle); verd/taronja de companys i verd/vermell d'estadístiques **només per color** (**[PROBLEMA]**: la llegenda ho diu en text, però res més); fitxes d'equips es distingeixen per color de samarreta, porter, número i vora blanca. Mostra triada = contorn gruixut (no només color) |
| Teclat | Parcial | partit jugable amb teclat (secció 6); la portada només amb Enter, **no es poden triar mostres ni navegar** |
| Gamepad | **Falta** | cap suport (`src/input.ts` només teclat i punter) |
| Subtítols / àudio | n/a | l'àudio és sintetitzat (Web Audio), sense veu; tot el comentari és text. Cap cadena només sonora, però **[BUIT]** sense control de volum a la UI |
| Moviment / parpelleigs | **Falta** | cap opció de reduir moviment ni `prefers-reduced-motion` (grep sense resultats). Hi ha: sacsejada de càmera (`tremola`), hit-stop, flaix blanc de gol (`flaixa(0xffffff, 0.35)`), parpelleig del botó ACCIÓ, de la fila seleccionada (3 Hz), del rellotge, del cercle d'enfrontament (4 Hz) i de `POWER PLAY`. Totals de freqüència sota 5 Hz, però sense avís ni opció (per confirmar amb un auditor) |
| Vibració | Existeix | `navigator.vibrate` en duel, gol, falta i tria de menú; sense opció per desactivar-la (`src/ui/Juice.ts`) |
| Animacions saltables | Parcial | el text del narrador es pot completar amb un toc; no hi ha salt global de cinemàtiques |
| Dificultat | n/a (no a la UI) | |
| Zones tàctils | Parcial | files de menú de 32 px, PAUSA de 26 px d'alçada, ENRERE de 30: petits (per confirmar amb dispositius) |
| Idioma | només català | cap selector |
| Camp de text | Parcial | `<input>` HTML amb contorn i `placeholder`; sense `aria-label` ni `<label>` (**[PROBLEMA]** per a lectors de pantalla). La resta del joc és un `<canvas>` sense equivalent DOM ni ARIA |

La decisió del nivell d'accessibilitat del projecte (ruta `/ux-design accessibility`) **no consta** al repositori (per confirmar).

## 10. Personalització d'equip: dades

Resum (veure 3 per a la UI):
- Camps: nom (text, <= 22 car.), colors de samarreta, pantalons, mitgetes i porter. Les vores (`trim`) i el número es calculen automàticament.
- `OPCIONS` (a `MatchEngine.ts`): `{ name: 'HC Alpicat', colors: {...COLORS_PER_DEFECTE} }`. Es llegeix a `nouPartit()`.
- `KITS`: `home` (vermella, titular), `away` (blanca, suplent), `rival` (blava). **[PROBLEMA]** `home`/`away` ("Titular/Suplent") queden com a dades; la portada ja no ofereix l'elecció (només `PALETA_EQUIP`), tot i que la capçalera de `TitleScene` encara parla d'"equipació titular o suplent" (comentari desfasat).
- `FORM_ORDER` i formacions: no personalitzables des de la portada; es canvien amb el menú tàctic en partit.
- Possible confusió: la paleta inclou blanc trencat i negre; si els pantalons i la samarreta són iguals, no hi ha validació (per confirmar).
- Cap vista prèvia complerta; només es veu el jugador de la portada (equip 0) i el rival.

## 11. iPhone, safe areas i 100svh

Estat actual:
- `index.html`: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
- `#joc` és `position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; height: 100svh` (el segon `height` sobreescriu el primer només en navegadors que suporten `svh`; fallback `vh`). El llenç Phaser es centra amb `Scale.FIT`/`CENTER_BOTH`, de manera que sobren franges negres a dalt i baix (mateixa mida).
- `touch-action: none` al `<canvas>` (evita gest de scroll/zoom). `overflow: hidden` a `html`, `body` i `#joc`.
- **No s'usa `env(safe-area-inset-*)`** enlloc. El joc, amb `viewport-fit=cover`, es pot estendre sota l'esquerda/dreta (en horitzontal) o el notch (amunt): la compensació és només el `MARGE` fix de 22 px lògics (no s'adapta a l'inset real).
- Marges: 22 px laterals i 22 px a baix (`MARGE`, `MARGE_BAIX`) intenten cobrir cantonades arrodonides i barra d'inici; **a dalt no hi ha marge** (el HUD comença a y 14 lògics). En un iPhone amb notch, el marcador i el rellotge poden quedar a prop de la barra d'estat; però com el llenç FIT sol deixar franges negres a 9:16 vs. ~19,5:9, el notch normalment cau a la franja negra (per confirmar al dispositiu).
- Camp de nom: es posiciona amb `getBoundingClientRect()` cada fotograma; en obrir el teclat d'iOS, el viewport pot canviar (`svh` no canvia) i el camp pot quedar tapat (per confirmar).
- **[BUIT]** No hi ha pantalla completa, gestió d'orientació (només vertical previst; en horitzontal el llenç FIT es fa petit), ni manifest PWA / `apple-mobile-web-app-*` (per confirmar si existeixen en altres fitxers de `public/`).
- **[BUIT]** No es bloquegen gestos de sistema (doble toc per ampliar, pull-to-refresh, selecció de text) més enllà de `touch-action: none` al llenç.
- Àudio: s'inicia al primer toc (`pointerup`); a iOS necessita un gest, que ja es contempla.
- Rendiment: `maxTextures: 1` i render a doble resolució (720 x 1280): cost de fill-rate en mòbils d'entrada (per confirmar).

## 12. Problemes coneguts i buits (llista)

Problemes:
1. Text fix fora de `T`: `FRZ`, `ENRERE`, `verd = lliure · taronja = marcat`, `CARREGANT`, `El porter`, regex `/Energia (\d+)/` (secció 7).
2. Noms d'accions (`ACT[...].name/hint`) fora de `T`.
3. Ajuda de cada opció del menú tàctic no es mostra (`this.ajuda` sempre buit/amagat).
4. Cost d'energia extret per regex del text català: fràgil.
5. Mides de text mínimes molt petites (~10-11 px lògics) i sense escalat.
6. Codi i comentaris desfasats: `menuObjectiuPassada` aparentment no usat; capçalera de `TitleScene` parla de titular/suplent; `T.startKey`, `T.kit`, `T.kitHome`, `T.kitAway`, `T.tactic`, `T.controls` no es veuen usats a la UI (per confirmar).
7. Distinció només per color en verd/taronja (companys) i verd/vermell (estadístiques).
8. Noms llargs: `maxlength=22` però HUD talla a 14/13, bàner a 18, resultat del rival a 12; l'equip d'usuari al resultat no es talla.
9. Superposició possible a la fila y 52-54 del HUD (`POWER PLAY` i noms).
10. Zones tàctils petites (PAUSA 26 px, files 32 px).
11. Camp de nom sense etiqueta accessible.

Buits:
- Cap camí de partit -> portada; cap opció (volum, idioma, text, daltonisme, vibració, reduir moviment); cap gamepad; portada sense teclat per a les mostres; cap tutorial (només `T.controls`, que no es mostra) (per confirmar); cap safe area dinàmica (`env()`); cap icona/manifest; menú sense indicador de tecles numèriques; cap manera de saltar la cinemàtica; cap visualització del cost en energia del jugador a la llista més enllà del número.

## 13. Dubtes oberts

- Es mostra `T.controls` (3 línies d'ajuda) en algun lloc? No s'ha trobat cap ús.
- El camp de nom funciona amb el teclat virtual d'iOS amb la posició calculada cada fotograma?
- Notch i Dynamic Island: queden dins de les franges negres del FIT a tots els dispositius?
- Quin és el nivell d'accessibilitat objectiu del projecte i quin n'és el document de referència?
- Les accions (`ACT`) i els noms de jugadors es localitzaran amb el mateix sistema que `T`?
- Els tests (Playwright) poden simular tocs? El hook només exposa teclat.

## Canvis de desembre 2026 (portada, rellotge i menús)
- **Portada:** dues pestanyes, «El teu equip» i «Equip rival»; cadascuna amb nom i colors de samarreta, pantalons, mitgetes, porter i cabell (`OPCIONS` a `MatchEngine.ts`). Si no es toca el rival, s'adapta sol perquè no es confongui amb l'equip propi.
- **Rellotge:** continu, segon a segon, i només corre mentre es patina. Cada part dura **3 minuts** (`minuts_part`).
- **Faltes:** es compten per equip i es mostren al marcador (`faltes n/3`), fora del quadre del jugador. A la 3a falta d'equip (i cada 3 més) hi ha lliure directe (`free_hit_from`, `free_hit_every`).
- **Menú d'acció:** surt sol quan hi ha un rival a menys de `duel_radius` (3,2 m); sense rivals a prop només s'obre amb el botó ACCIÓ. El botó de pausa s'ha tret.
- **Quadre del jugador:** «dorsal - nom».
- **Sacada:** càmera fixa; el sacador, la pilota que se'n va i el company que la rep surten al mateix quadre.
- **Patinar:** cicle de 3 poses (`patina_1..3`) amb una fase diferent per jugador i per equip; quiet, l'equip amb pilota fa `idle` i l'altre `defensa`.

## Menú de duel: estadístiques i opcions especials (desembre 2026)
- El panell esquerre mostra, per a cada aspecte, l'etiqueta petita, el número del jugador sota la columna «TU» i el del rival sota el seu nom. Cada número va en **verd si guanya i en vermell si perd** (també el del rival).
- El títol del menú (nom del jugador) usa Rajdhani en negreta (no la lletra de còmic).
- Les tècniques especials surten com a **«Xut especial» / «Regat especial» / «Passada especial»…** (`T.especial`); el nom propi (p. ex. «Fuetada de Mitja Pista») només es mostra en executar-la.
- Mentre es decideix, el fons segueix en moviment: parquet ràpid i tanca/públic més lents (`scroll_decisio`, 130).
