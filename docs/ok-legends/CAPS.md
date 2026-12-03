# Constructor de cares

**Principi:** totes les animacions de jugador són EL MATEIX cos, sense cap. El cap és buit (pell, orelles, ulls, celles, nas, boca) i igual per a tothom, dibuixat en vectors pel joc; a sobre hi van els **cabells** (10 tipus) i la **barba** (4 tipus). Cada jugador només desa el tipus de cabells, el de barba i el color.

## Peces
- `assets/art/manga/cos/sc_<pose>.png` — cossos sense cap (84 poses), generats per `python tools/sprites/cabs.py` a partir de `jugador/`.
- `data/caps.json` — per pose: vista del cap (`tq` tres quarts, `front` de cara, `esq` d'esquena), centre `x,y`, mida `w` i rotació `a` (graus; 0 per defecte, ajustable a mà per poses amb el cap molt inclinat).
- `src/ui/CapsVector.ts` — dibuixa el cap buit, els cabells i la barba (sense Phaser; l'usen el joc i l'editor).
- `data/cares.json` — els 10 tipus de cabells i els 4 de barba (paràmetres), els colors i els jugadors de l'Alpicat amb el seu tipus. Els altres equips (i qui no hi consti) reben una tria aleatòria però estable (`src/ui/Cares.ts`, segons el nom).
- `src/ui/Sprites.ts` (`texturaEquip`) — cos + recolorat de l'equipació + cap.

## L'editor
`npm run dev` i obrir `http://localhost:5173/cares.html` (el port pot canviar). A l'esquerra, sliders de cada tipus de cabells i de barba i els colors; al centre, el cap en 3 vistes i sobre vuit cossos del joc; a la dreta, els jugadors de l'Alpicat (tipus, barba, color, 🎲 aleatori). **Desa** escriu `data/cares.json` (només en desenvolupament); **Descarrega** baixa el JSON si no es pot desar.

## Tipus de cabells (0-9)
Calb · Rapat · Curt · Despentinat · Serrell llarg · Pentinat enrere · Cresta · Afro · Mitja melena · Cua.
## Tipus de barba (0-3)
Sense barba · Barba curta · Barba plena · Bigoti i perilla.

## Pendent
- **Moviments especials:** són els únics lligats a una cara concreta; no s'han tocat.
- Refinar l'estil del cap buit perquè s'acosti més al manga dels cossos (ulls, mandíbula, ombres) i afinar `a` (rotació) per pose.
- La vora de la samarreta del cos sense cap queda una mica esquinçada en alguns primers plans; el coll rodó del cap la tapa en part.
- Es poden esborrar `assets/art/manga/caps/` i `assets/art/manga/jugador_v/` (obsolets, ja no es carreguen).
