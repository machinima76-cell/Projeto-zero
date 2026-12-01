# PROJETO ZERO

**Série animada vertical 9:16 · stickman · 1080 × 1920 · 24 fps · 60–90 s por episódio**

Este repositório não é um roteiro nem um conjunto de exemplos: é um **motor de animação 2D funcional**, com personagens vetoriais articulados, cenários em camadas, câmera cinematográfica, efeitos, trilha sonora original, interface de produção e exportação em **MP4 (H.264 + AAC)**.

O episódio piloto — **EP01 · O SINAL** (75 s) — está produzido, renderizado e incluído em `exports/`:

| Arquivo | Formato | Uso |
|---|---|---|
| `exports/PROJETO_ZERO_EP01.mp4` | 1080×1920 · H.264 High 4.2 · AAC 192 kbps · 42 MB | master, montado pelo FFmpeg a partir da sequência PNG |
| `exports/PROJETO_ZERO_EP01_compat.mp4` | 1080×1920 · H.264 **Main 4.0** · AAC 48 kHz · 31 MB | máxima compatibilidade (TVs, players antigos, redes sociais) |
| `exports/PROJETO_ZERO_EP01_720.mp4` | 720×1280 · H.264 Main 3.1 · 12 MB | versão leve para envio rápido |
| `exports/preview_540.mp4` | 540×960 · H.264 Main 3.1 · 5 MB | prévia leve para abrir no navegador |
| `exports/PROJETO_ZERO_EP01.webm` | 1080×1920 · VP8 + Vorbis · 16 MB | fallback WebM |
| `exports/audio/ep01_mix.wav` | 44,1 kHz estéreo · 13 MB | mix final (trilha + efeitos + vozes) |
| `exports/stills/` | PNG | folha de contato + quadros |

Todos verificados com `ffmpeg -v error -i <arquivo> -f null -` (decodificação completa sem erros).

---

## 1. O que já está pronto

| Fase | Entrega | Onde |
|---|---|---|
| 1 | Estrutura modular do projeto, núcleo matemático, timeline, câmera | `core/` |
| 2 | 4 personagens vetoriais reutilizáveis (Madson, Vektor, Nex, Zero) | `characters/` |
| 3 | 4 cenários com camadas independentes e parallax | `environments/` |
| 4 | Esqueleto por articulações + 21 clipes de animação | `core/rig.js`, `animations/` |
| 5 | Câmera cinematográfica (zoom, pan, travelling, follow, shake) + 30 efeitos | `core/camera.js`, `effects/` |
| 6 | Interface de produção com timeline de 6 cenas | `interface/` |
| 7 | Episódio piloto completo (6 cenas, 75 s, narração, diálogo) | `scenes/`, `episodes/` |
| 8 | Testes automáticos, renderização MP4, exportação WebM | `scripts/`, `renderer/` |
| 9 | Documentação completa + 36 testes automáticos | `documentation/`, `scripts/verify.js` |

---

## 2. Rodar em 30 segundos

```bash
npm install          # @napi-rs/canvas (Skia) + ffmpeg estático
npm run verify       # 34 verificações do motor
npm run studio       # abre a interface em http://localhost:4321
```

Renderizar o episódio completo:

```bash
npm run render                 # MP4 1080×1920 com áudio (~3-7 min)
npm run render:preview         # MP4 540×960 (rápido, para revisão)
npm run stills -- ep01 --sheet # folha de contato com 24 quadros
npm run audio                  # remonta exports/audio/ep01_mix.wav
npm run render:ffmpeg          # montagem explícita: PNGs -> ffmpeg (image2) -> MP4
npm run render:compat          # perfis Main 4.0 (1080p) e Main 3.1 (720p) + validação
npm run mux                    # troca a trilha do vídeo sem reencodar
npm run webm                   # gera o fallback WebM a partir do MP4
npm run probe                  # inspeciona codecs/duração dos exports
```

Nada de `ffmpeg` do sistema é necessário: o projeto instala um build estático via npm
(`@ffmpeg-installer/ffmpeg`, com `libx264`). Se já houver um `ffmpeg` no PATH, ele também funciona.

---

## 3. Interface de produção (`npm run studio`)

* **Biblioteca** — selecionar personagem, cenário e clipe. Os três modos de estudo
  (personagem / cenário / clipe) mostram o modelo real animado.
* **Preview** — o episódio desenhado **pelo mesmo código** que gera o MP4, com
  transporte quadro a quadro (◀ ▶), loop e áudio sincronizado.
* **Inspetor** — cena atual, duração editável (retiming não destrutivo) e ajuste de
  câmera (zoom e deslocamento vertical) por cena; os ajustes vão para o render.
* **Timeline** — 6 blocos de cena, legendas, cues de trilha/efeitos e faixas de voz.
* **Renderização** — escala, CRF, preset, FPS; progresso em tempo real, lista de
  exports com download. Também exporta **WebM** direto do navegador (fallback).

---

## 4. Estrutura

```
PROJETO_ZERO/
├── core/            config, matemática, rig (FK), câmera, timeline, parallax
├── characters/      fichas + renderização + símbolos geométricos
├── animations/      clipes (locomoção + ações) e sistema de atuação por beats
├── environments/    cidade, subsolo, base da ORDEM, ponte + blocos visuais
├── effects/         30 efeitos (energia, impactos, distorção temporal, props)
├── scenes/          as 6 cenas do episódio piloto
├── episodes/        definição do episódio, legendas, cues, retiming, template
├── renderer/        pipeline compartilhado, exportador MP4, servidor do estúdio
├── interface/       estúdio de produção (HTML/CSS/JS + fontes)
├── audio/           DSP, efeitos, trilha, mixer, vozes (TTS)
├── scripts/         verify, stills, build-audio, mux, probe
├── exports/         vídeos, áudio mixado, stills
└── documentation/   manual, guia de animação, breakdown do ep01, limitações
```

---

## 5. Documentação

| Documento | Conteúdo |
|---|---|
| [`documentation/MANUAL.md`](documentation/MANUAL.md) | manual do estúdio, exportação, fluxo de produção |
| [`documentation/ANIMACAO.md`](documentation/ANIMACAO.md) | esqueleto, poses, clipes, como criar movimento novo |
| [`documentation/CENARIOS_E_EFEITOS.md`](documentation/CENARIOS_E_EFEITOS.md) | referência dos 4 cenários e 30 efeitos |
| [`documentation/EPISODIO_01.md`](documentation/EPISODIO_01.md) | decupagem quadro a quadro do piloto |
| [`documentation/LIMITACOES.md`](documentation/LIMITACOES.md) | o que o ambiente não permite e como foi resolvido |
| [`documentation/FONTES_E_LICENCAS.md`](documentation/FONTES_E_LICENCAS.md) | licenças de fontes e ferramentas; áudio 100% original |

---

## 6. Criar o EP02

1. Copie `episodes/template.js` para `episodes/ep02.js`.
2. Crie as cenas em `scenes/` (ou reuse `city`, `underground`, `orderbase`, `bridge`).
3. Registre em `episodes/index.js`.
4. Adicione as falas em `EP02_LINES` e rode `npm run audio`.
5. `npm run render -- ep02`.

Nada no motor é específico do episódio 1: personagens, cenários, clipes, câmera e
efeitos são bibliotecas reutilizáveis.

---

**PROJETO ZERO** · toda a arte, animação, trilha e efeitos são gerados por código neste repositório.
