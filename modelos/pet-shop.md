# Modelo pet shop (Pata Club)

Pasta: `public/pata/`. O visitante conta quem é o cão (nome, raça e pelagem; no vira-lata, também porte e pelo) e o site inteiro passa a falar dele:
- o nome gigante no topo;
- o desenho;
- o preço;
- a jornada do banho;
- a agenda;
- a carteirinha do clube;
- a mensagem do WhatsApp.

## Valores só no fim da página

Ordem das seções: topo, jornada, clube, dúvidas, agenda, preços, chamada final e rodapé.

- Todo valor (banho, extras, clube e total) fica na seção `#precos`, a última antes da chamada final. Topo, jornada, clube, dúvidas e agenda falam do serviço, sem número.
- O menu não tem link para os preços. O caminho é a agenda: "Ver o valor e confirmar" leva ao último bloco, onde fica o botão do WhatsApp.
- Ao mudar textos ou pôr uma seção nova, nenhum "R$" pode aparecer antes de `#precos`.

## Arquivos

| Arquivo | O que tem | Muda por cliente? |
|---|---|---|
| `index.html` | textos e seções | sim, os textos |
| `pata.css` | visual; a marca fica no `:root` do topo | só as variáveis |
| `pata.js` | `NEGOCIO` no começo; o resto é a lógica | só o `NEGOCIO` |
| `cao.js` | monta o cão por partes e anima | não |
| `caes/<raça>.svg` | um desenho por raça; só carrega quando a raça é escolhida | só com raça nova |
| `caes/caes.json` | partes que se mexem, tamanho por porte e posição do cão em cada cena | só com desenho novo |
| `cenas.js` | os cenários da jornada (van, banho, secagem, tosa, laço e casa), desenhados em código, com o movimento de cada etapa; só carrega quando a jornada chega perto da tela, depois que a página carregou e ficou ociosa | só se as etapas mudarem |
| `objetos.js` | os objetos em tamanho real (tesoura, pente, alicate, ducha, soprador, frasco de xampu, colônia, laço) já com a mão que os segura | só com objeto novo |
| `mao.js` | a mão e o braço em 3D: ossos dos dedos, pele, unhas, vincos, antebraço e manga dobrada; a pose sai de onde a mão tem de encostar | não |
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
   - `pelagens`: o nome de cada pelagem. A cor de cada uma fica no `pata.css`, em `.cao[data-pelagem]`, e a amostra (a bolinha), no começo do `index.html`, em `#am-<pelagem>`;
   - `extras`: tosa, hidratação etc., com preço e minutos;
   - `clube`: os planos, cada um com o `texto` da seção do clube (sem valor), o `preco` por porte e `avulso`, a conta dos mesmos banhos sem o plano. O plano tem que sair mais barato que o avulso em todo porte, com pelo curto e longo;
   - `jornada`: as 6 etapas do dia, com hora, texto e mensagem do WhatsApp (sem valor).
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
   | Van | cabeça para fora da janela de trás, orelhas e língua ao vento, olhos apertados. A rua passa: prédios e postes por cima do teto e atrás da traseira, a faixa no asfalto e o outro lado da rua pelo vidro de lá. A roda gira no passo da van, que balança e pega um buraco; a cabeça chega atrasada. De vez em quando ele fareja o vento |
   | Banho | banheira de inox; a ducha na mão molha o pelo (escurece onde a água bate). A outra mão espalha o xampu com a ponta dos dedos na cabeça e espalmada no peito, e a espuma nasce onde ela passa. Ele sacode a cabeça, o enxágue leva a espuma e, no fim, vem a chacoalhada inteira |
   | Secagem | na mesa, em cima da toalha: o bico do soprador na mão passeia a 12 cm do pelo; onde o ar bate, o pelo ondula, os tufos tremulam e voa uma garoa. Ele aperta os olhos e desvia quando o ar chega na cabeça; no fim, a chacoalhada e o pelo fofo |
   | Tosa | na mesa, com o laço do braço no pescoço: o pente entra no pelo e levanta o tufo, a tesoura fecha na linha do corte e a ponta cai na mesa. Depois uma mão segura a pata e a outra corta a pontinha de cada unha com o alicate |
   | Laço | uma mão traz o laço pela alça e prende no pescoço (ou no topete); a outra borrifa a colônia no flanco, de uns 20 cm. Ele fareja, sacode a cabeça, lambe o focinho e posa enquanto um brilho passa pelo pelo |
   | Casa | no fim da tarde, sentado na varanda ao lado da porta: ouve a chave e vira a cabeça; a porta abre para dentro, a luz da sala passa pelo vão, se espalha no chão e pega nele de lado. Ele reconhece a casa: olhos apertados, língua de fora, rabo em hélice, sapateia, fica em pé e dá um pulinho |

   Cada cena em `cenas.js` tem:
   - `fundo(g)`: o que fica atrás do cão;
   - `frente(g)`: o que fica na frente dele;
   - `noCao(g)`: peças presas ao cão, que mexem com ele (espuma, mechas, pelo molhado, brilho);
   - `janela(g)`: só na van, o retângulo onde o corpo aparece;
   - `altura(porte)`: só na van, a altura do cão na cena. A câmera fica colada na van e é a mesma em todos os portes (9 unidades por cm): um pinscher fica pequeno na janela e um golden enche;
   - `anima(gsap, svg, g, mola)`: a história e o ciclo.

   **Tamanho real.** Tudo é medido em centímetros a partir da altura do cão: `O.cm(g)` (em `objetos.js`) dá quantas unidades da cena valem 1 cm, com `O.ALTURA` = P 30, M 50 e G 75 cm. Exemplos:
   - a tesoura tem 18 cm, o pente 19 cm e o alicate 13 cm;
   - o frasco de colônia tem 11 cm;
   - o laço tem 5 a 7 cm no topete e 6 a 10 cm no pescoço (`lacoNo`);
   - a janela da van tem 70 × 46 cm;
   - a porta tem 82 × 210 cm, com a maçaneta a 1 m.

   A casa é desenhada em perspectiva (`medidas` e `porta`):
   - a câmera fica na altura da cabeça dele, a 2 m;
   - a parede fica a 2,4 m e o fundo da sala a 4,9 m;
   - a folha da porta é recalculada a cada quadro enquanto gira;
   - a luz no chão sai da lâmpada e passa entre o batente e a borda da porta;
   - em cão pequeno, a porta abre menos, para a borda dela continuar no quadro.

   **Mãos (`mao.js`).** Cada mão é um esqueleto em 3D (três ossos por dedo e o polegar), virado por `orienta(dist, costas)` e desenhado com pele, unhas, vincos, antebraço e manga dobrada. As poses prontas ficam em `objetos.js`: `segura`, `ducha`, `esfrega`, `soprador`, `tesoura`, `pente`, `alicate`, `pinca` (o laço pela alça) e `perfume`. Para uma pose nova:
   - `fecha` fecha os dedos em volta de um cabo;
   - `alcanca` e `aponta` levam a ponta de um dedo até um ponto, desviando do que estiver no caminho;
   - a mão esquerda é a direita espelhada (`lado: -1`).

   Os comportamentos ficam em `ator()`, no `cenas.js`: respira, pisca, olha, ofega (língua e peito), abana o rabo conforme o humor, vira e inclina a cabeça (`inclina`, o "hã?"), pula com antecipação e encolhe as patas no ar, chacoalha (cabeça, corpo e rabo, mais rápido no cão pequeno), treme (`treme`), fareja, espirra e lambe o focinho (`lambe`), suspira (`suspira`), fica em pé nas patas de trás (`empina`) e ajeita as patas (`ajeita`). As patas da frente erguem (`pata`, com o corpo pendendo para o outro lado), dobram o pulso (`pulso`) e sapateiam (`sapateia`); `unhas` dá o ponto dos dedos, para o cortador encostar. As orelhas seguem a cabeça com mola (`cao.js`), e a orelha caída pende com a gravidade quando a cabeça inclina; a ponta do rabo também tem mola e chega depois da base; a cena só muda o vento, o alvo de cada orelha ou dá um tranco.

   O `cena` de cada etapa em `NEGOCIO.jornada` liga a etapa ao desenho de mesmo nome.

   **Etapa nova** (ex.: hidratação):
   - desenhe a cena em `cenas.js` como as outras: área de 1000 × 1000, cão com os pés em y = 860, cores pelas classes `.cena-arte` do `pata.css`;
   - use o lugar do cão (`g.x0`, `g.x1`, `g.topo`, `g.alt`, `g.pescoco`) e o contorno (`pontoEm(g, "cabeca", ângulo)`), para os objetos não caírem em cima dele em nenhum porte;
   - meça tudo em cm com `O.cm(g)`: objeto e mão no tamanho de verdade, encostando onde devem (a lâmina no tufo, os dedos no cabo), sem atravessar o cão;
   - o fundo passa das bordas da cena: no palco do computador, a cena pode sobrar dos lados ou em cima e embaixo;
   - o quadro parado (movimento reduzido) é o desenho de `fundo`, `noCao` e `frente`: desenhe o momento-chave da etapa, e a animação parte do estado de antes;
   - acrescente a cena em `caes/caes.json` → `cenas`.

   **Cenário gerado em arquivo, no lugar do desenhado em código:**
   - rode `python3 art/pata/vetor.py cena /tmp/cenas/banho-11.png banho`;
   - os prompts estão em `art/pata/prompts/cenas/`;
   - depois, em `caes/caes.json` → `cenas`, ajuste os campos abaixo.

   Campos de `caes/caes.json` → `cenas`:
   - `arte: true` quando o cenário em arquivo existe;
   - `cao.x` e `cao.chao`: o centro dos pés, numa cena de 1000 × 1000. Na van, `cao.pescoco` no lugar de `cao.chao`: o queixo fica em (`x`, `pescoco`);
   - `cao.altura`: a altura do cão grande; o pequeno e o médio saem proporcionais (`portes`). Na van, quem manda é `altura(porte)` em `cenas.js`;
   - `frente`: polígono do que fica na frente do cão, como a borda da banheira.
8. **Conferir no navegador:**
   - cada raça com cada pelagem;
   - a cabeça inclinando sem emenda;
   - as orelhas balançando sem buraco;
   - as patas da frente erguidas (unhas na tosa, a pata no laço, o sapateado e o cão em pé em casa) sem buraco no peito e com a mão inteira;
   - o rabo abanando sem fresta na dobra;
   - a piscada: o olho fechado vira um risco sobre a pálpebra (o desenho do olho em tom de sombra, por baixo dele), sem brilho;
   - cada cena da jornada em P, M e G, no celular e no computador, quadro a quadro ao longo da história;
   - as mãos: dedos fechados no cabo, a ponta da tesoura e do alicate no lugar do corte, nada atravessando o cão;
   - o tamanho real: a tesoura, a porta e a janela da van em proporção com o cão de cada porte.

## Navegador que força páginas escuras

Opera e Chrome têm uma opção que escurece qualquer site claro. Sem cuidado, ela troca as cores da marca, some com as bolinhas claras e duplica o cão. O que evita isso:
- `color-scheme: only light` no `pata.css` e no `<meta>` do `index.html`: pede ao navegador para não mexer nas cores. Não tire o `only`;
- máscaras do cão (`cao.js`, `cenas.js`) recortadas por transparência (`mask-type: alpha`) ou `clipPath`, nunca por preto e branco: o modo escuro ignora o preto da máscara, e cada pedaço recortado mostrava o cão inteiro;
- as bolinhas de pelagem são SVG com 100px de largura: o modo escuro troca as cores de todo SVG com menos de 80px.

Para testar no Chromium: DevTools, painel "Rendering", "Emulate auto dark mode", com o navegador em tema escuro e em tema claro. No tema claro o `only` não vale: a página escurece, mas o cão e as bolinhas têm que continuar certos.

## Conferência final

```bash
node scripts/conferir-site.mjs /pata/ --fotos /tmp/fotos-pata
```

Antes de publicar:
- abra a página no celular;
- digite um nome comprido;
- troque a raça, a pelagem e, no vira-lata, o porte e o pelo;
- role a jornada até o fim;
- escolha o dia, toque em "Ver o valor e confirmar", confira o total e abra a prévia do WhatsApp;
- escolha um dia lotado e tente confirmar: o site volta para a escolha do dia;
- procure "R$" na página: só pode aparecer no último bloco;
- ligue o modo escuro forçado e olhe o cão, as bolinhas e as 6 cenas.
