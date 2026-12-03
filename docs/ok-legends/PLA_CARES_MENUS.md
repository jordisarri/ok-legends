# Pla: caps en PNG, menú inicial i editors d'equips i jugadors

Estat: aprovat per l'usuari (decisions més avall). Format del joc: sempre vertical 9:16 (360x640 lògics), sense versió ample.

## Decisions de l'usuari
- Equipació rival per defecte: la que contrasta més amb la de l'usuari; també es pot canviar.
- Es poden editar els dos equips, rival inclòs (nom, equipacions, jugadors).
- Dorsals de 0 a 99, únics dins de cada equip. Nom de jugador màx. 12 caràcters, nom d'equip màx. 16.
- El porter només té nom i dorsal (el seu cap va dins l'art).
- Les expressions de la cara són les mateixes per a tothom segons l'acció. Es proven en PNG; si no queden consistents, els trets (ulls, celles, boca) es queden en vectors.

## Pantalles
1. **Inici** (`title`): logo, «Començar partit» i «Editar equips».
2. **Equips** (`equips`): pestanyes equip propi / rival, nom, equipació titular (1a), suplent (2a) i color del porter, botons «Editar jugadors» i «Restablir equip», «Enrere».
3. **Jugadors** (`jugadors`): cinc targetes, previsualització, nom, dorsal, cabells, barba, color de cabell i color de pell; «Restablir jugador», «Enrere».

Tot s'autodesa. «Enrere» sempre dalt a l'esquerra.

## Dades
- Clau `okl_config` (v2) a localStorage, amb migració de `okl_equip` (v1). Mòdul pur: `src/core/ConfigEquip.ts`.
- Les tries de cara van per posició dins l'equip, no per nom.
- Equipacions: l'equip propi juga amb la 1a; el rival també, i canvia a la 2a si els colors són massa semblants. Si el rival no s'ha editat, l'equipació es tria sola per contrast.

## Art (AutoSprite)
- Mètode (validat): pose original → «treu tots els cabells» (cap calb) → sobre el calb es generen els cabells i la barba en **verd pla #00FF00** amb ombres verd fosc → la capa és la diferència amb el calb (clau verda + màscara de cap). El joc les tenyeix substituint el to i conservant saturació i valor (`src/ui/CapesPng.ts`).
- Catàleg final: 5 pentinats (calb, rapat, curt despentinat, pentinat enrere, mitja melena curta) i 3 barbes (sense, de 3 dies, una mica més llarga). Els altres (cresta, afro, cua, serrell llarg, bigoti i perilla, barba plena) s'han descartat.
- Poses amb PNG: `idle` (tres quarts), `patina_cam_00` (frontal) i `esquena`, a `assets/art/cares/<pose>/` (`base.png`, `cabell_*.png`, `barba_*.png`). La resta de poses mantenen el cap vectorial fins que s'hi generin capes (uns 3 crèdits per peça i pose).
- La pell només es tenyeix al cap i al coll (la pell de la resta del cos no canvia, com abans).

## Ordre
1. Dades i migració (+ tests).
2. Menú inicial, Equips, Jugadors amb caps vectorials.
3. Prova d'art i aprovació.
4. Render PNG amb alternativa vectorial.
5. Proves i captures a `production/qa/evidence/`.

## Pendent
- Moviments especials lligats a una cara concreta (no es toquen ara).
- Esborrar les carpetes obsoletes `assets/art/manga/caps/` i `assets/art/manga/jugador_v/`.
- Teclat i gamepad als menús nous.

## Estat (fet)
- Fase 1: `src/core/ConfigEquip.ts` (config v2, migració de `okl_equip`, validació, desament) + `tests/unit/config-equip.test.ts`. `data/cares.json` té `pells` (6 tons).
- Fase 2: `TitleScene` (menú), `EquipsScene` i `JugadorsScene` amb els caps vectorials. Captures a `production/qa/evidence/` (`menu-inicial`, `equips-propi`, `equips-suplent`, `equips-rival`, `jugadors-editor`, `jugadors-porter`).
- Fase 3: prova d'art aprovada (captura `prova-art-3poses.png`, `prova-art-melena-front.png`).
- Fase 4: render PNG de cabell/barba/pell a les 3 poses clau (`texturaAmbCapes` a `Sprites.ts`); captura `capes-png-joc.png`. Pendent: estendre a la resta de poses; l'estil de cabell i la barba de la resta de poses és el vectorial.
