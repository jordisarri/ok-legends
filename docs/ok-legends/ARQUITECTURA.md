# OK Legends — Arquitectura (Phaser 4 + TypeScript + Vite)

Joc d'hoquei patins tàctic amb duels estil JRPG i un aspecte de **gràfics vectorials esquemàtics, manga i
esportius**, amb la composició tranquil·la de Captain Tsubasa. Vertical 9:16, es juga amb una mà. Idioma per
defecte: català.

> El prototip original (JavaScript pla) continua intacte a `prototypes/ok-legends/` (etiqueta git
> `one-shot/ok-legends`). Aquest és el joc de debò, a l'arrel del projecte.

## Com executar-lo

**Més pràctic:** doble clic a `Jugar.bat` (a l'arrel). Obre el joc al navegador i el servidor es recarrega sol
quan canvies codi; no cal compilar. (L'`index.html` de l'arrel NO s'obre directament: carrega TypeScript.)

```powershell
npm run dev          # servidor de desenvolupament (http://localhost:5173)
npm test             # proves del nucli (Vitest) i d'arrencada (Playwright)
npm run build:single # un únic fitxer: dist-single/index.html
```

## Com es juga

- **Toca el radar** (a baix) i el patinador hi va; també pots arrossegar.
- Quan un rival t'atrapa, el temps es congela i apareix el **menú tàctic** (finestra blava estil SNES).
  Toca una opció, o fes servir fletxes + Enter, o els dígits 1-9. Esc torna enrere.
- **ACCIÓ / PAUSA** obre el menú de jugades (amb bola) o la tàctica de l'equip (sense bola).
- Les jugades les explica el narrador **frase a frase: cada clic passa a la frase següent** (el primer clic completa el text). **P** pausa, **M** silencia.

## Estructura

```text
index.html, data/config.json     Pàgina i TOTS els valors d'ajust (velocitats, dificultat, faltes...)
assets/art/<personatge>/         Pixel art generat amb AutoSprite (vegeu assets/provenance.yaml)
src/core/                        NUCLI: regles i simulació. No toca ni el DOM ni Phaser ni el so.
  rt.ts                          Estat, valors d'ajust i generador d'atzar amb llavor
  types.ts · PhysicsRadar.ts     Constants de la pista · bola, rebots a la tanca, gols
  TacticsAI.ts · DuelResolver.ts IA del rival (dificultat suau) · fórmules atac contra defensa i faltes
  MatchEngine.ts · MenuModels.ts Màquina d'estats del partit · model dels menús (dades, no dibuix)
src/data/                        accions.ts, equips.ts, equipament.ts, pistes.ts (superfícies i pavellons)
src/i18n/ca.ts                   ÚNIC lloc amb text visible (el multiidioma serà afegir un fitxer)
src/ui/                          CAPA VISUAL (Phaser)
  VectorArt.ts · Fons.ts         Personatges vectorials per postura · fons generats per dades de pista
  PanelSlot.ts                   El visor superior = una càmera de Phaser amb el seu propi món
  TopCinematicView.ts            Visor superior: patinatge, cara a cara i cinemàtiques per quadres
  BottomRadarView.ts             Radar 2:1, targetes i botons
  TacticalMenu.ts · Narrator.ts  Menú SNES · narrador estil Tsubasa amb text lletra a lletra
  Hud.ts · Juice.ts · Sfx.ts     Marcador · sacsejada, hit-stop, partícules · sons sintetitzats
src/scenes/                      BootScene, TitleScene, MatchScene (pausa, descans i final com a capes)
src/hook.ts, src/main.ts         Ganxo window.game per a les comprovacions i configuració de Phaser
tests/unit, tests/integration    Vitest (nucli) i Playwright (arrencada i repetició amb llavor)
```

## Regla d'or: nucli separat del dibuix

El nucli **no dibuixa ni sona**. Llegeix i escriu `state` (un objecte pla) i emet esdeveniments a
`state.fxq` (`emet('GOL', …)`). La capa visual els converteix en efectes (`Juice.consumeix`). Per això el
nucli es prova sense pantalla (`tests/unit/core.test.ts`) i l'aspecte es pot canviar sense tocar les regles.

## Ritme i accions (especificació Captain Tsubasa III)

- **Rellotge pausat**: baixa de 10 en 10 segons de partit (10:00 → 09:50 → ...), un tic cada `tick_s` = 0,6 s reals
  (`minuts_part`, `tick_s` a `data/config.json`). Cada part és de 10 minuts i el gol d'or compta de 10 en 10.
- **Pauses**: quan prems ACCIÓ o un defensa entra al radi, el temps s'atura i s'obre el menú. Després de rebre la bola hi ha
  `pickup_cool` = 0,8 s de patinatge abans que pugui passar res més. Cada frase del narrador espera el seu beat (1,1 s).
- **FRZ (energia)**: 500 punts, visibles a dalt. Baixa lentament en patinar (`frz_patinar`) i es recupera quan s'atura
  (`frz_recupera`); les tècniques costen 120-200 punts.
- **Estadístiques**: PAT, REG, PAS, XUT, BLQ, ENT; porter: BLC i DES (`src/data/accions.ts`, `equips.ts`).
- **Menú d'atac lliure**: Passar (les passades es poden tallar mentre viatgen: un rival a prop de la trajectòria fa de defensor; l'aixecada per centrar només la fa la IA, poc sovint) · Xutar (des de mitja pista: ras col·locat, de pala, de cullera, amb el patí) ·
  Passada a la tanca · Tècnica especial · Avançar.
- **Duel ofensiu** (un defensa et marca): Regat (REG vs ENT) · Ganxo / Protecció (PAT+REG vs ENT) · Passada forçada (PAS vs BLQ) ·
  Xut forçat (XUT vs BLQ) · Tècnica especial · Protegir la bola (gratis).
- **Duel defensiu**: Entrada d'estic (ENT vs REG, risc de falta) · Bloqueig de trajectòria (BLQ vs PAS/XUT) · Marcatge (PAT vs REG).
- **Porter**: Blocar (BLC) o Desviar amb les guardes (DES, deixa rebot viu).
- **Xuts fora**: un xut pot anar fora (segons PAS, distància i tipus) i la pilota rebota a la tanca del fons i torna a la pista.
- **Pausa quan hi ha alguna cosa a fer**: un duel amb un defensa, i una vegada per cada possessió nova de l'usuari (`pausa_possessio`).
- **Faltes**: a la 10a falta d'equip, lliure directe 1 contra 1 (després cada 5 més).

## Com es composa la imatge

- **Vectors nets**: tot es dibuixa en codi (`src/ui/VectorArt.ts`) a alta resolució i el joc es renderitza al
  doble de la mida lògica (360 x 640), així es veu nítid a qualsevol pantalla.
- **Tipografia**: *Rajdhani* (esportiva, condensada) per als textos i *Bangers* (còmic) per als títols.
- **5 per equip al mapa, pocs a la vista**: cada equip té 4 jugadors de pista + porter (`jugadors_pista` a `data/config.json`) i
  el mapa els mostra tots; la vista lateral només ensenya els 2 més propers a la bola de cada equip (i els porters a prop).
- **Escena tranquil·la**: vista lateral amb els jugadors a prop, sense grades. Només es mouen cames i braços en
  córrer. Les línies de velocitat i el flaix surten **només als xuts especials i als gols**.
- **Decisions sense cares**: quan cal triar, es veu l'escena del partit (l'atacant de perfil i el defensa
  d'esquena en primer pla, o el xutador davant la porteria), no retrats.
- **Narrador i beats**: cada jugada es conta àgil però llegible en beats (`beat_s` a `data/config.json`, 1,1 s per beat). Cada beat té
  una frase del narrador (`src/ui/Guio.ts`, textos a `src/i18n/ca.ts`) amb la seva imatge i una animació mínima
  (cames, pilota, camp). Regat i passada: 4 beats; xut: 5 beats (el xutador en un pla, el porter en un altre, mai junts).
  Frases: «va a per la pilota», «no hi arriba», «la recull X», «deixa enrere el defensa», «fa un xut de pala»,
  «rebutja la pilota amb les guardes», «la pilota toca el pal».
- **Narrador** (finestra a baix, mai bombolles sobre l'afició) i panells blaus amb vora de color.
- **Regles de l'esport**: la bola és sempre negra; els mitjons de l'Alpicat són negres; patins de quatre rodes.

## Art generat amb IA (sense usar)

A `assets/art/` es conserven els PNG de pixel art generats amb AutoSprite (jugadors, porter, narrador, cares).
**Ja no es fan servir** (s'ha passat a vectors), però es guarden per si es vol reprendre aquella línia.

## Pendent (conegut)

- **Narració de la pilota solta** durant el patinatge («va a per la pilota», «la recull X» després d'un rebot) encara
  no té cinemàtica pròpia: ara només hi ha frases dins de les jugades. No he pogut veure el gameplay de referència
  (vídeo de YouTube); el guió es basa en les captures i en la descripció.
- **Equipació personalitzada:** a la portada es tria el nom de l'equip i el color de la samarreta, dels pantalons i de les mitgetes
  (`OPCIONS.colors`, `kitPropi`/`kitRival` a `src/data/equipament.ts`, desat al navegador). Els sprites vectorials s'acoloreixen per codi;
  els d'art final es recoloraran amb `src/ui/Recolor.ts` (colors clau, vegeu `PROMPTS_SPRITES.md` §2).
- **Rols**: amb 2 jugadors de camp per equip es veuen el tanca i l'ala esquerre; ala dreta i pivot són a la banqueta.
- **Superfícies i pavellons**: només parquet. `src/data/pistes.ts` està pensat per afegir rajola, plàstic
  i altres pavellons sense tocar la vista.
- **Més idiomes**: afegir `src/i18n/es.ts`/`en.ts` amb la mateixa forma que `ca.ts`; els noms d'accions
  encara són a `src/data/accions.ts` i cal moure'ls allà.
- Sense verificar a mà: gol, lliure directe, penal, targetes, descans i pantalla final dins del joc nou.
