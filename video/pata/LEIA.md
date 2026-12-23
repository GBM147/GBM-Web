# Filme do Pata Club

Um zoom só, de uns 40 segundos, em pé (1080 × 1920): o Paçoca conta o dia dele, e a câmera nunca para.
Celular → olho dele → van → patinha pintada na van → banho → bolha de sabão → secador → espelho → medalhinha → casa → celular no aparador. O último quadro é igual ao primeiro, para o vídeo repetir sem corte.

| Arquivo | O que tem |
|---|---|
| `roteiro.json` | as frases (a segunda de cada cena é a graça, em caramelo), o tempo de cada mergulho e, depois do som, os tempos da voz |
| `filme.html`, `filme.js` | as cenas, a câmera, as legendas e a atuação. Usa o cão e os cenários do site (`public/pata/`), sem mudar nada neles |
| `site.mjs` | fotografa o topo do site para a tela do celular |
| `som.py` | encaixa a voz, acerta os tempos no roteiro e sintetiza trilha e efeitos (nenhum som de terceiros) |
| `render.mjs` | grava o MP4, quadro a quadro |
| `voz/` | a voz do Paçoca, uma gravação por frase (`celular-1`, `celular-2`, `perto-1`...) |

## Refazer

```bash
npm run video:pata
```

Precisa de Playwright (Chromium), ffmpeg e Python com numpy. São três passos, que também rodam separados: `node video/pata/site.mjs`, `python3 video/pata/som.py` e `node video/pata/render.mjs --audio video/out/pata/som.wav`.

Para conferir rápido: `--largura 540 --fps 24`, um trecho com `--de 8 --ate 12`, ou quadros soltos com `--quadros 1.5,14.2`.
O resultado sai em `video/out/pata/` (fora do git).

## Mudar uma frase

Troque em `roteiro.json`, refaça a gravação daquela frase em `voz/`, rode `som.py` e depois `render.mjs`. Os tempos das legendas, da câmera e dos efeitos saem da voz.

## A voz

Sintética, criada aqui com o Qwen3-TTS (Apache 2.0, uso comercial liberado). O modelo VoiceDesign inventou a voz a partir de uma descrição (`voz/referencia.flac`), e o modelo Base repete essa mesma voz em cada frase. Não é cópia da voz de ninguém.

Para usar a voz de uma pessoa, grave um arquivo por frase com os mesmos nomes.
