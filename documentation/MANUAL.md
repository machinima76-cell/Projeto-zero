# Manual do estúdio

## 1. Instalação

```bash
npm install
```

Instala duas dependências:

* `@napi-rs/canvas` — implementação Skia do Canvas 2D para Node (pré-compilada).
* `@ffmpeg-installer/ffmpeg` — build estático do FFmpeg com `libx264` e AAC.

Requisitos: **Node.js 20+**. Nada mais precisa estar instalado.

```bash
npm run verify
```

34 verificações (personagens, contato com o chão, timeline, quadros, efeitos, áudio,
estrutura). Sai com código 1 se algo estiver quebrado.

---

## 2. Abrir o estúdio

```bash
npm run studio        # http://localhost:4321
```

### Modos do preview

| Modo | O que mostra |
|---|---|
| **Episódio** | O episódio completo com câmera, efeitos, legendas e HUD. |
| **Personagem** | O personagem escolhido em ciclo de animação sobre fundo neutro. |
| **Cenário** | O cenário escolhido com um personagem na escala real da série. |
| **Clipe** | Um único clipe, com barra de progresso, para estudar a mecânica. |

### Transporte

* `Espaço` — play/pause
* `←` / `→` — um quadro (≈41,7 ms); com `Shift`, um segundo
* `Home` / `End` — início / fim
* barra de scrub — arrastar para qualquer ponto (o quadro é sempre determinístico)

### Inspetor de cena

* **Duração** (s) — altera a cena escolhida e reescala todo o episódio
  ("aplicar duração"). É **retiming não destrutivo**: posições, câmera e clipes
  são reescalados no tempo; o áudio e as legendas acompanham.
* **Zoom / Y** — ajuste fino de câmera por cena. Vale para o preview **e** para o
  MP4: o valor é enviado ao servidor no momento do render.

### Renderização

| Campo | Efeito |
|---|---|
| Escala | 100 % = 1080×1920 (final); 50 % = 540×960 (revisão rápida) |
| Qualidade | preset x264 (`veryfast` / `medium` / `slow`) |
| CRF | 19 é o padrão da série (menor = melhor, maior = arquivo menor) |
| FPS | 24 (padrão) |

O progresso é lido do processo de render. Ao terminar, o arquivo aparece na lista
com tamanho e link de download.

**WebM** — gravação em tempo real do canvas (com áudio, se o mix estiver carregado).
Serve como alternativa quando não há servidor para renderizar.

---

## 3. Linha de comando

```bash
# episódio completo com áudio
npm run render

# trecho, para iterar rápido
node renderer/render-episode.js ep01 --from=20 --to=30 --scale=0.5 --name=trecho

# qualidade máxima
node renderer/render-episode.js ep01 --crf=16 --preset=slow

# com retiming e câmera aplicados (mesmo formato do estúdio)
node renderer/render-episode.js ep01 --timing='{"s01":8}' --camera='{"s01":{"zoom":1.2,"y":60}}'
```

### Caminho FFmpeg explícito

O render padrão já codifica com FFmpeg (os pixels vão por *pipe* para o `libx264`).
Se quiser a montagem clássica — quadros em disco + sequência lida pelo FFmpeg —:

```bash
npm run render:ffmpeg
# equivale a:
#   1) desenhar 1800 PNGs em exports/.frames/
#   2) ffmpeg -framerate 24 -i exports/.frames/%05d.png \
#             -i exports/audio/ep01_mix.wav \
#             -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p \
#             -profile:v high -level 4.2 -movflags +faststart \
#             -c:a aac -b:a 192k -shortest exports/PROJETO_ZERO_EP01_ffmpeg.mp4
```

Perfis de compatibilidade máxima (recomendado para publicar):

```bash
npm run render:compat   # 1080x1920 Main 4.0 e 720x1280 Main 3.1, ambos yuv420p
```

Todo arquivo gerado passa por `ffmpeg -v error -i arquivo -f null -`, que decodifica
o vídeo inteiro e falha se houver qualquer erro de bitstream.

### Áudio

```bash
npm run audio                 # monta exports/audio/ep01_mix.wav
npm run webm                  # fallback WebM a partir do MP4 final
node scripts/build-audio.js ep01
node scripts/mux-audio.js exports/video.mp4 exports/audio/ep01_mix.wav exports/final.mp4
```

O `mux` troca a trilha **sem reencodar o vídeo** — útil quando só o áudio muda.

### Stills e inspeção

```bash
npm run stills -- ep01 --sheet       # folha de contato (24 quadros)
npm run stills -- ep01 3 23.3 41     # quadros específicos em exports/stills/
npm run probe                        # ffprobe dos arquivos exportados
```

---

## 4. Fluxo de produção de um episódio novo

1. **Roteiro/decupagem** — quebre em cenas com `start`/`end` em segundos.
2. **Cenas** — crie `scenes/epXX-sNN.js` a partir de `scenes/ep01-s01.js`:
   atores (beats) + shots de câmera + efeitos + props.
3. **Episódio** — registre em `episodes/epXX.js`: metadados, legendas, falas e cues de áudio.
4. **Vozes** — grave/coloque os arquivos em `audio/voice/<id>.mp3` com o mesmo `id` da fala.
5. **Verificar** — `npm run verify` (a timeline e os cues são validados).
6. **Revisar** — `npm run stills -- epXX --sheet` e `npm run studio`.
7. **Renderizar** — `npm run render -- epXX`.

O template comentado está em `episodes/template.js`.

---

## 5. Problemas comuns

| Sintoma | Causa / solução |
|---|---|
| `ffmpeg saiu com código 1` | espaço em disco ou canvas de tamanho ímpar; use `--scale=0.5` |
| Render muito lento | use `--preset=veryfast` e `--scale=0.5` para revisão |
| Áudio não toca no estúdio | rode `npm run audio` (o mix precisa existir em `exports/audio/`) |
| Personagem "flutuando" | faltou `plant: true` no beat ou o clipe é aéreo (`arc`) |
| Quadros diferentes do preview | algum efeito usa `Math.random()` — use `rng(seed)` |
| Porta 4321 ocupada | `PORT=4400 npm run studio` |

---

## 6. Publicação

Formato vertical 9:16, 1080×1920, H.264 High, yuv420p, AAC 192 kbps, `+faststart`
(pronto para upload em plataformas de vídeo curto). A área inferior de 240 px é
mantida livre de ação essencial para não conflitar com legendas/UI das plataformas.
