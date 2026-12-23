# Propaganda: site para pet shop

Vídeo em pé (1080 × 1920), de uns 35 segundos, que vende o site para quem tem pet shop. Começa na pergunta que essa pessoa mais responde ("Quanto é o banho?"), mostra o site do Pata Club respondendo por ela e termina na oferta da GBM Web. O preço só aparece no fim.

É um zoom só: cada toque num botão abre um círculo, e a câmera entra nele. A última cena entra na primeira, então o vídeo repete sem corte.

| Cena | O que vende |
|---|---|
| `recados` | o problema: o celular que não para, com um cão no banho |
| `site` | o cliente diz a raça, e o nome e o cachorro mudam na tela |
| `agenda` | dia, horário e leva e traz |
| `preco` | o valor na hora |
| `pedido` | a mensagem pronta no WhatsApp, com a loja fechada |
| `marca` | o mesmo site com outro nome, outras cores e outros preços |
| `oferta` | GBM Web, R$ 500 (plano Profissional), WhatsApp e link na bio |

| Arquivo | O que tem |
|---|---|
| `roteiro.json` | as falas, as legendas e, depois do som, os tempos de tudo |
| `exemplos.json` | os cães e as combinações de cor que aparecem no site |
| `cenas.js` | as sete cenas |
| `base.js` | desenho, movimento, celular, toque e os cães do site (`public/pata/`), sem mudar nada neles |
| `filme.js`, `filme.html` | a câmera e as legendas |
| `site.mjs` | fotografa o site de verdade para as telas de celular |
| `som.py` | encaixa a voz, acerta os tempos na batida e sintetiza trilha e efeitos (nenhum som de terceiros) |
| `render.mjs` | grava o MP4, quadro a quadro |
| `voz/` | uma gravação por fala: `recados-1`, `recados-2`, `site-1`... |

## Refazer

```bash
npm run video:pata
```

Precisa de Playwright (Chromium), ffmpeg e Python com numpy. São três passos, que também rodam separados: `node video/pata/site.mjs`, `python3 video/pata/som.py` e `node video/pata/render.mjs --audio video/out/pata/som.wav`.

Para conferir rápido: `--largura 540 --fps 15`, um trecho com `--de 8 --ate 12`, ou quadros soltos com `--quadros 1.5,14.2`.
O resultado sai em `video/out/pata/` (fora do git).

## Mudar alguma coisa

- **Uma fala:** troque em `roteiro.json`, refaça a gravação em `voz/` e rode tudo. Na legenda, o número é o segundo em que a linha entra, `*` é a linha de destaque e `|` abre uma tela nova. Em `palavras` ficam os segundos das palavras que disparam alguma coisa na cena.
- **O preço ou o convite:** estão na cena `oferta`, em `cenas.js`, e na fala dela.
- **Outro ramo:** o caminho é o mesmo (pergunta do cliente, site respondendo, pedido pronto, marca, oferta). Mudam as cenas do meio.

## A voz

Sintética, criada aqui com o Qwen3-TTS (Apache 2.0, uso comercial liberado). O modelo VoiceDesign inventou cada voz a partir de uma descrição (a da locução é `voz/referencia.flac`), e o modelo Base repete essa mesma voz em cada fala. Não é cópia da voz de ninguém.

Para usar a voz de uma pessoa, grave um arquivo por fala com os mesmos nomes.
