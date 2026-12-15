# Arxiu: art antic dels jugadors

L'art antic dels jugadors, guardat per si mai cal consultar-lo. **No entra al joc ni al deploy**: el joc (Vite) només empaqueta
el que el codi de `src/` importa, i res de `src/` apunta aquí. Tampoc ho compila TypeScript (`tsconfig.json` només inclou `src/`)
ni ho executa Vitest (només `tests/unit/`).

L'art que fa servir el joc ara és el de `spritesheet-studio`: `assets/art/alpicat/` (els cinc de l'Alpicat) i
`assets/art/comodins/` (els nou comodins dels altres equips), amb els retrats de cada jugador per als primers plans.

## `art-antic/` (imatges)

| Carpeta | Què és |
|---|---|
| `manga/jugador/`, `manga/jugador_v/` | Poses manga dels jugadors de camp (i variants de cara `_v2`..`_v4`). |
| `manga/porter/` | Poses manga del porter. |
| `manga/cos/`, `manga/caps/` | Cossos sense cap i caps PNG del sistema de caps posats per codi. |
| `manga_cap/` | Poses manga completes per combinació de cabell i barba (`<combo>/<pose>.png` + `manifest.json`). |
| `poses_manga/` | Originals de les poses manga, d'on sortia `manga_cap/`. |
| `cares/` | Capes de cabell i barba (en verd) sobre el cap calb de cada pose. |
| `pell/` | Màscares de pell per tenyir braços, cames i cara. |
| `expressions/` | Cares genèriques dels primers plans (decidida, esforç, sorpresa, pànic) per pentinat i barba. |
| `nou_calb/` | Proves de cossos calbs per al sistema de caps. |
| `arnau/`, `rival/`, `porter/` | Primeres proves de personatges (AutoSprite). |

## `codi-antic/` (el codi que dibuixava aquest art)

| Fitxer | Què feia |
|---|---|
| `src/ui/Cares.ts` | Aspecte de cada jugador (cabell, barba, color, pell). |
| `src/ui/CapsVector.ts`, `src/ui/CapesPng.ts`, `src/ui/PosesCap.ts` | Caps vectorials, capes PNG i poses manga completes. |
| `src/editor/cares.ts`, `cares.html` | Editor de cares (desava `data/cares.json`). |
| `data/cares.json`, `data/caps.json` | Pentinats, barbes, colors i pells; posició del cap a cada pose. |
| `tools/sprites/` | Scripts Python que preparaven els PNG (màscares, caps, reparacions). |
| `tests/` | Els tests d'aquests mòduls. |

Els jugadors dibuixats en vectors (`VectorArt.ts`) i el recolorat de les poses PNG (`Sprites.ts`) s'han tret del codi; són a
l'historial de git (commit anterior a l'arxivat).

## Portada antiga

- `art-antic/portada/portada.png`: la portada d'abans de l'art nou (jugador genèric amb el 10). La nova és a `assets/art/manga/fons/portada.png` (original a `assets/art/personatges/illus/portada2.png`).

## Art retirat el 2026-12-15 (no s'usava al joc)

| Carpeta | Què és |
|---|---|
| `art-antic/alpicat-chibi/` | Els personatges chibi pixel art de l'Alpicat (base, cau, celebra, esquena, ganxo, idle, patina, portrait, xut). |
| `art-antic/gifs-previsualitzacio/<equip>/` | Els GIF de previsualització que genera l'estudi de sprites (`export/gif/`); el joc usa només l'atles PNG + JSON. |
| `art-antic/historia-illus/` | Originals de les il·lustracions del mode història; el joc fa servir les versions retallades de `assets/art/historia/fons/` i `imatges/`. |
| `art-antic/manga-fons-origen/` | `logo_original.jpg`, origen del logo. |

Per saber què fa servir de veritat el joc: construir amb `assetsInlineLimit: 0` i comparar els hashos de `assets/` amb els de `dist/assets/`.
