// Prensa Smash Burger: site demonstrativo da GBM Web.
// Fotos reais recortadas por ingrediente: o lanche desmonta na rolagem, solta vapor
// que reage ao dedo, gira no cardápio 3D e é montado camada por camada.
import { criarFumaca } from "./fumaca.js";

const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const params = new URLSearchParams(location.search);
const CAPTURA = params.has("captura");
const REDUZIR = !CAPTURA && matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];
const brl = (valor) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
// Marca os momentos-chave para sincronizar os efeitos sonoros do vídeo (?captura=1).
const marcar = (tipo) => { if (CAPTURA) (window.__eventos ||= []).push({ tipo, t: performance.now() }); };

// Sorteio com semente: o vídeo de demonstração sai sempre igual.
let semente = 147;
const sorteio = () => {
  semente = (semente + 0x6d2b79f5) | 0;
  let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Fatias de uma foto real de lanche montado (mesma luz, mesma lente), em px do site.
// y é o topo da fatia medido a partir da base do lanche: com esses valores as fatias
// formam exatamente a foto original. seat é onde a fatia de cima encosta (fração da
// altura, a partir do topo); foot é quanto a fatia desce além do apoio (fração, a partir de baixo).
const LARGURA = 996;
const CAMADAS = {
  "pao-base": { x: 102, y: -225, w: 801, h: 219, seat: 0.2685, centro: 0.567 },
  carne: { x: 102, y: -339, w: 852, h: 288, seat: 0.1203, foot: 0.4, centro: 0.343 },
  bacon: { x: 6, y: -399, w: 948, h: 258, seat: 0.2048, foot: 0.6332, centro: 0.317 },
  picles: { x: 150, y: -504, w: 804, h: 261, seat: 0.1911, foot: 0.3953, centro: 0.4 },
  cebola: { x: 129, y: -567, w: 765, h: 189, seat: 0.1789, foot: 0.4028, centro: 0.418 },
  tomate: { x: 108, y: -729, w: 849, h: 486, seat: 0.1566, foot: 0.5971, centro: 0.314 },
  alface: { x: 123, y: -768, w: 870, h: 342, seat: 0.1158, foot: 0.6635, centro: 0.287 },
  "pao-topo": { x: 180, y: -939, w: 693, h: 246, foot: 0.1439, centro: 0.511 }
};
const ORDEM = ["pao-base", "carne", "bacon", "picles", "cebola", "tomate", "alface", "pao-topo"];

function empilhar(ordem) {
  const topos = [];
  ordem.forEach((nome, i) => {
    const camada = CAMADAS[nome];
    if (!i) return topos.push(camada.y);
    const anterior = CAMADAS[ordem[i - 1]];
    const apoio = topos[i - 1] + anterior.h * anterior.seat;
    topos.push(apoio + camada.h * camada.foot - camada.h);
  });
  return topos;
}

function posicionar(img, nome) {
  const camada = CAMADAS[nome];
  img.style.left = `${(camada.x / LARGURA) * 100}%`;
  img.style.width = `${(camada.w / LARGURA) * 100}%`;
}

const MENU = [
  { id: "casa", nome: "Prensa da Casa", preco: 39.9, selo: "Mais pedido", desc: "Pão brioche selado na manteiga, blend 160 g prensado na chapa, queijo prato derretido, bacon crocante, picles da casa, cebola roxa, tomate, alface crespa e molho da casa." },
  { id: "classico", nome: "Clássico", preco: 26.9, desc: "Pão brioche, blend 160 g prensado na chapa, cheddar derretido e molho da casa. Simples, do jeito que tem que ser." },
  { id: "bacon", nome: "Bacon Prensado", preco: 31.9, desc: "Pão brioche, blend 160 g, cheddar, tiras de bacon crocante e barbecue da casa." },
  { id: "salada", nome: "Salada", preco: 29.9, desc: "Pão brioche, blend 160 g, cheddar, alface crespa, tomate, cebola roxa e maionese da casa." },
  { id: "crispy", nome: "Cebola Crispy", preco: 36.9, selo: "Novo", desc: "Pão brioche, blend 160 g, cheddar, bacon, cebola empanada na hora e maionese defumada." },
  { id: "frango", nome: "Frango Crocante", preco: 33.9, selo: "Picante", desc: "Pão brioche, sobrecoxa empanada e crocante, queijo prato, alface, tomate, cebola roxa e maionese de pimenta." }
];
// Fotos do cardápio na mesma escala (o pão de baixo tem a mesma largura em todas).
const FOTOS = { casa: [598, 565], classico: [519, 364], bacon: [687, 361], salada: [492, 402], crispy: [513, 484], frango: [632, 537] };
const COMBO = { preco: 12.9, desc: "batata frita 150 g + refri lata" };
const ACOMPANHAMENTOS = [
  { id: "batata", nome: "Batata frita", preco: 16.9 },
  { id: "batata-cheddar", nome: "Batata com cheddar e bacon", preco: 24.9, desc: "250 g, cheddar cremoso e bacon picado" },
  { id: "onion", nome: "Onion rings", preco: 19.9, desc: "8 anéis empanados, com maionese defumada" },
  { id: "refri", nome: "Refri lata", preco: 6.9, desc: "350 ml: cola, guaraná ou limão" },
  { id: "suco", nome: "Suco natural", preco: 10.9, desc: "400 ml: laranja, limão ou maracujá" },
  { id: "shake", nome: "Milkshake de doce de leite", preco: 21.9, desc: "400 ml, com calda e chantilly" }
];
const EXTRAS = {
  bacon: { nome: "bacon", preco: 5 },
  picles: { nome: "picles", preco: 2 },
  cebola: { nome: "cebola roxa", preco: 2 },
  tomate: { nome: "tomate", preco: 3 },
  alface: { nome: "alface", preco: 2 },
  carne: { nome: "blend extra", preco: 12 }
};
const BASE_MONTE = 24;
const MAX_RECHEIOS = 8;
const BAIRROS = [
  ["tatuape", "Tatuapé", 5],
  ["analia", "Anália Franco", 6],
  ["carrao", "Carrão", 6],
  ["mooca", "Mooca", 7],
  ["formosa", "Vila Formosa", 7],
  ["penha", "Penha", 8]
];
const MINIMO = 30;

/* ---------- Aberto agora (horário de São Paulo) ---------- */
function status() {
  const partes = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  const minutos = Number(partes.hour) * 60 + Number(partes.minute);
  const aberto = CAPTURA || (minutos >= 11 * 60 + 30 && minutos < 23 * 60 + 30);
  $("[data-status]").classList.toggle("is-closed", !aberto);
  $("[data-status-text]").textContent = aberto ? "Aberto agora" : "Fechado · abre 11h30";
}

/* ---------- Topo: o lanche desmonta, solta vapor e é prensado de novo ---------- */
function topo() {
  const secao = $("[data-hero]");
  const pin = $("[data-hero-pin]");
  const lanche = $("[data-burger]");
  const balanco = $("[data-bob]");
  const giro = $("[data-tilt]");
  const camadas = ORDEM.map((nome) => $(`[data-layer="${nome}"]`, giro));
  const etiquetas = ORDEM.map((nome) => $(`[data-label="${nome}"]`));
  const CARNE = ORDEM.indexOf("carne");
  const titulo = $("[data-hero-title]");
  const chamada = $("[data-hero-copy]");
  const prensado = $("[data-hero-press]");
  const dica = $("[data-scroll-hint]");
  const GAP = 66;
  const montado = ORDEM.map((nome) => CAMADAS[nome].y);
  const aberto = ORDEM.map((nome, i) => CAMADAS[nome].y - GAP * i);
  const alturaMontado = -Math.min(...montado);
  const alturaAberto = -Math.min(...aberto);
  const GIRO = [-1.5, 2, -2.5, 1.5, -2, 2.5, -1.5, 2];
  const DESVIO = [0, -14, 16, -10, 12, -16, 10, 0];
  const PROFUNDO = [-60, -40, -20, 0, 20, 40, 60, 80];
  let k = 1;

  camadas.forEach((img, i) => posicionar(img, ORDEM[i]));
  const medir = () => {
    k = lanche.clientWidth / LARGURA;
    lanche.style.height = `${alturaMontado * k}px`;
  };
  medir();
  camadas.forEach((img, i) => gsap.set(img, { y: montado[i] * k }));

  // Onde o lanche aberto cabe na tela (sem a chamada de baixo, que some).
  const aberturaAlvo = () => {
    const altura = pin.clientHeight;
    const largura = pin.clientWidth;
    const celular = largura < 720;
    const baseAtual = lanche.offsetTop + lanche.offsetHeight;
    const baseNova = altura - (celular ? 22 : 56);
    const topoLivre = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--strip")) + 56 + (celular ? 16 : 44);
    const escala = Math.min(1, (baseNova - topoLivre) / (alturaAberto * k));
    return { y: baseNova - baseAtual, x: celular ? -largura * 0.15 : 0, escala };
  };

  if (REDUZIR) {
    etiquetas.forEach((el) => el.remove());
    return { camadas, montado: () => montado.map((y) => y * k) };
  }

  let progressoAnterior = 0;
  let fumaca = null;
  const linha = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: secao,
      pin,
      start: "top top",
      end: () => `+=${innerHeight * 2.4}`,
      scrub: CAPTURA ? true : 0.7,
      invalidateOnRefresh: true,
      onRefreshInit: medir,
      onUpdate: () => {
        const tempo = linha.time();
        if (progressoAnterior < 0.87 && tempo >= 0.87) baforada();
        progressoAnterior = tempo;
      }
    }
  });
  linha
    .to(chamada, { autoAlpha: 0, y: 30, duration: 0.1 }, 0)
    .to(dica, { autoAlpha: 0, duration: 0.05 }, 0)
    .to(titulo, { autoAlpha: 0.1, scale: 0.9, duration: 0.25 }, 0)
    .to(lanche, { x: () => aberturaAlvo().x, y: () => aberturaAlvo().y, scale: () => aberturaAlvo().escala, duration: 0.32, ease: "power2.inOut" }, 0.04);
  camadas.forEach((img, i) => {
    linha.to(img, {
      y: () => aberto[i] * k, x: () => DESVIO[i] * k, z: () => PROFUNDO[i] * k, rotation: GIRO[i],
      duration: 0.32, ease: "power3.inOut"
    }, 0.04 + (ORDEM.length - 1 - i) * 0.008);
  });
  linha
    .to(etiquetas, { autoAlpha: 1, duration: 0.06, stagger: 0.014 }, 0.3)
    .to(etiquetas, { autoAlpha: 0, duration: 0.05 }, 0.7)
    .to(lanche, { x: 0, y: 0, scale: 1, duration: 0.12, ease: "power2.in" }, 0.74);
  camadas.forEach((img, i) => {
    linha.to(img, {
      y: () => montado[i] * k, x: 0, z: 0, rotation: 0,
      duration: 0.1, ease: "power4.in"
    }, 0.76 + i * 0.002);
  });
  linha
    .to(titulo, { autoAlpha: 0, duration: 0.04 }, 0.84)
    .to(balanco, { scaleY: 0.9, scaleX: 1.06, duration: 0.025, ease: "power2.out" }, 0.865)
    .to(balanco, { scaleY: 1, scaleX: 1, duration: 0.11, ease: "elastic.out(1, 0.35)" }, 0.89)
    .fromTo(prensado, { autoAlpha: 0, y: 24, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.07, ease: "back.out(2)" }, 0.88)
    .to({}, { duration: 0.08 }, 0.95);

  // Balanço e inclinação: o lanche parece ter volume.
  gsap.to(balanco, { y: -8, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
  const finoX = gsap.quickTo(giro, "rotationX", { duration: 0.9, ease: "power3" });
  const finoY = gsap.quickTo(giro, "rotationY", { duration: 0.9, ease: "power3" });
  let mouse = false;
  secao.addEventListener("pointermove", (evento) => {
    if (evento.pointerType !== "mouse") return;
    mouse = true;
    const caixa = pin.getBoundingClientRect();
    finoY(((evento.clientX - caixa.left) / caixa.width - 0.5) * 18);
    finoX(-((evento.clientY - caixa.top) / caixa.height - 0.5) * 10);
  });
  gsap.fromTo(giro, { rotationY: -9 }, { rotationY: 9, duration: 3.4, ease: "sine.inOut", yoyo: true, repeat: -1, paused: false, onUpdate() { if (mouse) this.kill(); } });

  // Etiquetas presas na borda de cada camada.
  const posicionarEtiquetas = () => {
    if (!etiquetas.some((el) => Number(el.style.opacity) > 0.01)) return;
    const caixa = pin.getBoundingClientRect();
    const celular = caixa.width < 720;
    const traco = celular ? 12 : 34;
    // de baixo para cima, sem uma etiqueta encostar na outra do mesmo lado
    const ultimo = { esquerda: Infinity, direita: Infinity };
    const espaco = celular ? 26 : 38;
    camadas.forEach((img, i) => {
      const etiqueta = etiquetas[i];
      const r = img.getBoundingClientRect();
      const esquerda = !celular && i % 2 === 1;
      const lado = esquerda ? "esquerda" : "direita";
      const meio = Math.min(r.top + r.height * CAMADAS[ORDEM[i]].centro - caixa.top, ultimo[lado] - espaco);
      ultimo[lado] = meio;
      etiqueta.classList.toggle("is-left", esquerda);
      etiqueta.style.setProperty("--line", `${traco}px`);
      const largura = etiqueta.offsetWidth;
      let x;
      if (esquerda) x = r.left - caixa.left + r.width * 0.1 - 7 - traco - 6 - largura;
      else x = r.right - caixa.left - r.width * 0.1 + 7 + traco + 6;
      x = Math.max(8, Math.min(caixa.width - largura - 8, x));
      etiqueta.style.transform = `translate(${x}px, ${meio - 11}px)`;
    });
  };

  // Vapor da chapa.
  const tela = $("[data-smoke]");
  try {
    fumaca = criarFumaca(tela, { simulacao: innerWidth < 720 ? 96 : 128, tinta: innerWidth < 720 ? 256 : 384, preservar: CAPTURA });
  } catch (erro) {
    console.warn("Fumaça desligada:", erro);
  }
  const caixaTela = () => tela.getBoundingClientRect();
  const fonte = (img, abertura, quantidade, dt) => {
    const c = caixaTela();
    const r = img.getBoundingClientRect();
    const x = (r.left + r.width * (0.5 + (sorteio() - 0.5) * abertura) - c.left) / c.width;
    const y = 1 - (r.top + r.height * 0.3 - c.top) / c.height;
    fumaca.splat(x, y, (sorteio() - 0.5) * 50, 40 + sorteio() * 50, quantidade * dt * 60, 0.0011 + sorteio() * 0.0012);
  };
  function baforada() {
    marcar("prensa");
    if (!fumaca) return;
    const c = caixaTela();
    const r = camadas[CARNE].getBoundingClientRect();
    const y = 1 - (r.top + r.height * 0.5 - c.top) / c.height;
    for (let i = 0; i < 6; i++) {
      const lado = i % 2 ? 1 : -1;
      const x = (lado > 0 ? r.right - r.width * 0.12 : r.left + r.width * 0.12) / c.width - c.left / c.width;
      fumaca.splat(x, y + (sorteio() - 0.5) * 0.04, lado * (260 + sorteio() * 220), 60 + sorteio() * 80, 0.22, 0.0035);
    }
  }
  let ponteiro = null;
  secao.addEventListener("pointermove", (evento) => {
    if (!fumaca) return;
    const c = caixaTela();
    const x = (evento.clientX - c.left) / c.width;
    const y = 1 - (evento.clientY - c.top) / c.height;
    if (ponteiro) {
      const dx = (x - ponteiro.x) * 5200;
      const dy = (y - ponteiro.y) * 5200;
      if (Math.abs(dx) + Math.abs(dy) > 1) fumaca.splat(x, y, dx, dy, 0.02, 0.0024);
    }
    ponteiro = { x, y };
  }, { passive: true });
  secao.addEventListener("pointerleave", () => { ponteiro = null; });

  let visivel = true;
  new IntersectionObserver(([entrada]) => { visivel = entrada.isIntersecting; }).observe(secao);
  let ultimo = 0;
  gsap.ticker.add((tempo) => {
    posicionarEtiquetas();
    if (!fumaca || !visivel || document.hidden) { ultimo = tempo; return; }
    const dt = Math.min(Math.max(tempo - ultimo, 0), 1 / 30);
    ultimo = tempo;
    if (!dt) return;
    fumaca.resize();
    if (sorteio() < 0.75) fonte(camadas[CARNE], 0.7, 0.05, dt);
    if (sorteio() < 0.45) fonte(camadas[ORDEM.length - 1], 0.5, 0.032, dt);
    fumaca.step(dt);
    fumaca.render(1);
  });

  return { camadas, montado: () => montado.map((y) => y * k) };
}

/* ---------- Pedido ---------- */
function criarCarrinho() {
  const itens = [];
  const avisos = new Set();
  const emitir = () => avisos.forEach((fn) => fn(itens));
  return {
    itens,
    adicionar(item) {
      const existente = itens.find((i) => i.id === item.id);
      if (existente) existente.qtd += 1;
      else itens.push({ ...item, qtd: 1 });
      emitir();
    },
    mudar(id, delta) {
      const item = itens.find((i) => i.id === id);
      if (!item) return;
      item.qtd += delta;
      if (item.qtd <= 0) itens.splice(itens.indexOf(item), 1);
      emitir();
    },
    subtotal: () => itens.reduce((soma, i) => soma + i.preco * i.qtd, 0),
    quantidade: () => itens.reduce((soma, i) => soma + i.qtd, 0),
    ouvir: (fn) => avisos.add(fn)
  };
}

function pedido(carrinho) {
  const contador = $("[data-cart-count]");
  const barra = $("[data-cart-bar]");
  const dialogo = $("[data-cart]");
  const previa = $("[data-preview]");
  const lista = $("[data-cart-items]");
  const vazio = $("[data-cart-empty]");
  const campos = $("[data-cart-fields]");
  const resumo = $("[data-cart-summary]");
  const aviso = $("[data-cart-warning]");
  const enviar = $("[data-cart-send]");
  const bairro = $("[data-bairro]");
  const formulario = $("[data-cart-form]");
  const endereco = $("[data-endereco]");

  bairro.innerHTML = BAIRROS.map(([id, nome, taxa]) => `<option value="${id}">Entrega · ${nome} (${brl(taxa)})</option>`).join("") + `<option value="retirada">Retirar no balcão (sem taxa)</option>`;
  $("[data-fees]").innerHTML = BAIRROS.map(([, nome, taxa]) => `<li><span>${nome}</span><strong>${brl(taxa)}</strong></li>`).join("");

  const taxa = () => (BAIRROS.find(([id]) => id === bairro.value) || [0, "", 0])[2];
  const desenhar = () => {
    const qtd = carrinho.quantidade();
    contador.textContent = qtd;
    contador.classList.toggle("has-items", qtd > 0);
    barra.hidden = qtd === 0;
    $("[data-cart-bar-count]").textContent = `${qtd} ${qtd === 1 ? "item" : "itens"}`;
    $("[data-cart-bar-total]").textContent = brl(carrinho.subtotal());
    vazio.hidden = qtd > 0;
    campos.hidden = qtd === 0;
    enviar.hidden = qtd === 0;
    lista.innerHTML = carrinho.itens.map((item) => `
      <li>
        <span class="item-name">${item.nome}</span>
        <span class="item-price">${brl(item.preco * item.qtd)}</span>
        ${item.detalhe ? `<span class="item-detail">${item.detalhe}</span>` : ""}
        <span class="qty">
          <button type="button" data-menos="${item.id}" aria-label="Tirar um ${item.nome}">−</button>
          <span>${item.qtd}</span>
          <button type="button" data-mais="${item.id}" aria-label="Mais um ${item.nome}">+</button>
        </span>
      </li>`).join("");
    const entrega = bairro.value !== "retirada";
    endereco.hidden = !entrega;
    const subtotal = carrinho.subtotal();
    const nomeBairro = (BAIRROS.find(([id]) => id === bairro.value) || [0, ""])[1];
    resumo.innerHTML = qtd ? `
      <p><span>Subtotal</span><span>${brl(subtotal)}</span></p>
      <p><span>${entrega ? `Entrega · ${nomeBairro}` : "Retirada no balcão"}</span><span>${brl(entrega ? taxa() : 0)}</span></p>
      <p class="total"><span>Total</span><span>${brl(subtotal + (entrega ? taxa() : 0))}</span></p>` : "";
    aviso.hidden = true;
  };
  carrinho.ouvir(() => {
    desenhar();
    gsap.fromTo(contador, { scale: 1.6 }, { scale: 1, duration: 0.45, ease: "back.out(3)", clearProps: "scale" });
  });
  bairro.addEventListener("change", desenhar);
  lista.addEventListener("click", (evento) => {
    const menos = evento.target.closest("[data-menos]");
    const mais = evento.target.closest("[data-mais]");
    if (menos) carrinho.mudar(menos.dataset.menos, -1);
    if (mais) carrinho.mudar(mais.dataset.mais, 1);
  });
  const abrir = () => { desenhar(); dialogo.showModal(); };
  $("[data-cart-open]").addEventListener("click", abrir);
  barra.addEventListener("click", abrir);
  dialogo.addEventListener("click", (evento) => { if (evento.target === dialogo) dialogo.close(); });
  previa.addEventListener("click", (evento) => { if (evento.target === previa) previa.close(); });
  $("[data-preview-close]").addEventListener("click", () => previa.close());
  $("[data-preview-back]").addEventListener("click", () => previa.close());

  const mensagem = () => {
    const dados = new FormData(formulario);
    const entrega = bairro.value !== "retirada";
    const nomeBairro = (BAIRROS.find(([id]) => id === bairro.value) || [0, ""])[1];
    const subtotal = carrinho.subtotal();
    const linhas = [
      "Olá, Prensa! Quero fazer um pedido:",
      "",
      ...carrinho.itens.map((item) => `${item.qtd}x ${item.nome}${item.detalhe ? `: ${item.detalhe}` : ""} (${brl(item.preco * item.qtd)})`),
      "",
      `Subtotal: ${brl(subtotal)}`,
      entrega ? `Entrega ${nomeBairro}: ${brl(taxa())}` : "Retirada no balcão",
      `Total: ${brl(subtotal + (entrega ? taxa() : 0))}`,
      "",
      `Nome: ${String(dados.get("nome")).trim()}`
    ];
    if (entrega) linhas.push(`Endereço: ${String(dados.get("endereco")).trim()}`);
    linhas.push(`Pagamento: ${dados.get("pagamento")}`);
    const obs = String(dados.get("obs") || "").trim();
    if (obs) linhas.push(`Obs.: ${obs}`);
    return linhas.join("\n");
  };
  const conferir = () => {
    const nome = formulario.elements.nome;
    const rua = formulario.elements.endereco;
    const entrega = bairro.value !== "retirada";
    nome.setAttribute("aria-invalid", String(!nome.value.trim()));
    rua.setAttribute("aria-invalid", String(entrega && !rua.value.trim()));
    if (!carrinho.quantidade()) return "Escolha pelo menos um lanche.";
    if (entrega && carrinho.subtotal() < MINIMO) return `O pedido mínimo para entrega é ${brl(MINIMO)}. Faltam ${brl(MINIMO - carrinho.subtotal())}.`;
    if (!nome.value.trim()) return "Diga seu nome para a loja saber de quem é o pedido.";
    if (entrega && !rua.value.trim()) return "Coloque o endereço com número para a entrega.";
    return "";
  };
  enviar.addEventListener("click", () => {
    const problema = conferir();
    if (problema) {
      aviso.textContent = problema;
      aviso.hidden = false;
      return;
    }
    $("[data-preview-text]").textContent = mensagem();
    dialogo.close();
    previa.showModal();
  });
  desenhar();
  return { abrir, enviar: () => enviar.click() };
}

/* ---------- Cardápio 3D: anel que gira com o dedo ---------- */
function cardapio(carrinho) {
  const palco = $("[data-ring]");
  const trilho = $("[data-ring-track]");
  const N = MENU.length;
  const passo = 360 / N;
  const estado = { rot: 0 };
  let raio = 260;
  let atual = -1;
  const cartoes = MENU.map((item) => {
    const cartao = document.createElement("article");
    cartao.className = "ring-card";
    const [w, h] = FOTOS[item.id];
    cartao.innerHTML = `${item.selo ? `<span class="ring-tag">${item.selo}</span>` : ""}<img src="/prensa/img/lanche-${item.id}.webp" alt="${item.nome}" width="${w}" height="${h}" style="width:${((w / 760) * 100).toFixed(2)}%" loading="lazy" decoding="async"><h3>${item.nome}</h3><p>${brl(item.preco)}</p>`;
    trilho.append(cartao);
    return cartao;
  });
  const combo = $("[data-menu-combo]");
  const selo = $("[data-menu-tag]");
  const preco = () => MENU[atual].preco + (combo.checked ? COMBO.preco : 0);
  const mostrarPreco = () => { $("[data-menu-price]").textContent = brl(preco()); };
  const mostrar = (indice) => {
    atual = indice;
    const item = MENU[indice];
    $("[data-menu-name]").textContent = item.nome;
    $("[data-menu-desc]").textContent = item.desc;
    selo.textContent = item.selo || "";
    selo.hidden = !item.selo;
    mostrarPreco();
  };
  combo.addEventListener("change", mostrarPreco);
  const desenhar = () => {
    trilho.style.transform = `translateZ(${-raio}px) rotateY(${estado.rot}deg)`;
    cartoes.forEach((cartao, i) => {
      const relativo = ((((i * passo + estado.rot) % 360) + 540) % 360) - 180;
      const frente = Math.cos((relativo * Math.PI) / 180);
      cartao.style.filter = `brightness(${(0.3 + 0.7 * Math.max(0, frente)).toFixed(3)})`;
    });
    const ativo = ((Math.round(-estado.rot / passo) % N) + N) % N;
    if (ativo !== atual) mostrar(ativo);
  };
  const medir = () => {
    const largura = innerWidth < 720 ? 186 : 228;
    palco.style.setProperty("--cw", `${largura}px`);
    palco.style.setProperty("--ch", `${Math.round(largura * 1.42)}px`);
    raio = Math.round(largura / 2 / Math.tan(Math.PI / N) + 30);
    cartoes.forEach((cartao, i) => { cartao.style.transform = `rotateY(${i * passo}deg) translateZ(${raio}px)`; });
    desenhar();
  };
  const irPara = (indice, duracao = 0.9) => {
    const base = -indice * passo;
    const alvo = base + 360 * Math.round((estado.rot - base) / 360);
    gsap.to(estado, { rot: alvo, duration: duracao, ease: "power3.out", onUpdate: desenhar, overwrite: true });
  };
  let arrastando = false;
  let moveu = false;
  let inicioX = 0;
  let inicioRot = 0;
  let anteriorX = 0;
  let anteriorT = 0;
  let velocidade = 0;
  let tocado = null;
  palco.addEventListener("pointerdown", (evento) => {
    arrastando = true;
    moveu = false;
    tocado = evento.target.closest(".ring-card");
    inicioX = anteriorX = evento.clientX;
    inicioRot = estado.rot;
    anteriorT = performance.now();
    velocidade = 0;
    gsap.killTweensOf(estado);
    palco.setPointerCapture(evento.pointerId);
    palco.classList.add("is-dragging");
  });
  palco.addEventListener("pointermove", (evento) => {
    if (!arrastando) return;
    const dx = evento.clientX - inicioX;
    if (Math.abs(dx) > 5) moveu = true;
    estado.rot = inicioRot + dx * 0.34;
    const agora = performance.now();
    const dt = Math.max(1, agora - anteriorT);
    velocidade = velocidade * 0.5 + (((evento.clientX - anteriorX) * 0.34) / dt) * 1000 * 0.5;
    anteriorT = agora;
    anteriorX = evento.clientX;
    desenhar();
  });
  const soltar = () => {
    if (!arrastando) return;
    arrastando = false;
    palco.classList.remove("is-dragging");
    if (!moveu) {
      if (tocado) irPara(cartoes.indexOf(tocado));
      return;
    }
    const alvo = Math.round((estado.rot + velocidade * 0.32) / passo) * passo;
    gsap.to(estado, { rot: alvo, duration: Math.min(1.7, 0.55 + Math.abs(alvo - estado.rot) / 240), ease: "power3.out", onUpdate: desenhar });
  };
  palco.addEventListener("pointerup", soltar);
  palco.addEventListener("pointercancel", soltar);
  palco.addEventListener("keydown", (evento) => {
    if (evento.key === "ArrowLeft") { evento.preventDefault(); irPara((atual - 1 + N) % N); }
    if (evento.key === "ArrowRight") { evento.preventDefault(); irPara((atual + 1) % N); }
  });
  $("[data-ring-prev]").addEventListener("click", () => irPara((atual - 1 + N) % N));
  $("[data-ring-next]").addEventListener("click", () => irPara((atual + 1) % N));
  $("[data-menu-add]").addEventListener("click", () => {
    const item = MENU[atual];
    if (combo.checked) carrinho.adicionar({ id: `${item.id}-combo`, nome: `${item.nome} (combo)`, detalhe: COMBO.desc, preco: preco() });
    else carrinho.adicionar({ id: item.id, nome: item.nome, preco: item.preco });
  });
  // Acompanhamentos e bebidas
  $("[data-sides]").innerHTML = ACOMPANHAMENTOS.filter((a) => a.desc).map((a) => `
    <li>
      <div><strong>${a.nome}</strong><span>${a.desc}</span></div>
      <p>${brl(a.preco)}</p>
      <button class="side-add" type="button" data-side="${a.id}" aria-label="Adicionar ${a.nome}">+</button>
    </li>`).join("");
  $$("[data-side]").forEach((botao) => botao.addEventListener("click", () => {
    const a = ACOMPANHAMENTOS.find((x) => x.id === botao.dataset.side);
    carrinho.adicionar({ id: a.id, nome: a.nome, preco: a.preco });
    gsap.fromTo(botao, { scale: 0.8 }, { scale: 1, duration: 0.35, ease: "back.out(3)" });
  }));
  addEventListener("resize", medir);
  medir();
  if (!REDUZIR) {
    ScrollTrigger.create({
      trigger: palco,
      start: "top 80%",
      once: true,
      onEnter: () => gsap.from(estado, { rot: estado.rot + 150, duration: 1.8, ease: "power3.out", onUpdate: desenhar })
    });
  }
  return { irPara, girar: (graus, duracao = 1.2) => gsap.to(estado, { rot: estado.rot + graus, duration: duracao, ease: "power2.inOut", onUpdate: desenhar }) };
}

/* ---------- Monte o seu: camadas caem com gravidade e quicam ---------- */
function monte(carrinho) {
  const palco = $("[data-build-stage]");
  const pilha = $("[data-build-stack]");
  const pecas = [];
  let fechado = false;
  let k = 1;
  let escala = 1;
  const GRAVIDADE = 4200;

  const criar = (nome) => {
    const img = new Image();
    img.src = `/prensa/img/camada-${nome}.webp`;
    img.alt = "";
    img.decoding = "async";
    img.className = "camada";
    img.dataset.layer = nome;
    posicionar(img, nome);
    pilha.append(img);
    return img;
  };
  const desenharPeca = (peca) => {
    peca.el.style.transform = `translate3d(0, ${peca.y.toFixed(2)}px, 0) scale(${(1 + peca.sq * 0.5).toFixed(4)}, ${(1 - peca.sq).toFixed(4)})`;
  };
  const recalcular = (animar = true) => {
    k = pilha.clientWidth / LARGURA;
    const topos = empilhar(pecas.map((p) => p.nome));
    pecas.forEach((peca, i) => {
      peca.alvo = topos[i] * k;
      if (peca.assentada) peca.y = peca.alvo;
      desenharPeca(peca);
    });
    const altura = -Math.min(...topos) * k;
    pilha.style.height = `${altura}px`;
    const livre = palco.clientHeight - 46 - 44;
    escala = Math.min(1, livre / altura);
    gsap.to(pilha, { scale: escala, duration: animar ? 0.6 : 0, ease: "power2.out" });
  };
  const adicionarPeca = (nome, cair = true) => {
    const peca = { nome, el: criar(nome), y: 0, vy: 0, alvo: 0, sq: 0, vsq: 0, assentada: !cair || REDUZIR };
    pecas.push(peca);
    recalcular();
    if (!peca.assentada) {
      peca.y = peca.alvo - (palco.clientHeight + 120) / escala;
      peca.vy = 0;
      desenharPeca(peca);
    }
  };
  ["pao-base", "carne"].forEach((nome) => adicionarPeca(nome, false));

  gsap.ticker.add((tempo, delta) => {
    const dt = Math.min(delta / 1000, 1 / 30);
    pecas.forEach((peca, i) => {
      let mexeu = false;
      if (!peca.assentada) {
        peca.vy += GRAVIDADE * dt;
        peca.y += peca.vy * dt;
        if (peca.y >= peca.alvo) {
          peca.y = peca.alvo;
          const impacto = peca.vy;
          if (impacto > 380) {
            if (!peca.tocou) { peca.tocou = true; marcar(peca.nome === "pao-topo" ? "fecha" : "pouso"); }
            peca.vy = -impacto * 0.2;
            peca.vsq += impacto * 0.0011;
            for (let j = i - 1, forca = 0.0006; j >= 0 && forca > 0.0001; j--, forca *= 0.55) pecas[j].vsq += impacto * forca;
          } else {
            peca.vy = 0;
            peca.assentada = true;
          }
        }
        mexeu = true;
      }
      if (Math.abs(peca.sq) > 0.0004 || Math.abs(peca.vsq) > 0.004) {
        const forca = -320 * peca.sq - 16 * peca.vsq;
        peca.vsq += forca * dt;
        peca.sq += peca.vsq * dt;
        mexeu = true;
      } else if (peca.sq) {
        peca.sq = 0;
        peca.vsq = 0;
        mexeu = true;
      }
      if (mexeu) desenharPeca(peca);
    });
  });

  const recheios = () => pecas.slice(2).filter((p) => EXTRAS[p.nome]).map((p) => p.nome);
  const preco = () => BASE_MONTE + recheios().reduce((soma, nome) => soma + EXTRAS[nome].preco, 0);
  const descrever = () => {
    const contagem = {};
    recheios().forEach((nome) => { contagem[nome] = (contagem[nome] || 0) + 1; });
    return Object.entries(contagem).map(([nome, qtd]) => `${qtd > 1 ? `${qtd}x ` : ""}${EXTRAS[nome].nome}`).join(", ");
  };
  const atualizar = () => {
    const lista = descrever();
    $("[data-build-price]").textContent = brl(preco());
    const base = "Pão, blend 160 g com queijo prato, molho da casa";
    $("[data-build-list]").textContent = `${base}${lista ? `, ${lista}` : ""}${fechado ? " e pão de cima" : ""}`;
    $$("[data-add]").forEach((botao) => { botao.disabled = fechado || recheios().length >= MAX_RECHEIOS; });
    $("[data-build-undo]").disabled = pecas.length <= 2;
    $("[data-build-close]").disabled = fechado || !recheios().length;
    $("[data-build-add]").disabled = !fechado;
    $("[data-build-hint]").hidden = pecas.length > 2;
  };
  const adicionar = (nome) => {
    if (fechado || recheios().length >= MAX_RECHEIOS) return;
    adicionarPeca(nome);
    atualizar();
  };
  const fechar = () => {
    if (fechado || !recheios().length) return;
    fechado = true;
    adicionarPeca("pao-topo");
    atualizar();
  };
  const desfazer = () => {
    if (pecas.length <= 2) return;
    const peca = pecas.pop();
    if (peca.nome === "pao-topo") fechado = false;
    peca.el.style.transition = "transform 0.35s ease-in, opacity 0.35s ease-in";
    peca.el.style.transform = `translate3d(0, ${peca.y - 160}px, 0)`;
    peca.el.style.opacity = "0";
    setTimeout(() => peca.el.remove(), 400);
    recalcular();
    atualizar();
  };
  const limpar = () => {
    while (pecas.length > 2) pecas.pop().el.remove();
    fechado = false;
    recalcular();
    atualizar();
  };
  $$("[data-add]").forEach((botao) => botao.addEventListener("click", () => adicionar(botao.dataset.add)));
  $("[data-build-undo]").addEventListener("click", desfazer);
  $("[data-build-close]").addEventListener("click", fechar);
  $("[data-build-add]").addEventListener("click", () => {
    carrinho.adicionar({ id: `monte-${recheios().join("-")}`, nome: "Monte o seu", detalhe: descrever(), preco: preco() });
    limpar();
  });
  addEventListener("resize", () => recalcular(false));
  atualizar();
  return { adicionar, fechar, desfazer };
}

/* ---------- Início ---------- */
status();
setInterval(status, 60000);
const carrinho = criarCarrinho();
const loja = pedido(carrinho);
topo();
const anel = cardapio(carrinho);
const montador = monte(carrinho);
$("[data-month-add]").addEventListener("click", () => carrinho.adicionar({ id: "mes", nome: "Bacon & Ervas (lanche do mês)", preco: 29.9 }));
addEventListener("load", () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());

// Usado só para gravar o vídeo de demonstração (?captura=1).
if (CAPTURA) window.__prensa = { anel, montador, carrinho, loja };
