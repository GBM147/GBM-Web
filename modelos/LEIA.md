# Modelos prontos por nicho

Cada demonstração em `public/` é um modelo que vira o site de um cliente:

| Nicho | Pasta | Roteiro |
|---|---|---|
| Pet shop | `public/pata/` | [pet-shop.md](pet-shop.md) |
| Barbearia | `public/epoca/` | (a escrever) |
| Hamburgueria | `public/prensa/` | (a escrever) |
| Restaurante | dentro de `public/projetos.html` | (a escrever) |

Todos seguem a mesma regra: **a marca fica nas variáveis do topo do CSS, os dados do negócio ficam num objeto `NEGOCIO` no começo do JS, e o resto do código não precisa mudar.**

## Do briefing ao ar

1. **Briefing com o cliente.** Pegue:
   - nome do negócio, endereço, horário e WhatsApp;
   - serviços com preço e tempo;
   - bairros atendidos (quando houver leva e traz ou entrega);
   - cores e logo, se existirem;
   - fotos reais do lugar, ou o pedido de desenhos;
   - domínio desejado.
2. **Duplicar a pasta do modelo.** Exemplo: `cp -r public/pata public/nome-do-cliente`. Depois troque os caminhos absolutos `/pata/` por `/nome-do-cliente/`; `grep -rn "/pata/" public/nome-do-cliente` mostra todos.
3. **Marca.** Troque as variáveis do bloco `:root` no topo do CSS: cores, fonte e raio. Confira o contraste de cada cor nova com o papel e com a tinta, que precisa ser de pelo menos 4,5:1 nos textos.
4. **Dados.** Preencha o `NEGOCIO` no começo do JS. A calculadora, a agenda, os planos e as mensagens do WhatsApp leem dele.
5. **Textos.** No HTML, troque:
   - `<title>` e `description`;
   - os títulos das seções;
   - as dúvidas;
   - o rodapé.

   Escreva como o dono do negócio fala.
6. **Imagens.** Use fotos do cliente, ou gere desenhos novos com o gerador local (veja o roteiro do nicho).
7. **Tirar as marcas de demonstração:**
   - a faixa "Site demonstrativo";
   - o `<meta name="robots" content="noindex">`;
   - o aviso da GBM no rodapé.
8. **Conferir.** Rode `node scripts/conferir-site.mjs /nome-do-cliente/ --fotos /tmp/fotos`. Ele aponta:
   - erros no console;
   - arquivos que não carregam;
   - rolagem para o lado;
   - campos sem nome;
   - links de WhatsApp quebrados;
   - o peso da página.

   Depois olhe as fotos e abra no celular de verdade.
9. **Publicar.**
   1. Suba num branch: o Netlify gera um link de prévia para o cliente aprovar.
   2. Com a aprovação, junte ao site principal.
   3. Ligue o domínio no Netlify.

## Pedidos de mudança

| Tamanho | Exemplos | Onde mexe |
|---|---|---|
| Pequena | preço, horário, texto, foto, bairro | `NEGOCIO` ou HTML |
| Média | cores, fonte, ordem ou retirada de seções, desenho novo | variáveis do CSS, HTML, gerador local |
| Grande | seção ou função nova (pagamento, login, cardápio com estoque) | orçamento à parte |

Quantas mudanças de cada tamanho entram em cada plano (Essencial, Profissional, Premium) é decisão da GBM. Anote aqui quando estiver definido.
