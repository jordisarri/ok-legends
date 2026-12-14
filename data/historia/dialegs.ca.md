# Diàlegs del mode història: «El Torneig de l'Estic de Foc»

Font única dels diàlegs (català). El joc llegeix aquest fitxer tal com és (`src/core/GuioParser.ts`): es pot editar a
mà, però respecta el format. Guió: `design/guio-mode-historia.md`. Pla: `production/pla-mode-historia.md`.

## Format

- `## id · Títol | fons: clau | musica: clau` obre una escena. L'`id` és el que cita `data/historia.json`.
  `fons` i `musica` són opcionals (si falten, es manté el de l'escena anterior).
- `NOM (expressió): text` és una línia de diàleg. Expressions: `neutral`, `parla`, `crida`, `sorpresa`, `esforc`,
  `trist` (retrat A, B, C, C, D, D). Sense expressió, `parla`.
- `> text` és narració (sense retrat, en cursiva).
- `[imatge: clau]` mostra una il·lustració a pantalla completa fins al toc següent. `[imatge: -]` la treu.
- `[fons: clau]` canvia el fons a mitja escena. `[musica: clau]` canvia la música.
- `[cine: clau]` reprodueix una cinemàtica especial. `[efecte: flaix|tremolor|fosa]`.
- `? pregunta` obre una decisió; cada opció és `- «text» → NOM (expressió): resposta`. Només canvia la resposta.
- Les línies que comencen per `//` són comentaris i el joc no les mostra. Les seccions `#`/`##` sense ` · ` tampoc.
- Màxim 110 caràcters per línia de text.

## Repartiment

| Nom | Es mostra com | Retrat |
|---|---|---|
| ARNAU | Arnau | `alpicat:arnau` |
| TEO | Teo | `alpicat:teo` |
| POL | Pol | `alpicat:pol` |
| KENNETH | Kenneth | `alpicat:kenneth` |
| ADAM | Adam | `alpicat:adam` |
| ALBERT | Albert | `pers:albert` |
| ALBERT_T | Albert | `tempesta:ciclo` |
| DANTE | Dante | `llista:dante` |
| XAFEC | Xàfec | `comodins:comodi10` |
| TITELLAIRE | El Titellaire | `pers:titellaire` |
| COMENTARISTA | Comentarista | `pers:comentarista` |
| MEGAFONIA | Megafonia | sense retrat |
| DONA | La dona | `pers:laia` |
| LAIA | Laia | `pers:laia` |
| BOIRA | Boira | `tempesta:boira` |
| HOME | Un home gran | `pers:xavier` |
| XAVIER | Xavier | `pers:xavier` |
| GEBRE | Gebre | `tempesta:gebre` |
| LLAMP | Llamp | `tempesta:llamp` |
| TRO | Tro | `tempesta:tro` |
| VETERA | Un veterà | `pers:vetera` |
| MARC | Marc Ònix | `jugador:onix:Marc Ònix` |
| MASCARAT | ??? | `comodins:comodi10` |
| POLICIA | Policia | sense retrat |
| VEU | ??? | sense retrat |

Fons: `club`, `autocar`, `tren`, `avio`, `vestidor`, `hotel`, `pavello_buit`, `infermeria`, `llotja`, `grada`,
`pista_final`, `pavello_nou`. Música: `calma`, `misteri`, `tensio`, `emocio`.
Imatges: `invitacio`, `pagina_llista`, `llista_primera_pagina`, `foto_tempesta`, `foto_tempesta_tallada`,
`estic_llamp`, `ma_titellaire`, `estic_apagat`, `estic_ences`, `foto_epileg`. Cinemàtiques: `cascs`, `estic`.

---

# Pròleg

## proleg · La invitació | fons: club | musica: misteri

> Alpicat. Un pavelló de poble, una nit d'hivern. L'últim entrenament de la temporada.
ARNAU (crida): Una altra! Aquesta la fico per l'escaire, Adam. Mira-la bé.
ADAM (esforc): Fa una hora que dius el mateix.
TEO (neutral): Deixa'l. Quan falla, s'hi queda fins que n'entra una.
POL (parla): Ja són les deu. L'Albert ens farà fora.
KENNETH (neutral): L'Albert no fa fora ningú. Mira, ja ve.
ALBERT (neutral): Nois. Ha arribat això al club. Sense remitent.
[imatge: invitacio]
> Un sobre negre. Un segell de cera vermella amb la forma d'un estic en flames.
POL (sorpresa): És... el segell del Torneig de l'Estic de Foc.
KENNETH (sorpresa): El de la tele? El que juguen els equips de mig món?
ALBERT (parla): «L'Alpicat queda convidat a la fase de qualificació.» Res més. Ni una signatura.
[imatge: -]
TEO (neutral): Ningú no convida un equip de poble a un torneig així.
ARNAU (crida): Doncs ens hi han convidat. Hi anem, no?
ADAM (trist): Ens passaran per sobre. Allà hi juga la Llista Grisa.
ARNAU (parla): Millor. Així veurem de què som capaços.
> L'Albert no diu res. Mira el segell una estona llarga, com si ja l'hagués vist abans.
? Què li diu l'Arnau a l'Albert?
- «Digues que sí, Albert.» → ALBERT (parla): No cal que t'ho digui jo. Ja ho has decidit tu.
- «Tens por, entrenador?» → ALBERT (neutral): Por, no. Memòria. Que és pitjor.
- «Qui ens l'ha enviat?» → ALBERT (neutral): No ho sé. I això és el que m'amoïna.
ALBERT (parla): Recolliu les bosses. Dilluns sortim a les set. Qui faci tard, es queda a Alpicat.
POL (sorpresa): Llavors... és que sí?
ALBERT (neutral): És que sí.
> Quan marxen, l'Albert guarda el sobre en un calaix, al costat d'una caixa de fusta tancada.

---

# Capítol 1 · La sacada

## cap1.cami · Cap al primer pavelló | fons: autocar | musica: calma

> L'autocar del club. Set hores de carretera i una calefacció que només funciona a les files del darrere.
POL (parla): «Fase de qualificació. Partit inaugural contra el Fulgor Carioca.» Som el partit inaugural!
TEO (neutral): Algú ens ha posat el primer perquè tothom ens vegi perdre.
POL (sorpresa): O perquè tothom ens vegi guanyar.
TEO (neutral): Tu llegeixes massa.
KENNETH (parla): El Fulgor ve de Rio. Diuen que juguen ballant. Que ni miren la pilota.
ARNAU (parla): Doncs que ballin. Jo la mirarei per ells.
ADAM (esforc): Arnau, quan perdem no diguis que era culpa meva, eh?
ARNAU (sorpresa): Qui ha dit que perdrem?
> L'Albert, davant, no s'ha girat en tot el viatge. Té la invitació a la mà i passa el dit pel segell.
POL (parla): Albert, qui creus que ens ha convidat?
ALBERT (neutral): Algú que ens ha vist jugar. O algú que vol que juguem.
POL (sorpresa): No és el mateix?
ALBERT (neutral): No, Pol. No és gens el mateix.

## cap1.abans · Vestidor del pavelló inaugural | fons: vestidor | musica: tensio

MEGAFONIA: I a la dreta de la pantalla... l'equip invitat d'aquesta edició: l'Alpicat!
> Uns quants aplaudiments. Algunes rialles. A la grada, gent que no els ha vist mai.
KENNETH (sorpresa): «L'equip invitat.» Sona a «els que hem deixat entrar per pena».
ARNAU (crida): Ja els farem callar.
[fons: grada]
> Dalt de tot, a la zona de les llotges, un noi de gris amb el cabell platí els mira amb un mig somriure.
POL (sorpresa): Aquell és el Dante. El capità de la Llista Grisa.
ARNAU (neutral): ...
TEO (neutral): Arnau. El coneixes?
ARNAU (neutral): Jugàvem junts a l'escola de l'hoquei. Fins que un dia no va tornar.
[fons: vestidor]
ALBERT (parla): Nois. No us diré com jugar. El Fulgor és més ràpid, més tècnic i més feliç que vosaltres.
ADAM (trist): Gràcies, Albert. Molt motivador.
ALBERT (parla): Només una cosa. Aguanteu. Si aguanteu fins al final, ja haureu guanyat alguna cosa.
ARNAU (crida): Jo no he vingut a aguantar. He vingut a guanyar.
ALBERT (neutral): Ja ho sé. Per això t'ho dic a tu el primer.

## cap1.despres · Vestidor, després del Fulgor | fons: vestidor | musica: calma

> L'Arnau entra el primer i llença els guants contra la paret.
ARNAU (crida): Ens han passat per sobre! Ballaven, i nosaltres corríem darrere seu com pollastres!
TEO (neutral): Hem aguantat.
ARNAU (crida): Aguantar no és jugar, Teo!
POL (trist): Arnau, era el primer partit...
ARNAU (crida): I tu, Albert, tan tranquil. Què fas aquí? Sembla que ja saps com acaba.
ALBERT (neutral): Ho he vist abans. Només que ells no ho saben.
ARNAU (sorpresa): Qui són «ells»?
ALBERT (parla): Ja t'ho diré quan toqui.
> Silenci. L'Albert s'ajup i recull els guants de l'Arnau.
ALBERT (parla): Els millors jugadors no són els que no cauen, Arnau. Són els que tornen a la pista l'endemà.
? Què respon l'Arnau?
- «Demà en fico tres.» → ALBERT (parla): Amb un ja em conformo. Però que sigui de l'equip.
- «Perdona, Albert.» → ALBERT (neutral): No m'has de demanar perdó a mi. Mira'ls a ells.
- «...» → ALBERT (neutral): Ja parlaràs quan tinguis alguna cosa a dir. Dutxa't.
> Al passadís, el Dante passa pel costat de l'Arnau sense mirar-lo. Una fulla de paper li cau de la jaqueta.

## cap1.nit · Pavelló buit | fons: pavello_buit | musica: misteri

> Mitjanit. Les llums de guàrdia del pavelló. L'Albert torna per recollir la pissarra.
> Al terra del passadís hi ha un full de paper vell, plegat en quatre.
[imatge: pagina_llista]
> Una llista de noms escrits a mà. Només un es pot llegir bé: «A. Tenas».
[imatge: -]
ALBERT (neutral): Tenas...
> És el seu cognom. Fa trenta anys que ningú no l'escriu enlloc.
ALBERT (trist): Així que encara la teniu.
> Plega el full i se'l guarda a la butxaca interior, a tocar del cor. Apaga el llum.

## cap1.arnau · Arnau | fons: hotel | musica: calma

ARNAU (neutral): No dormo. Cada vegada que tanco els ulls veig el número deu del Fulgor regatejant-me.
ALBERT (parla): Rafinha. Bon jugador. Tu el vas parar dues vegades.
ARNAU (sorpresa): I ell em va passar dotze.
ALBERT (parla): Dues és més que zero. Demà, tres.
ARNAU (neutral): I el Dante? Tu el coneixes, Albert? Ens mirava com si sabés alguna cosa.
ALBERT (neutral): Tothom que porta gris mira així. No t'hi encallis.

## cap1.teo · Teo | fons: hotel | musica: calma

TEO (neutral): Albert. El lateral esquerre del Fulgor sempre entra per dins. Sempre.
ALBERT (parla): Ho has vist al partit?
TEO (neutral): Ho he vist al tercer minut. M'ha costat vint minuts més creure-m'ho.
ALBERT (parla): La propera vegada, creu-te-ho al tercer.
TEO (neutral): D'acord.
> El Teo marxa. És la conversa més llarga que ha tingut amb ningú en tota la setmana.

## cap1.pol · Pol | fons: hotel | musica: calma

POL (parla): He apuntat totes les jugades del Fulgor en una llibreta. Quaranta-dues.
ALBERT (sorpresa): Quaranta-dues?
POL (trist): I no n'he sabut aturar cap. De què serveix saber-les si no ho sé fer?
ALBERT (parla): Saber-les és la meitat. L'altra meitat arriba quan deixes de dubtar.
POL (neutral): I quan deixaré de dubtar?
ALBERT (parla): Quan ningú no t'hi deixi temps.

## cap1.kenneth · Kenneth | fons: hotel | musica: calma

KENNETH (parla): Albert, una pregunta tècnica. Al Brasil esmorzen arròs i mongetes. Creus que és això?
ALBERT (sorpresa): Que és què?
KENNETH (parla): Que corren tant. He demanat arròs i mongetes per demà. El cuiner m'ha mirat malament.
ALBERT (parla): Kenneth, menja el que vulguis, però a la segona part tanca la línia de passada.
KENNETH (neutral): Ho intento. Però és que ballen.
ALBERT (parla): Doncs balla tu també. Però tu, sense pilota.

## cap1.adam · Adam | fons: hotel | musica: calma

ADAM (trist): M'han fet cinc gols. Cinc.
ALBERT (parla): I n'has parat vint-i-tres.
ADAM (sorpresa): Els has comptat?
ALBERT (parla): Sempre compto les parades. Els gols ja els compta el marcador.
ADAM (neutral): Ningú no recorda les parades, Albert.
ALBERT (neutral): Jo sí. I de vegades també ho fa algú altre que no esperes.

---

# Capítol 2 · El tren de jade

## cap2.cami · El tren | fons: tren | musica: calma

> Un tren llarg cap al pavelló de muntanya. Paisatge blanc a les finestres.
> El Teo mira fora. No ha dit res en tres hores.
KENNETH (parla): Teo. Entrepà de truita. L'he fet jo. Bé, l'ha fet la meva mare, però l'he embolicat jo.
TEO (neutral): Gràcies.
KENNETH (parla): Saps que els Dragons de Jade no han perdut la pilota més de vint vegades en cap partit?
TEO (neutral): Ho sé.
KENNETH (sorpresa): Ho saps? Ho he trobat jo, això!
TEO (neutral): Ho deia el diari que llegia el Pol.
KENNETH (parla): ...Torna'm l'entrepà.
> El Teo somriu. Una mica. Per primera vegada en tot el viatge.
TEO (neutral): Kenneth. Si no et toquen la pilota, què fas?
KENNETH (neutral): Esperar. Algú sempre s'equivoca.
TEO (neutral): I si no s'equivoquen?
KENNETH (parla): Llavors els obligues. Però això ja ho saps fer tu.

## cap2.abans · Vestidor dels Dragons | fons: pavello_buit | musica: misteri

> Dues hores abans del partit. El pavelló és buit i el Teo s'entrena sol, plantat a la línia de defensa.
> Un home gran amb xandall verd jade se l'està mirant des de la banda.
VETERA (parla): Noi. Qui t'ha ensenyat a plantar-te així? Amb el pes a la cama de darrere?
TEO (sorpresa): Ningú. Ho faig així i prou.
VETERA (neutral): Defenses com el Tro. Fa trenta anys que no veia ningú plantar-se així.
TEO (neutral): Qui és el Tro?
VETERA (neutral): Pregunta-ho al teu entrenador. Ell ho sap millor que jo.
> L'home se'n va per la porta dels Dragons sense dir res més.
[fons: vestidor]
ALBERT (parla): Els Dragons no us deixaran tocar la pilota. Passen, passen, passen. Fins que us adormiu.
POL (parla): Quaranta-tres passades seguides de mitjana. Ho he comptat.
ALBERT (parla): Doncs nosaltres esperarem a la quaranta-quatre. Teo.
TEO (neutral): Sí.
ALBERT (parla): Aquí ets el que més hi ha de veure. Tu tallaràs. La resta correrem darrere teu.
TEO (sorpresa): Darrere meu?
ALBERT (neutral): Darrere teu. Avui mana la defensa.

## cap2.despres · Vestidor, després dels Dragons | fons: vestidor | musica: calma

POL (crida): Has tallat onze passades, Teo! Onze!
KENNETH (parla): I la fuetada de mitja pista! El porter encara la busca.
ARNAU (parla): No ha estat malament. Per un tanca.
TEO (neutral): Gràcies, Arnau. Per un ala.
> Rialles. L'Albert recull les ampolles. El Teo s'hi acosta quan els altres ja són a les dutxes.
TEO (neutral): Albert. Abans del partit, un veterà dels Dragons m'ha dit que defenso com el Tro.
ALBERT (neutral): ...
TEO (neutral): Qui era el Tro?
ALBERT (neutral): Un jugador. D'un altre temps.
TEO (neutral): El coneixies?
ALBERT (parla): Teo, l'autocar surt a les vuit. Que ningú no es deixi les botes.
> El Teo no insisteix. Però veu com l'Albert es fica un sobre a dins del jersei.

## cap2.nit · Hotel de muntanya | fons: hotel | musica: misteri

> La sala de lectura de l'hotel. Diaris vells en una prestatgeria: trenta anys d'hoquei patins.
> El Teo els repassa un per un. Busca «Tro».
TEO (neutral): Res. Ni un nom. Ni una foto.
> Hi ha un any que falta sencer a la prestatgeria. Només hi ha la tapa de cartró d'un arxivador buit.
> A la tapa, algú hi ha escrit amb llapis: «La final de l'Estic de Foc». I res més.
TEO (neutral): Algú se'ls ha endut.
> El Teo apaga el llum. Per primera vegada, no té son.

## cap2.arnau · Arnau | fons: tren | musica: calma

ARNAU (neutral): El Teo avui ha estat el millor. No li diguis que ho he dit.
ALBERT (parla): Per què no?
ARNAU (sorpresa): Perquè es pensaria que soc simpàtic.
ALBERT (parla): Ets més simpàtic del que vols que es pensi la gent, Arnau.
ARNAU (neutral): Això no és veritat.
ALBERT (parla): Doncs ja t'ho diré quan toqui.
ARNAU (crida): Deixa de dir això!

## cap2.teo · Teo | fons: tren | musica: calma

TEO (neutral): No m'has contestat.
ALBERT (neutral): Ja ho sé.
TEO (neutral): Ho faràs algun dia?
ALBERT (neutral): Sí. Però no avui. Avui has jugat el millor partit de la teva vida i no el vull embrutar.
TEO (neutral): D'acord.
> El Teo torna al seu seient. L'Albert es queda mirant per la finestra fins que es fa fosc.

## cap2.pol · Pol | fons: tren | musica: calma

POL (parla): He comptat les passades dels Dragons. Quatre-centes dotze. N'hem robat trenta-una.
ALBERT (parla): I quantes n'hem perdut nosaltres?
POL (sorpresa): Trenta-quatre.
ALBERT (parla): Doncs hem guanyat el partit amb tres pilotes de menys. Apunta-ho també.
POL (neutral): Per què?
ALBERT (parla): Perquè un dia et caldrà recordar que els números no ho són tot.

## cap2.kenneth · Kenneth | fons: tren | musica: calma

KENNETH (parla): El Teo s'ha menjat el meu entrepà i ha jugat com un animal. Crec que és la truita.
ALBERT (parla): Doncs fes-ne més.
KENNETH (parla): Ja n'he encarregat vint. La meva mare està molt contenta.
ALBERT (neutral): Kenneth, com tens el genoll dret?
KENNETH (sorpresa): Bé. Per què?
ALBERT (neutral): Res. Fes-te'l mirar quan tornem.

## cap2.adam · Adam | fons: tren | musica: calma

ADAM (parla): Avui només m'han fet un gol.
ALBERT (parla): Ja ho he vist.
ADAM (trist): Però ha estat per sota les cames. El més fàcil de tots.
ALBERT (parla): Adam. Quan para el Teo, para tothom. Quan para l'Adam, l'Adam para sol. Ja t'hi acostumaràs.
ADAM (neutral): A quedar-me sol?
ALBERT (neutral): No. A saber que no ho estàs.

---

# Capítol 3 · La nit blanca

## cap3.cami · Una nit sense dormir | fons: hotel | musica: calma

> L'hotel de la fase de grups, al nord. Fa tant de fred que el vidre de la finestra s'ha glaçat per dins.
> Són les tres de la matinada. El Pol i l'Adam no dormen.
POL (neutral): Adam. Estàs despert?
ADAM (neutral): No. Estic morint-me de por en silenci, com cada nit abans d'un partit.
POL (parla): Jo també. Però per una altra cosa.
ADAM (sorpresa): Quina?
POL (trist): Que l'Albert sempre confia en mi. I jo no sé per què. Algun dia s'adonarà que s'equivocava.
ADAM (parla): Pol. Ets l'únic de l'equip que sap on serà la pilota abans que hi sigui.
POL (trist): Saber-ho no és fer-ho.
ADAM (neutral): Doncs a mi em passa el contrari. Ho faig, però no ho sé fins que la tinc a les mans.
POL (parla): Potser hauríem de jugar tots dos en un sol jugador.
ADAM (parla): Seria el porter més lent del món.
> Riuen fluix, per no despertar el Kenneth, que ronca a l'habitació del costat.

## cap3.abans · Vestidor de l'Aurora | fons: vestidor | musica: tensio

ALBERT (parla): L'Aurora Boreal es tanca a baix i surt com un llamp. Si perdeu la pilota a dalt, és gol.
ARNAU (parla): Doncs no la perdré.
ALBERT (neutral): Avui no la portaràs tu, Arnau. Avui la porta el Pol.
POL (sorpresa): Jo?
> L'Albert treu un braçalet de capità de la bossa i el posa al braç del Pol.
ALBERT (parla): Tu veus les jugades abans que ningú. Avui les dirigiràs. Combos, passades, tot.
POL (trist): Albert... i si m'equivoco?
ALBERT (parla): T'equivocaràs. I l'equip et seguirà igualment. Això és ser capità.
ARNAU (neutral): ...
? L'Arnau mira el braçalet. Què diu?
- «Endavant, Pol.» → POL (sorpresa): ...Gràcies, Arnau.
- «Per què ell?» → ALBERT (neutral): Perquè avui la pilota ha de córrer més que tu.
- «No la cagui, capità.» → POL (parla): Ho intentaré. Tu fes-te veure i jo et trobaré.

## cap3.despres · La fotografia | fons: vestidor | musica: misteri

KENNETH (crida): Capità Pol! Capità Pol! Tres combos i una passada que no ha vist ni el porter!
POL (sorpresa): Ha sortit bé... de veritat ha sortit bé?
TEO (neutral): Ha sortit bé.
> Quan els altres se'n van, el Pol es queda a recollir. Darrere d'un armari, una cosa encallada a la paret.
> Una fotografia vella, amb els cantons doblegats.
[imatge: foto_tempesta_tallada]
> Joves amb samarretes negres iguals. Un llamp blanc a l'escut. Somriuen tots.
POL (sorpresa): Què és això...?
> Al darrere, amb lletra rodona: «La Tempesta». I una data de fa trenta anys.
> La foto té una banda esquinçada. Hi falta algú. Al lateral es veu una mà sobre una espatlla, i res més.
[imatge: -]
POL (neutral): Un, dos, tres, quatre... i un que no hi és.
> El del mig, amb el braçalet, té els mateixos ulls que l'Albert.

## cap3.nit · El calaix | fons: hotel | musica: misteri

> L'habitació del Pol. La foto és damunt de la tauleta. L'Adam dorm.
POL (neutral): Si li ensenyo a l'Albert, se l'endurà. I no ens dirà res, com amb el Teo.
> Obre el calaix per guardar-la. S'atura.
POL (neutral): No. Aquesta no es guarda.
> Deixa la foto damunt de la taula, cara amunt. Per primera vegada en tota la setmana, s'adorm de seguida.

## cap3.arnau · Arnau | fons: vestidor | musica: calma

ARNAU (neutral): Ha estat ben jugat, el del Pol. Ho admeto.
ALBERT (parla): Ho admets a mi o li ho diràs a ell?
ARNAU (sorpresa): Tots dos hem de dir les coses a tothom, o què?
ALBERT (parla): Només les bones. Les dolentes ja les diu el marcador.
ARNAU (neutral): ...Li ho diré a l'autocar. Si ningú no m'escolta.

## cap3.teo · Teo | fons: vestidor | musica: calma

TEO (neutral): El Pol té una cosa. No l'ha ensenyat a ningú.
ALBERT (neutral): I tu com ho saps?
TEO (neutral): Perquè fa cara de tenir una cosa.
ALBERT (parla): Doncs quan la vulgui ensenyar, l'ensenyarà. No l'empenyis.
TEO (neutral): No empenyo mai ningú, Albert. Només defenso.

## cap3.pol · Pol | fons: vestidor | musica: calma

POL (parla): Albert, puc quedar-me el braçalet?
ALBERT (sorpresa): Per què?
POL (neutral): No per portar-lo. Per recordar que un dia el vaig portar.
ALBERT (parla): Queda-te'l. I quan dubtis, toca'l.
POL (neutral): Albert... tu vas ser capità, alguna vegada?
ALBERT (neutral): Fa molt de temps. D'un equip que ja no existeix.

## cap3.kenneth · Kenneth | fons: vestidor | musica: calma

KENNETH (parla): He jugat sense que em fes mal el genoll. Gairebé.
ALBERT (neutral): Gairebé?
KENNETH (parla): Només quan freno. I quan giro. I quan respiro molt fort.
ALBERT (neutral): Kenneth.
KENNETH (parla): És broma! És broma. Bé, mig broma. No diguis res als altres.
ALBERT (neutral): No diré res. Però el proper partit serà dur. Molt dur.

## cap3.adam · Adam | fons: vestidor | musica: calma

ADAM (parla): Avui l'Aurora m'ha xutat cinc contraatacs. N'he parat quatre.
ALBERT (parla): El cinquè era impossible.
ADAM (neutral): Ho sé. Però he pensat que el podia parar. Fins a l'últim moment.
ALBERT (parla): Això és nou.
ADAM (sorpresa): Què?
ALBERT (parla): Fins ara pensaves que no en podies parar cap. Fins a l'últim moment.

---

# Capítol 4 · Ferro i foc

## cap4.cami · Bromes a l'autocar | fons: autocar | musica: calma

KENNETH (parla): ...i llavors l'àrbitre em diu: «Això era falta». I jo li dic: «Doncs la pilota no s'ha queixat».
> Rialles a tot l'autocar. Fins i tot el Teo.
POL (parla): Kenneth, d'on treus tants acudits?
KENNETH (parla): D'un llibre. Mil acudits d'hoquei. Me'n queden nou-cents quaranta.
ARNAU (parla): Ens en quedaran sempre massa.
> L'autocar s'atura a la porta del pavelló. El Kenneth baixa l'últim, amb la bossa a l'espatlla.
> En posar el peu a terra, fa una ganyota i camina una mica coix fins a l'entrada. Ningú no el veu.
> Ningú, excepte l'Albert, des del seient del conductor.

## cap4.abans · Vestidor de la Legió | fons: vestidor | musica: tensio

POL (parla): La Legió d'Acer ha fet quaranta faltes en dos partits. Els àrbitres n'han xiulat set.
KENNETH (neutral): Set? Algú els afavoreix.
TEO (neutral): O algú paga.
ALBERT (parla): Aquí el joc serà brut. Molt. Heu de saber caure.
ARNAU (sorpresa): Saber caure?
ALBERT (parla): Caure, aixecar-se, i no tornar el cop. Si torneu el cop, l'àrbitre sí que xiularà. A vosaltres.
KENNETH (parla): Tranquils. Jo soc el pivot. Els cops, cap a mi.
ALBERT (neutral): Kenneth. Si et fa mal, m'ho dius.
KENNETH (parla): No em farà mal res, entrenador. Tinc mil acudits i un genoll de ferro.
> L'Albert no somriu.

## cap4.despres · La infermeria | fons: infermeria | musica: misteri

> La infermeria del pavelló. El Kenneth, al llit, amb gel al genoll. L'equip ha guanyat sense ell.
KENNETH (trist): Quatre contra cinc. I jo aquí, mirant-ho per la tele de la infermeria.
> Algú truca a la porta. Entra una dona amb un abric fosc i una bufanda. No es presenta.
DONA (neutral): Bon partit, el teu. Fins al minut vuit.
KENNETH (sorpresa): Vostè és metgessa?
DONA (neutral): No. Però he vist moltes lesions en aquest pavelló. Més de les que voldria.
KENNETH (neutral): Qui és vostè?
DONA (parla): Algú que sap que no és casualitat que l'Alpicat sigui aquí.
KENNETH (sorpresa): Com que no és casualitat?
DONA (neutral): Les invitacions al Torneig no arriben per correu, noi. Les porta algú. Sempre.
> Deixa un estic vell, de fusta fosca, recolzat a la paret.
[imatge: estic_llamp]
> Al mànec hi ha un llamp gravat amb una navalla, polit per anys de mans.
[imatge: -]
KENNETH (neutral): Aquest estic... d'on l'ha tret?
DONA (neutral): D'un company. El que ningú no va gosar a tornar a nomenar.
KENNETH (neutral): Què vol dir el llamp?
DONA (trist): Que hi ha tempestes que no s'acaben mai.
> Quan el Kenneth torna a mirar la porta, la dona ja no hi és.

## cap4.nit · L'estic | fons: hotel | musica: misteri

> L'habitació. L'equip s'ha reunit al voltant del llit del Kenneth.
POL (sorpresa): Un llamp. Com el de la foto.
TEO (neutral): Quina foto?
> El Pol, finalment, treu la foto de La Tempesta i la deixa al costat de l'estic.
ARNAU (neutral): La Tempesta. Mai no n'he sentit a parlar.
TEO (neutral): Ni als diaris de l'hotel. Algú se'ls ha endut.
ADAM (sorpresa): I el del braçalet... no és l'Albert?
> Silenci. Ningú no ho vol dir en veu alta.
ARNAU (neutral): Demà li ho preguntarem. Tots junts. No ens podrà dir que no.
> L'Arnau agafa l'estic. Li va just a la mà, com si l'haguessin fet per a ell.

## cap4.arnau · Arnau | fons: hotel | musica: calma

ARNAU (neutral): Albert. Si el Kenneth no pot jugar, jo puc fer de pivot.
ALBERT (parla): Tu ets ala, Arnau.
ARNAU (crida): Puc fer el que calgui!
ALBERT (parla): Ja ho sé. Per això ets ala. Allà és on cal que hi siguis.
ARNAU (neutral): Saps que ens amagues alguna cosa, oi? Tots ho sabem.
ALBERT (neutral): Ho sé. I vosaltres sabeu que us ho diré. Quan toqui.

## cap4.teo · Teo | fons: hotel | musica: calma

TEO (neutral): Jugar amb quatre és com defensar amb un forat a la paret.
ALBERT (parla): Doncs avui has tapat el forat tu sol.
TEO (neutral): No. L'he tapat amb el Kenneth al cap. Pensava on hauria estat ell.
ALBERT (parla): Això és el que fa un equip, Teo. Ocupar el lloc de qui falta.
TEO (neutral): I qui ocupava el lloc del Tro, quan ell va faltar?
ALBERT (trist): Ningú. Per això ho vam perdre tot.

## cap4.pol · Pol | fons: hotel | musica: calma

POL (neutral): Albert, he de confessar una cosa. Fa una setmana que tinc una foto teva.
ALBERT (neutral): Ja ho sé.
POL (sorpresa): Ho saps?
ALBERT (neutral): Sé que és al vestidor de l'Aurora des de fa trenta anys. I que algú l'ha fet trobar.
POL (neutral): Llavors... ets tu?
ALBERT (trist): Era jo. Ara no ho sé.

## cap4.kenneth · Kenneth | fons: infermeria | musica: calma

KENNETH (trist): Albert. Tres setmanes, diu el metge.
ALBERT (neutral): Ho sé.
KENNETH (trist): No vull ser el pivot que es va lesionar a la fase de grups.
ALBERT (parla): Seràs el pivot que va tornar. Hi ha gent que espera tota la vida per tornar.
KENNETH (neutral): Tu ho dius per experiència?
ALBERT (neutral): Dic que el gel es fon. Posa-te'n més.

## cap4.adam · Adam | fons: hotel | musica: calma

ADAM (esforc): M'han donat tres cops al casc. A propòsit.
ALBERT (neutral): I n'has parat deu.
ADAM (trist): Tenia por. Molta.
ALBERT (parla): I has parat amb por. Això és més difícil que parar sense.
ADAM (neutral): No m'agrada tenir por.
ALBERT (parla): A ningú no li agrada. Però sense por no hi ha valentia, Adam. Només inconsciència.

---

# Capítol 5 · Sota els pals

## cap5.cami · Calma a l'hotel | fons: hotel | musica: calma

> L'hotel dels quarts. Matinada. L'Adam baixa al vestíbul a buscar un got d'aigua.
> Al sofà hi ha un noi alt amb xandall negre de la Reial Ònix, amb les mans embenades. Marc Ònix.
MARC (neutral): Tu ets el porter de l'Alpicat.
ADAM (sorpresa): Sí. Bé. Més o menys.
MARC (parla): Et vaig veure contra la Legió. Paraves amb els ulls tancats a l'últim moment.
ADAM (trist): Tinc por. Els tanco perquè tinc por.
MARC (neutral): No. Els tanques perquè ja saps on anirà la pilota. Ho he estudiat.
ADAM (sorpresa): M'has estudiat a mi?
MARC (parla): El meu entrenador diu que només un porter parava així. Un tal Gebre.
ADAM (neutral): No el conec.
MARC (neutral): Ningú no el coneix. Va desaparèixer fa trenta anys. Amb un equip que es deia La Tempesta.
> L'Adam deixa el got a la taula. L'aigua tremola.
MARC (parla): Demà intentaré parar-ho tot. Tu fes el mateix. Que guanyi el millor porter.

## cap5.abans · Vestidor de l'Ònix | fons: vestidor | musica: tensio

POL (parla): La Reial Ònix ha encaixat dos gols en tot el torneig. Dos.
ARNAU (parla): Doncs avui en farem tres.
ALBERT (parla): Avui no es guanya a dalt. Es guanya a baix. Adam.
ADAM (trist): Ho sé. Si m'en fan un, perdem.
ALBERT (parla): Para com si no hi hagués res a perdre.
ADAM (sorpresa): Però sí que hi ha alguna cosa a perdre.
ALBERT (neutral): Tu ho saps. La pilota, no. Que no ho noti.
KENNETH (parla): I jo des de la grada faré soroll per tres. Que el genoll no em deixa jugar, però la boca sí.

## cap5.despres · L'aplaudiment | fons: grada | musica: emocio

> Últim minut. Penal per a la Reial Ònix. El seu capità contra l'Adam.
> L'Adam no tanca els ulls. Veu el canell del jugador, l'espatlla, el pes a la cama.
> S'estira. La pilota li toca la punta de l'estic i surt per sobre del travesser.
TEO (crida): ADAM!
> L'equip li salta a sobre. Mig pavelló crida. L'altre mig calla.
> A la grada, un home gran amb jaqueta d'hivern s'ha aixecat sol. Aplaudeix a poc a poc.
HOME (neutral): ...
ADAM (sorpresa): Qui és aquell?
POL (neutral): No ho sé. Fa tot el partit que mira només la porteria.
> Quan l'Adam torna a mirar, la cadira és buida.
[fons: vestidor]
MARC (parla): Adam. Bona parada.
ADAM (parla): La teva també. La del minut deu. Encara no sé com l'has treta.
MARC (neutral): El meu entrenador m'ha dit que et doni això. Diu que és d'un porter que coneixia.
> Un guant de porter vell, gastat, amb un floc de neu brodat al canell.

## cap5.nit · La pàgina | fons: vestidor | musica: misteri

> El vestidor, ja buit. L'Arnau torna a buscar la bossa.
> Damunt del banc hi ha un full de paper vell. La mateixa lletra que el de la primera nit.
[imatge: pagina_llista]
> Cinc noms. Escrits amb tinta negra, a mà, un sota l'altre.
> «Teo. Pol. Kenneth. Adam.» I, subratllat dues vegades: «Arnau».
[imatge: -]
ARNAU (sorpresa): Què és això...?
> Al peu de la pàgina, una frase: «Llistats. Pendent de decisió.»
ARNAU (crida): ALBERT!
> Ningú no contesta. Al passadís, unes passes que s'allunyen.

## cap5.arnau · Arnau | fons: vestidor | musica: misteri

ARNAU (crida): Per què el meu nom està subratllat, Albert? Per què jo?
ALBERT (trist): ...
ARNAU (crida): Ets tu, oi? A la foto. El del braçalet. Era La Tempesta i ets tu!
ALBERT (neutral): Sí.
ARNAU (sorpresa): ...Sí?
ALBERT (trist): Sí. I la resta t'ho explicaré. Però no aquí, i no avui. T'ho prometo.

## cap5.teo · Teo | fons: vestidor | musica: calma

TEO (neutral): El meu nom és en una llista.
ALBERT (neutral): Ho sé.
TEO (neutral): Què vol dir «llistats»?
ALBERT (neutral): Que algú us ha mirat i ha decidit que valeu alguna cosa. I que això li fa por.
TEO (neutral): A qui?
ALBERT (neutral): A algú que mai no ha jugat per jugar.

## cap5.pol · Pol | fons: vestidor | musica: calma

POL (parla): He comparat la lletra de la pàgina amb la del «A. Tenas». És la mateixa mà.
ALBERT (sorpresa): Com saps això del «A. Tenas»?
POL (trist): T'ho vam veure guardar, la primera nit. L'Adam no podia dormir i mirava per la finestra.
ALBERT (neutral): Sou més llestos del que em pensava.
POL (neutral): Tu ens has entrenat.
ALBERT (parla): Doncs ja no puc amagar-vos res. És culpa meva.

## cap5.kenneth · Kenneth | fons: vestidor | musica: calma

KENNETH (parla): Albert. He tornat a patinar. Una mica. Fa mal, però patino.
ALBERT (parla): La setmana que ve, semifinal. Contra la Llista Grisa.
KENNETH (neutral): Hi seré.
ALBERT (neutral): No t'ho demano.
KENNETH (neutral): Ja ho sé. Per això hi seré.

## cap5.adam · Adam | fons: vestidor | musica: emocio

ADAM (parla): Aquest guant... té un floc de neu brodat.
ALBERT (sorpresa): ...On l'has tret?
ADAM (neutral): Me l'ha donat el porter de l'Ònix. Diu que és d'un porter que el seu entrenador coneixia.
ALBERT (trist): El Gebre. Paraves com ell, avui. Igual.
ADAM (sorpresa): El coneixies?
ALBERT (neutral): Era el meu porter. Guarda'l bé, Adam. Algú el voldrà tornar a veure.

---

# Capítol 6 · La Llista Grisa

## cap6.cami · L'autocar s'atura | fons: autocar | musica: tensio

ARNAU (crida): No, Pol! Si me la passes a mi, marco! Com sempre!
POL (crida): Com sempre, no! Contra l'Ònix vam guanyar perquè vam defensar!
TEO (neutral): Callem.
ARNAU (crida): Tu calla, que no dius res en tot el dia!
KENNETH (trist): Nois, si us plau...
ADAM (trist): Ens passaran per sobre. La Llista Grisa ho sap tot de nosaltres. Tenen fins i tot els nostres noms.
POL (crida): Precisament per això no podem jugar com sempre, Arnau!
> L'autocar frena de cop al voral. L'Albert apaga el motor.
ALBERT (neutral): Baixeu.
ARNAU (sorpresa): Què?
ALBERT (crida): Baixeu de l'autocar. Tots. Ara.
> Una carretera de muntanya. Fred. Ningú no gosa dir res.
ALBERT (parla): Caminarem fins al pavelló. Quatre quilòmetres. Junts. I quan arribem, ja haureu parlat.

## cap6.abans · Sense pilota | fons: pavello_buit | musica: tensio

> El pavelló de la semifinal, dues hores abans. L'Albert ha tancat les portes per dins.
ALBERT (parla): Avui no fareu servir la pilota per escalfar.
ARNAU (sorpresa): Sense pilota?
ALBERT (parla): La Llista Grisa ha llegit tots els nostres partits. Saben on passa el Pol. On xuta l'Arnau.
ALBERT (parla): Saben com defensa el Teo, quan para l'Adam. Saben fins i tot l'acudit del Kenneth.
KENNETH (sorpresa): Tots mil?
ALBERT (parla): L'única cosa que no saben és la que encara no heu fet. Mireu-vos.
> Es miren. Patinen sense pilota, un minut, dos, deu. Passen sense res. Es busquen.
> L'Arnau aixeca el cap i el Pol ja hi és. El Teo fa un pas i l'Adam ja ha sortit.
POL (sorpresa): Ho... notes?
ARNAU (neutral): Sí.
ALBERT (parla): Això és l'esperit d'equip. No ho trobareu en cap informe. Avui no juga ningú sol.
[fons: llotja]
> Dalt de tot, darrere d'un vidre fosc, una mà amb guant blanc passa les pàgines d'un llibre negre.
[imatge: ma_titellaire]
VEU: Alpicat. Arnau. Ala esquerra. Xuta creuat quan està cansat. Sempre.
[imatge: -]

## cap6.despres · Junts | fons: vestidor | musica: emocio

> Per primera vegada en tot el torneig, el vestidor fa soroll de veritat.
KENNETH (crida): Ho han vist? Han vist la cara del Dante quan li hem fet el combo?
TEO (parla): No sabien què fer. Per primera vegada.
POL (parla): Cap de les jugades estava a cap informe. Les hem inventat sobre la marxa!
ADAM (parla): Arnau, m'has passat la pilota a mi. A mi! Per sortir jugant!
ARNAU (parla): Eres l'únic que estava sol.
> I riuen. Tots. Fins i tot el Teo, que riu tan fort que acaba tossint.
> L'Albert se'ls mira des de la porta.
ALBERT (parla): Així jugàvem nosaltres.
ARNAU (sorpresa): Qui, «nosaltres»?
ALBERT (parla): Ja ho sabeu.
[fons: grada]
> Al passadís de les llotges, el Dante puja les escales. L'han cridat de dalt.
> Al cap d'uns minuts, en baixa. Sense la jaqueta grisa. Sense el braçalet. Amb la mirada perduda.
ARNAU (neutral): Dante...
DANTE (neutral): No diguis res, Arnau. M'acaben d'esborrar.
ARNAU (sorpresa): Esborrar?
DANTE (trist): De la Llista. Ja no existeixo. Demà ningú no recordarà que vaig jugar aquí.
DANTE (neutral): El teu nom estava subratllat, saps? Feia anys que el veia, a la primera pàgina que em van ensenyar.
> Se'n va sense girar-se.

## cap6.nit · La caixa | fons: hotel | musica: misteri

> L'habitació de l'Albert. L'equip truca a la porta. Tots cinc.
ARNAU (neutral): Albert. Ja n'hi ha prou. Ho volem saber.
> L'Albert, sorprès, deixa caure una caixa de fusta. S'obre contra el terra.
> Dins, una fotografia. La mateixa que va trobar el Pol. Però aquesta és sencera.
[imatge: foto_tempesta]
> Cinc joves. Al mig, l'Albert, amb el braçalet. Al seu costat, un noi amb el cabell despentinat.
> El noi que faltava. Té el somriure de l'Arnau.
[imatge: -]
POL (sorpresa): Arnau... s'assembla a tu.
ARNAU (neutral): ...Qui és?
ALBERT (trist): El Llamp. L'estrella de La Tempesta.
ALBERT (trist): Demà juguem la final, Arnau. Abans del partit t'ho explicaré tot. Ho juro.

## cap6.arnau · Arnau | fons: hotel | musica: misteri

ARNAU (neutral): El Dante deia que veia el meu nom a la primera pàgina que li van ensenyar.
ALBERT (neutral): Ho sé.
ARNAU (crida): Per què jo? Jo no he fet res! Jo només he jugat a Alpicat!
ALBERT (trist): No has fet res tu, Arnau. Tu només ets fill de qui ets.
ARNAU (sorpresa): ...
ALBERT (neutral): Demà. T'ho he promès.

## cap6.teo · Teo | fons: hotel | musica: calma

TEO (neutral): El Dante ens ha mirat com a amics. Abans de marxar.
ALBERT (neutral): El Dante ha estat sol molt de temps. Com tu, abans d'aquest equip.
TEO (neutral): Jo no estava sol.
ALBERT (parla): No. Però no parlaves amb ningú. Avui has rigut tan fort que has tossit.
TEO (neutral): ...Era la truita del Kenneth.

## cap6.pol · Pol | fons: hotel | musica: calma

POL (parla): Al final, cap de les jugades que vam fer era a la meva llibreta.
ALBERT (parla): I has guanyat igualment.
POL (parla): He decidit que deixo d'apuntar-les.
ALBERT (sorpresa): Totes?
POL (parla): Les nostres. Les dels rivals les continuo apuntant. No soc boig.

## cap6.kenneth · Kenneth | fons: hotel | musica: calma

KENNETH (parla): He jugat tot el partit. El genoll ha aguantat.
ALBERT (parla): Has jugat diferent. Menys cops i més cap.
KENNETH (neutral): Perquè el genoll no em deixa fer cops. Al final, la lesió m'ha fet millor pivot.
ALBERT (parla): Totes les lesions ensenyen alguna cosa. Algunes tarden trenta anys.
KENNETH (neutral): Tu parles d'una altra lesió, oi?
ALBERT (trist): Parlo d'una que encara no s'ha curat.

## cap6.adam · Adam | fons: hotel | musica: calma

ADAM (parla): Albert. Ara ja no tinc tanta por.
ALBERT (sorpresa): No?
ADAM (parla): Avui, quan sortien al contraatac, sabia que el Teo hi seria. I el Kenneth. I tots.
ALBERT (parla): Doncs ja ho has entès. La por no se'n va. Però ja no la portes sol.
ADAM (neutral): Saps qui hi haurà a la final?
ALBERT (neutral): Encara no. I tinc la sensació que no m'agradarà.

---

# Capítol 7 · La final emmascarada

## cap7.cami · La història de l'Albert | fons: autocar | musica: misteri

> L'autocar cap a la final. Silenci. Ningú no ha dormit.
ALBERT (neutral): Fa trenta anys, cinc nois d'un poble com el nostre van rebre una invitació. Sense remitent.
ALBERT (neutral): Es deien La Tempesta. Cicló, Llamp, Tro, Boira i Gebre. El Cicló era jo.
ALBERT (parla): Ningú no esperava res d'ells. I van arribar a la final. I la van guanyar. I van encendre l'Estic.
POL (sorpresa): Vau encendre l'Estic de Foc?
ALBERT (trist): I aquella mateixa nit ho vam perdre tot.
ARNAU (neutral): Per què?
ALBERT (neutral): Encara no. Primer, la final. Us he dit que us ho explicaria tot. Ho faré. Però després.
ARNAU (crida): Albert!
ALBERT (parla): Perquè si t'ho dic ara, Arnau, no podràs jugar. I avui has de jugar.

## cap7.abans · L'equip sense nom | fons: grada | musica: tensio

MEGAFONIA: Final del Torneig de l'Estic de Foc! Alpicat... contra l'equip inscrit pel president de la Llista!
> Al centre de la pista, cinc jugadors de negre. Casc negre i passamuntanyes negre. Només s'hi veuen els ulls.
> No han dit cap nom. No han fet cap entrevista. Ningú no sap d'on venen.
KENNETH (sorpresa): Qui són aquests?
MASCARAT (neutral): ...
> Escalfen. Un passa la pilota sense mirar. Un altre la rep d'esquena. El porter no es mou: ja hi és.
> L'Albert es queda blanc.
ALBERT (sorpresa): No...
ARNAU (sorpresa): Albert? Què passa?
ALBERT (neutral): Aquesta passada. Aquesta manera de girar. Només un equip jugava així.
TEO (neutral): La Tempesta.
ALBERT (trist): No són ells. No poden ser ells. Ells no...
> Un dels emmascarats, el més jove, s'atura al cercle central. Mira l'Arnau. Els ulls són vermells.
XAFEC (neutral): ...
ARNAU (sorpresa): Aquells ulls...
ALBERT (parla): Nois. Escolteu-me. Jugueu contra ells com si fossin els millors del món.
ALBERT (trist): Perquè ho són.

## cap7.despres · Les màscares | fons: pista_final | musica: emocio

> L'Alpicat ha guanyat la final. El pavelló crida. Però ningú de l'Alpicat no celebra.
> Els cinc emmascarats s'han quedat al cercle central. Quiets.
[cine: cascs]
> Es treuen els cascs. Es treuen els passamuntanyes. Un per un.
TRO (neutral): Trenta anys, Cicló.
BOIRA (trist): Albert...
GEBRE (neutral): Hola, capità.
XAFEC (neutral): ...
> L'últim és el més jove. Cabell platí. Ulls vermells. Una cicatriu a la galta.
ARNAU (sorpresa): Dante!
DANTE (trist): Em van dir que si no jugava, esborrarien també el meu pare. No sabia que era al meu costat.
TRO (trist): Ni jo que el número set era el meu fill, fins al descans.
> L'últim emmascarat no es mou. Té el casc a la mà i el passamuntanyes a mig treure.
> L'Arnau el mira. Té el seu somriure. Té les seves mans.
LLAMP (trist): Arnau.
ARNAU (sorpresa): ...Pare?
[efecte: flaix]
> Ningú no diu res durant molt de temps.
ALBERT (trist): Vam guanyar l'Estic de Foc. I aquella mateixa nit vam perdre tot el que teníem.
ALBERT (neutral): El Titellaire ens va oferir contractes. A cada un, en un club diferent, a l'altra punta del món.
ALBERT (trist): Era la manera de trencar-nos. Tots vam dir que sí. Tots, menys un.
ARNAU (neutral): I el meu pare...?
ALBERT (trist): Va ser l'únic que va dir que no. Per això el van esborrar.
LLAMP (trist): Em van dir que si tornava a jugar, et passaria a tu. Tenies un any. Vaig callar trenta.
ARNAU (crida): I ara? Per què ara?
LLAMP (neutral): Perquè ara ja et tenien a la llista. Callar ja no et protegia.
BOIRA (neutral): I perquè algú va enviar una invitació a Alpicat.
KENNETH (sorpresa): Vostè! La dona de la infermeria!
BOIRA (parla): Laia. La Boira. Vaig ser jo. Feia anys que us mirava jugar. Calia que l'Albert tornés.
ADAM (sorpresa): I vostè... és l'home de la grada.
GEBRE (parla): Xavier. Bona parada, la del penal. Paraves com jo. Igual.
ALBERT (trist): Laia. Xavier. Tro. Llamp. Us he trobat tant a faltar.

## cap7.nit · El Repte del Foc | fons: llotja | musica: tensio

> Els llums de la llotja s'encenen. Darrere del vidre, una silueta. Un vestit gris. Uns guants blancs.
TITELLAIRE (parla): Felicitats, Alpicat. Campions del Torneig de l'Estic de Foc.
TITELLAIRE (parla): Però la tradició és la tradició. El campió ha de jugar el Repte del Foc.
TITELLAIRE (parla): Contra l'últim equip que va encendre l'Estic. Fa trenta anys.
> La silueta s'inclina cap al micròfon.
TITELLAIRE (crida): La Tempesta. Completa. Per primera vegada en trenta anys. Demà a les nou.
TITELLAIRE (neutral): Si l'Alpicat perd, tots cinc seran esborrats. Si la Tempesta perd... ja ho veurem.
> Els llums s'apaguen. Al centre de la pista, l'Albert mira la samarreta negra que li ha donat el Tro.
ALBERT (neutral): Ha esperat trenta anys per això. Que ens destruïm entre nosaltres.
ARNAU (neutral): Albert. Que no ens guanyi ell.

## cap7.arnau · Arnau | fons: pavello_buit | musica: emocio

ARNAU (neutral): He parlat amb ell una hora. Amb el meu pare.
ALBERT (neutral): I?
ARNAU (sorpresa): No sé què dir-li. No sé com es parla amb un pare. Mai no n'he tingut.
ALBERT (parla): Doncs passa-li la pilota. Ell en sabrà més que de paraules.
ARNAU (neutral): Tu em vas recollir per ell, oi? Al club. Quan era petit.
ALBERT (trist): No. Et vaig recollir per tu. Però sí, també per ell.

## cap7.teo · Teo | fons: pavello_buit | musica: calma

TEO (neutral): El Tro. El que defensava com jo.
ALBERT (parla): És el pare del Dante. Ho has vist.
TEO (neutral): M'ha dit que planto el pes a la cama de darrere. Que és el que ell feia.
ALBERT (parla): I què més t'ha dit?
TEO (neutral): Res. És com jo. Però m'ha fet un copet a l'espatlla. Crec que és molt, per a ell.

## cap7.pol · Pol | fons: pavello_buit | musica: calma

POL (parla): Ja ho entenc tot. La foto, el llamp, la pàgina, el guant. Tot encaixa.
ALBERT (parla): Ho has encaixat tu. Feia setmanes que ho sabies.
POL (neutral): No. Ho intuïa. Dubtava.
ALBERT (parla): I ara?
POL (parla): Ara no. Demà juguem contra vosaltres, Albert. I us guanyarem.

## cap7.kenneth · Kenneth | fons: pavello_buit | musica: calma

KENNETH (sorpresa): La dona de la infermeria era una llegenda. I jo li vaig preguntar si era metgessa.
ALBERT (parla): Ella ho va trobar molt divertit. M'ho ha dit.
KENNETH (parla): Albert, puc demanar-li un autògraf? O és estrany?
ALBERT (parla): És molt estrany. Fes-ho igualment.
KENNETH (parla): Me'n queden nou-cents trenta acudits. Li'n explicaré un.

## cap7.adam · Adam | fons: pavello_buit | musica: calma

ADAM (sorpresa): El Gebre era a la grada. Aplaudint-me. I jo no sabia qui era.
ALBERT (parla): Ell sí que sabia qui eres tu.
ADAM (neutral): M'ha dit que demà no em deixarà ni un gol fàcil. Que ho fa per respecte.
ALBERT (parla): És la manera del Xavier de dir-te que t'estima.
ADAM (trist): Doncs fa molta por, la seva manera.

---

# Capítol 8 · L'Estic de Foc

## cap8.cami · La nit abans | fons: pavello_buit | musica: calma

> Mitjanit. El pavelló de la final, buit. L'Arnau xuta pilotes contra una porteria sense porter.
DANTE (neutral): Xutes creuat quan estàs cansat. Sempre.
ARNAU (sorpresa): Dante. Com ho saps?
DANTE (parla): Ho deia el llibre del Titellaire. Me'l vaig haver d'aprendre de memòria.
DANTE (neutral): També sé com juguen ells. El meu pare em va ensenyar. El teu, a tu, no. Doncs t'ho dic jo.
ARNAU (neutral): Per què?
DANTE (parla): Perquè m'han esborrat i ja no tinc res a perdre. I perquè tu ets l'únic que mai no em va oblidar.
> Passen la nit a la pista. El Dante li ensenya el gir de la Boira, el bloqueig del Tro, la sortida del Gebre.
DANTE (neutral): I el Llamp... al Llamp no el pot llegir ningú. Ni el seu fill.
ARNAU (parla): Doncs no el llegiré. El jugaré.

## cap8.abans · La pissarra en blanc | fons: vestidor | musica: tensio

> El vestidor de l'Alpicat. L'Albert entra amb la jaqueta d'entrenador. Els mira un a un.
ALBERT (neutral): El Repte s'ha de jugar. I només té sentit si guanyeu de debò.
> Es treu la jaqueta. A sota porta la samarreta negra amb el llamp blanc.
ALBERT (trist): Avui no seré el vostre entrenador. Avui soc el Cicló.
ADAM (sorpresa): Ens deixes sols?
ALBERT (parla): No us deixo sols. Us deixo junts. Que és diferent.
> L'Albert esborra la pissarra. La deixa en blanc. I se'n va cap al vestidor de La Tempesta.
> L'equip mira la pissarra. Ningú no s'hi acosta.
KENNETH (neutral): I ara qui ens diu què hem de fer?
POL (neutral): Arnau. Tu ets el capità.
> L'Arnau agafa el retolador. S'està molta estona davant la pissarra.
? Què escriu l'Arnau?
- «Guanyem» → POL (parla): Guanyem? Això ja ho sabem, Arnau. Escriu el que no sabem.
- «Pare» → TEO (neutral): Avui no, Arnau. Avui som nosaltres.
- «Junts» → TEO (neutral): Junts.
> Al final, a la pissarra només hi queda una paraula: «Junts».
ARNAU (parla): Nois. L'Albert ens ho ha ensenyat tot. Avui li ensenyarem que ho hem après.

## cap8.despres · L'Estic de Foc | fons: pista_final | musica: emocio

> El marcador final. L'Alpicat ha guanyat el Repte del Foc.
> La Tempesta s'atura al mig de la pista. El Cicló, el Llamp, el Tro, la Boira, el Gebre. Somriuen.
ALBERT_T (parla): Ben jugat, capità.
LLAMP (parla): Ben jugat, fill.
[cine: estic]
> L'Arnau agafa l'Estic de Foc. La flama neix de la punta i puja pel mànec. No crema.
COMENTARISTA (crida): L'Estic de Foc s'encén per primera vegada en trenta anys!
MEGAFONIA: Segons la tradició, qui encén l'Estic ha de revelar un secret davant de tothom.
> L'Arnau s'acosta al micròfon. Treu de la bossa unes quantes pàgines velles i arrugades.
ARNAU (parla): Aquest és el meu secret. No és meu. És de tots.
ARNAU (parla): Cada rival que ens ha fet mal ha deixat caure una pàgina. Les he guardat totes.
[imatge: pagina_llista]
ARNAU (crida): La Llista. Noms de jugadors que algú ha decidit esborrar. Durant trenta anys.
[imatge: -]
> El pavelló, ple, calla. Les càmeres giren cap a la llotja. La silueta s'aixeca per marxar.
POLICIA: Senyor Marcel Voss. Ens haurà d'acompanyar.
TITELLAIRE (crida): Aquest nom no significa res! Ningú no recorda aquest nom!
> L'Arnau obre la Llista per la primera pàgina. A dalt de tot, un nom ratllat moltes vegades.
[imatge: llista_primera_pagina]
ARNAU (neutral): «Marcel Voss.» El primer esborrat. Ell.
[imatge: -]
DANTE (neutral): Per això mai no va jugar el Repte. Si encenia l'Estic, ho havia de confessar.
TITELLAIRE (trist): ...
> La policia se l'emporta. Ningú no el mira marxar.

## cap8.nit · Al cercle central | fons: pista_final | musica: emocio

> Tothom ha marxat. Les llums de guàrdia. L'Estic de Foc crema suaument al pedestal.
> L'Arnau i el Llamp, al mig de la pista. No diuen res. Al final, s'abracen.
LLAMP (trist): Trenta anys. Et devia trenta anys.
ARNAU (neutral): Me'ls pagaràs a poc a poc. Ensenya'm aquell gir.
LLAMP (parla): Quin?
ARNAU (parla): El que no pot llegir ningú. Ni el teu fill.
> Des del cercle central, l'Albert se'ls mira. Encara porta la samarreta negra.
TEO (neutral): Albert. Tornaràs a ser el nostre entrenador?
ALBERT (parla): Algú us ha de dir que aguanteu.
POL (parla): I la samarreta?
ALBERT (parla): Aquesta ja no me la trec.

## cap8.arnau · Arnau | fons: pista_final | musica: emocio

ARNAU (neutral): Albert. Gràcies.
ALBERT (sorpresa): Per què?
ARNAU (neutral): Per haver-me dit les coses quan tocava. Encara que em fessis tornar boig.
ALBERT (parla): Ja t'ho vaig dir el primer dia.
ARNAU (parla): Els millors jugadors no són els que no cauen.
ALBERT (parla): Són els que tornen a la pista l'endemà. I tu has tornat cada dia.

## cap8.teo · Teo | fons: pista_final | musica: calma

TEO (neutral): Albert. El Tro m'ha dit que vol entrenar amb mi. Dos cops per setmana.
ALBERT (parla): Doncs aprendràs a plantar-te encara més bé.
TEO (neutral): I m'ha explicat qui era el Tro. Era ell. Ja ho sabia, però m'ho ha explicat igualment.
ALBERT (parla): Volia dir-t'ho ell. Feia trenta anys que ningú no li preguntava.
TEO (neutral): Ara li preguntaré cada setmana.

## cap8.pol · Pol | fons: pista_final | musica: calma

POL (parla): Albert, he tornat a obrir la llibreta. Per apuntar-hi una jugada nostra.
ALBERT (sorpresa): No havies dit que ja no les apuntaves?
POL (parla): Només aquesta. La del gol final. La vull recordar per sempre.
ALBERT (parla): Com es diu?
POL (parla): «Junts».

## cap8.kenneth · Kenneth | fons: pista_final | musica: calma

KENNETH (parla): He explicat un acudit a la Boira. Ha rigut.
ALBERT (parla): La Laia riu poc. És un èxit.
KENNETH (parla): Me'n queden nou-cents vint-i-nou. Ja sé on els aniré gastant.
ALBERT (parla): Kenneth. Gràcies per tornar.
KENNETH (neutral): El genoll no em va deixar escollir. Però el cap sí. I el cap volia tornar.

## cap8.adam · Adam | fons: pista_final | musica: emocio

ADAM (parla): Li he tornat el guant al Gebre.
ALBERT (parla): I què t'ha dit?
ADAM (parla): Que me'l quedi. Que ara és meu. Que ell ja en té prou amb haver-me vist parar.
ALBERT (parla): Doncs ara ja ho saps, Adam. Algú et mirava, des del principi.
ADAM (neutral): Tu.
ALBERT (parla): Jo. I molta més gent de la que et penses.

---

# Epíleg

## epileg · Un any després | fons: pavello_nou | musica: emocio

> Un any després. Alpicat. Un pavelló nou, encara amb olor de pintura.
> A la façana, en lletres grans: «PAVELLÓ LA TEMPESTA».
ALBERT (parla): Una altra, Arnau. Per l'escaire.
ARNAU (parla): Fa una hora que dius el mateix, entrenador.
> El Llamp li corregeix la posició del canell. Al costat, el Dante, amb la samarreta de l'Alpicat.
DANTE (parla): Creuat, no. Encara xutes creuat quan estàs cansat.
LLAMP (parla): Té raó. Escolta'l. Ell ha llegit el llibre.
> El Teo i el Tro, a la defensa, sense dir-se res, plantats igual. El Kenneth explica un acudit a la Boira.
> El Gebre, darrere la porteria, li diu alguna cosa a l'Adam a cau d'orella. L'Adam assenteix.
> Al vestidor, a la paret, la foto de La Tempesta, sencera. I al costat, una altra.
[imatge: foto_epileg]
> Cinc joves amb samarretes de l'Alpicat. Al mig, l'Estic de Foc, encès.
[imatge: -]
ALBERT (parla): Nois. Ha arribat això al club.
POL (sorpresa): Una altra invitació?
ALBERT (parla): No. Una carta d'un equip de poble. Volen saber si els entrenarem.
ARNAU (parla): I què els diem?
ALBERT (parla): Que aguantin.
> FI.

---

# Derrota

## derrota · Un altre cop | fons: vestidor | musica: calma

TEO (trist): Ens han passat per sobre.
ALBERT (neutral): No. Ens han llegit. Que no és el mateix.
POL (trist): I ara què?
ALBERT (parla): Ara bevem aigua, ens lliguem bé els patins i hi tornem. Variant més. Que no sàpiguen mai què farem.
ALBERT (neutral): Un altre cop.

## derrota_cap8 · Un altre cop | fons: vestidor | musica: calma

POL (trist): Era la final...
ARNAU (neutral): Encara ho és. Ningú ha apagat els llums.
TEO (neutral): Sense entrenador, i ara sense marcador a favor.
ARNAU (parla): Llavors, com sempre. Pressió quan toca, paciència quan toca.
ARNAU (neutral): Un altre cop. Junts.
