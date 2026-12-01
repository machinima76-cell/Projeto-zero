# EPISÓDIO 01 — O SINAL

**75 s · 1080 × 1920 · 24 fps · 1800 quadros · 6 cenas**

> Em um mundo aparentemente normal, estruturas subterrâneas escondem dispositivos
> capazes de manipular espaço, energia e percepção do tempo. Madson encontra um
> deles. Ao ativá-lo, passa a enxergar fragmentos do futuro — e a ORDEM descobre
> que o portador despertou.

---

## Decupagem

### CENA 01 · 00:00–00:10 · Cidade de Vértice
**Câmera:** plano aberto (zoom 1.02) → travelling lateral acompanhando (1.30) → aproximação final (1.95) sobre o alçapão.
**Ação:** Madson atravessa o setor 07 em caminhada calma (188 px/s), para, olha a cidade, percebe algo no chão e se agacha.
**Falas:**
> "Há lugares que foram esquecidos pelo tempo." (2,8 s)
> "Mas alguns foram escondidos por alguém." (6,1 s)

**Detalhes:** luz do poste piscando, névoa, poeira, punho ciano pulsando sob a tampa.

---

### CENA 02 · 00:10–00:22 · Complexo Subterrâneo
**Câmera:** plano baixo na entrada → acompanhamento em travelling → push-in duplo até a mão (1.78 → 2.02).
**Ação:** desce, caminha com cautela, para diante do artefato flutuante (anel de sigilo no piso) e estende a mão. O toque acontece no quadro final — corte seco.
**Falas:**
> "Mas naquela noite, Madson encontrou algo que jamais deveria ter sido encontrado." (10,9 s)

**Tempo de gesto:** a mão leva 1,4 s para percorrer o caminho até o dispositivo
(sem aceleração brusca), com pausa de 0,26 s antes do contato.

---

### CENA 03 · 00:22–00:35 · Ativação
**Câmera:** close no toque (2.15) → recuo (1.42) → varredura lateral (1.16) → aproximação nos olhos vermelhos (1.60) → push-in no rosto durante a visão (2.30).
**Ação:** onda de energia percorre a instalação, Madson é lançado para trás, o ar
congela (partículas suspensas, dessaturação), dois olhos vermelhos aparecem na
escuridão e desaparecem com um glitch. A visão começa.
**Falas:**
> "Ele não sabia o que estava ativando." (23,8 s)
> "E muito menos quem estava observando." (28,2 s)

**Física do impacto:** flash de 0,4 s, tremor de câmera de 34 unidades com
decaimento 3,4/s, onda de choque elíptica no piso e no ar, coluna de energia.

---

### CENA 04 · 00:35–00:48 · A visão e a esquiva
**Câmera:** close extremo (2.60) → plano médio do aramado (1.62) → plano aberto (1.32) → close de reação (1.85) → plano geral final (1.24).
**Ação:**
1. 35,0–40,4 s — **visão**: o corpo real é substituído pela pré-imagem holográfica;
   o projétil vermelho atravessa o peito dela (37,35 s) com impacto.
2. 40,4–40,5 s — snap de tempo (flash ciano).
3. 40,5–41,3 s — **presente**: Madson desvia (clip `dodge`) **antes** do disparo.
4. 41,0 s — clarão na boca do cano fora de quadro; o projétil passa à frente e
   explode na parede à esquerda (41,6 s) com estilhaços e poeira.
**Falas:**
> "De repente, ele conseguia enxergar alguns segundos antes que o futuro acontecesse." (36,6 s)

---

### CENA 05 · 00:48–01:02 · Base da ORDEM
**Câmera:** push-in lento em Vektor de costas (1.34) → plano do emblema e telas (1.30) → close nos olhos vermelhos (3.05) → recuo para plano médio (1.10).
**Ação:** Vektor opera o console, recebe o alerta, vira-se para o holograma do
Comandante Zero e aponta para o mapa.
**Diálogo:**
> VEKTOR: "Encontramos o portador." (52,8 s)

**Interface:** HUD da ORDEM (alvo, coordenadas, alerta pulsante), telas de
vigilância com mini-figuras, luz de emergência vermelha.

---

### CENA 06 · 01:02–01:15 · O sinal
**Câmera:** detalhe no peito (2.05) → grua para cima (1.72 → 1.14) → close no símbolo (2.90) → plano geral (1.00).
**Ação:** Madson observa a cidade. O símbolo no peito começa a piscar (7,4 s),
a visão distorce a imagem, e uma voz chega pela transmissão.
Então: **fade para preto** (72,95 s) e cartela **CONTINUA** (73,2 s).
**Fala:**
> VOZ DESCONHECIDA: "Madson... se você está me ouvindo, não confie em ninguém." (64,8 s)

---

## Vozes

| Personagem | Voz | Tratamento |
|---|---|---|
| Narrador | masculina, grave, ritmo de documentário | leve reverb de sala, ducking da trilha em −55 % |
| Vektor | masculina, tensa | pitch −10 %, lowpass 5,2 kHz, reverb de corredor (caverna) |
| Voz desconhecida | feminina | band-pass de rádio, bitcrush 7 bits, delay 130 ms, ruído de glitch, reverb grande |

Os arquivos ficam em `audio/voice/<id>.mp3` (`n1a`, `n1b`, `n2`, `n3a`, `n3b`, `n4`, `d1`, `v1`).
Se um arquivo faltar, o mix ainda é gerado e o `npm run verify` avisa.

## Folha de tempo de áudio

| Elemento | Entradas |
|---|---|
| Ambientes | `cityWind` (0 s, 62 s), `undergroundHum` (10 s), `artifactRoom` (22 s), `orderHum` (48 s) |
| Trilha | `introDrone`, `pulseBed`, `discovery`, `riser` → `impactLow`, `frozenDrone`, `visionTension`, `aftermath`, `orderTheme`, `finalTheme`, `outro` |
| Efeitos | 28 cues (passos, metal, batimento, energia, onda, glitch, tiros, impacto, alarme, holograma, pulso final) |
| Vozes | 6 narrações + 1 diálogo (Vektor) + 1 voz desconhecida |

A música sofre **ducking automático** (−55 %) enquanto há voz.

---

## Identidade visual

* Madson: preto, olhos brancos pequenos, símbolo hexagonal ciano no peito.
* Vektor: preto com rim light vermelho, olhos em fenda, símbolo em V, fragmentos nos ombros.
* Nex: branco, visor digital ciano, núcleo luminoso e halo.
* Comandante Zero: preto, olhos brancos, capa geométrica e símbolo circular.

Nenhum personagem é redesenhado por cena: todos saem de `characters/definitions.js`
e do mesmo esqueleto.
