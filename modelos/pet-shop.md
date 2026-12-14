# Modelo pet shop (Pata Club)

Pasta: `public/pata/`. O visitante conta quem é o cão (nome, raça e pelagem; no vira-lata, também porte e pelo) e o site inteiro passa a falar dele:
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
| `caes/<raça>.svg` | um desenho por raça; só carrega quando a raça é escolhida | só com raça nova |
| `caes/caes.json` | partes que se mexem, tamanho por porte e posição do cão em cada cena | só com desenho novo |
| `cenas.js` | os cenários da jornada (van, banho, secagem, tosa, laço e casa), desenhados em código, com o movimento de cada etapa; só carrega quando a jornada chega perto da tela | só se as etapas mudarem |
| `cenas/<id>.svg` | cenário em arquivo, no lugar do desenhado em código (`arte: true`) | opcional |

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
   - `racas`: nome, desenho, porte, pelo e pelagens de cada raça. Sem `porte` e `pelo`, o visitante escolhe (é o caso do vira-lata);
   - `pelagens`: o nome de cada pelagem. A cor de cada uma fica no `pata.css`, em `.cao[data-pelagem]`, e a amostra em `.amostra-<pelagem>`;
   - `extras`: tosa, hidratação etc., com preço e minutos;
   - `clube`: os planos;
   - `jornada`: as 6 etapas do dia, com hora, texto, preço e mensagem do WhatsApp.
3. **Textos** (`index.html`): `title`, `description`, título de cada seção, dúvidas e rodapé.
4. **Cão padrão:** em `pata.js`, o `PADRAO` (Paçoca, vira-lata, M, curto, caramelo). Pode virar o mascote do cliente.
5. **Raças:** tire de `NEGOCIO.racas` as que o pet shop não quer mostrar. Para pôr uma raça nova, veja abaixo.

## Raça nova (grátis, gerada na máquina)

Os cães foram gerados com o FLUX.2 klein 4B, de licença Apache 2.0, uso comercial liberado. Depois foram vetorizados. O passo a passo da instalação está em `art/pata/LEIA.md`.

1. **Prompt:** crie `art/pata/prompts/caes/<raça>.txt` só com a raça (porte, pelo, orelhas, rabo, cores). Use as cores do estilo: caramelo, caramelo escuro, creme, cinza quente e a tinta.
   - Descreva o que só aquela raça tem: corpo comprido e pernas curtas, franja e barba, orelhas em pé.
   - Se a raça não tem manchas, peça a cor por igual na cabeça e no corpo ("no white markings on the face") e "one single tail".
   - Para oferecer várias pelagens com um desenho só, desenhe a raça preta e caramelo: no site o preto vira `pelo` e o caramelo vira `claro`, e o CSS troca as duas cores (veja o Pinscher).
2. **Gerar** (uns 15 minutos por imagem de 640 px, só com o processador), com o Paçoca de referência para manter o traço:
   ```bash
   python3 art/pata/local.py /tmp/caes/<raça>-11.png art/pata/prompts/caes/ref.txt+art/pata/prompts/caes/<raça>.txt+art/pata/prompts/caes/estilo-raca.txt --ref /tmp/caes/ref-640.png --seed 11 --w 640 --h 640
   ```
   `ref-640.png` é o desenho do vira-lata reduzido para 640 px. A referência só ajuda em raça de silhueta marcante (orelhas em pé, pelo bem diferente). Raça de formato comum sai com a cara do Paçoca: gere sem `--ref` e sem `ref.txt`, só `<raça>.txt+estilo-raca.txt`. Para as cenas: `art/pata/prompts/cenas/<id>.txt+art/pata/prompts/cenas/estilo.txt`.
3. **Escolher** a melhor semente. Confira:
   - formas chapadas;
   - o cão inteiro dentro da imagem;
   - fundo liso azul-claro;
   - olhos redondos com brilho;
   - nada de pata, rabo ou orelha a mais. Se só um pedaço sair errado, dá para consertar no passo 4.
4. **Marcar as partes** em `art/pata/partes.json`, em pixels da imagem gerada (abra a imagem com uma grade por cima):
   - `cabeca`: polígono e `pivo_cabeca`;
   - `rabo`: polígono e `pivo_rabo`, onde o rabo nasce. Opcionais: `giro_rabo` (`[mín, máx]` em graus, padrão `[-6, 8]`) `base_rabo` (elipse de pelo atrás da emenda, para rabo grande não descolar quando abana) e `dobra_rabo` (`[x, y]`, o meio do rabo: a ponta se solta ali e segue a base com atraso, como um chicote; o pompom do Poodle fica sem). Confira o rabo dobrado para os dois lados: sem fresta na dobra;
   - `pescoco`: elipse `[cx, cy, rx, ry, papel]`, atrás do corpo. Ela cobre a fresta quando a cabeça inclina; em cão de orelha comprida, faça larga o bastante para chegar embaixo das orelhas, sem passar do contorno do cão;
   - `orelhas`: `[esquerda, direita]`, cada uma com:
     - `poligono`: a orelha inteira, um pouco maior que ela;
     - `pivo`: a raiz, onde ela gira;
     - `base`: o pelo que aparece embaixo quando ela mexe;
     - `papel`: a cor desse pelo;
     - `caida`: `true` para orelha caída (mola mole, balança), `false` para orelha em pé (mola dura, só treme).

     A cabeça é recortada sem as orelhas. Confira as orelhas giradas para fora e para dentro: sem buraco e sem fantasma da orelha parada;
   - `patas`: as duas patas da frente, `[esquerda, direita]` de quem olha, cada uma com:
     - `poligono`: a perna do cotovelo até o chão, um pouco maior que ela, sem encostar na cabeça, no rabo, nas orelhas ou na outra pata;
     - `pivo`: o meio do corte de cima, onde o antebraço dobra;
     - `pe`: o meio do pulso, onde a mão dobra.

     A perna vira antebraço (acima do pulso) e mão (abaixo), e atrás dela fica um enchimento de pelo escuro. Erga cada pata até o alto (o cão dando a pata) e confira: sem buraco no peito, mão inteira e sem fantasma da pata parada. Em repouso, o cão tem que ficar igual ao desenho;
   - `laco`: `[x, y, giro, escala]`. Com `giro`, o laço fica de lado (retrievers); na etapa do laço, ele desce pela coleira para não cobrir a boca;
   - `olhos`: `[[x, y, raio], [x, y, raio]]`, só quando o vetorizador mostra "0 olhos" (olho que encosta numa mancha escura, como a máscara do Buldogue);
   - raça de rabo curtinho (Buldogue) fica sem `rabo`: o desenho só pisca e mexe a cabeça;
   - `pintar`: consertos, cada um com `papel` e `poligono`. O papel `fundo` apaga; os outros repintam só o que já é cão, a não ser com `"cobrir": true`, que pinta por cima do fundo também. Com `"de": "<papel>"`, só repinta o que hoje é daquele papel (ex.: nariz e boca que viraram `pelo` num cão preto voltam a ser `tinta`);
   - a linha de baixo da `cabeca` passa acima da coleira: pedaço de coleira dentro da cabeça vira um risco escuro quando ela inclina;
5. **Vetorizar:**
   ```bash
   python3 art/pata/vetor.py cao /tmp/caes/<raça>-11.png <raça> --previa /tmp/caes/previa.png
   ```
   O programa lista cada cor achada e o papel que ela ganhou (pelo, sombra, cinza, claro, língua ou tinta). Se uma cor cair no papel errado, corrija com `--mapa "#66372d=sombra"` e, quando acertar, guarde a correção em `partes.json`, no campo `mapa`, para a próxima vetorização sair igual. A prévia mostra as cores separadas, a cabeça (vermelho), o rabo (azul), o pescoço (verde) e os olhos.
6. **Pôr no site:** acrescente a raça em `NEGOCIO.racas` (`pata.js`), com `desenho` igual ao nome do arquivo, o `porte`, o `pelo` e as `pelagens`. A primeira pelagem da lista é a que aparece ao escolher a raça. A pelagem `natural` mostra o desenho com as cores dele mesmo; nesse caso, a raça leva `natural: [nome, amostra]`, por exemplo `["preto e caramelo", "preto-caramelo"]`.
7. **Cenas da jornada:** em cada etapa o cão articulado faz o que um cão de verdade faria ali, numa história de 3 a 5 s que toca quando a cena aparece, seguida de um ciclo calmo. A história recomeça cada vez que a cena volta à tela.

   | Etapa | O que o cão faz |
   |---|---|
   | Van | cabeça na janela, orelhas ao vento e a língua batendo de lado, olhos apertados; a rua passa e a van balança; a cabeça chega atrasada no buraco; de vez em quando ele fareja o vento |
   | Banho | o chuveiro molha (o pelo escurece de cima para baixo) e ele se arrepia; olhos fechados, espuma na cabeça, sacode só a cabeça, enxágue, uma lambida no focinho e um suspiro; depois espia o patinho |
   | Secagem | o secador sopra (cabeça desviando, orelhas e mechas tremulando), depois a chacoalhada inteira, o pelo fofo e uma sacudida na patinha |
   | Tosa | o pente penteia e a tesoura corta mecha por mecha; cada mecha cai rodopiando e a orelha treme a cada corte. Corte perto da cara: ele pisca de reflexo. Depois dá a pata, o cortador apara as unhas, "tec, tec", e ele suspira de alívio |
   | Laço | o laço chega, o perfume borrifa, ele fareja, espirra, lambe o focinho e posa dando a pata enquanto um brilho passa pelo pelo; na borrifada seguinte, sacode a cabeça |
   | Casa | a porta abre, ele inclina a cabeça curioso (a orelha caída pende), sapateia, fica em pé nas patas de trás pedalando com as da frente e dá um pulinho, com o rabo em hélice |

   Cada cena em `cenas.js` tem:
   - `fundo(g)`: o que fica atrás do cão;
   - `frente(g)`: o que fica na frente dele;
   - `noCao(g)`: peças presas ao cão, que mexem com ele (espuma, mechas, pelo molhado, brilho);
   - `janela(g)`: só na van, o retângulo onde o corpo aparece;
   - `anima(gsap, svg, g, mola)`: a história e o ciclo.

   Os comportamentos ficam em `ator()`, no `cenas.js`: respira, pisca, olha, ofega (língua e peito), abana o rabo conforme o humor, vira e inclina a cabeça (`inclina`, o "hã?"), pula com antecipação e encolhe as patas no ar, chacoalha (cabeça, corpo e rabo, mais rápido no cão pequeno), treme (`treme`), fareja, espirra e lambe o focinho (`lambe`), suspira (`suspira`), fica em pé nas patas de trás (`empina`) e ajeita as patas (`ajeita`). As patas da frente erguem (`pata`, com o corpo pendendo para o outro lado), dobram o pulso (`pulso`) e sapateiam (`sapateia`); `unhas` dá o ponto dos dedos, para o cortador encostar. As orelhas seguem a cabeça com mola (`cao.js`), e a orelha caída pende com a gravidade quando a cabeça inclina; a ponta do rabo também tem mola e chega depois da base; a cena só muda o vento, o alvo de cada orelha ou dá um tranco.

   O `cena` de cada etapa em `NEGOCIO.jornada` liga a etapa ao desenho de mesmo nome.

   **Etapa nova** (ex.: hidratação):
   - desenhe a cena em `cenas.js` como as outras: área de 1000 × 1000, cão com os pés em y = 860, cores pelas classes `.cena-arte` do `pata.css`;
   - use o lugar do cão (`g.x0`, `g.x1`, `g.topo`, `g.alt`, `g.pescoco`) e o contorno (`pontoEm(g, "cabeca", ângulo)`), para os objetos não caírem em cima dele em nenhum porte;
   - o quadro parado (movimento reduzido) é o desenho de `fundo`, `noCao` e `frente`: desenhe o momento-chave da etapa, e a animação parte do estado de antes;
   - acrescente a cena em `caes/caes.json` → `cenas`.

   **Cenário gerado em arquivo, no lugar do desenhado em código:**
   - rode `python3 art/pata/vetor.py cena /tmp/cenas/banho-11.png banho`;
   - os prompts estão em `art/pata/prompts/cenas/`;
   - depois, em `caes/caes.json` → `cenas`, ajuste os campos abaixo.

   Campos de `caes/caes.json` → `cenas`:
   - `arte: true` quando o cenário em arquivo existe;
   - `cao.x` e `cao.chao`: o centro dos pés, numa cena de 1000 × 1000. Na van, `cao.pescoco` no lugar de `cao.chao`: o queixo fica em (`x`, `pescoco`);
   - `cao.altura`: a altura do cão grande; o pequeno e o médio saem proporcionais (`portes`);
   - `frente`: polígono do que fica na frente do cão, como a borda da banheira.
8. **Conferir no navegador:**
   - cada raça com cada pelagem;
   - a cabeça inclinando sem emenda;
   - as orelhas balançando sem buraco;
   - as patas da frente erguidas (unhas na tosa, a pata no laço, o sapateado e o cão em pé em casa) sem buraco no peito e com a mão inteira;
   - o rabo abanando sem fresta na dobra;
   - a piscada: o olho fechado vira um risco sobre a pálpebra (o desenho do olho em tom de sombra, por baixo dele), sem brilho;
   - cada cena da jornada em P, M e G, no celular e no computador, quadro a quadro ao longo da história.

## Conferência final

```bash
node scripts/conferir-site.mjs /pata/ --fotos /tmp/fotos-pata
```

Antes de publicar:
- abra a página no celular;
- digite um nome comprido;
- troque a raça, a pelagem e, no vira-lata, o porte e o pelo;
- role a jornada até o fim;
- monte um agendamento e abra a prévia do WhatsApp.
