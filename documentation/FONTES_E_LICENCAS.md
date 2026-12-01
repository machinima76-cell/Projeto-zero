# Fontes, ferramentas e licenças

Todo o conteúdo artístico da série foi **criado dentro deste projeto** (geometria
vetorial desenhada por código, animação procedural, trilha e efeitos sintetizados).
Não há imagens, músicas, samples ou personagens de terceiros.

## Fontes tipográficas

| Fonte | Uso | Licença |
|---|---|---|
| **Orbitron** (700, 500) | títulos, HUD, números | SIL Open Font License 1.1 |
| **Rajdhani** (400, 500, 600) | legendas, interface, textos | SIL Open Font License 1.1 |

Arquivos embutidos em `interface/fonts/*.ttf` (convertidos de WOFF2 para TTF).
A OFL permite uso comercial e incorporação em obras; a fonte não pode ser vendida
isoladamente.

## Ferramentas

| Dependência | Função | Licença |
|---|---|---|
| `@napi-rs/canvas` | Canvas 2D (Skia) para Node | MIT |
| `@ffmpeg-installer/ffmpeg` | binário estático do FFmpeg (H.264/AAC) | o FFmpeg é LGPL/GPL; o build estático inclui libx264 (GPL). Uso como ferramenta de linha de comando no processo de exportação. |
| Node.js | runtime | MIT |

O código deste repositório é do projeto PROJETO ZERO.

## Áudio

* 100 % sintetizado em `audio/dsp.js` (osciladores, ruído filtrado, biquad,
  reverb Schroeder, delay, saturação, bitcrush).
* Vozes: síntese de fala (TTS) gravada como arquivo em `audio/voice/`, com
  tratamentos (pitch, band-pass, reverb) aplicados pelo mixer.
* Nenhuma música comercial, nenhum sample protegido, nenhuma biblioteca de trilha.

## Personagens

Madson, Vektor, Nex e Comandante Zero são desenhados por código (`characters/`),
com proporções fixas e símbolos geométricos originais. As fichas ficam em
`characters/definitions.js` e são a única fonte de verdade da aparência.
