// Prensa Smash Burger: site demonstrativo da GBM Web.
// Vídeos gerados com IA a partir de fotos reais: o lanche abre e é prensado na rolagem,
// solta vapor que reage ao dedo, gira no cardápio 3D e é montado na frente do cliente.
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

// Vídeos gerados com IA a partir das fotos reais, guardados como sequência de quadros WebP
// (só a área com lanche). quadro = tamanho do quadro inteiro; recorte = [x, y, l, a] guardado.
const VIDEOS = {
  topo: { pasta: "/prensa/video/topo", n: 81, fps: 16, quadro: [960, 1664], recorte: [60, 162, 828, 1260] },
  mes: { pasta: "/prensa/video/mes", n: 41, fps: 16, quadro: [1200, 692], recorte: [0, 0, 1010, 692] }
};
// Vídeo do topo: o lanche abre até `aberto` (s) e flutua até `pausa`; para fechar, o vídeo volta.
// base/alto: pé do lanche fechado e topo do lanche aberto; carne: [x0, x1, y fechado, y aberto].
// Etiquetas presas às camadas no lanche aberto:
// [nome, x da borda direita, y do meio] em fração da tela, no início e no fim da pausa aberta.
const TOPO = {
  aberto: 2.5, pausa: 4,
  base: 0.75, alto: 0.12, carne: [0.17, 0.83, 0.65, 0.57],
  etiquetas: [
    ["pao-topo", [0.818, 0.23], [0.838, 0.19]],
    ["alface", [0.88, 0.32], [0.869, 0.29]],
    ["tomate", [0.793, 0.43], [0.765, 0.385]],
    ["cebola", [0.797, 0.5], [0.777, 0.455]],
    ["carne", [0.859, 0.57], [0.849, 0.53]],
    ["pao-base", [0.885, 0.695], [0.885, 0.695]]
  ]
};
// Monte o seu: camadas reais recortadas do lanche aberto do topo (bacon e picles vêm de outras
// tomadas), na escala do quadro do topo. tam = [l, a] em px; base = altura (do alto da imagem)
// em que a camada encosta na de baixo; topo = onde a de cima encosta nela. De baixo para cima.
const CAMADAS = [
  { id: "pao-baixo", tam: [747, 201], base: 201, topo: 60 },
  { id: "carne", tam: [704, 192], base: 175, topo: 55 },
  { id: "carne-extra", img: "carne", espelho: true, extra: "carne", tam: [704, 192], base: 175, topo: 55 },
  { id: "bacon", extra: "bacon", tam: [831, 260], base: 120, topo: 40 },
  { id: "picles", extra: "picles", tam: [652, 155], base: 130, topo: 75 },
  { id: "cebola", extra: "cebola", tam: [572, 142], base: 110, topo: 50 },
  { id: "tomate", extra: "tomate", tam: [528, 148], base: 140, topo: 50 },
  { id: "alface", extra: "alface", tam: [682, 144], base: 120, topo: 40 },
  { id: "pao-cima", tam: [682, 239], base: 230, topo: 0 }
];
// Cardápio: no cartão da frente o lanche abre em camadas, segura, fecha e é prensado.
// Quadros com fundo transparente. lanche = [x0, x1, pé] do lanche fechado e alto = topo do
// lanche aberto, em fração do quadro; aberto/pausa em segundos de vídeo.
const MENU_VIDEOS = {
  casa: { n: 44, fps: 12, quadro: [600, 1040], recorte: [38, 108, 515, 679], lanche: [0.1, 0.9, 0.736], alto: 0.111, aberto: 1.92, pausa: 3.58 },
  classico: { n: 44, fps: 12, quadro: [600, 1040], recorte: [40, 100, 510, 675], lanche: [0.08, 0.898, 0.724], alto: 0.109, aberto: 3.17, pausa: 3.58 },
  bacon: { n: 44, fps: 12, quadro: [600, 1040], recorte: [0, 144, 583, 617], lanche: [0.04, 0.958, 0.711], alto: 0.156, aberto: 2.42, pausa: 3.58 },
  salada: { n: 44, fps: 12, quadro: [600, 1040], recorte: [54, 124, 492, 668], lanche: [0.1, 0.9, 0.74], alto: 0.126, aberto: 2.58, pausa: 3.58 },
  crispy: { n: 44, fps: 12, quadro: [600, 1040], recorte: [50, 122, 498, 713], lanche: [0.1, 0.9, 0.782], alto: 0.124, aberto: 2.67, pausa: 3.58 },
  frango: { n: 44, fps: 12, quadro: [600, 1040], recorte: [0, 120, 551, 682], lanche: [0.1, 0.898, 0.75], alto: 0.123, aberto: 2.33, pausa: 3.58 }
};
// velocidade da animação dos cartões (o Reel passa pelo cardápio inteiro mais rápido)
let RITMO_MENU = 1;
for (const [id, v] of Object.entries(MENU_VIDEOS)) VIDEOS[`menu-${id}`] = { pasta: `/prensa/video/menu/${id}`, ...v };

// Desenha uma sequência de quadros num canvas, com mistura entre quadros vizinhos.
function sequencia(nome, tela, { foco = [0.5, 0.5], transparente = false } = {}) {
  const v = VIDEOS[nome];
  const [qw, qh] = v.quadro;
  const [rx, ry, rw, rh] = v.recorte;
  const quadros = new Array(v.n);
  const ctx = tela.getContext("2d");
  const duracao = (v.n - 1) / v.fps;
  let pronto = null;
  let geo = null;
  let ultimo = null;
  const url = (i) => `${v.pasta}/${String(i).padStart(3, "0")}.webp`;
  const pendentes = [];
  const abrir = (i) => (pendentes[i] ||= new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => { quadros[i] = img; resolve(); });
    img.onerror = () => resolve();
    img.src = url(i);
  }));
  const carregar = (lista) => {
    if (lista) return Promise.all(lista.map(abrir));
    if (!pronto) {
      // primeiro, último e meio; depois o resto em ordem, poucos de cada vez
      pronto = Promise.all([0, v.n - 1].map(abrir)).then(async () => {
        const fila = [];
        for (let i = 1; i < v.n - 1; i++) if (!quadros[i]) fila.push(i);
        let p = 0;
        const trabalhador = async () => { while (p < fila.length) await abrir(fila[p++]); };
        await Promise.all([trabalhador(), trabalhador(), trabalhador(), trabalhador()]);
      });
    }
    return pronto;
  };
  const medir = () => {
    const dpr = Math.min(devicePixelRatio || 1, 3);
    const w = Math.max(1, Math.round(tela.clientWidth * dpr));
    const h = Math.max(1, Math.round(tela.clientHeight * dpr));
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
    // cobre a tela inteira, centrado no foco
    const s = Math.max(w / qw, h / qh);
    const x = Math.min(0, Math.max(w - qw * s, w / 2 - foco[0] * qw * s));
    const y = Math.min(0, Math.max(h - qh * s, h / 2 - foco[1] * qh * s));
    geo = { s, x, y, w, h };
    ultimo = null;
  };
  const perto = (i) => {
    for (let d = 0; d < v.n; d++) {
      if (quadros[i - d]) return quadros[i - d];
      if (quadros[i + d]) return quadros[i + d];
    }
    return null;
  };
  const pintar = (img, alfa) => {
    ctx.globalAlpha = alfa;
    ctx.drawImage(img, geo.x + rx * geo.s, geo.y + ry * geo.s, rw * geo.s, rh * geo.s);
  };
  const desenhar = (t) => {
    if (!geo || tela.width !== Math.round(tela.clientWidth * Math.min(devicePixelRatio || 1, 3))) medir();
    const f = Math.min(v.n - 1, Math.max(0, t * v.fps));
    const chave = Math.round(f * 8) / 8;
    if (chave === ultimo) return;
    const i = Math.floor(f);
    const a = quadros[i] || perto(i);
    if (!a) return;
    ultimo = quadros[i] ? chave : null;
    ctx.globalAlpha = 1;
    if (transparente) ctx.clearRect(0, 0, geo.w, geo.h);
    else {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, geo.w, geo.h);
    }
    pintar(a, 1);
    const b = quadros[i + 1];
    if (b && f - i > 0.01 && quadros[i]) pintar(b, f - i);
    ctx.globalAlpha = 1;
  };
  addEventListener("resize", () => { geo = null; });
  return { carregar, desenhar, medir, duracao, primeiro: url(0), ultimo: url(v.n - 1) };
}


const MENU = [
  { id: "casa", nome: "Prensa da Casa", preco: 34.9, selo: "Mais pedido", desc: "Pão brioche selado na manteiga, blend 160 g prensado na chapa, cheddar derretido, cebola roxa, tomate, alface crespa e molho da casa." },
  { id: "classico", nome: "Clássico", preco: 26.9, desc: "Pão brioche, blend 160 g prensado na chapa, cheddar derretido e molho da casa. Simples, do jeito que tem que ser." },
  { id: "bacon", nome: "Bacon Prensado", preco: 31.9, desc: "Pão brioche, blend 160 g, cheddar, tiras de bacon crocante e barbecue da casa." },
  { id: "salada", nome: "Salada Bacon", preco: 36.9, desc: "Pão brioche, blend 160 g, queijo prato, bacon crocante, cebola roxa, tomate, alface crespa e maionese da casa." },
  { id: "crispy", nome: "Cebola Crispy", preco: 36.9, selo: "Novo", desc: "Pão brioche, blend 160 g, cheddar, bacon, cebola empanada na hora e maionese defumada." },
  { id: "frango", nome: "Frango Crocante", preco: 33.9, selo: "Picante", desc: "Pão brioche, sobrecoxa empanada e crocante, queijo prato, alface, tomate, cebola roxa e maionese de pimenta." }
];
// Fotos do cardápio na mesma escala (o pão de baixo tem a mesma largura em todas).
const FOTOS = { casa: [492, 402], classico: [519, 364], bacon: [687, 361], salada: [583, 542], crispy: [513, 484], frango: [632, 537] };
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

/* ---------- Topo: vídeo do lanche abrindo e sendo prensado, preso à rolagem ---------- */
function topo() {
  const secao = $("[data-hero]");
  const pin = $("[data-hero-pin]");
  const tela = $("[data-hero-video]");
  const etiquetas = TOPO.etiquetas.map(([nome]) => $(`[data-label="${nome}"]`));
  const titulo = $("[data-hero-title]");
  const chamada = $("[data-hero-copy]");
  const prensado = $("[data-hero-press]");
  const dica = $("[data-scroll-hint]");
  const video = sequencia("topo", tela);
  const estado = { t: 0 };
  video.carregar(CAPTURA ? null : [0]).then(() => video.desenhar(0));

  if (REDUZIR) {
    etiquetas.forEach((el) => el.remove());
    return { pronto: video.carregar([0]) };
  }
  const pronto = video.carregar();

  // No celular o lanche aberto vai um pouco para a esquerda (as etiquetas ficam à direita)
  // e diminui se o topo dele passar do cabeçalho.
  const aberturaAlvo = () => {
    const caixa = pin.getBoundingClientRect();
    const celular = caixa.width < 720;
    const r = tela.getBoundingClientRect();
    const base = r.top + r.height * TOPO.base;
    const alto = r.top + r.height * TOPO.alto;
    const livre = caixa.top + parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--strip")) + 56 + (celular ? 14 : 40);
    const escala = Math.min(1, (base - livre) / (base - alto));
    return { x: celular ? -caixa.width * 0.13 : 0, escala };
  };
  gsap.set(tela, { transformOrigin: `50% ${TOPO.base * 100}%` });

  let tempoAnterior = 0;
  const linha = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: secao,
      pin,
      start: "top top",
      end: () => `+=${innerHeight * 2.4}`,
      scrub: CAPTURA ? true : 0.7,
      invalidateOnRefresh: true,
      onUpdate: () => {
        const tempo = linha.time();
        if (tempoAnterior < 0.87 && tempo >= 0.87) baforada();
        tempoAnterior = tempo;
      }
    }
  });
  linha
    .to(chamada, { autoAlpha: 0, y: 30, duration: 0.1 }, 0)
    .to(dica, { autoAlpha: 0, duration: 0.05 }, 0)
    .to(titulo, { autoAlpha: 0, scale: 0.9, duration: 0.25 }, 0)
    .to(tela, { x: () => aberturaAlvo().x, scale: () => aberturaAlvo().escala, duration: 0.3, ease: "power2.inOut" }, 0.04)
    .fromTo(estado, { t: 0 }, { t: TOPO.aberto, duration: 0.3, ease: "power1.inOut" }, 0.04)
    .to(estado, { t: TOPO.pausa, duration: 0.36 }, 0.34)
    .to(etiquetas, { autoAlpha: 1, duration: 0.06, stagger: 0.014 }, 0.32)
    .to(etiquetas, { autoAlpha: 0, duration: 0.05 }, 0.7)
    .to(tela, { x: 0, scale: 1, duration: 0.14, ease: "power2.inOut" }, 0.72)
    // fecha voltando o mesmo vídeo: termina exatamente na foto real
    .to(estado, { t: 0, duration: 0.14, ease: "power2.in" }, 0.72)
    .to(tela, { scaleY: 0.9, scaleX: 1.05, duration: 0.02, ease: "power2.out" }, 0.865)
    .to(tela, { scaleY: 1, scaleX: 1, duration: 0.11, ease: "elastic.out(1, 0.35)" }, 0.885)
    .fromTo(prensado, { autoAlpha: 0, y: 24, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.07, ease: "back.out(2)" }, 0.88)
    .to({}, { duration: 0.05 }, 0.95);

  // Etiquetas presas às camadas do lanche aberto.
  const noQuadro = ([fx, fy]) => {
    const r = tela.getBoundingClientRect();
    return { x: r.left + r.width * fx, y: r.top + r.height * fy };
  };
  const posicionarEtiquetas = () => {
    if (!etiquetas.some((el) => Number(el.style.opacity) > 0.01)) return;
    const caixa = pin.getBoundingClientRect();
    const celular = caixa.width < 720;
    const traco = celular ? 12 : 34;
    const k = Math.min(1, Math.max(0, (estado.t - TOPO.aberto) / (TOPO.pausa - TOPO.aberto)));
    const ultimo = { esquerda: Infinity, direita: Infinity };
    const espaco = celular ? 26 : 38;
    // de baixo para cima, sem uma etiqueta encostar na outra do mesmo lado
    for (let i = etiquetas.length - 1; i >= 0; i--) {
      const etiqueta = etiquetas[i];
      const [, de, ate] = TOPO.etiquetas[i];
      const ponto = noQuadro([de[0] + (ate[0] - de[0]) * k, de[1] + (ate[1] - de[1]) * k]);
      const esquerda = !celular && i % 2 === 1;
      const lado = esquerda ? "esquerda" : "direita";
      const meio = Math.min(ponto.y - caixa.top, ultimo[lado] - espaco);
      ultimo[lado] = meio;
      etiqueta.classList.toggle("is-left", esquerda);
      etiqueta.style.setProperty("--line", `${traco}px`);
      const largura = etiqueta.offsetWidth;
      const r = tela.getBoundingClientRect();
      let x;
      if (esquerda) x = r.left + (r.right - ponto.x) - caixa.left - 7 - traco - 6 - largura;
      else x = ponto.x - caixa.left + 7 + traco + 6;
      x = Math.max(8, Math.min(caixa.width - largura - 8, x));
      etiqueta.style.transform = `translate(${x}px, ${meio - 11}px)`;
    }
  };

  // Vapor da chapa: sai da carne e reage ao dedo.
  let fumaca = null;
  const fumacaTela = $("[data-smoke]");
  try {
    fumaca = criarFumaca(fumacaTela, { simulacao: innerWidth < 720 ? 96 : 128, tinta: innerWidth < 720 ? 256 : 384, preservar: CAPTURA });
  } catch (erro) {
    console.warn("Fumaça desligada:", erro);
  }
  const caixaTela = () => fumacaTela.getBoundingClientRect();
  const carne = () => {
    const [x0, x1, fechado, aberto] = TOPO.carne;
    const y = fechado + (aberto - fechado) * Math.min(1, estado.t / TOPO.aberto);
    const a = noQuadro([x0, y]);
    const b = noQuadro([x1, y]);
    return { left: a.x, right: b.x, y: a.y, width: b.x - a.x };
  };
  const fonte = (abertura, quantidade, dt) => {
    const c = caixaTela();
    const r = carne();
    const x = (r.left + r.width * (0.5 + (sorteio() - 0.5) * abertura) - c.left) / c.width;
    const y = 1 - (r.y - c.top) / c.height;
    fumaca.splat(x, y, (sorteio() - 0.5) * 50, 40 + sorteio() * 50, quantidade * dt * 60, 0.0011 + sorteio() * 0.0012);
  };
  function baforada() {
    marcar("prensa");
    if (!fumaca) return;
    const c = caixaTela();
    const r = carne();
    const y = 1 - (r.y - c.top) / c.height;
    for (let i = 0; i < 6; i++) {
      const lado = i % 2 ? 1 : -1;
      const x = ((lado > 0 ? r.right - r.width * 0.06 : r.left + r.width * 0.06) - c.left) / c.width;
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
    if (!visivel || document.hidden) { ultimo = tempo; return; }
    video.desenhar(estado.t);
    posicionarEtiquetas();
    if (!fumaca) return;
    const dt = Math.min(Math.max(tempo - ultimo, 0), 1 / 30);
    ultimo = tempo;
    if (!dt) return;
    fumaca.resize();
    if (sorteio() < 0.5) fonte(0.7, 0.035, dt);
    fumaca.step(dt);
    fumaca.render(1);
  });

  return { pronto };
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
function cartaoAnimado(cartao, id) {
  const v = MENU_VIDEOS[id];
  // o vídeo fica no palco, fora do anel 3D: dentro do cartão o navegador corta o que passa da borda
  const palco = cartao.closest("[data-ring]");
  const caixa = document.createElement("div");
  caixa.className = "ring-video";
  const tela = document.createElement("canvas");
  tela.setAttribute("aria-hidden", "true");
  caixa.append(tela);
  palco.append(caixa);
  const img = cartao.querySelector("img");
  const tag = cartao.querySelector(".ring-tag") || document.createElement("span");
  const video = sequencia(`menu-${id}`, tela, { transparente: true });
  const [x0, x1, pe] = v.lanche;
  const estado = { t: 0 };
  let linha = null;
  let vez = 0;
  let escala = 1;
  // o lanche fechado do vídeo cai em cima da foto do cartão
  const posicionar = () => {
    const p = palco.getBoundingClientRect();
    const c = cartao.getBoundingClientRect();
    const f = img.getBoundingClientRect();
    const largura = f.width / (x1 - x0);
    const altura = (largura * v.quadro[1]) / v.quadro[0];
    const chao = f.bottom - p.top;
    const origem = `${((x0 + x1) / 2) * 100}% ${pe * 100}%`;
    Object.assign(caixa.style, {
      width: `${largura}px`, height: `${altura}px`,
      left: `${f.left - p.left + f.width / 2 - ((x0 + x1) / 2) * largura}px`,
      top: `${chao - pe * altura}px`,
      transformOrigin: origem
    });
    tela.style.transformOrigin = origem;
    // aberto, o lanche cresce até o topo passar um pouco do cartão, sem sair do palco
    const subida = Math.min(chao - (c.top - p.top) + (innerWidth < 720 ? 40 : 56), chao - 6);
    escala = Math.min(1.45, subida / ((pe - v.alto) * altura));
    video.medir();
  };
  const desenhar = () => {
    video.desenhar(estado.t);
    gsap.set(caixa, { scale: 1 + (escala - 1) * Math.min(1, estado.t / v.aberto) });
  };
  const parar = () => {
    vez++;
    linha?.kill();
    linha = null;
    estado.t = 0;
    gsap.set(caixa, { autoAlpha: 0, scale: 1 });
    gsap.set(tela, { scaleX: 1, scaleY: 1 });
    gsap.set([img, tag], { autoAlpha: 1 });
  };
  const tocar = () => {
    parar();
    const minha = vez;
    return video.carregar().then(() => {
      if (minha !== vez) return;
      posicionar();
      desenhar();
      linha = gsap.timeline({ onComplete: () => { linha = null; } })
        .set(caixa, { autoAlpha: 1 }, 0)
        .set(img, { autoAlpha: 0 }, 0.05)
        .to(tag, { autoAlpha: 0, duration: 0.25 }, 0.1)
        .add(() => marcar("abre-cartao"), 0.1)
        .to(estado, { t: v.aberto, duration: 1.5, ease: "power1.inOut", onUpdate: desenhar }, 0.1)
        .to(estado, { t: v.pausa, duration: 0.9, ease: "none", onUpdate: desenhar })
        .to(estado, { t: 0, duration: 0.9, ease: "power2.in", onUpdate: desenhar })
        .add(() => marcar("fecha"))
        .to(tela, { scaleY: 0.9, scaleX: 1.05, duration: 0.07, ease: "power2.out" })
        .to(tela, { scaleY: 1, scaleX: 1, duration: 0.5, ease: "elastic.out(1, 0.35)" })
        .set(img, { autoAlpha: 1 })
        .set(caixa, { autoAlpha: 0 })
        .to(tag, { autoAlpha: 1, duration: 0.25 }, "<");
      linha.timeScale(RITMO_MENU);
    });
  };
  return { tocar, parar, carregar: () => video.carregar() };
}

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
    preparar(indice)?.carregar();
  };
  combo.addEventListener("change", mostrarPreco);
  // animação do lanche no cartão da frente (quadros carregados quando ele chega na frente)
  const animacoes = [];
  const preparar = (i) => {
    if (REDUZIR || !MENU_VIDEOS[MENU[i].id]) return null;
    return (animacoes[i] ||= cartaoAnimado(cartoes[i], MENU[i].id));
  };
  const animar = (i) => preparar(i)?.tocar();
  const pararTudo = () => animacoes.forEach((a) => a?.parar());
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
    pararTudo();
    // tocar no lanche que já está na frente repete a animação
    if (Math.abs(alvo - estado.rot) < 0.5) { animar(indice); return; }
    gsap.to(estado, { rot: alvo, duration: duracao, ease: "power3.out", onUpdate: desenhar, overwrite: true, onComplete: () => animar(atual) });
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
    pararTudo();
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
    gsap.to(estado, { rot: alvo, duration: Math.min(1.7, 0.55 + Math.abs(alvo - estado.rot) / 240), ease: "power3.out", onUpdate: desenhar, onComplete: () => animar(atual) });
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
      onEnter: () => gsap.from(estado, { rot: estado.rot + 150, duration: 1.8, ease: "power3.out", onUpdate: desenhar, onComplete: () => { if (!CAPTURA) animar(atual); } })
    });
  }
  const pronto = CAPTURA ? Promise.all(MENU.map((_, i) => preparar(i)?.carregar())) : null;
  return { irPara, pronto, ritmo: (v) => { RITMO_MENU = v; }, girar: (graus, duracao = 1.2) => gsap.to(estado, { rot: estado.rot + graus, duration: duracao, ease: "power2.inOut", onUpdate: desenhar }) };
}

/* ---------- Monte o seu: o lanche abre e recebe cada ingrediente escolhido ---------- */
function monte(carrinho) {
  const palco = $("[data-build-stage]");
  const pilha = $("[data-build-pilha]");
  const aviso = $("[data-build-toast]");
  const mola = document.createElement("div");
  mola.className = "build-mola";
  pilha.append(mola);
  const escolhidos = new Set();
  const fixas = CAMADAS.filter((c) => !c.extra).map((c) => c.id);
  const camadaDo = Object.fromEntries(CAMADAS.filter((c) => c.extra).map((c) => [c.extra, c.id]));
  const imgs = {};
  CAMADAS.forEach((c, i) => {
    const img = new Image();
    img.className = "build-camada";
    img.alt = "";
    img.draggable = false;
    img.dataset.camada = c.id;
    Object.assign(img.style, { width: `${c.tam[0]}px`, height: `${c.tam[1]}px`, marginLeft: `${-c.tam[0] / 2}px`, zIndex: i + 1 });
    gsap.set(img, { autoAlpha: 0, scaleX: c.espelho ? -1 : 1 });
    imgs[c.id] = img;
    mola.append(img);
  });
  let carregar;
  const carregou = new Promise((ok) => { carregar = ok; });
  let pediu = false;
  const buscar = () => {
    if (pediu) return;
    pediu = true;
    Promise.all(CAMADAS.map((c) => {
      const img = imgs[c.id];
      img.src = `/prensa/monte/${c.img || c.id}.webp`;
      return img.decode().catch(() => {});
    })).then(carregar);
  };

  // Posição (y do alto de cada imagem, para cima é negativo) com as camadas empilhadas.
  const posicoes = (ativas) => {
    const pos = {};
    let y = 0;
    for (const c of CAMADAS) {
      if (!ativas.has(c.id)) continue;
      pos[c.id] = y - c.base;
      y = pos[c.id] + c.topo;
    }
    return pos;
  };
  const altura = (pos) => -Math.min(0, ...Object.values(pos));
  const desejadas = () => new Set([...fixas, ...[...escolhidos].map((e) => camadaDo[e])]);
  const iguais = (a, b) => a.size === b.size && [...a].every((id) => b.has(id));
  // escala que cabe no palco (deixa espaço em cima para o aviso)
  const caber = (alto) => Math.min(0.62, (palco.clientWidth * 0.78) / 747, (palco.clientHeight - 96) / alto);
  let visiveis = new Set();
  let escala = 0.4;

  // Montagem completa: cada camada cai do alto, de baixo para cima; o pão de cima fecha.
  const montar = () => {
    const alvo = desejadas();
    const pos = posicoes(alvo);
    escala = caber(altura(pos));
    visiveis = alvo;
    gsap.set(pilha, { scale: escala });
    const queda = (palco.clientHeight + 60) / escala;
    const ordem = CAMADAS.filter((c) => alvo.has(c.id));
    const linha = gsap.timeline();
    CAMADAS.forEach((c) => gsap.set(imgs[c.id], { autoAlpha: 0, x: 0, rotation: 0 }));
    let t = 0.05;
    ordem.forEach((c, i) => {
      const ultimo = i === ordem.length - 1;
      linha.fromTo(imgs[c.id], { y: pos[c.id] - queda, autoAlpha: 1 }, { y: pos[c.id], duration: 0.42, ease: "power2.in", immediateRender: false }, t)
        .add(() => marcar(ultimo ? "fecha" : "pouso"), t + 0.42)
        .fromTo(mola, { scaleY: ultimo ? 0.94 : 0.975 }, { scaleY: 1, duration: 0.34, ease: "back.out(3)", immediateRender: false }, t + 0.42);
      t += i === ordem.length - 2 ? 0.34 : 0.22;
    });
    return linha;
  };

  // Troca de ingrediente: a parte de cima sobe, o novo cai no lugar (ou o retirado sai de lado)
  // e o lanche fecha de novo.
  const trocar = () => {
    const desejo = desejadas();
    const novos = CAMADAS.filter((c) => desejo.has(c.id) && !visiveis.has(c.id));
    const saem = CAMADAS.filter((c) => visiveis.has(c.id) && !desejo.has(c.id));
    if (!novos.length && !saem.length) return null;
    const novo = novos[0];  // um ingrediente novo por vez
    const alvo = new Set([...visiveis].filter((id) => desejo.has(id)));
    if (novo) alvo.add(novo.id);
    const antes = posicoes(visiveis);
    const pos = posicoes(alvo);
    const primeiro = Math.min(...[novo, ...saem].filter(Boolean).map((c) => CAMADAS.indexOf(c)));
    const acima = CAMADAS.filter((c, i) => i > primeiro && alvo.has(c.id) && visiveis.has(c.id));
    const abertura = novo ? novo.tam[1] + 70 : 90;
    const aberto = (c) => (novo ? pos[c.id] - abertura : antes[c.id] - abertura);
    const alto = altura(pos);
    const altoAberto = Math.max(alto, ...acima.map((c) => -aberto(c)));
    const final = caber(alto);
    visiveis = alvo;
    const linha = gsap.timeline();
    linha.to(pilha, { scale: Math.min(escala, caber(altoAberto)), duration: 0.32, ease: "power2.out" }, 0);
    acima.forEach((c) => linha.to(imgs[c.id], { y: aberto(c), duration: 0.32, ease: "power2.out" }, 0));
    saem.forEach((c, i) => {
      const lado = CAMADAS.indexOf(c) % 2 ? -1 : 1;
      linha.to(imgs[c.id], { x: lado * 950, rotation: lado * 12, duration: 0.42, ease: "power2.in" }, 0.06 + i * 0.05)
        .to(imgs[c.id], { autoAlpha: 0, duration: 0.16 }, 0.32 + i * 0.05);
    });
    let t = saem.length ? 0.5 : 0.3;
    if (novo) {
      linha.fromTo(imgs[novo.id], { y: pos[novo.id] - abertura * 0.85, x: 0, rotation: 0, autoAlpha: 0 }, { y: pos[novo.id], duration: 0.3, ease: "power2.in", immediateRender: false }, 0.2)
        .to(imgs[novo.id], { autoAlpha: 1, duration: 0.1 }, 0.2)
        .add(() => marcar("pouso"), 0.5)
        .fromTo(mola, { scaleY: 0.975 }, { scaleY: 1, duration: 0.3, ease: "back.out(3)", immediateRender: false }, 0.5);
      t = 0.58;
    }
    acima.forEach((c) => linha.to(imgs[c.id], { y: pos[c.id], duration: 0.24, ease: "power2.in" }, t));
    linha.add(() => marcar("fecha"), t + 0.24)
      .fromTo(mola, { scaleY: 0.955 }, { scaleY: 1, duration: 0.38, ease: "back.out(3)", immediateRender: false }, t + 0.24)
      .to(pilha, { scale: final, duration: 0.45, ease: "power2.inOut" }, t + 0.12)
      .add(() => { escala = final; });
    return linha;
  };

  // Uma animação por vez; cliques rápidos entram na fila e aceleram a fila.
  let fila = Promise.resolve();
  let pendentes = 0;
  let montado = false;
  const enfileirar = (acao) => {
    pendentes++;
    fila = fila.then(() => carregou).then(() => new Promise((fim) => {
      pendentes--;
      const linha = acao();
      if (!linha) return fim();
      if (REDUZIR) { linha.progress(1); return fim(); }
      linha.timeScale(1 + Math.min(pendentes, 4) * 0.5).eventCallback("onComplete", fim);
    })).then(() => {
      if (!pendentes && montado && !iguais(visiveis, desejadas())) enfileirar(trocar);
    });
    return fila;
  };
  const tocar = () => {
    buscar();
    montado = true;
    return enfileirar(montar);
  };

  new IntersectionObserver(([entrada]) => { if (entrada.isIntersecting) buscar(); }, { rootMargin: "100% 0px" }).observe(palco);
  if (CAPTURA) buscar();
  // Na gravação do vídeo de demonstração quem dá o play é o roteiro.
  if (!CAPTURA) {
    new IntersectionObserver(([entrada], observador) => {
      if (entrada.isIntersecting && !montado) { observador.disconnect(); tocar(); }
    }, { threshold: 0.6 }).observe(palco);
  }
  $("[data-build-replay]").addEventListener("click", tocar);
  addEventListener("resize", () => {
    if (!montado) return;
    escala = caber(altura(posicoes(visiveis)));
    gsap.set(pilha, { scale: escala });
  });

  const preco = () => BASE_MONTE + [...escolhidos].reduce((soma, nome) => soma + EXTRAS[nome].preco, 0);
  const descrever = () => [...escolhidos].map((nome) => EXTRAS[nome].nome).join(", ");
  const atualizar = () => {
    const lista = descrever();
    $("[data-build-price]").textContent = brl(preco());
    $("[data-build-list]").textContent = `Pão, blend 160 g com queijo prato e molho da casa${lista ? `, mais ${lista}` : ""}`;
    $$("[data-add]").forEach((botao) => botao.setAttribute("aria-pressed", String(escolhidos.has(botao.dataset.add))));
  };
  let avisoTempo = null;
  const avisar = (texto) => {
    aviso.textContent = texto;
    gsap.fromTo(aviso, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: "power2.out", overwrite: true });
    avisoTempo?.kill();
    avisoTempo = gsap.to(aviso, { autoAlpha: 0, y: -8, duration: 0.3, delay: 1.1, ease: "power2.in" });
  };
  const alternar = (nome) => {
    marcar("toque");
    const extra = EXTRAS[nome];
    if (escolhidos.has(nome)) {
      escolhidos.delete(nome);
      avisar(`− ${extra.nome}`);
    } else {
      escolhidos.add(nome);
      avisar(`+ ${extra.nome} · ${brl(extra.preco)}`);
    }
    atualizar();
    if (montado) enfileirar(trocar);
  };
  $$("[data-add]").forEach((botao) => botao.addEventListener("click", () => alternar(botao.dataset.add)));
  $("[data-build-add]").addEventListener("click", () => {
    const ids = [...escolhidos].sort();
    carrinho.adicionar({ id: `monte-${ids.join("-") || "base"}`, nome: "Monte o seu", detalhe: descrever() || "do jeito da casa", preco: preco() });
    escolhidos.clear();
    atualizar();
    if (montado) enfileirar(trocar);
  });
  atualizar();
  return { alternar, tocar, pronto: carregou };
}

/* ---------- Lanche do mês: vídeo em repetição ---------- */
function mes() {
  const tela = $("[data-month-video]");
  const video = sequencia("mes", tela, { foco: [0.5, 0.52] });
  if (REDUZIR) return video.carregar([0]).then(() => video.desenhar(0));
  let visivel = false;
  new IntersectionObserver(([entrada]) => {
    visivel = entrada.isIntersecting;
    if (visivel) video.carregar();
  }, { rootMargin: "60% 0px" }).observe(tela);
  video.carregar([0]).then(() => video.desenhar(0));
  const volta = (VIDEOS.mes.n - 1) / VIDEOS.mes.fps;
  if (volta > 0) gsap.ticker.add((tempo) => { if (visivel) video.desenhar(tempo % volta); });
  return CAPTURA ? video.carregar() : null;
}

/* ---------- Início ---------- */
status();
setInterval(status, 60000);
const carrinho = criarCarrinho();
const loja = pedido(carrinho);
const cabeca = topo();
const anel = cardapio(carrinho);
const montador = monte(carrinho);
const destaque = mes();
$("[data-month-add]").addEventListener("click", () => carrinho.adicionar({ id: "mes", nome: "Bacon & Ervas (lanche do mês)", preco: 29.9 }));
addEventListener("load", () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());

// Usado só para gravar o vídeo de demonstração (?captura=1).
if (CAPTURA) window.__prensa = { anel, montador, carrinho, loja, pronto: Promise.all([cabeca.pronto, montador.pronto, destaque, anel.pronto]) };
