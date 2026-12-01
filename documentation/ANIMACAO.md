# Sistema de animação

Todo movimento da série vem de **três camadas**: esqueleto (FK), clipes (curvas) e
atuação (beats de cena). Nada é desenhado "quadro a quadro à mão" e nada é aleatório:
o mesmo instante de tempo gera sempre o mesmo quadro, no navegador e no Node.

---

## 1. Esqueleto — `core/rig.js`

O personagem é um conjunto de **17 articulações** com comprimentos de osso fixos:

```
cabeça ─ pescoço ─ peito ─ quadril ─┬─ coxa ─ joelho ─ perna ─ tornozelo ─ pé
                                     └─ (outra perna)
peito ─ ombro ─ braço ─ cotovelo ─ antebraço ─ punho ─ mão
```

* A cabeça é um **círculo perfeito** (raio definido em `metricsFor`), requisito de identidade.
* `PROPORTIONS` define a silhueta de cada personagem (altura, espessura, passada).
  Os comprimentos **nunca mudam** durante a animação — só os ângulos. O teste
  `npm run verify` mede coxa, canela, tronco e braço em 160 poses e garante que a
  variação é zero.

### Convenções (importante ao criar poses)

| Regra | Valor |
|---|---|
| Ângulos | graus na autoria, radianos no solver |
| Ângulo 0 | osso apontando **para baixo** |
| Ângulo positivo | gira para **+x** (frente do personagem) |
| Joelho | dobra para trás: `shinAngle = hip – knee` (`knee >= 0`) |
| Cotovelo | dobra para frente: `foreAngle = shoulder + elbow` |
| Facing | `+1` olha para a direita, `-1` espelha |

### Pose

```js
{
  spine: 4,            // inclinação do tronco (graus)
  chest: 0, neck: 0, head: 0, headTurn: 0,
  armR: { shoulder: -4, elbow: 10, wrist: 0 },
  armL: { shoulder: 4,  elbow: 8,  wrist: 0 },
  legR: { hip: -3, knee: 4, foot: 0 },
  legL: { hip: 3,  knee: 4, foot: 0 },
  rootX: 0, rootY: 0, rootRot: 0, squash: 1, facing: 1
}
```

`blendPose(a, b, t)` interpola linearmente; `addPose(base, delta, w)` soma camadas
(respiração, recuo de impacto, tremor).

---

## 2. Contato com o chão — sem flutuar e sem patinar

Duas soluções técnicas que fazem a diferença:

**a) Trava de apoio (`solvePlanted`)** — depois de resolver o esqueleto, o ponto mais
baixo dos pés é medido e o personagem é reposicionado até tocar o chão. Isso gera
a oscilação vertical correta da bacia automaticamente, em vez de uma senoide
artificial. Tolerância medida no teste: **< 0,5 px**.

**b) Fase pela distância (`Actor`)** — a fase do ciclo de caminhada é
`distância percorrida / comprimento de passada`, e o comprimento de passada é
**medido do próprio clipe** (`measureStride`, 96 amostras). Resultado: o pé de apoio
anda para trás na mesma velocidade do corpo — zero deslizamento.

---

## 3. Clipes — `animations/`

### Locomoção (cíclica, procedural) — `locomotion.js`

| Clipe | Descrição |
|---|---|
| `walk` | caminhada com toque de calcanhar, apoio e impulsão |
| `run` | corrida com fase aérea, inclinação de 17° e braços a 90° |
| `sneak` | passo furtivo, quadril baixo, tronco inclinado |
| `idle` | parado com respiração (~3,5 s), transferência de peso e olhar |
| `hover` | flutuação (NEX / artefato) |

As curvas ficam em `core/curve.js` (`cyclic`, `cyclicSmooth`) e são autorais —
cada junta tem seus pontos de contato desenhados, não uma senoide genérica.

### Ações (one-shot) — `clips.js`

`punch`, `punchHeavy`, `kick`, `dodge`, `jump`, `jumpTakeoff`, `jumpAir`, `land`,
`reactHit`, `knockdown`, `reach`, `vision`, `aim`, `point`, `crouch`, `turnCheck`, `guard`.

Cada um é uma lista de poses-chave com easing (`outQuint`, `outBack`, `inOutCubic`…).
Todas preservam comprimentos de osso.

### Criar um clipe novo

```js
// animations/clips.js
const slide = compile([
  { t: 0.0, pose: IDLE0 },
  { t: 0.12, pose: P({ spine: 34, legR: { hip: 70, knee: 90 }, rootY: -120 }), ease: 'outQuad' },
  { t: 0.40, pose: P({ spine: 10, legR: { hip: 20, knee: 20 }, rootY: -30 }), ease: 'outCubic' },
  { t: 0.70, pose: IDLE0, ease: 'inOutQuad' },
], 0.70);

export const CLIPS = { ..., slide: { loop: false, dur: 0.70, fn: slide } };
```

O clipe aparece automaticamente na biblioteca da interface e no `verify`.

---

## 4. Atuação — `animations/actor.js`

Uma cena não posiciona o personagem quadro a quadro: ela declara **beats**.

```js
createActor({
  id: 'madson', char: 'madson',
  beats: [
    { t0: 0,   t1: 5.0, clip: 'walk', from: { x: -660, y: 1450 }, to: { x: 700, y: 1450 }, facing: 1 },
    { t0: 5.0, t1: 7.4, clip: 'idle', from: { x: 700 }, to: { x: 700 }, pose: { headTurn: 0.3 } },
  ],
});
```

| Campo | Efeito |
|---|---|
| `clip` | clipe a executar |
| `from` / `to` | trajeto no mundo (interpolado com `ease`) |
| `facing` | `1`, `-1` ou `"auto"` (derivado do trajeto) |
| `arc` | `{ height, start, end }` — arco aéreo de salto/queda |
| `blend` | segundos de crossfade com o beat anterior (evita "pop") |
| `clipT` | congela o clipe num instante (poses de impacto, time-freeze) |
| `pose` | sobrescritas de pose do beat (olhar, braço apoiado) |
| `plant` | desliga a trava de chão (voo, queda) |
| `stride` / `strideScale` | ajuste de amplitude e de passada |

A cena amostra os atores **antes** da câmera, então enquadramentos podem seguir o
personagem de verdade (`cameraAt(shots, t, states)` com `from/to` como funções).

---

## 5. Tempo congelado, visão do futuro, pré-imagens

* **Freeze** — usa `clipT` fixo no beat + `post.desaturate` + `fade` de partículas.
* **Pré-imagem** — `drawCharacter(..., { ghost: true })` desenha um **aramado
  holográfico** (sem massa), com varredura horizontal; é o que aparece na cena 04.
* **Distorção temporal** — efeitos `temporalRipple`, `temporalDistortion`,
  `visionFrame`, `glitchSlices`.

---

## 6. Determinismo

Nenhum `Math.random()` no caminho de renderização. Ruído e aleatoriedade usam
`rng(seed)` (mulberry32) e `noise1/noise2` com semente — por isso o preview do
navegador e o MP4 são idênticos, e qualquer quadro pode ser renderizado fora de ordem.
