# Alpicat — atles per a Phaser

Generat per `spritesheet-studio/tools/batch.ts export all` (no editar a mà).

Per a cada jugador (`arnau`, `pol`, `teo`, `kenneth`, `adam`):

- `<id>.png` + `<id>.json`: atles en format JSON hash. Els fotogrames estan retallats
  (`trimmed`) i cada un porta `pivot` als peus (`y = 488/512`). Els primers plans de
  celebració porten el pivot a baix al mig.
- `<id>_anims.json`: animacions en el format de `this.anims.fromJSON`
  (`<id>_<acció>`, amb `frameRate` i `repeat`).
- `gif/<id>_<acció>.gif`: vista prèvia de cada cicle sobre el color de la pista.

Mida de la font: 256×256 per fotograma (`--scale 0.5` del llenç de 512).

```ts
// preload
this.load.atlas('arnau', 'assets/art/alpicat/export/arnau.png', 'assets/art/alpicat/export/arnau.json');
this.load.animation('arnau_anims', 'assets/art/alpicat/export/arnau_anims.json');
// create
this.add.sprite(x, yPeus, 'arnau').play('arnau_patinar');
```

Animacions dels jugadors de pista: `repos`, `patinar` (A-B-C-B, també per conduir),
`passar`, `xutar`, `defensar`, `caure`, `celebrar` (primer pla).
Porter: `guardia`, `lateral`, `parada`, `celebrar` (primer pla).

La bola no surt als sprites: la dibuixa el joc.
