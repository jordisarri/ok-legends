# Game Brief: OK Legends

## In your words
Contingut de `gdd_arquitectura_ok_legends.md` (GDD complet: visió, reglament d'hoquei patins, UI vertical 9:16, catàleg d'accions JRPG, arquitectura, MVP).
1. Stack: habitual (prototip HTML/JS ara; després Vite + TypeScript + Phaser amb `/setup-engine web` i *grow it*).
2. Look: habitual (còmic vectorial retro 16 bits).
3. Dificultat: suau.
Afegit: l'equip es pot posar nom. Per defecte es diu **HC Alpicat**, amb pantaló negre i samarreta vermella. L'equipació suplent porta samarreta blanca i detalls negres.
Afegit: **l'idioma del joc és el català per defecte** (més endavant serà multiidioma).
Afegit: **molt game juice i game feel, estil molt anime, molt reactiu, menús clars.** Tota la documentació, els comentaris del codi i tots els textos, en català. **Preparar el joc per fer-lo en Phaser.**

**Pitch:** Hoquei patins tàctic i cinematogràfic: patines per un radar en temps real i, quan un rival t'atrapa, el temps es congela i es resol el duel amb menús JRPG i seqüències d'anime plenes de xoc.

**Genre:** esport arcade + JRPG per torns (mashup)

**Controls:** tàctil amb una mà. Toca el radar i el patinador hi va. Toca el jugador o el botó «ACCIÓ / PAUSA» per obrir el menú. A l'ordinador: ratolí, o fletxes, Espai, dígits 1-9 i Esc.

**Question:** És divertit llegir el duel i triar bé la jugada (ganxo, aixecada, passada a la tanca…) en un partit curt?

**Hooks:** rebot real a la tanca. Regla del patí: un gol impulsat a propòsit amb el patí s'anul·la. Duel tàctic pedra-paper-tisora amb energia i equipament, resolt amb una cinemàtica d'anime.

**Intent:**

## Look and references
- Look: còmic vectorial retro 16 bits amb **estil anime**. Pista de parquet càlid amb la tanca de fusta, cada rol amb la seva pròpia silueta, ulls grans d'anime, línies de concentració, trames de punts, fotogrames d'impacte i text de còmic. Cada figura dibuixada, sense emojis ni cercles llisos. *(you said)*
- Equipació: HC Alpicat amb samarreta vermella i pantaló negre. Suplent amb samarreta blanca i detalls negres. El rival va de blau. *(you said / guessed)*
- References: *Captain Tsubasa* (els duels dramàtics) i *Final Fantasy* (menús amb la tira de torns).
- View: 2D · Camera: vertical 9:16. A dalt, visor lateral amb paral·laxi (55%). A baix, radar 2:1 i menús (45%).

## First minute
Sacada de centre. Al títol es pot posar nom a l'equip, amb «HC Alpicat» per defecte. Toques el radar i el teu jugador patina amb la bola amb línies de velocitat i pols a les rodes. El primer rival t'atrapa: sona una alarma, la pantalla salta amb un cartell VS d'anime, el temps es congela i s'obre el menú JRPG en català amb la barra d'**Energia**. Tries un *Ganxo lateral* i el visor ho anima amb barres de xoc, onomatopeia i sacsejada. Superes el rival i apareix el primer «REGAT SUPERAT!».

## Challenge
Suau: el rival no aprieta fins a la meitat de la primera part, amb el primer duel difícil cap al minut 1:30. Les faltes arriben amb calma. Una derrota ofereix tornar-ho a provar des de la sacada de centre. Més endavant puja la pressió, amb *PRESSIO_ALTA* a la segona part.

## Core loop
- Patinar pel radar amb la bola, buscant espai o rebotant a la tanca.
- Un rival entra al radi i s'obre el duel, o prems «ACCIÓ / PAUSA».
- Tries l'acció (atacar, passar, xutar o defensar). Gastes energia i es resol amb atac contra defensa, bonus tàctic i variació ±12%.
- El resultat pot ser regat, passada, gol, aturada amb rebot viu, falta o canvi de possessió. Es repeteix fins al final de les 2 parts de 3 minuts.

## Goal & fail state
Guanyar el partit: més gols al final de les 2 parts de 3 min. Un empat es resol per gol d'or *(guessed)*. Perdre significa tornar-ho a provar des de la sacada de centre. A la 5a falta d'equip es xiula un lliure directe des de 7,40 m, un duel 1v1 contra el porter.

## Features
- [x] Tot el joc en català (HUD, menús, narració i resultats), amb els textos en un únic fitxer de cadenes
- [x] Pista 2:1 amb àrees 9×5,40, semicercle del porter, punts de 5,40 i 7,40 m, tanca amb cantonades arrodonides i rebot real
- [x] Radar tàctil, menú JRPG amb energia i duels resolts amb les fórmules del GDD
- [x] Visor superior amb animacions vectorials d'anime, text narratiu, onomatopeies i barres de xoc
- [ ] Regla del patí (`GOL_ANULAT_PATI`) i «Passada amb el patí»
- [ ] Faltes d'equip (lliure directe 1v1 a la 5a), targetes blaves i power play 4v3
- [x] Equips: HC Alpicat (nom editable, samarreta vermella i pantaló negre; suplent blanca amb detalls negres) contra el Rival Olímpic, amb IA que tria accions per distància i energia
- [x] Marcador, rellotge de 2×3 min i HUD de faltes i power play
- [ ] Game juice d'anime: sacsejada, hit-stop, fotogrames d'impacte, partícules, sons i vibració

## Your systems
- Partit i reglament (faltes, targetes, lliure directe) · in the slice
- Equipació del jugador (estic i patins amb modificadors) · thin stand-in
- Tàctiques d'equip (*QUADRAT*, *ROMBE*, *PRESSIÓ*) · thin stand-in *(guessed)*
- Altres idiomes (castellà i anglès) · later *(guessed)*

## Keep
-

## Avoid
- Copiar el nom, l'art o els personatges de *Captain Tsubasa*.
- Emojis i cercles llisos com a art.
- Dependències externes d'art.

## Out of scope
- Altres idiomes, amb selector: add it as a feature
- Plantilla completa i lliga o temporada: grow it
- Partides en línia: needs a server (no es construeix)
- Descans amb canvis i fatiga: grow it
- Comentarista i repeticions: change it after play

## Build order
1. El partit complet en català: sacada de centre, radar amb rebot a la tanca, duel JRPG, gol, regla del patí, faltes, targetes i lliure directe, amb 2×3 min.
2. Equipació amb modificadors i les tàctiques de l'equip.
3. Passar a Vite + TypeScript + Phaser amb l'estructura del GDD (`core/`, `data/`, `scenes/`, `ui/`). El prototip ja segueix aquesta separació: vegeu `prototypes/ok-legends/docs/PORT_PHASER.md`.

---
**Kill condition:** si després de dues rondes d'ajust els duels continuen sense llegir-se.

**Who it's for / what they feel:** jugadors de mòbil que volen un hoquei patins tàctic, i la sensació de ser un entrenador que llegeix el duel.

**Games you love / don't:** *Captain Tsubasa* (el drama del duel).
