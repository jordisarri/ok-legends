# OK Legends — Arquitectura (Phaser 4 + TypeScript + Vite)

Joc d'hoquei patins tàctic amb duels estil JRPG i un aspecte de **píxel art de 16 bits a l'estil
Captain Tsubasa** (Super Nintendo / NES). Vertical 9:16, es juga amb una mà. Idioma per defecte: català.

> El prototip original (JavaScript pla) continua intacte a `prototypes/ok-legends/` (etiqueta git
> `one-shot/ok-legends`). Aquest és el joc de debò, a l'arrel del projecte.

## Com executar-lo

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
- Mantén premut durant una cinemàtica per **accelerar-la**. **P** pausa, **M** silencia.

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
  Art.ts · Fons.ts               Càrrega de l'art i fons generats per dades de pista
  PanelSlot.ts                   Un "quadre de manga" = una càmera de Phaser amb el seu propi pla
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

## Com es composa la imatge (estil Tsubasa)

- **Resolució interna 360 × 640**, píxels nítids (`pixelArt`), reescalada a la pantalla.
- **Quadres de manga.** Cada quadre és una càmera de Phaser (`PanelSlot`) que mira una zona del món
  allunyada; la càmera retalla sola el contingut. Les cinemàtiques parteixen la pantalla en 1 a 3 quadres.
- **El xutador i el porter mai surten junts**: un quadre per al xutador, un altre per a la cara, un altre per
  al porter i un altre per al resultat. Els defenses es veuen **d'esquena i grans** en primer pla.
- **Sense grades**: només paret amb rètols, tanca i terra de pista (`src/data/pistes.ts`).
- **Narrador** (finestra a baix, mai bombolles sobre l'afició), finestres blaves amb vora blanca i
  tipografia *Press Start 2P*.

## Art i com ampliar-lo

Cada personatge té una carpeta amb fulles d'animació de 256 × 256 (graella de 4 columnes, 12 fotogrames),
més `base`, `portrait` i `esquena`. Animacions actuals: `idle`, `patina`, `xut`, `ganxo`, `celebra`, `cau`
(jugadors); `idle`, `estirada`, `guardes`, `atrapa`, `celebra` (porter); `parla` (narrador).
Afegir una animació és posar-ne el PNG a la carpeta i fer-lo servir amb `clauAnim(personatge, nom)`.

## Pendent (conegut)

- **Equipació suplent** (samarreta blanca amb detalls negres): el selector del títol ja existeix, però encara
  no hi ha l'art; el joc usa la titular.
- **Rols diferents** (tanca, ales, pivot): tots usen el mateix sprite de jugador; els separa el nom i les
  estadístiques. Es poden generar variants de cabell i complexió.
- **Superfícies i pavellons**: només parquet. `src/data/pistes.ts` està pensat per afegir rajola, plàstic
  i altres pavellons sense tocar la vista.
- **Més idiomes**: afegir `src/i18n/es.ts`/`en.ts` amb la mateixa forma que `ca.ts`; els noms d'accions
  encara són a `src/data/accions.ts` i cal moure'ls allà.
- Sense verificar a mà: gol, lliure directe, penal, targetes, descans i pantalla final dins del joc nou.
