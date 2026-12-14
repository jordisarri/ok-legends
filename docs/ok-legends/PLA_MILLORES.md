# OK Legends — Pla de millores (desembre 2026)

> Sortit de la revisió amb agents (disseny de joc, narrativa, direcció d'art i UX) del 14-12-2026 i de les decisions de
> l'usuari. **Ordre: bloc 1 → 2 → 3 → 4.** Estat: `[ ]` pendent · `[x]` fet.
> **Atenció:** la revisió es va fer primer sobre una còpia antiga (anterior a l'art nou i al mode història). Aquest pla ja
> està adaptat a la versió actual (`docs/DOCUMENTACIO-COMPLETA.md`); cada punt dels blocs 2–4 s'ha de tornar a comprovar
> contra el codi abans de fer-lo, perquè part del que es proposava ja existeix (pistes del rival, pronòstic en %,
> narrador amb context, mode història).

## Restriccions generals
- **Gastar el mínim en imatges noves:** queda poc saldo de Gemini (Nano Banana). Tot el que es pugui fer per codi
  (filtres, colors, text, reaprofitar art existent) es fa per codi. Abans de generar cap imatge, preguntar.
- Les **cinemàtiques llargues es mantenen**, perquè són la gràcia del joc (estil RPG). **No es treuen els clics.**
- Totes les jugades, també les menors (passades i regats), tenen **menú d'acció i cinemàtica**.

---

## Bloc 1 — Ritme
- [x] **Menú immediat amb un rival a tocar.** Si un rival és a menys de `duel_toc_radi` (2,0 m), el menú d'acció salta
  encara que duri la gràcia o el cooldown. Només s'espera un marge mínim, `duel_toc_cool` (0,6 s patinant des de
  l'última jugada), perquè no es reobri al mateix instant. Val per atacar i per defensar.
- [x] **No es treu el menú automàtic prop de la porteria rival:** hi hem de decidir què fem. Es manté tal com era.
- [x] **Botó «▶▶» (discret, sense text)** a la cantonada inferior dreta del visor (teclat: S o Esc). Porta al resultat, que es continua
  veient i es continua fent clic. Un toc normal ja no salta plans: només completa la frase del narrador.
- [ ] **Cadència objectiu:** un moment decisiu cada 8–12 s reals i una cinemàtica llarga (xut, gol o especial) cada
  30–40 s. Cal cronometrar un partit real per validar-ho.
- [x] **Neteja:**
  - `minuts_part` = 25 (regla R7).
  - Fora les targetes: paràmetres `blue_*`/`red_seconds`, `expulsa`, `T.cartes` i la targeta que queia al pla de
    l'àrbitre.
  - Encara queda codi de suspensions i suplents que no fa res (`temporitzadorsTargetes`, `equipPowerPlay`, el suplent
    de banqueta).
- Evidència: `production/qa/evidence/2026-12-14_boto-salta.jpg` i `2026-12-14_menu-rival-a-tocar.jpg`, `2026-12-14_boto-salta-discret.png`.

## Bloc 2 — Estratègia (pedra-paper-tisora)
- [ ] **Menys opcions per menú.** Avui el menú d'atac en pot mostrar 6: Regat, Ganxo, Paret, Passar, Xutar i Xut
  especial. Cal agrupar-les sense treure profunditat.
- [ ] **Equilibrar la taula COUNTER** (`data/accions.json`) com a cicle sense opcions dominants. Cal mesurar-ho amb
  simulació: la revisió antiga apuntava el regat, la fuetada, `k_bloca` i l'entrada com a dominants.
- [ ] **L'especial és una opció més** del menú (no en substitueix cap). Es pot triar quan hi ha prou energia.
- [ ] **Pistes del rival:** ja existeixen (`llegeixRival`, `tell_*`, «Orion prepara: Aguantar?»). Cal revisar-ne la
  fiabilitat per personalitat (Zeno no enganya, Dante sí) i com es veuen al visor.
- [ ] **Decisió tàctica** a l'inici del partit, a la mitja part i després d'encaixar un gol: Pressió alta, Bloc baix o
  Contraatac.
- [ ] **L'energia (FRZ) compta:** les accions bàsiques també en gasten i la FRZ del rival es veu. L'energia es gasta i
  també es recupera durant el partit: aturat o sense pilota, a cada sacada, i s'omple al descans.
- [ ] IA amb patrons llegibles: tendències per jugador i adaptació si repeteixes. Al capítol 6 ja hi ha «el rival
  llegeix les jugades repetides».

## Bloc 3 — Cinemàtiques estil anime dels 80
- [ ] **Pressupost d'efectes:** màxim 1 efecte fort per jugada.
  - Flaix només al gol i a l'especial.
  - Sacsejada i vibració només al gol, al pal i a l'especial.
  - Fora el paquet d'aturada, sacsejada, flaix i vibració de passades i regats.
  - Cal tornar a fer l'inventari d'efectes sobre el codi nou (`TopCinematicView`, `Cam*`, `Plans*`, `Juice`).
- [ ] Gol sense efectes duplicats, xarxa amb *hold* en lloc de tremolor perpetu, halo i fantasmes de la pilota només a
  l'especial, i línies de concentració només als plans clau.
- [ ] **Silenci abans del xut:** 0,4–0,6 s quiet i lleugerament enfosquit.
- [ ] **Filtre cel·lulosa** a tota la cinemàtica: saturació al 70–80 %, negres trencats, blancs crema, gra i vinyeta
  suaus.
- [ ] **Congelat final d'episodi** al gol, i animació limitada amb *holds* a les postures clau.

## Bloc 4 — Història
- [ ] **Narrador amb context:** ja hi ha `ui/Frases.ts` amb variants condicionals. Cal revisar la varietat i afegir una
  frase pròpia per a cada tècnica especial.
- [ ] **Moments clau** (màxim 2–3 per partit, només text i retrat): remuntada, últim minut, estrella cansada, ratxa del
  porter, el rival que llegeix la teva jugada. **Flashback** d'1 s en sèpia abans d'una tècnica especial, reaprofitant
  art existent.
- Mode història «El Torneig de l'Estic de Foc»: ja existeix (8 capítols, novel·la visual, desat a `okl_historia`).
  - S'han de guanyar tots els partits; si en perds un, el repeteixes (ja és així).
  - Pendents: connectar les escenes de derrota que ja estan escrites, i fer playtest humà de la dificultat.
  - L'arc «Copa del Segrià» que es va proposar queda **descartat**.
