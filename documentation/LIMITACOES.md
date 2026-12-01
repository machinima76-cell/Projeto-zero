# Limitações do ambiente e como foram resolvidas

O ambiente de produção é um contêiner Linux com Node.js 22, 2 núcleos, 3 GB de RAM,
**sem FFmpeg instalado**, **sem navegador** e **sem serviço de TTS local**.
Cada limitação foi tratada — nenhuma funcionalidade foi apenas descrita.

| Limitação | Impacto | Solução implementada |
|---|---|---|
| FFmpeg não existe no sistema | não haveria MP4 | build estático instalado via npm (`@ffmpeg-installer/ffmpeg`, com `libx264`/AAC). O exportador funciona em qualquer máquina com `npm install`. |
| Nenhuma GPU / aceleração | render lento | pipeline sem PNG intermediário: os pixels RGBA vão direto por pipe para o FFmpeg. 1080×1920 a ~12 fps de render + encode; 75 s em ~3 min. |
| Sem navegador no contêiner | não é possível testar a UI por dentro do ambiente | a interface foi escrita sem framework e usa **os mesmos módulos ESM** do renderizador; a validação foi feita por (a) checagem de sintaxe, (b) verificação cruzada de todos os 48 IDs do DOM usados pelo app, (c) teste de todos os módulos que a interface importa sem APIs de Node. |
| Sem TTS local | narração em PT-BR | as vozes são geradas por síntese de voz e gravadas como arquivos em `audio/voice/`. O mixer aceita qualquer MP3/WAV com o `id` da fala; se o arquivo faltar, o vídeo ainda renderiza (com aviso), e a legenda continua visível. |
| Sem biblioteca de samples/trilha | música e efeitos | **toda a trilha é sintetizada por código** em `audio/dsp.js` + `sfx.js` + `score.js`: osciladores, ruído, filtros biquad, reverb Schroeder, delay, saturação, bitcrush. Nenhum material de terceiros — zero risco de direitos autorais. |
| Sem fontes instaladas no sistema | tipografia cairia para sans-serif | as fontes Orbitron e Rajdhani (SIL Open Font License) são embutidas em `interface/fonts/*.ttf` e registradas via `GlobalFonts` (Node) e `@font-face` (navegador) — mesma tipografia nos dois. |
| 2 núcleos | render paralelo limitado | render sequencial com pipe; o gargalo é o x264, não o desenho (o desenho de um quadro leva ~1 ms; o encode ~70 ms). |

## Limitações de escopo (decisões técnicas)

* **Animação 2D por articulações**, não 3D. A câmera tem zoom, pan, roll e shake —
  não há rotação 3D de cena (o estilo stickman minimalista não exige).
* **Vista lateral (perfil)** com `headTurn` simulando 3/4. Não há rig frontal completo
  de braços/pernas cruzados; ângulos extremos podem "colidir" visualmente — os clipes
  evitam essas poses.
* **Contato com o chão** trava o pé mais baixo no piso. Em terrenos irregulares seria
  necessário IK por pé (fora do escopo atual; o piso da série é plano em y = 1450).
* **Áudio** é sintetizado + TTS, sem gravação de ator. A cadeia de mixagem (ducking,
  reverb, delay, limiter) é completa e aceita gravações reais: basta colocar o arquivo
  em `audio/voice/`.
* **WebM** é gravado em tempo real pelo navegador (mediaRecorder); o MP4 via servidor
  é o caminho principal e tem qualidade/reprodutibilidade superiores.
