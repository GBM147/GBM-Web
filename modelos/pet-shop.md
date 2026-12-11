# Modelo pet shop (Pata Club)

Pasta: `public/pata/`. O visitante monta o próprio cão (nome, porte, pelo e pelagem) e o site inteiro passa a falar dele:
- o nome gigante no topo;
- o desenho;
- o preço;
- a jornada do banho;
- a agenda;
- a carteirinha do clube;
- a mensagem do WhatsApp.

## Arquivos

| Arquivo | O que tem | Muda por cliente? |
|---|---|---|
| `index.html` | textos e seções | sim, os textos |
| `pata.css` | visual; a marca fica no `:root` do topo | só as variáveis |
| `pata.js` | `NEGOCIO` no começo; o resto é a lógica | só o `NEGOCIO` |
| `cao.js` | monta o cão por partes e anima | não |
| `caes/<porte>-<pelo>.svg` | os 6 desenhos de cão | só com desenho novo |
| `caes/caes.json` | partes que se mexem, tamanhos e posição do cão em cada cena | só com desenho novo |
| `cenas/<id>.svg` | os cenários da jornada | só com desenho novo |

## O que trocar

1. **Marca** (`pata.css`, `:root`):
   - `--papel`: fundo;
   - `--tinta`: texto e detalhes;
   - `--caramelo`: destaque e pelo padrão;
   - `--linha` e `--suave`.

   As pelagens usam só essas duas tintas, então trocar o caramelo troca o cão junto.
2. **Negócio** (`pata.js`, `NEGOCIO`):
   - nome, WhatsApp (só números, com 55), endereço, horário;
   - `bairros` do leva e traz e `horas` da agenda;
   - `portes`: preço e minutos do banho por porte;
   - `pelos`: o acréscimo do pelo longo;
   - `extras`: tosa, hidratação etc., com preço e minutos;
   - `clube`: os planos;
   - `jornada`: as 6 etapas do dia, com hora, texto, preço e mensagem do WhatsApp.
3. **Textos** (`index.html`): `title`, `description`, título de cada seção, dúvidas e rodapé.
4. **Cão padrão:** em `pata.js`, o objeto inicial do cão (Paçoca, M, curto, caramelo). Pode virar o mascote do cliente.

## Desenhos novos (grátis, gerados na máquina)

Os cães e as cenas foram gerados com o FLUX.2 klein 4B, de licença Apache 2.0, uso comercial liberado. Depois foram vetorizados. O passo a passo da instalação está em `art/pata/LEIA.md`.

1. **Gerar** (3 a 6 minutos por imagem, só com o processador):
   ```bash
   python3 art/pata/local.py /tmp/caes/m-curto-1.png art/pata/prompts/caes/m-curto.txt+art/pata/prompts/caes/estilo.txt --seed 1
   ```
   Para os outros tipos, use o cão escolhido como referência, para manter o mesmo traço:
   ```bash
   python3 art/pata/local.py /tmp/caes/g-longo-1.png art/pata/prompts/caes/ref.txt+art/pata/prompts/caes/g-longo.txt+art/pata/prompts/caes/estilo.txt --ref /tmp/caes/m-curto-1.png --seed 1
   ```
   Para as cenas: `art/pata/prompts/cenas/<id>.txt+art/pata/prompts/cenas/estilo.txt`.
2. **Escolher** a melhor semente. Confira:
   - formas chapadas;
   - o cão inteiro dentro da imagem;
   - fundo liso azul-claro;
   - olhos redondos com brilho.
3. **Marcar as partes** em `art/pata/partes.json`, em pixels da imagem gerada:
   - `cabeca`: polígono e `pivo_cabeca`;
   - `rabo`: polígono e `pivo_rabo`;
   - `pescoco`: elipse `[cx, cy, rx, ry, papel]`;
   - `laco`: `[x, y, giro, escala]`.
4. **Vetorizar:**
   ```bash
   python3 art/pata/vetor.py cao /tmp/caes/m-curto-1.png M-curto --previa /tmp/caes/previa.png
   python3 art/pata/vetor.py cena /tmp/cenas/banho-1.png banho
   ```
   A prévia mostra as cores separadas, a cabeça (vermelho), o rabo (azul), o pescoço (verde) e os olhos.
5. **Posicionar o cão nas cenas** em `caes/caes.json` → `cenas`:
   - `cao.x` e `cao.chao`: o centro dos pés, numa cena de 1000 × 1000;
   - `cao.altura`: a altura do cão grande;
   - `frente`: polígono do que fica na frente do cão, como a borda da banheira.
6. **Conferir no navegador:** os 6 tipos com as 6 pelagens, a cabeça inclinando sem emenda e cada cena da jornada.

## Conferência final

```bash
node scripts/conferir-site.mjs /pata/ --fotos /tmp/fotos-pata
```

Antes de publicar:
- abra a página no celular;
- digite um nome comprido;
- troque porte, pelo e pelagem;
- role a jornada até o fim;
- monte um agendamento e abra a prévia do WhatsApp.
