# Mode història — repàs F7

## Partida sencera automàtica (Playwright)
Nova partida → pròleg → 8 capítols (camí, abans, partit, després, nit) → epíleg → crèdits → mapa. Les escenes se salten amb
Esc i cada partit es força guanyat (`state.score=[3,0]; acabaPartit()`). **0 errors de consola** (68 canvis d'escena).
Script: no es manté al repo (sessió de dev, amb `window.game`).

## Errors trobats i corregits
- `MatchScene.ovT` acumulava textos a cada `create()`: el segon partit de la sessió dibuixava sobre textos destruïts
  (`Cannot read properties of null (reading 'drawImage')`). Només es veia amb el mode història (un partit nou = escena nova).
- El focus del menú d'història començava a CONTINUAR (inactiu) sense desat: ara comença a NOVA PARTIDA.
- `EscenaScene` i `MatchScene` ja no toquen objectes un cop han ordenat el canvi d'escena.
- Les imatges de les escenes (fons, il·lustracions, cinemàtiques) es carreguen per escena i s'alliberen en sortir
  (cada una pesa uns 4 MB a la GPU): ja no es carreguen totes al boot.

## Dificultat (robot sense criteri, 6 llavors per capítol, partit sencer)
El robot tria opcions a l'atzar: serveix per comparar capítols entre ells, no per saber com ho viurà una persona.
| Capítol | Gols Alpicat-rival | Victòries |
|---|---|---|
| 1 Fulgor | 5,3 - 5,5 | 3/6 |
| 2 Dragons | 5,8 - 3,7 | 4/6 |
| 3 Aurora | 3,2 - 7,5 | 0/6 |
| 4 Legió | 4,0 - 6,8 | 0/6 |
| 5 Ònix | 2,0 - 7,0 | 0/6 |
| 6 Llista Grisa | 2,2 - 6,0 | 0/6 |
| 7 Tempesta | 2,7 - 8,0 | 0/6 |
| 8 Tempesta final | 1,2 - 10,3 | 0/6 |
La corba puja de manera monòtona (el cap. 2 surt una mica més fàcil que el 1: soroll de 6 mostres). Els capítols 1-2 són
guanyables per atzar; a partir del 3 un robot sense criteri ja no guanya, com cal.

## Pendent (cal una persona)
- Una partida real de cada capítol per ajustar `data/historia.json` (`dificultat`, `alpicat`): res no s'ha tocat.
- Veure en pista el Dante (art propi), el Zeno gris i els talls `lesio` / `llegit` del cap. 4 i 6.
- El test e2e `arrenca al títol` i `Enter comença el partit` ja fallaven abans del mode història (recursos `file://`).
