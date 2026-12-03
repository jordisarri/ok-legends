# Sistema de caps intercanviables

**Principi:** totes les animacions de jugador són EL MATEIX cos per a tothom; només canvia el cap, que el joc enganxa per codi segons la `cara` del jugador (`cara` a `src/data/equips.ts`).

## Peces
- `assets/art/manga/cos/sc_<pose>.png` — cos sense cap (generat; 84 poses).
- `assets/art/manga/caps/cap_<cara>_<vista>.png` — cap de cada cara. Vistes: `tq` (tres quarts), `front` (de cara), `esq` (d'esquena). Cares actuals: 0, 2, 3, 4.
- `data/caps.json` — per pose: vista, centre `x,y`, mida `w` del cabell i rotació `a` (graus, 0 per defecte); per vista: àncora `ax,ay` i mida de referència `w`.
- `tools/sprites/cabs.py [--prova]` — regenera tot a partir de `jugador/` i `jugador_v/` (full de prova a `production/qa/evidence/caps-prova.png`).
- `src/ui/Sprites.ts` (`texturaEquip`): dibuixa el cos, escala el cap al cabell de la pose, el rota (`a`) i recolora l'equipació. Si falta el cap d'una cara en una vista, usa el de la cara 0.

## Afegir una cara
Posar `cap_<n>_tq.png`, `cap_<n>_front.png` i `cap_<n>_esq.png` a `caps/` amb la MATEIXA àncora i proporcions que les existents (mateixa mida de retall) i posar `cara: <n>` al jugador. Les vistes que es poden estalviar: miralls, poses que varien poc i caps que miren amunt o avall.

## Pendent
- **Moviments especials:** són els únics lligats a una cara concreta; no s'han tocat.
- Retocar a mà: l'estripada petita de la samarreta a l'espatlla en algunes poses de cara, i ajustar la rotació `a` de poses amb el cap molt inclinat.
- Generar més cares (ara n'hi ha 4) i, si cal, vistes extra (perfil, cap avall).
