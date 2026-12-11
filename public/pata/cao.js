// O cão do visitante: desenhos gerados (FLUX.2 klein) e vetorizados por art/pata/vetor.py.
// Cada raça é um SVG com as formas separadas por papel: base, sombra, cinza, claro, língua, tinta, olho, brilho.
// A pelagem muda só por variáveis CSS (pata.css, .cao[data-pelagem]); cabeça e rabo são recortes do mesmo desenho, com pivô.

const NS = "http://www.w3.org/2000/svg";
const BASE = "/pata/caes/";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (nome, attrs = {}, filhos = []) => {
  const e = document.createElementNS(NS, nome);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  for (const f of filhos) e.append(f);
  return e;
};

let META = null;
// cenários desenhados em código (cenas.js); carregam junto com a jornada
let DESENHOS = {};
const parte = (html) => { const g = el("g"); g.innerHTML = html; return g; };
const cache = new Map();
function carregarTipo(tipo) {
  if (!cache.has(tipo)) cache.set(tipo, fetch(`${BASE}${tipo}.svg`).then((r) => { if (!r.ok) throw new Error(`${tipo}: ${r.status}`); return r.text(); }));
  return cache.get(tipo);
}

// retículas das pelagens de duas tintas (ids usados no pata.css)
function reticulas(defs) {
  const ret = (id, fundo, r, passo = 9) => el("pattern", { id, width: passo, height: passo, patternUnits: "userSpaceOnUse", patternTransform: "rotate(30)" }, [
    el("rect", { width: passo, height: passo, style: `fill:${fundo}` }),
    el("circle", { cx: passo / 2, cy: passo / 2, r, style: "fill:var(--tinta)" }),
  ]);
  defs.append(
    ret("ret-cinza", "var(--papel-3)", 3.1),
    ret("ret-cinza-sombra", "var(--papel-3)", 3.9),
    ret("ret-leve", "var(--papel-3)", 1.7),
    ret("ret-choco", "var(--caramelo)", 3.4),
    ret("ret-choco-sombra", "var(--caramelo)", 4.2),
    ret("ret-choco-claro", "var(--caramelo)", 1.6),
  );
}

function laco(defs) {
  defs.append(el("symbol", { id: "laco", viewBox: "-30 -20 60 40", overflow: "visible" }, [
    el("path", { d: "M0 0C-6-10-22-16-27-9C-31-3-27 9-17 10C-10 11-4 6 0 0ZM0 0C6-10 22-16 27-9C31-3 27 9 17 10C10 11 4 6 0 0Z", style: "fill:var(--laco)" }),
    el("path", { d: "M-5 6L-11 19L-4 17ZM5 6L11 19L4 17Z", style: "fill:var(--laco)" }),
    el("circle", { r: 6.5, style: "fill:var(--laco-no)" }),
  ]));
}

// o desenho do tipo vira um <symbol> único; topo, carteirinha e cenas usam <use>
function montarSimbolo(defs, texto, meta) {
  const fonte = new DOMParser().parseFromString(texto, "image/svg+xml").documentElement;
  let simbolo = $("#cao-arte", defs);
  if (!simbolo) { simbolo = el("symbol", { id: "cao-arte" }); defs.append(simbolo); }
  simbolo.setAttribute("viewBox", fonte.getAttribute("viewBox"));
  simbolo.replaceChildren(...[...fonte.children].map((n) => document.importNode(n, true)));
  // manchas do malhado: entram acima da sombra e ficam presas à silhueta (o grupo .r-recorte já corta)
  let corte = $("#cao-silhueta", defs);
  if (!corte) { corte = el("clipPath", { id: "cao-silhueta" }, [el("use", { href: "#cao-base" })]); defs.append(corte); }
  const manchas = el("g", { class: "r-mancha", style: "fill:var(--mancha)" }, (meta.manchas || []).map((d) => el("path", { d })));
  const sombra = $(".r-sombra", simbolo), recorte = $(".r-recorte", simbolo);
  if (sombra) sombra.after(manchas);
  else if (recorte) recorte.prepend(manchas);
}

// o cão com partes: corpo, cabeça e rabo recortados do mesmo símbolo
function montarCao(caixa, meta, id) {
  const [, , w, h] = meta.viewBox;
  const svg = el("svg", { viewBox: meta.viewBox.join(" "), "aria-hidden": "true", focusable: "false" });
  const recortes = [meta.cabeca?.poligono, meta.rabo?.poligono].filter(Boolean);
  const defs = el("defs", {}, [el("clipPath", { id: `${id}-corpo` }, [el("path", { d: [`M-50 -50H${w + 50}V${h + 50}H-50Z`, ...recortes].join(" "), "clip-rule": "evenodd" })])]);
  // cabeça e rabo usam máscara com uma folga de 2 px por cima do corpo: sem a folga, a emenda vira um fio claro
  const parte = (nome, d) => el("mask", { id: `${id}-${nome}`, maskUnits: "userSpaceOnUse", x: -50, y: -50, width: w + 100, height: h + 100 }, [
    el("path", { d, style: "fill:#fff;stroke:#fff;stroke-width:4;stroke-linejoin:round" }),
  ]);
  if (meta.cabeca) defs.append(parte("cabeca", meta.cabeca.poligono));
  if (meta.rabo) defs.append(parte("rabo", meta.rabo.poligono));
  const uso = (corte) => el("use", { href: "#cao-arte", width: w, height: h, [corte === "corpo" ? "clip-path" : "mask"]: `url(#${id}-${corte})` });
  // o pescoço fica atrás do corpo e só aparece quando a cabeça inclina
  const todo = el("g", { class: "cao-todo" });
  // pescoço e base do rabo ficam atrás do corpo e só aparecem quando a cabeça inclina ou o rabo abana
  const fundo = (classe, [cx, cy, rx, ry, papel]) => {
    const cor = { claro: "--pelo-claro", sombra: "--pelo-sombra", cinza: "--pelo-cinza", tinta: "--tinta" }[papel] || "--pelo";
    todo.append(el("ellipse", { class: classe, cx, cy, rx, ry, style: `fill:var(${cor})` }));
  };
  if (meta.pescoco) fundo("cao-pescoco", meta.pescoco);
  if (meta.rabo?.base) fundo("cao-rabo-base", meta.rabo.base);
  todo.append(el("g", { class: "cao-corpo" }, [uso("corpo")]));
  if (meta.rabo) todo.append(el("g", { class: "cao-rabo" }, [uso("rabo")]));
  if (meta.cabeca) todo.append(el("g", { class: "cao-cabeca" }, [uso("cabeca")]));
  svg.append(defs, todo);
  caixa.replaceChildren(svg);
  // pivôs no espaço do desenho (o GSAP usa svgOrigin)
  const origem = (g, p) => { if (g && p) g.dataset.pivo = `${p[0]} ${p[1]}`; };
  origem($(".cao-cabeca", svg), meta.cabeca?.pivo);
  origem($(".cao-rabo", svg), meta.rabo?.pivo);
  if (meta.rabo?.giro) $(".cao-rabo", svg).dataset.giro = meta.rabo.giro.join(" ");
  origem(todo, [w / 2, h]);
}

// cena da jornada: cenário, o cão no lugar dele e a frente do cenário por cima
function montarCena(caixa, cena, meta, porte, copia) {
  const [, , w, h] = meta.viewBox;
  const escala = (cena.cao.altura * (META.portes[porte] || 1)) / h;
  const x = cena.cao.x - (w * escala) / 2, y = cena.cao.chao - h * escala;
  const id = `cena-${cena.id}-${copia}`;
  // lugar do cão na cena, para os objetos do cenário se ajustarem ao porte
  const lugar = { id, x0: x, x1: x + w * escala, topo: y, alt: h * escala, larg: w * escala, chao: cena.cao.chao };
  // pescoço: onde a cabeça termina (o pivô da cabeça), para a espuma do banho parar logo abaixo
  lugar.pescoco = meta.cabeca?.pivo ? y + meta.cabeca.pivo[1] * escala : y + lugar.alt * 0.42;
  const img = (attrs = {}) => el("image", { href: `/pata/cenas/${cena.id}.svg`, width: 1000, height: 1000, ...attrs });
  const svg = el("svg", { viewBox: "0 0 1000 1000", "aria-hidden": "true", focusable: "false", class: "cena-arte" });
  // sem arte em arquivo (cena.arte falso), o cenário vem de cenas.js
  const desenho = !cena.arte && DESENHOS[cena.id];
  const filhos = cena.arte ? [img()] : [];
  if (desenho?.fundo) filhos.push(parte(desenho.fundo(lugar)));
  // o lugar do cão fica no grupo de fora; o do meio (.cena-cao) é o que pula na troca de etapa
  // e o de dentro (.cena-mexe) faz o movimento da etapa
  const movel = el("g", { class: "cena-mexe" }, [el("use", { href: "#cao-arte", width: w, height: h })]);
  if (cena.extra === "laco" && meta.laco) {
    // na etapa do laço ele aparece maior, para ler bem no cartão
    const [lx, ly, lr = 0, l0 = 2] = meta.laco, le = l0 * 1.6;
    movel.append(el("g", { class: "cena-laco" }, [el("use", { href: "#laco", x: lx - 30 * le, y: ly - 20 * le, width: 60 * le, height: 40 * le, transform: `rotate(${lr} ${lx} ${ly})` })]));
  }
  filhos.push(el("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${escala.toFixed(4)})` }, [el("g", { class: "cena-cao" }, [movel])]));
  if (cena.arte && cena.frente) {
    svg.append(el("defs", {}, [el("clipPath", { id }, [el("path", { d: cena.frente })])]));
    filhos.push(img({ "clip-path": `url(#${id})` }));
  }
  if (desenho?.frente) filhos.push(parte(desenho.frente(lugar)));
  svg.append(...filhos);
  caixa.replaceChildren(svg);
  caixa.dataset.cena = cena.id;
  caixa.lugar = lugar;
}

export async function iniciar({ cao, REDUZIR }) {
  META = await fetch(`${BASE}caes.json`).then((r) => r.json());
  const defs = $("[data-defs]");
  reticulas(defs);
  laco(defs);
  const gsap = window.gsap;
  const mexe = !REDUZIR && !!gsap;
  let tipoAtual = null, metaAtual = null, porteAtual = "M";

  // as cenas são montadas uma a uma, quando cada caixa chega perto da tela (o primeiro carregamento fica leve);
  // caixa escondida (o palco no celular, os cartões no computador) nem chega a ser montada
  let cenasProntas = false;
  const pendentes = new Map();
  const perto = "IntersectionObserver" in window
    ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) montarPendente(e.target); }, { rootMargin: "60% 0px" })
    : null;
  function montarPendente(caixa) {
    const pedido = pendentes.get(caixa);
    if (!pedido || !metaAtual) return;
    pendentes.delete(caixa);
    perto?.unobserve(caixa);
    montarCena(caixa, pedido[0], metaAtual, porteAtual, pedido[1]);
    filmar(caixa);
  }
  function cenas() {
    if (!cenasProntas || !metaAtual) return;
    const palco = $("[data-palco]");
    if (palco && !palco.children.length) {
      palco.append(...META.cenas.map((c, i) => { const d = document.createElement("div"); d.className = "palco-cena"; d.dataset.i = i; return d; }));
    }
    const caixas = [
      ...$$(".palco-cena").map((d) => [d, META.cenas[d.dataset.i], `p${d.dataset.i}`]),
      ...$$("[data-cena-mini]").map((d, i) => [d, META.cenas[i], `m${i}`]),
      ...$$("[data-cena-foto]").map((d, i) => [d, META.cenas[i], `f${i}`]),
    ];
    for (const [caixa, cena, copia] of caixas) {
      pendentes.set(caixa, [cena, copia]);
      if (perto) { perto.unobserve(caixa); perto.observe(caixa); } else montarPendente(caixa);
    }
    marcar(Math.max(atual, 0));
  }

  // movimento de cada etapa: só se mexe a cena que está na tela (no computador, a do palco; no celular, cada cartão)
  const filmes = new Map();
  const vistos = new Set();
  const olho = mexe && "IntersectionObserver" in window
    ? new IntersectionObserver((es) => { for (const e of es) e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target); tocar(); }, { threshold: 0.2 })
    : null;
  // a miniatura da mensagem do WhatsApp é uma foto: fica parada
  function filmar(caixa) {
    filmes.get(caixa)?.kill();
    filmes.delete(caixa);
    if (!mexe || caixa.matches("[data-cena-foto]")) return;
    const desenho = DESENHOS[caixa.dataset.cena], svg = $("svg", caixa);
    if (!desenho?.anima || !svg) return;
    filmes.set(caixa, desenho.anima(gsap, svg, caixa.lugar).pause());
    olho?.observe(caixa.classList.contains("palco-cena") ? caixa.parentElement : caixa);
    tocar();
  }
  function tocar() {
    filmes.forEach((t, caixa) => {
      const doPalco = caixa.classList.contains("palco-cena");
      const ver = doPalco ? vistos.has(caixa.parentElement) && caixa.classList.contains("ativa") : vistos.has(caixa);
      if (!ver) t.pause();
      else if (t.paused()) t.play();
    });
  }

  // vida do cão do topo: respira, pisca e abana o rabo
  let vivos = [];
  function vida() {
    vivos.forEach((t) => t.kill());
    vivos = [];
    const svg = $("[data-cao-topo] svg");
    if (!mexe || !svg) return;
    const todo = $(".cao-todo", svg);
    vivos.push(gsap.to(todo, { scaleY: 1.014, svgOrigin: todo.dataset.pivo, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1 }));
    const rabo = $(".cao-rabo", svg);
    if (rabo) {
      const [de, ate] = (rabo.dataset.giro || "-6 8").split(" ").map(Number);
      // o pivô vai nos dois lados: sem ele no "de", o GSAP compensa a troca de origem com um deslocamento fixo
      const svgOrigin = rabo.dataset.pivo;
      vivos.push(gsap.fromTo(rabo, { rotation: de, svgOrigin }, { rotation: ate, svgOrigin, duration: 0.24, ease: "sine.inOut", yoyo: true, repeat: -1 }));
    }
    // a piscada é CSS (pata.css, .piscando): os olhos estão no símbolo e valem para todas as cópias
    const arte = $("#cao-arte");
    const piscar = () => {
      arte.classList.remove("piscando");
      requestAnimationFrame(() => requestAnimationFrame(() => arte.classList.add("piscando")));
      vivos.push(gsap.delayedCall(2.4 + Math.random() * 3.2, piscar));
    };
    vivos.push(gsap.delayedCall(1.4, piscar));
  }

  let pedido = null;
  async function trocarTipo(tipo) {
    pedido = tipo;
    if (tipo === tipoAtual) return false;
    const meta = META.tipos[tipo];
    const texto = await carregarTipo(tipo);
    // se o visitante trocou de raça de novo enquanto este desenho chegava, fica o pedido mais recente
    if (pedido !== tipo || tipoAtual === tipo) return false;
    tipoAtual = tipo; metaAtual = meta;
    montarSimbolo(defs, texto, meta);
    const topo = $("[data-cao-topo]"), carteira = $("[data-cao-carteira]");
    if (topo) montarCao(topo, meta, "topo");
    if (carteira) montarCao(carteira, meta, "carteira");
    const final = $("[data-cao-final]");
    if (final) montarCao(final, meta, "final");
    cenas();
    vida();
    return true;
  }

  function pulo(caixa = $("[data-cao-topo]")) {
    const todo = caixa && $(".cao-todo", caixa);
    if (!mexe || !todo) return;
    const alto = todo.ownerSVGElement.viewBox.baseVal.height * 0.07;
    gsap.timeline({ overwrite: false, defaults: { svgOrigin: todo.dataset.pivo } })
      .to(todo, { y: -alto, duration: 0.2, ease: "power2.out" })
      .to(todo, { y: 0, duration: 0.2, ease: "power2.in" })
      .fromTo(todo, { scaleX: 1.05 }, { scaleX: 1, duration: 0.35, ease: "elastic.out(1, 0.5)" });
  }

  let inclinado = 0;
  function digitando() {
    const cabeca = $("[data-cao-topo] .cao-cabeca");
    if (!mexe || !cabeca) return;
    const svgOrigin = cabeca.dataset.pivo;
    gsap.to(cabeca, { rotation: -7, svgOrigin, duration: 0.35, ease: "power2.out", overwrite: true });
    clearTimeout(inclinado);
    inclinado = setTimeout(() => gsap.to(cabeca, { rotation: 0, svgOrigin, duration: 0.7, ease: "elastic.out(1, 0.45)", overwrite: true }), 900);
  }

  async function atualizar(estado, { pular } = {}) {
    $$(".cao, .palco, .etapa-cena, .zap-msg .foto").forEach((c) => { c.classList.add("cao"); c.dataset.pelagem = estado.pelagem; c.dataset.porte = estado.porte; c.dataset.desenho = estado.desenho; });
    const mudouPorte = estado.porte !== porteAtual;
    porteAtual = estado.porte;
    const trocou = await trocarTipo(estado.desenho);
    if (mudouPorte && !trocou) cenas();
    if (pular || trocou) pulo();
  }

  // jornada: a cena do palco acompanha a etapa que está no meio da tela
  const palco = $("[data-palco]");
  const etapas = $$("[data-etapa]");
  let atual = -1;
  function marcar(i) {
    $$(".palco-cena").forEach((c, k) => c.classList.toggle("ativa", k === i));
    etapas.forEach((e, k) => e.classList.toggle("ativa", k === i));
    tocar();
  }
  function mostrar(i) {
    if (i === atual || !palco) return;
    const antes = atual;
    atual = i;
    marcar(i);
    const entra = $$(".palco-cena", palco)[i];
    if (!mexe || antes < 0 || !entra) return;
    filmes.get(entra)?.restart();
    gsap.fromTo(entra, { clipPath: i > antes ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.75, ease: "expo.out" });
    const cao = $(".cena-cao", entra);
    if (cao) gsap.fromTo(cao, { y: -70 }, { y: 0, duration: 0.7, ease: "bounce.out", delay: 0.15, clearProps: "transform" });
  }
  if (palco && etapas.length) {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) mostrar(Number(e.target.dataset.etapa)); }, { rootMargin: "-45% 0px -45% 0px" });
    etapas.forEach((e) => io.observe(e));
  }

  // no fim da página o cão dá um pulinho quando aparece
  const final = $("[data-cao-final]");
  if (final && mexe) {
    new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { pulo(final); io.disconnect(); } }, { threshold: 0.6 }).observe(final);
  }

  const jornada = $("#jornada");
  const abrirCenas = () => {
    if (cenasProntas) return;
    cenasProntas = true;
    import("/pata/cenas.js").then((m) => { DESENHOS = m.CENAS; }).catch(() => {}).finally(cenas);
  };
  if (jornada && "IntersectionObserver" in window) {
    new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); abrirCenas(); } }, { rootMargin: "120% 0px" }).observe(jornada);
  } else abrirCenas();

  await atualizar(cao);
  mostrar(0);
  return { atualizar, digitando, pulo };
}
