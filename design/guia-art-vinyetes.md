# Guia d'art curta: vinyetes i cinemàtiques

Referència: `design/analisi-jugabilitat.md` (fase 4). Objectiu: que cada jugada es vegi com una vinyeta de manga esportiu de 16 bits.

1. **El personatge omple la vinyeta**: 60–80 % de l'alçada. Les cares (xutador, porter, golejador) van en primer pla i es retallen sense por.
2. **Fons abstractes amb el color de l'equip**: les franges de cara fan servir la samarreta de l'equip (`colorEquip` a `TopCinematicView`), fosca un 28 %, amb ratlles de velocitat. Cap fons realista quan hi ha una cara.
3. **Moviment sempre**: zoom o desplaçament lent en imatges fixes; ratlles de velocitat alineades amb la direcció real del moviment (mai horitzontals per defecte).
4. **Un sol sprite per acció**: no alternar poses a la vista (l'àrbitre fix, la bola sense contorn blanc; il·luminació per donar contrast).
5. **Durada**: rutina curta (passada ~2 s, regat ~3 s, xut ~4,5 s). Les tècniques amb nom duren més només el primer cop del partit (`data/plans.json`).
6. **Text**: franja d'acció amb el nom de la jugada (atac taronja, entrada vermella, bloqueig blau, marcatge verd); una sola frase del narrador per pla.
7. **Música** (`Sfx.ts`): tema de partit tranquil, tema de perill (últims 15 s, xut o cara a cara) i fanfàrria de gol; volum a `musica_volum`.
8. **Evidència**: cada canvi visual es desa com a captura a `production/qa/evidence/`.
