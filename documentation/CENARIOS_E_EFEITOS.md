# Cenários, câmera e efeitos

## 1. Cenários (`environments/`)

Cada cenário é uma fábrica: `create(params)` pré-compila geometria (prédios, janelas,
arcos, cabos) uma única vez e devolve `{ id, name, groundY, draw(ctx, {cam, t}) }`.
Toda a aleatoriedade usa semente — o cenário é idêntico em qualquer quadro e em
qualquer renderizador.

### Camadas e paralaxe

O helper `layer(ctx, cam, p)` aplica a transformação da camada:

```
tela = (ponto − centro)·z + centro + deslocamento,   z = 1 + (zoom − 1)·p
```

`p = 0` → infinitamente distante (não se move); `p = 1` → plano dos personagens;
`p > 1` → primeiro plano (passa mais rápido que o mundo). Sempre feche com `ctx.restore()`.

| Cenário | `id` | Camadas | Uso |
|---|---|---|---|
| **Cidade de Vértice** | `city` | céu/lua · skyline distante · skyline médio · prédios próximos · postes e fios · asfalto molhado · entulho em 1º plano | EP01 cenas 01 e 06 |
| **Complexo Subterrâneo** | `underground` | parede/vão · arcos em profundidade · tubulação e respiros · piso com grade e sigilo · moldura de arco em 1º plano | EP01 cenas 02–04 |
| **Base da ORDEM** | `orderbase` | painéis hexagonais · emblema e telas · passarela e luzes de emergência · piso metálico · pilares | EP01 cena 05 |
| **Ponte Suspensa** | `bridge` | céu · cidade ao fundo · torres · cabos e pendurais · tabuleiro e postes · neblina em 1º plano | EP02+ |

O chão padrão fica em **y = 1450** (75 % da altura), deixando o topo livre para
enquadramento e a base livre para legendas.

### Blocos reutilizáveis (`environments/common.js`)

`skyGradient`, `radialGlow`, `fogBand`, `buildSkyline` + `drawSkyline`, `lightShaft`,
`perspectiveGrid`, `wetReflection`, `dustField`, `floorDebris`, `vignette`,
`filmGrain`, `scanlines`, `sparkle`, `hazeTexture`, `techPanel`.

---

## 2. Câmera (`core/camera.js` + `scenes/kit.js`)

```js
const shots = [
  { t0: 0, t1: 3, from: { x: -430, y: 1030, zoom: 1.02 }, to: { x: -120, y: 1010, zoom: 1.14 } },
  { t0: 3, t1: 5.4, from: s => ({ x: actorX(s, 'madson') + 210, y: 1090, zoom: 1.3 }),
                    to:   s => ({ x: actorX(s, 'madson') + 190, y: 1090, zoom: 1.32 }) },
];
cameraAt(shots, localT, actorStates)
```

* **Zoom cinematográfico** — `zoom` de 0.85 (plano aberto) a 3.2 (close nos olhos).
* **Pan/travelling** — `x`/`y` interpolados; valores podem ser funções do estado dos atores.
* **Follow** — `from`/`to` como funções de `actorX`/`actorHead`.
* **Roll** — `roll` em radianos (usado em quedas e desorientação).
* **Tremor** — `withShake(cam, [{ t, amount, decay, freq }], t)`; é **analítico**
  (soma de impulsos amortecidos com ruído determinístico), então não acumula erro
  e funciona ao arrastar a timeline.
* **Enquadramento** — `Camera.worldToScreen` permite validar a área segura
  (o teste automático garante que os personagens ficam dentro do quadro).

---

## 3. Efeitos (`effects/`)

30 efeitos, todos em coordenadas de mundo (a câmera é aplicada antes) ou de tela
(desenhados depois), com envelope de vida próprio (`t0`, `dur`).

### Energia e tecnologia
`energyBurst` · `shockwave` · `energyTrail` · `energyColumn` · `artifactAura` ·
`floorSigil` · `artifact` · `projectile` · `muzzleFlash` · `hologramFigure` ·
`hologramText` · `orderConsole` · `techScan` (áudio)

### Matéria e impacto
`impactFlash` · `sparks` · `dustPuff` · `smokePlume` · `fallingDebris` ·
`speedLines` · `speedTrail` · `backlight`

### Tempo, percepção e tela
`temporalRipple` · `temporalDistortion` · `visionFrame` · `glitchSlices` ·
`flashScreen` · `redAlert` · `scanlines` · `vignette` · `filmGrain`

### Props de cena
`hatch` (alçapão) · `stairway` · `watcherEyes` (olhos do observador)

### Usar um efeito numa cena

```js
effects: [
  { type: 'energyBurst', t0: 1.15, dur: 2.6, x: 545, y: 1010, r: 420, rings: 4, sparks: 34, color: '#22e0ff' },
  { type: 'shockwave',  t0: 1.20, dur: 2.2, x: 545, y: 1450, rx: 900, ry: 170 },
]
```

Para props persistentes use `dur: 1e6` e coloque em `propsBack` (atrás dos atores)
ou `propsFront` (na frente).

### Pós-processamento (`post` no frame)

`letterbox`, `vignette`, `grain`, `grainAlpha`, `scanlines`, `desaturate`, `tint`,
`flash`, `flashColor`, `fadeToBlack`.

---

## 4. Paleta

| Cor | Hex | Uso |
|---|---|---|
| Preto | `#000000` / `#05070a` | corpo dos personagens, cenário |
| Branco | `#f4f8ff` | detalhes, olhos, NEX |
| Ciano | `#22e0ff` | energia, tecnologia, símbolo de Madson |
| Vermelho | `#ff2b3d` | Vektor, ORDEM, ameaça |
| Neblina | `#16324a` | atmosfera, profundidade |
