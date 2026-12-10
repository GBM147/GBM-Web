# Mascote Paçoca (Pata Club)

Ferramentas usadas para criar o filhote do site `public/pata/`. Nada aqui vai para o ar.

1. `flux2.py`: imagens-chave grátis (FLUX.2 no Hugging Face). `prompts/perto.txt` (cão sentado perto) e `prompts/longe.txt` (mesmo cão longe, com `--ref`).
2. `ltx.py`: vídeos grátis (LTX-2.3 no Hugging Face). Entrada com primeiro e último quadro; cenas extras com o mesmo quadro no começo e no fim, em fundo verde.
3. `recorte.py`:
   - `verde ULTIMO.png`: recorta o cão do último quadro (BiRefNet) e monta a foto em fundo verde que gera as cenas extras.
   - `entrada VIDEO.mp4 alfa.png`: vídeo do cartão, capas e quintal vazio.
   - `clipe VIDEO.mp4 NOME x0,y0,x1,y1 [--loop]`: chave de cor, cor em cima e transparência embaixo, AV1 + HEVC, e atualiza `public/pata/video/mascote.json`.

O token do Hugging Face fica salvo no ambiente e entra pelo proxy; os scripts mandam um token de mentira.
