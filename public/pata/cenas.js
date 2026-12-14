// Cenários da jornada e o que o cão faz em cada etapa, desenhados em código no traço do site: tinta, caramelo, papel e retícula.
// A cena mede 1000 × 1000. O cão é articulado (cao.js): corpo, cabeça, orelhas com mola, rabo (a ponta também com mola) e patas da frente (antebraço e mão); olhos e língua mexem por variáveis CSS.
// Cada etapa tem:
//   fundo(g)   atrás do cão          frente(g)  por cima dele
//   noCao(g)   peças presas ao cão, no espaço do desenho (espuma, tufos, pelo molhado, brilho), que se mexem com ele
//   janela(g)  só na van: o retângulo da cena onde o corpo aparece (a cabeça fica de fora)
//   anima(gsap, svg, g, mola)  a história da etapa (3 a 5 s) e depois um ciclo calmo, sem fim
// g é o lugar do cão: x0, x1, topo, alt, larg, chao, escala, k (= 1/escala), porte, meta, borda (contorno), cor(x, y) e cena(x, y).
// Sem movimento (preferência do sistema ou miniatura do WhatsApp) fica o quadro parado que fundo, noCao e frente desenham:
// por isso o desenho parado já é o momento-chave da etapa, e a animação parte do estado de antes.
import * as O from "/pata/objetos.js";

const r = Math.round;
const f1 = (v) => (Math.round(v * 10) / 10).toString();
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const RAD = Math.PI / 180;
// o chão passa das bordas: no palco do computador, mais largo que alto, a cena sobra dos lados
// ---------- medidas do cão ----------

// no espaço do desenho: tamanho, pivô da cabeça (no queixo), alto da cabeça e centros usados pelo contorno
function medir(g) {
  const [, , W, H] = g.meta.viewBox;
  const [px, py] = g.meta.cabeca?.pivo || [W / 2, H * 0.42];
  const cab = g.borda?.cabeca || [];
  const topo = cab.length ? Math.min(...cab.map((p) => p.y)) : py - H * 0.35;
  return { W, H, px, py, topo, cy: (topo + py) / 2, cab: py - topo };
}
// ponto do contorno mais perto de um ângulo (graus; 0 = direita, 90 = baixo, 270 = cima)
function pontoEm(g, parte, ang) {
  let m = null, dm = 1e9;
  for (const p of g.borda?.[parte] || []) {
    const d = Math.abs((((p.a - ang) % 360) + 540) % 360 - 180);
    if (d < dm) { dm = d; m = p; }
  }
  return m;
}
const angulos = (de, ate, passo) => { const s = []; for (let a = de; a <= ate; a += passo) s.push(a % 360); return s; };

// mecha de pelo: três pontas em leque, curvadas, com a base em (0, 0), apontando para o ângulo a
function caminhoTufo(tam, a) {
  const b = tam * 0.5, L = tam, ang = (a + 90) * RAD, c = Math.cos(ang), s = Math.sin(ang);
  const p = (x, y) => `${f1(x * c - y * s)} ${f1(x * s + y * c)}`;
  return `M${p(-b * 0.5, 0)}Q${p(-b * 0.55, -L * 0.45)} ${p(-b * 0.8, -L * 0.8)}Q${p(-b * 0.28, -L * 0.52)} ${p(-b * 0.14, -L * 0.36)}`
    + `Q${p(-b * 0.12, -L * 0.72)} ${p(b * 0.06, -L)}Q${p(b * 0.14, -L * 0.6)} ${p(b * 0.22, -L * 0.34)}`
    + `Q${p(b * 0.42, -L * 0.56)} ${p(b * 0.72, -L * 0.7)}Q${p(b * 0.5, -L * 0.34)} ${p(b * 0.5, 0)}Z`;
}
// ponto dentro de uma orelha, do rabo ou de uma pata: essas peças mexem sozinhas, e um tufo preso ali ficaria solto no ar
const pecasDe = new WeakMap();
function naPeca(g, x, y) {
  if (!window.Path2D) return false;
  let o = pecasDe.get(g.meta);
  if (!o) {
    const ds = [...(g.meta.orelhas || []).map((e) => e.poligono), g.meta.rabo?.poligono, ...(g.meta.patas || []).map((p) => p.poligono)].filter(Boolean);
    o = { ctx: document.createElement("canvas").getContext("2d"), ps: ds.map((d) => new Path2D(d)) };
    pecasDe.set(g.meta, o);
  }
  return o.ps.some((p) => o.ctx.isPointInPath(p, x, y));
}
// ponto dentro da silhueta do cão (o desenho de verdade, não os polígonos das peças)
const silhuetas = new WeakMap();
function noCaoEm(g, x, y) {
  if (!window.Path2D) return true;
  if (!silhuetas.has(g.meta)) {
    const d = document.querySelector("#cao-base")?.getAttribute("d");
    silhuetas.set(g.meta, d ? { ctx: document.createElement("canvas").getContext("2d"), p: new Path2D(d) } : null);
  }
  const o = silhuetas.get(g.meta);
  return o ? o.ctx.isPointInPath(o.p, x, y) : true;
}
// a água anda em linha reta até o primeiro pelo: a silhueta vira uma grade (cada casa testada só quando a água passa)
const grades = new WeakMap();
function alcance(g, x, y, dx, dy, max, fundo) {
  let o = grades.get(g.meta);
  if (!o) {
    const [, , W, H] = g.meta.viewBox, c = Math.max(W, H) / 90;
    o = { c, nx: Math.ceil(W / c), ny: Math.ceil(H / c), cel: new Uint8Array(Math.ceil(W / c) * Math.ceil(H / c)) };
    grades.set(g.meta, o);
  }
  const passo = o.c * g.escala * 0.6;
  for (let d = 0; d < max; d += passo) {
    const px = x + dx * d, py = y + dy * d;
    if (py > fundo) return d;
    const i = Math.floor(((px - g.x0) * g.k) / o.c), j = Math.floor(((py - g.topo) * g.k) / o.c);
    if (i < 0 || j < 0 || i >= o.nx || j >= o.ny) continue;
    const n = j * o.nx + i;
    if (!o.cel[n]) o.cel[n] = noCaoEm(g, (i + 0.5) * o.c, (j + 0.5) * o.c) ? 2 : 1;
    if (o.cel[n] === 2) return d;
  }
  return max;
}
// tufos presos ao contorno, nos ângulos pedidos (até "max"): base um pouco para dentro, direção e a cor do pelo ali.
// Ficam de fora os pontos de tinta (contorno, focinho), os das orelhas e os colados num tufo anterior.
function tufos(g, parte, angs, tam, max = 9) {
  const fora = (t, f) => [t.x + Math.cos(t.a * RAD) * tam * f, t.y + Math.sin(t.a * RAD) * tam * f];
  return angs.map((ang) => pontoEm(g, parte, ang)).filter(Boolean).map((p) => {
    const dx = Math.cos(p.a * RAD), dy = Math.sin(p.a * RAD);
    return { x: p.x - dx * tam * 0.3, y: p.y - dy * tam * 0.3, a: p.a, cor: g.cor(p.x - dx * tam * 0.7, p.y - dy * tam * 0.7), d: caminhoTufo(tam, p.a) };
  }).filter((t) => t.cor !== "var(--tinta)" && !naPeca(g, t.x, t.y) && !naPeca(g, ...fora(t, 0.6)))
    .filter((t, i, todos) => todos.findIndex((u) => Math.hypot(u.x - t.x, u.y - t.y) < tam * 0.6) === i)
    .slice(0, max);
}

// ponto do contorno com a normal de verdade (pelos pontos vizinhos): no desenho (p) e na cena (x, y); ang = direção da normal
function naBorda(g, parte, ang) {
  const l = g.borda?.[parte] || [];
  if (!l.length) return null;
  let i = 0, dm = 1e9;
  l.forEach((p, k) => { const d = Math.abs((((p.a - ang) % 360) + 540) % 360 - 180); if (d < dm) { dm = d; i = k; } });
  const p = l[i], a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length];
  const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  let nx = (b.y - a.y) / L, ny = -(b.x - a.x) / L;
  if (nx * Math.cos(p.a * RAD) + ny * Math.sin(p.a * RAD) < 0) { nx = -nx; ny = -ny; }
  // a normal fica perto do raio (contorno muito torto num ponto só não vira a peça de lado)
  const ra = p.a * RAD, mx = nx + Math.cos(ra), my = ny + Math.sin(ra), M = Math.hypot(mx, my) || 1;
  nx = mx / M; ny = my / M;
  const [x, y] = g.cena(p.x, p.y);
  return { p, x, y, nx, ny, ang: Math.atan2(ny, nx) / RAD };
}

// comprimento do pelo (1 = pelo longo): o ar levanta tufos maiores nos peludos e quase nada nos de pelo curto
const PELO = { pinscher: 0.3, buldogue: 0.35, labrador: 0.45, "vira-lata": 0.7, poodle: 0.8, golden: 1, spitz: 1, "shih-tzu": 1, yorkshire: 1 };

// ---------- objetos em tamanho real ----------
// A cena mede em unidades; o objeto, em mm (objetos.js): s = escala de mm para a cena e sw = traço da cena em mm.
const real = (g, traco = 3.6) => { const s = O.mm(g); return { u: O.cm(g), s, sw: traco / s }; };
// peça que a cena move (mão com ferramenta): x, y, giro (graus) e escala, escritos direto no transform.
// A origem do desenho é o ponto de contato, então girar não tira a ferramenta do lugar.
// ex/ey: espelho (-1) em x ou em y, trocados de uma vez (nunca no meio de um movimento)
function movel(els, x, y, r, s) {
  const lista = (Array.isArray(els) ? els : [els]).filter(Boolean);
  const o = { x, y, r, s, ex: 1, ey: 1 };
  o.poe = () => { const t = posto(o.x, o.y, o.r, o.s, o.ex, o.ey).slice(11, -1); lista.forEach((e) => e.setAttribute("transform", t)); };
  return o;
}
const posto = (x, y, r, s, ex = 1, ey = 1) => `transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(r)}) scale(${(s * ex).toFixed(4)} ${(s * ey).toFixed(4)})"`;
// move a peça (o) até o alvo; sem "dur", só põe no lugar (no primeiro quadro, para valer depois de recomeçar)
function leva(tl, o, alvo, t, dur = 0, ease = "power2.inOut") {
  if (!dur) tl.set(o, { ...alvo, onComplete: o.poe }, t || 0.001);
  else tl.to(o, { ...alvo, duration: dur, ease, onUpdate: o.poe }, t);
}

// mesa de tosa (90 cm) com o tampo de borracha no chão da cena. Com braço: o poste atrás do cão e o laço descendo até o pescoço.
function mesa(g, { braco = false } = {}) {
  const u = O.cm(g), cx = g.x0 + g.larg / 2, y = g.chao, L = 45 * u, x0 = cx - L, x1 = cx + L;
  const tubo = (d, w) => `<path d="${d}" style="fill:none;stroke:var(--tinta);stroke-width:${f1(w + 8)};stroke-linecap:round;stroke-linejoin:round"/><path d="${d}" style="fill:none;stroke:var(--aco);stroke-width:${f1(w)};stroke-linecap:round;stroke-linejoin:round"/>`;
  let s = "";
  if (braco) {
    const m = medir(g), xp = r(cx - 26 * u), yt = r(Math.max(24, g.topo - 22 * u)), xb = r(g.cena(m.px, 0)[0] + 3 * u), rr = r(4 * u);
    const [lx, ly] = g.cena(m.px, (m.topo + m.py) / 2);
    s += `<path d="M${xb} ${yt}L${r(lx)} ${r(ly)}" style="fill:none;stroke:var(--caramelo-forte);stroke-width:${f1(Math.max(5, 0.8 * u))};stroke-linecap:round"/>`
      + tubo(`M${xp} ${r(y - 1.2 * u)}V${yt + rr}Q${xp} ${yt} ${xp + rr} ${yt}H${xb + r(2 * u)}`, Math.max(9, 2.2 * u))
      + `<circle cx="${xb}" cy="${yt}" r="${f1(Math.max(6, 1.2 * u))}" class="t"/>`
      + `<rect class="o" x="${r(xp - 2.6 * u)}" y="${r(y - 6 * u)}" width="${r(5.2 * u)}" height="${r(5 * u)}" rx="${r(u)}" style="fill:var(--aco);stroke-width:5"/>`;
  }
  // tampo de borracha canelada (a borda de trás aparece um tiquinho acima dos pés), a beirada de alumínio e as pernas
  const frisos = [0.25, 0.55, 0.8].map((f) => `M${r(x0 + 2 * u * (1 - f))} ${r(y - 1.8 * u + 2.6 * u * f)}H${r(x1 - 2 * u * (1 - f))}`).join("");
  const perna = (x) => `<rect class="o" x="${r(x - 1.6 * u)}" y="${r(y + 4 * u)}" width="${r(3.2 * u)}" height="600" style="fill:var(--aco);stroke-width:5"/>`;
  return s + perna(x0 + 9 * u) + perna(x1 - 9 * u)
    + `<path d="M${r(x0 + 2 * u)} ${r(y - 1.8 * u)}H${r(x1 - 2 * u)}L${r(x1)} ${r(y + 0.8 * u)}H${r(x0)}Z" style="fill:var(--borracha)"/>`
    + `<path d="${frisos}" style="fill:none;stroke:var(--tinta);stroke-width:3;opacity:.45"/>`
    + `<rect class="o" x="${r(x0)}" y="${r(y + 0.8 * u)}" width="${r(2 * L)}" height="${r(3.4 * u)}" rx="${r(0.8 * u)}" style="fill:var(--aco);stroke-width:5"/>`
    + `<path d="M${r(x0 + 3 * u)} ${r(y + 1.9 * u)}H${r(x1 - 3 * u)}" style="fill:none;stroke:var(--papel-3);stroke-width:${f1(Math.max(3, 0.5 * u))};stroke-linecap:round"/>`;
}

// peças pequenas da cena, em volta de (0, 0)
const bolha = (x, y, s, classe = "b-bolha") => `<g class="${classe}" transform="translate(${x} ${y})"><circle r="${s}" class="l o" style="stroke-width:5"/><path class="o n" d="M${-s * 0.55} ${-s * 0.05}A${s * 0.55} ${s * 0.55} 0 0 1 ${-s * 0.05} ${-s * 0.55}" style="stroke-width:4"/></g>`;
const GOTA = "M0-22C7-10 13-3 13 5A13 13 0 0 1-13 5C-13-3-7-10 0-22Z";
// gotas soltas (escondidas): a animação põe cada uma no lugar e a faz voar
const gotas = (n, classe = "x-gota") => Array.from({ length: n }, () => `<g class="${classe}" style="opacity:0"><path class="l o" d="${GOTA}" style="stroke-width:5"/></g>`).join("");
const brilho = (x, y, s = 1) => `<g class="l-brilho" transform="translate(${x} ${y}) scale(${s})"><path class="c o" d="M0-34C4-12 12-4 34 0C12 4 4 12 0 34C-4 12-12 4-34 0C-12-4-4-12 0-34Z" style="stroke-width:5"/></g>`;
const roda = (cx) => `<g class="v-roda" data-c="${cx} 798"><circle class="t" cx="${cx}" cy="798" r="62"/><circle class="l" cx="${cx}" cy="798" r="30"/><path class="o n" d="M${cx} 798V770M${cx} 798L${cx + 24} 812M${cx} 798L${cx - 24} 812" style="stroke-width:7"/><circle class="t" cx="${cx}" cy="798" r="8"/></g>`;
// sombra no chão, embaixo do cão (encolhe quando ele pula)
const sombra = (g) => `<ellipse class="x-sombra" cx="${r(g.x0 + g.larg / 2)}" cy="${r(g.chao + 3)}" rx="${r(g.larg * 0.36)}" ry="${r(Math.max(8, g.larg * 0.035))}" style="fill:var(--tinta);opacity:.13"/>`;

// ---------- movimento ----------

// vai e volta entre a e b (meio = meio ciclo, em s), entrando suave a partir de onde está; dur Infinity = sem fim
function oscila(gsap, alvo, prop, a, b, meio, dur, extra = {}) {
  const t = gsap.timeline();
  t.to(alvo, { [prop]: a, duration: meio / 2, ease: "sine.out", ...extra });
  t.fromTo(alvo, { [prop]: a, ...extra }, { [prop]: b, ...extra, immediateRender: false, duration: meio, ease: "sine.inOut", yoyo: true, repeat: dur === Infinity ? -1 : Math.max(1, Math.round(dur / meio)) - 1 });
  return t;
}

// peça que voa solta: sai de (x, y) com velocidade (vx, vy) por segundo, a gravidade puxa, gira e some no fim.
// Escreve o transform direto, então a peça não tem outro transform animado.
function voa(gsap, el, { x, y, vx, vy, T = 0.7, grav = 1500, giro = 0, esc = 1, balanco = 0, some = true }) {
  const o = { t: 0 };
  const tl = gsap.timeline();
  const pos = () => {
    const s = o.t;
    const px = x + vx * s + (balanco ? Math.sin(s * 6.5) * balanco : 0), py = y + vy * s + 0.5 * grav * s * s;
    el.setAttribute("transform", `translate(${f1(px)} ${f1(py)}) rotate(${f1((giro * s) / T)}) scale(${esc})`);
  };
  tl.set(el, { opacity: 1 }, 0).fromTo(o, { t: 0 }, { t: T, duration: T, ease: "none", onUpdate: pos, onStart: pos }, 0);
  if (some) tl.to(el, { opacity: 0, duration: T * 0.35, ease: "power1.in" }, T * 0.65);
  return tl;
}
// tempo de queda até o chão (y = chao), saindo com velocidade vertical vy
const queda = (y, vy, grav, chao) => (-vy + Math.sqrt(vy * vy + 2 * grav * Math.max(1, chao - y))) / grav;

// respingos: gotas saem do contorno pela tangente do giro (em volta de "centro"), um pouco para fora, e caem
function respingos(gsap, tl, els, pontos, centro, t0, dur, forca = 1) {
  if (!pontos.length) return;
  els.forEach((el, i) => {
    const [x, y] = pontos[(i * 5) % pontos.length];
    const dx = x - centro[0], dy = y - centro[1], d = Math.hypot(dx, dy) || 1;
    const lado = i % 2 ? 1 : -1, v = (360 + ((i * 53) % 170)) * forca;
    const vx = ((dx / d) * 0.6 + (-dy / d) * 0.8 * lado) * v, vy = ((dy / d) * 0.6 + (dx / d) * 0.8 * lado) * v - 140;
    tl.add(voa(gsap, el, { x, y, vx, vy, T: 0.5 + (i % 3) * 0.09, grav: 1700, giro: lado * 150, esc: 0.55 + (i % 3) * 0.17 }), t0 + (i / els.length) * dur);
  });
}

// o cão como ator: comportamentos de cão de verdade, montados sobre as partes do boneco (cao.js)
function ator(gsap, svg, g, mola) {
  const q = (s) => svg.querySelector(s);
  const todo = q(".cao-todo"), mexe = q(".cena-mexe"), cabeca = q(".cao-cabeca"), rabo = q(".cao-rabo");
  const { W, H } = medir(g);
  const pe = `${W / 2} ${H}`, pc = cabeca?.dataset.pivo || `${W / 2} ${H * 0.42}`, pr = rabo?.dataset.pivo;
  const [de, ate] = (rabo?.dataset.giro || "-6 8").split(" ").map(Number);
  // chacoalhada de cão molhado: cães menores chacoalham mais rápido (medido em cães de verdade)
  const hz = { P: 6, M: 5, G: 4.5 }[g.porte] || 5;
  const orelhas = mola?.orelhas || [];
  const nada = () => gsap.timeline();
  const a = { todo, mexe, cabeca, rabo, W, H, pe, pc, hz, fimChacoalha: 0 };

  // patas da frente: "a" vai de 0 (no chão) a 1 (estendida para quem olha, como quem dá a pata).
  // O antebraço encurta a partir do cotovelo (vem para a frente) e o pé, do tamanho dele, segue o pulso e vira para dentro.
  // A pose vai direto no transform: o pé é irmão do antebraço (cao.js), para não entortar quando ele encurta.
  const patas = [...svg.querySelectorAll(".cao-pata")].map((el, i) => {
    const lado = Number(el.dataset.lado), [px, py] = el.dataset.pivo.split(" ").map(Number), [ex, ey] = el.dataset.pe.split(" ").map(Number);
    const pts = (g.meta.patas?.[i]?.poligono || "").replace(/[MZ]/g, "").split("L").map((s) => s.trim().split(/\s+/).map(Number)).filter((q) => q[1] > ey);
    return { el, pe: svg.querySelector(`.cao-pe[data-lado="${lado}"]`), lado, px, py, ex, ey, a: 0, giro: 0, feito: "0.000 0.0",
      fundo: pts.length ? Math.max(...pts.map((q) => q[1])) - 8 : ey + (ey - py) * 0.4, borda: pts.length ? (lado ? Math.max : Math.min)(...pts.map((q) => q[0])) : ex };
  });
  const forma = (p, alto) => {
    const s = 1 - 0.7 * alto, sobe = alto * (p.ey - p.py) * 0.05, dentro = p.lado ? -1 : 1;
    return { s, sobe, dentro, wy: p.py + s * (p.ey - p.py) - sobe, dx: dentro * 7 * alto, c: 1 + 0.08 * alto };
  };
  const poe = (p) => {
    const chave = `${p.a.toFixed(3)} ${p.giro.toFixed(1)}`;
    if (chave === p.feito) return;
    p.feito = chave;
    const { s, sobe, dentro, wy, dx, c } = forma(p, p.a);
    p.el.setAttribute("transform", `translate(0 ${f1(-sobe)}) translate(${p.px} ${p.py}) scale(1 ${s.toFixed(4)}) translate(${-p.px} ${-p.py})`);
    p.pe?.setAttribute("transform", `translate(${f1(p.ex + dx)} ${f1(wy)}) rotate(${f1(-dentro * 8 * p.a + p.giro)}) scale(${c.toFixed(4)}) translate(${-p.ex} ${-p.ey})`);
  };
  // um ponto do pé i (espaço do desenho), com a pata levantada até "alto", no espaço da cena; e o giro do pé
  a.noPe = (i, alto, qx, qy) => {
    const p = patas[i];
    if (!p) return null;
    const { wy, dx, c, dentro } = forma(p, alto), giro = -dentro * 8 * alto * RAD;
    const vx = (qx - p.ex) * c, vy = (qy - p.ey) * c;
    return [...g.cena(p.ex + dx + vx * Math.cos(giro) - vy * Math.sin(giro), wy + vx * Math.sin(giro) + vy * Math.cos(giro)), giro / RAD];
  };
  // embaixo do pé (meio da sola) e o tamanho do pé, no desenho
  a.sola = (i) => { const p = patas[i]; return p ? { x: (p.ex + p.borda) / 2, y: p.fundo, larg: Math.abs(p.borda - p.ex) * 2, alt: p.fundo - p.ey } : null; };
  // estado de partida: olhos abertos, língua no lugar, orelhas soltas, patas no chão, sem vento
  a.inicio = (tl) => {
    tl.set(todo, { "--olho-y": 1, "--pisca": 1, "--olhar": "0px", "--ofego": 1, "--lingua-giro": "0deg" }, 0);
    tl.set(todo, { rotation: 0, x: 0, svgOrigin: pe }, 0);
    if (mola) tl.set(mola, { vento: 0 }, 0);
    orelhas.forEach((o) => tl.set(o, { alvo: 0 }, 0));
    // depois de recomeçar, a pose das patas é escrita de novo no primeiro quadro
    patas.forEach((p) => tl.set(p, { a: 0, giro: 0, onComplete: () => poe(p) }, 0.001));
  };
  // levanta (ou baixa) a pata i até "alvo"; o peso vai para a outra pata, e o corpo inclina de leve para o lado dela
  a.pata = (tl, i, alvo, t, dur = 0.3, ease, peso = true) => {
    const p = patas[i];
    if (!p) return;
    tl.to(p, { a: alvo, duration: dur, ease: ease || (alvo ? "power2.out" : "power2.in"), onUpdate: () => poe(p) }, t);
    if (peso) tl.to(todo, { rotation: (p.lado ? -1 : 1) * 1.1 * alvo, svgOrigin: pe, duration: dur * 1.3, ease: "sine.inOut" }, t);
  };
  // o pé dobra no pulso (graus): a sacudidinha da pata, o aceno
  a.pulso = (tl, i, giro, t, dur = 0.07) => { const p = patas[i]; if (p) tl.to(p, { giro, duration: dur, ease: "sine.inOut", onUpdate: () => poe(p) }, t); };
  // sapateado de alegria: as patas da frente alternando, rapidinho, quase sem sair do chão
  a.sapateia = (tl, t, vezes = 4, alto = 0.26, passo = 0.22) => {
    for (let k = 0; k < vezes; k++) {
      const s = t + k * passo;
      a.pata(tl, k % 2, alto, s, passo * 0.45, "power2.out");
      a.pata(tl, k % 2, 0, s + passo * 0.5, passo * 0.45, "power2.in");
    }
  };
  // lambida: a língua entra, sai de lado, varre a boca e volta (depois: o tamanho em que ela fica)
  a.lambe = (tl, t, lado = 1, depois = 1) => {
    tl.to(todo, { "--ofego": 0.25, duration: 0.07, ease: "power1.in" }, t)
      .to(todo, { "--ofego": 1.4, "--lingua-giro": `${lado * 26}deg`, duration: 0.1, ease: "power2.out" }, t + 0.08)
      .to(todo, { "--lingua-giro": `${-lado * 16}deg`, duration: 0.12, ease: "sine.inOut" }, t + 0.19)
      .to(todo, { "--ofego": 0.25, "--lingua-giro": "0deg", duration: 0.08, ease: "power1.in" }, t + 0.32)
      .to(todo, { "--ofego": depois, duration: 0.12, ease: "power1.out" }, t + 0.42);
  };
  // cabeça inclinada de curiosidade (o "hã?" dos cães): gira bem mais que o vira, as orelhas sobem, os olhos abrem
  a.inclina = (tl, lado, t, graus = 13, dur = 0.32) => {
    if (cabeca) tl.to(cabeca, { rotation: lado * graus, x: lado * W * 0.008, svgOrigin: pc, duration: dur, ease: "back.out(1.6)" }, t);
    a.orelhas(tl, 8, -6, t, dur * 0.8);
    tl.to(todo, { "--olho-y": 1.08, "--olhar": `${f1(lado * W * 0.01)}px`, duration: dur * 0.6, ease: "power2.out" }, t);
  };
  // tremedeira de frio, de pelo molhado: o corpo todo treme rápido e miúdo
  a.treme = (tl, t, dur = 0.7, forca = 1) => {
    const n = Math.round(dur * 26);
    for (let k = 0; k < n; k++) tl.to(todo, { x: (k % 2 ? -1 : 1) * W * 0.0018 * forca * (0.55 + 0.45 * Math.sin(k * 1.7) ** 2), duration: 1 / 26, ease: "none" }, t + k / 26);
    tl.to(todo, { x: 0, duration: 0.06 }, t + n / 26);
  };
  // em pé nas patas de trás, as da frente dobradas no peito (a festa para quem chega): agacha, o corpo estica para cima
  // a partir dos pés (que não saem do chão), as patas pedalam no ar e ele desce. A cabeça não estica junto.
  a.empina = (tl, t, pedaladas = 2) => {
    const sp = { svgOrigin: pe }, sobe = 1.07;
    tl.to(mexe, { scaleY: 0.95, scaleX: 1.03, duration: 0.12, ease: "power2.out", ...sp }, t)
      .to(mexe, { scaleY: sobe, scaleX: 0.985, duration: 0.26, ease: "back.out(1.6)", ...sp }, t + 0.12);
    if (cabeca) tl.to(cabeca, { scaleY: 1 / sobe, y: -H * 0.012, rotation: -3, svgOrigin: pc, duration: 0.26, ease: "back.out(1.6)" }, t + 0.12);
    patas.forEach((p, i) => tl.to(p, { a: 0.9, duration: 0.2, ease: "power2.out", onUpdate: () => poe(p) }, t + 0.14 + i * 0.04));
    let s = t + 0.4;
    for (let k = 0; k < pedaladas * 2; k++) {
      const p = patas[k % 2];
      if (p) tl.to(p, { a: 0.6, giro: k % 2 ? -9 : 9, duration: 0.1, ease: "sine.inOut", onUpdate: () => poe(p) }, s)
        .to(p, { a: 0.92, giro: 0, duration: 0.11, ease: "sine.inOut", onUpdate: () => poe(p) }, s + 0.1);
      s += 0.13;
    }
    const fim = s + 0.08;
    tl.to(mexe, { scaleY: 0.95, scaleX: 1.03, duration: 0.16, ease: "power2.in", ...sp }, fim)
      .to(mexe, { scaleY: 1, scaleX: 1, duration: 0.42, ease: "elastic.out(1, 0.5)", ...sp }, fim + 0.16);
    if (cabeca) tl.to(cabeca, { scaleY: 1, y: 0, rotation: 0, svgOrigin: pc, duration: 0.3, ease: "power2.inOut" }, fim);
    patas.forEach((p, i) => tl.to(p, { a: 0, giro: 0, duration: 0.16, ease: "power2.in", onUpdate: () => poe(p) }, fim + i * 0.03));
    return fim + 0.58;
  };
  // suspiro: enche o peito devagar (a cabeça sobe um tiquinho), solta o ar e afunda, de olhos meio fechados
  a.suspira = (tl, t, olhosDepois = 0.6) => {
    const sp = { svgOrigin: pe };
    tl.to(mexe, { scaleY: 1.022, scaleX: 1.012, duration: 0.7, ease: "sine.inOut", ...sp }, t)
      .to(mexe, { scaleY: 0.992, scaleX: 1, duration: 0.9, ease: "sine.inOut", ...sp }, t + 0.75)
      .to(mexe, { scaleY: 1, duration: 0.6, ease: "sine.inOut", ...sp }, t + 1.65);
    if (cabeca) tl.to(cabeca, { y: -H * 0.006, duration: 0.7, ease: "sine.inOut" }, t).to(cabeca, { y: H * 0.004, duration: 0.9, ease: "sine.inOut" }, t + 0.75).to(cabeca, { y: 0, duration: 0.6, ease: "sine.inOut" }, t + 1.65);
    tl.to(todo, { "--olho-y": 0.85, duration: 0.5 }, t).to(todo, { "--olho-y": 0.4, duration: 0.7, ease: "sine.inOut" }, t + 0.8).to(todo, { "--olho-y": olhosDepois, duration: 0.5 }, t + 1.7);
    return t + 2.25;
  };
  // ajeita as patas: tira uma do chão um tiquinho e põe de volta (o peso muda de lado)
  a.ajeita = (tl, i, t) => { a.pata(tl, i, 0.16, t, 0.13); a.pata(tl, i, 0, t + 0.17, 0.15); };
  // respiração parada, lenta (~0,3 Hz): o peito sobe e desce
  a.respira = () => gsap.fromTo(todo, { scaleY: 1, svgOrigin: pe }, { scaleY: 1.012, svgOrigin: pe, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
  // piscadas irregulares, às vezes duplas, num ciclo de "periodo" segundos
  a.piscadas = (tempos, periodo) => {
    const t = gsap.timeline({ repeat: -1 });
    tempos.forEach((s) => t.to(todo, { "--pisca": 0.08, duration: 0.06, ease: "power1.in" }, s).to(todo, { "--pisca": 1, duration: 0.1, ease: "power1.out" }, s + 0.07));
    t.set({}, {}, periodo);
    return t;
  };
  // olhos: 1 abertos, ~0,5 apertados, 0,08 fechados
  a.olhos = (tl, v, t, dur = 0.25) => tl.to(todo, { "--olho-y": v, duration: dur, ease: "power2.out" }, t);
  // para onde olha: -1 esquerda, 1 direita
  a.olhar = (tl, lado, t, dur = 0.3) => tl.to(todo, { "--olhar": `${f1(lado * W * 0.016)}px`, duration: dur, ease: "power2.inOut" }, t);
  // ofego (~4 Hz): a língua estica, a cabeça acompanha de leve e o peito enche e esvazia no mesmo passo
  a.ofego = (dur = Infinity, forca = 1) => {
    const t = gsap.timeline();
    t.add(oscila(gsap, todo, "--ofego", 1 + 0.1 * forca, 1 + 0.3 * forca, 0.125, dur), 0);
    if (cabeca) t.add(oscila(gsap, cabeca, "y", 0, H * 0.0022 * forca, 0.125, dur), 0);
    t.add(oscila(gsap, todo, "scaleX", 1, 1 + 0.007 * forca, 0.125, dur, { svgOrigin: pe }), 0);
    return t;
  };
  // rabo conforme o humor
  const HUMOR = { feliz: [1, 0.15], helice: [1.7, 0.085], calmo: [0.5, 0.38], quieto: [0.2, 0.7] };
  a.abana = (humor = "feliz", dur = Infinity) => {
    if (!rabo) return nada();
    const [amp, meio] = HUMOR[humor], c = (de + ate) / 2, m = ((ate - de) / 2) * amp;
    return oscila(gsap, rabo, "rotation", c - m, c + m, meio, dur, { svgOrigin: pr });
  };
  // vira a cabeça para um lado (inclina e olha); lado 0 volta ao meio
  a.vira = (lado, graus = 6, dur = 0.35) => {
    const t = gsap.timeline();
    // no meio, a cabeça também desfaz o deslocamento da inclinada de curiosidade
    if (cabeca) t.to(cabeca, { rotation: lado * graus, ...(lado ? {} : { x: 0 }), svgOrigin: pc, duration: dur, ease: "power2.inOut" }, 0);
    return t.to(todo, { "--olhar": `${f1(lado * W * 0.016)}px`, duration: dur * 0.7, ease: "power2.out" }, 0);
  };
  // orelhas: alvo de cada tipo (graus para fora; caída negativo = colada na cara, em pé positivo = deitada para trás)
  a.orelhas = (tl, caida, emPe, t, dur = 0.4) => orelhas.forEach((o) => tl.to(o, { alvo: o.caida ? caida : emPe, duration: dur, ease: "power2.inOut" }, t));
  a.vento = (tl, v, t, dur = 0.6) => { if (mola) tl.to(mola, { vento: v, duration: dur, ease: "sine.inOut" }, t); };
  // tremidinha numa orelha (0 a da esquerda, 1 a da direita)
  a.chute = (tl, i, v, t) => { if (mola) tl.call(() => mola.chute(i, v), null, t); };

  // pulo com antecipação: agacha, estica no ar, amassa na chegada; a cabeça chega um tiquinho depois do corpo
  a.pula = (alto = 0.08, vezes = 1, chao = null, ginga = 0) => {
    const t = gsap.timeline();
    const y = -H * alto, sp = { svgOrigin: pe };
    // a sombra clareia e encolhe no ar, a partir da opacidade dela (fraca, no estilo)
    const op = chao ? Number(gsap.getProperty(chao, "opacity")) || 0.13 : 0;
    t.to(mexe, { scaleY: 0.93, scaleX: 1.05, duration: 0.11, ease: "power2.out", ...sp }, 0);
    let s = 0.11;
    for (let i = 0; i < vezes; i++) {
      const giro = ginga ? (i % 2 ? -ginga : ginga) : 0;
      t.to(mexe, { y, rotation: giro, duration: 0.2, ease: "power2.out", ...sp }, s)
        .to(mexe, { scaleY: 1.04, scaleX: 0.97, duration: 0.09, ease: "power1.out", ...sp }, s)
        .to(mexe, { scaleY: 1, scaleX: 1, duration: 0.11, ease: "sine.inOut", ...sp }, s + 0.09)
        .to(mexe, { y: 0, duration: 0.19, ease: "power2.in", ...sp }, s + 0.2)
        .to(mexe, { scaleY: 0.92, scaleX: 1.06, duration: 0.06, ease: "power1.out", ...sp }, s + 0.39);
      if (cabeca) {
        t.to(cabeca, { y: H * 0.012, duration: 0.1, ease: "power1.out" }, s)
          .to(cabeca, { y: 0, duration: 0.16, ease: "sine.inOut" }, s + 0.1)
          .to(cabeca, { y: H * 0.014, duration: 0.06, ease: "power1.in" }, s + 0.39)
          .to(cabeca, { y: 0, duration: 0.22, ease: "back.out(2)" }, s + 0.45);
      }
      if (chao) t.to(chao, { scale: 0.72, opacity: op * 0.55, transformOrigin: "50% 50%", duration: 0.2, ease: "power2.out" }, s).to(chao, { scale: 1, opacity: op, transformOrigin: "50% 50%", duration: 0.19, ease: "power2.in" }, s + 0.2);
      // no ar, as patas da frente encolhem; descem esticadas para a chegada
      patas.forEach((p) => {
        t.to(p, { a: 0.32, duration: 0.15, ease: "power2.out", onUpdate: () => poe(p) }, s + 0.04)
          .to(p, { a: 0, duration: 0.17, ease: "power2.in", onUpdate: () => poe(p) }, s + 0.21);
      });
      s += 0.45;
    }
    t.to(mexe, { scaleY: 1, scaleX: 1, rotation: 0, duration: 0.34, ease: "elastic.out(1, 0.5)", ...sp }, s);
    return t;
  };

  // chacoalhada de cão molhado: começa na cabeça, passa para o corpo e termina no rabo; olhos fechados.
  // O corpo gira e enviesa a partir das patas (os pés ficam no chão). soCabeca: só a cabeça (no banho).
  a.chacoalha = (soCabeca = false) => {
    const t = gsap.timeline(), meio = 1 / (2 * hz);
    const seq = (el, props, ini) => props.forEach((p, i) => t.to(el, { ...p, duration: meio, ease: "sine.inOut" }, ini + i * meio));
    t.to(todo, { "--olho-y": 0.08, duration: 0.08 }, 0);
    const cab = [9, -10, 10, -9, 7, -5, 3, 0];
    if (cabeca) seq(cabeca, cab.map((v) => ({ rotation: v, x: (v / 10) * W * 0.012, svgOrigin: pc })), 0.04);
    let fim = 0.04 + cab.length * meio;
    if (!soCabeca) {
      const ini = 0.04 + 2 * meio, corpo = [0, 1, -1, 1, -0.9, 0.75, -0.5, 0.25, 0];
      seq(mexe, corpo.map((v) => ({ rotation: v * 1.6, skewX: v * 6, svgOrigin: pe })), ini);
      if (rabo) {
        const c = (de + ate) / 2, m = (ate - de) * 0.9;
        seq(rabo, [m, -m, m, -m, m * 0.5, 0].map((v) => ({ rotation: c + v, svgOrigin: pr })), ini + 4 * meio);
      }
      fim = Math.max(fim, ini + corpo.length * meio);
    }
    a.fimChacoalha = fim;
    return t;
  };
  // fareja: cabecinha para frente e para trás, rapidinho, de olho meio fechado
  a.fareja = (dur = 0.8, lado = -1) => {
    const t = gsap.timeline();
    if (!cabeca) return t;
    const n = Math.max(2, Math.round(dur * 14));
    for (let i = 0; i < n; i++) t.to(cabeca, { y: i % 2 ? H * 0.002 : -H * 0.007, rotation: lado * (i % 2 ? 2 : 3.2), svgOrigin: pc, duration: 1 / 14, ease: "sine.inOut" }, i / 14);
    return t.to(cabeca, { y: 0, rotation: lado * 2, svgOrigin: pc, duration: 0.15 }, n / 14);
  };
  // espirro: puxa o ar (cabeça para trás, olhos apertando), o tranco (olhos fechados, orelhas sacodem) e volta
  a.espirra = () => {
    const t = gsap.timeline();
    if (cabeca) {
      t.to(cabeca, { rotation: -4, y: -H * 0.014, svgOrigin: pc, duration: 0.32, ease: "power1.in" }, 0)
        .to(cabeca, { rotation: 3, y: H * 0.024, svgOrigin: pc, duration: 0.07, ease: "power3.in" }, 0.34)
        .to(cabeca, { rotation: 0, y: 0, svgOrigin: pc, duration: 0.55, ease: "elastic.out(1, 0.4)" }, 0.43);
    }
    t.to(todo, { "--olho-y": 0.45, duration: 0.3 }, 0).to(todo, { "--olho-y": 0.06, duration: 0.05 }, 0.34).to(todo, { "--olho-y": 1, duration: 0.25 }, 0.62)
      .to(mexe, { scaleY: 0.97, svgOrigin: pe, duration: 0.07, ease: "power3.in" }, 0.34).to(mexe, { scaleY: 1, svgOrigin: pe, duration: 0.3, ease: "power2.out" }, 0.41);
    orelhas.forEach((o, i) => a.chute(t, i, o.caida ? 260 : 130, 0.37));
    return t;
  };
  return a;
}

// ---------- as etapas ----------

export const CENAS = {
  // 1. Leva e traz: na van do pet shop, com a cabeça para fora da janela de trás: orelhas e língua ao vento, a rua
  //    passando por cima do teto e pelo vidro do outro lado. Em tamanho real: a janela tem 70 × 46 cm e a câmera vai
  //    junto, colada na van; dela cabem a janela, a lataria em volta, a traseira e o alto da roda.
  van: {
    // a janela (cm → cena) em volta do cão: ele põe a cabeça para fora, o queixo passando do peitoril. A cabeça fica uns
    // 25 cm mais perto da câmera que a lataria, então a van sai em 0,8 da escala dele (perspectiva). A traseira fica
    // 36 cm atrás da janela e a roda embaixo dela.
    // a câmera é a mesma para todos os portes: 9 unidades por cm no cão (um pinscher fica pequeno na janela, um golden enche)
    altura: (porte) => 9 * (O.ALTURA[porte] || 50),
    medidas(g) {
      const u = 0.8 * O.cm(g), m = medir(g), xc = g.cena(m.px, 0)[0];
      const ys = r(g.pescoco - 0.2 * m.cab * g.escala), yt = r(ys - 46 * u), x0 = r(xc - 37 * u), x1 = r(xc + 33 * u);
      return { u, xc, ys, yt, x0, x1, ri: r(7 * u), teto: r(yt - 20 * u), tras: r(x0 - 36 * u), xr: r(x0 + 42 * u), yr: r(ys + 85 * u), rua: r(ys + 5 * u) };
    },
    fundo(g) {
      const v = this.medidas(g), { u, ys, yt, x0, x1, ri, teto, tras, xr, yr } = v, e = (k) => f1(k * u);
      // a rua por cima do teto: prédios ao longe (devagar) e árvores e postes da calçada (rápido)
      const janelas = (x, y, w, h = 1000) => {
        let d = "";
        for (let cx = x + 16; cx < x + w - 24; cx += 30) for (let cy = y + 22; cy < h; cy += 40) d += `M${cx} ${cy}h12v18h-12Z`;
        return d;
      };
      const predios = (dx) => [[0, 170, 64], [184, 120, 130], [318, 230, 22], [562, 150, 104], [726, 160, 48]]
        .map(([x, w, y]) => `<rect class="l o" x="${dx + x}" y="${y}" width="${w}" height="${1000 - y}" style="stroke-width:5"/><path class="p2" d="${janelas(dx + x, y, w)}"/>`).join("");
      // postes de luz da calçada (passam rápido, por trás da van)
      const perto = (dx) => `<path class="o n" d="M${dx} ${f1(v.rua + 2 * u)}V-20" style="stroke-width:10"/><path d="M${dx - 7} ${f1(v.rua - 1 * u)}h14" style="stroke:var(--tinta);stroke-width:${e(2)}"/>`;
      // pelo vidro do outro lado: a calçada de lá (fachadas, árvores) passando, em escala da van
      // por dentro: o banco escuro e, longe, o vidro do outro lado (menor, 1,8 m adiante) com a calçada de lá passando
      const lx = x0 + 15 * u, ly = yt + 7 * u, lw = x1 - x0 - 30 * u, lh = 20 * u, id = `${g.id}-vidro`;
      const fachada = (dx) => [[0, 30, 3, 40], [32, 22, 9, 30], [56, 34, 1, 46], [92, 26, 6, 36]].map(([x, w, y, k]) => `<rect x="${e(dx + x)}" y="${e(y)}" width="${e(w)}" height="${e(40)}" style="fill:color-mix(in srgb, var(--papel-2) ${k}%, var(--tinta))"/>`).join("");
      const dentro = `<clipPath id="${id}"><rect x="${f1(lx)}" y="${f1(ly)}" width="${f1(lw)}" height="${f1(lh)}" rx="${e(3)}"/></clipPath>`
        + `<g clip-path="url(#${id})"><rect x="${f1(lx)}" y="${f1(ly)}" width="${f1(lw)}" height="${f1(lh)}" style="fill:color-mix(in srgb, var(--papel-3) 64%, var(--tinta))"/>`
        + `<g transform="translate(${f1(lx)} ${f1(ly)})"><g class="v-dentro">${[0, 1, 2, 3].map((k) => fachada(k * 118)).join("")}</g></g>`
        + `<rect x="${f1(lx + lw * 0.46)}" y="${f1(ly)}" width="${e(4)}" height="${f1(lh)}" style="fill:var(--tinta)"/></g>`
        + `<rect x="${f1(x0 + 4 * u)}" y="${f1(ys - 22 * u)}" width="${f1(x1 - x0 - 8 * u)}" height="${e(22)}" rx="${e(5)}" style="fill:color-mix(in srgb, var(--tinta) 80%, var(--papel))"/>`
        + `<path d="M${f1(x0 + 8 * u)} ${f1(ys - 19 * u)}H${f1(x1 - 8 * u)}" style="fill:none;stroke:color-mix(in srgb, var(--tinta) 62%, var(--papel));stroke-width:${e(0.7)};stroke-dasharray:${e(1.6)} ${e(1.2)}"/>`;
      // a lataria: lado da van (caramelo) da traseira até depois do quadro, com o teto arredondado atrás
      const R = 14 * u, lado = `M${tras} 1300V${f1(teto + R)}Q${tras} ${teto} ${f1(tras + R)} ${teto}H2700V1300Z`;
      const pataLogo = (cx, cy, k) => `<g class="t" transform="translate(${f1(cx)} ${f1(cy)}) scale(${(k * u / 8).toFixed(3)})"><ellipse cx="0" cy="22" rx="30" ry="24"/><ellipse cx="-42" cy="-15" rx="11" ry="14"/><ellipse cx="-15" cy="-33" rx="11" ry="14"/><ellipse cx="16" cy="-33" rx="11" ry="14"/><ellipse cx="43" cy="-15" rx="11" ry="14"/></g>`;
      // porta corrediça na frente da janela: vão, vidro fumê com reflexo, maçaneta; trilho dela correndo pela lateral de trás
      const pf = x1 + 9 * u, vf0 = x1 + 16 * u, vf1 = x1 + 96 * u, pd = x1 + 104 * u;
      const vidro = (a, b, inclina = 0) => `<path class="t o" d="M${f1(a + ri)} ${yt}H${f1(b - ri - inclina)}Q${f1(b - inclina)} ${yt} ${f1(b - inclina * 0.6)} ${f1(yt + ri)}L${f1(b)} ${f1(ys - ri)}Q${f1(b)} ${ys} ${f1(b - ri)} ${ys}H${f1(a + ri)}Q${f1(a)} ${ys} ${f1(a)} ${f1(ys - ri)}V${f1(yt + ri)}Q${f1(a)} ${yt} ${f1(a + ri)} ${yt}Z" style="stroke-width:${e(1.4)}"/>`
        + `<path d="M${f1(a + 10 * u)} ${f1(ys - 2 * u)}L${f1(a + 30 * u)} ${f1(yt + 2 * u)}H${f1(a + 40 * u)}L${f1(a + 20 * u)} ${f1(ys - 2 * u)}Z" style="fill:var(--papel-3);opacity:.16"/>`;
      // roda traseira: caixa escura, pneu e roda de aço com 5 furos (gira)
      const roda = `<circle class="t" cx="${xr}" cy="${yr}" r="${e(44)}"/><path class="o n" d="M${f1(xr - 44 * u)} ${f1(yr + 4 * u)}A${e(44)} ${e(44)} 0 0 1 ${f1(xr + 44 * u)} ${f1(yr + 4 * u)}" style="stroke-width:${e(3)};stroke:var(--tinta)"/>`
        + `<circle cx="${xr}" cy="${yr}" r="${e(34)}" style="fill:var(--tinta)"/><circle cx="${xr}" cy="${yr}" r="${e(33)}" style="fill:none;stroke:var(--pelo-sombra, #6b4b2b);stroke-width:${e(0.6)};opacity:.5"/>`
        + `<g class="v-roda" data-c="${xr} ${yr}"><path d="${Array.from({ length: 24 }, (_, i) => { const a = i * 15 * RAD, c = Math.cos(a), s2 = Math.sin(a); return `M${f1(xr + c * 29 * u)} ${f1(yr + s2 * 29 * u)}L${f1(xr + c * 33 * u)} ${f1(yr + s2 * 33 * u)}`; }).join("")}" style="stroke:var(--papel-3);stroke-width:${e(1.6)};opacity:.22"/>`
        + `<circle cx="${xr}" cy="${yr}" r="${e(20)}" style="fill:var(--aco);stroke:var(--tinta);stroke-width:${e(1)}"/>`
        + [0, 72, 144, 216, 288].map((a) => `<circle cx="${f1(xr + Math.cos(a * RAD) * 11 * u)}" cy="${f1(yr + Math.sin(a * RAD) * 11 * u)}" r="${e(3)}" style="fill:var(--aco-sombra)"/>`).join("")
        + `<circle cx="${xr}" cy="${yr}" r="${e(5)}" style="fill:var(--aco-sombra);stroke:var(--tinta);stroke-width:${e(0.8)}"/></g>`;
      // atrás da traseira: a calçada do outro lado (logo abaixo do horizonte, na altura da cabeça) e o asfalto até
      // embaixo, com a faixa tracejada mais perto (passa mais rápido)
      const rua = v.rua, faixa = Array.from({ length: 9 }, (_, k) => `M${k * 240 - 240} ${f1(rua + 18 * u)}h120`).join("");
      return `<g class="v-longe">${[-1, 0, 1, 2].map((k) => predios(k * 900)).join("")}</g>
        <path d="M-700 ${rua}H1700V1700H-700Z" style="fill:var(--papel-2)"/><path d="M-700 ${f1(rua + 3 * u)}H1700V1700H-700Z" style="fill:var(--borracha)"/>
        <path class="o n" d="M-700 ${rua}H1700M-700 ${f1(rua + 3 * u)}H1700" style="stroke-width:4"/>
        <g class="v-faixa"><path d="${faixa}" style="stroke:var(--papel-3);stroke-width:${e(2.2)};opacity:.7"/></g>
        <g class="v-perto">${[-1, 0, 1, 2].map((k) => perto(k * 650 + 120)).join("")}</g>
        <g class="v-van">
          <path class="c o" d="${lado}" style="stroke-width:${e(1.4)}"/>
          <path d="M${f1(tras + R)} ${f1(teto + 3 * u)}H2700" style="fill:none;stroke:var(--caramelo-forte);stroke-width:${e(1.2)}"/>
          <path d="M${tras} ${f1(ys + 58 * u)}H2700V1300H${tras}Z" style="fill:var(--caramelo-forte);opacity:.55"/>
          <path d="M${f1(tras + 4 * u)} ${f1(ys + 20 * u)}H2700" style="fill:none;stroke:var(--tinta);stroke-width:${e(0.5)};opacity:.35"/>
          <rect class="o" x="${f1(tras - 0.5 * u)}" y="${f1(ys - 8 * u)}" width="${e(4)}" height="${e(40)}" rx="${e(2)}" style="fill:var(--caramelo-forte);stroke-width:${e(1)}"/>
          <rect x="${f1(tras + 0.6 * u)}" y="${f1(ys - 5 * u)}" width="${e(1.6)}" height="${e(12)}" rx="${e(0.8)}" style="fill:var(--papel-3);opacity:.7"/>
          <rect class="t" x="${f1(tras + 10 * u)}" y="${f1(ys + 4 * u)}" width="${f1(pf - tras - 10 * u)}" height="${e(1.8)}" rx="${e(0.9)}"/>
          ${pataLogo(v.xc - 2 * u, ys + 30 * u, 1.6)}
          <path class="o n" d="M${f1(pf)} ${f1(teto + 6 * u)}V1300M${f1(pd)} ${f1(teto + 6 * u)}V1300" style="stroke-width:${e(0.8)}"/>
          ${vidro(vf0, vf1)}${vidro(pd + 8 * u, pd + 88 * u, 18 * u)}
          <rect class="t" x="${f1(pf + 2 * u)}" y="${f1(ys + 6 * u)}" width="${e(12)}" height="${e(3)}" rx="${e(1.5)}"/>
          <radialGradient id="${g.id}-sc"><stop offset="0" style="stop-color:var(--tinta);stop-opacity:.34"/><stop offset=".55" style="stop-color:var(--tinta);stop-opacity:.16"/><stop offset="1" style="stop-color:var(--tinta);stop-opacity:0"/></radialGradient>
          <ellipse cx="${f1(v.xc - 2 * u)}" cy="${f1(ys + 6 * u)}" rx="${f1(Math.min(20 * u, medir(g).W * g.escala * 0.34))}" ry="${e(7)}" style="fill:url(#${g.id}-sc)"/>
          <rect class="t" x="${f1(x0 - 2 * u)}" y="${f1(ys - 1 * u)}" width="${f1(x1 - x0 + 4 * u)}" height="${e(3.5)}" rx="${e(1.6)}"/>
          <rect class="t" x="${x0}" y="${yt}" width="${x1 - x0}" height="${ys - yt}" rx="${ri}"/>
          ${dentro}
          <path d="M${f1(x0 + 3 * u)} ${f1(ys - 9 * u)}H${f1(x1 - 3 * u)}V${f1(ys - 1 * u)}H${f1(x0 + 3 * u)}Z" style="fill:var(--tinta)"/>
          <rect x="${x0}" y="${yt}" width="${x1 - x0}" height="${ys - yt}" rx="${ri}" style="fill:none;stroke:var(--tinta);stroke-width:${e(2.2)}"/>
          ${roda}
        </g>`;
    },
    // o corpo fica dentro da janela; a cabeça sai por cima dela
    janela(g) {
      const { x0, x1, yt, ys, ri } = this.medidas(g);
      return [x0 + 4, yt + 4, x1 - x0 - 8, ys - yt - 4, ri];
    },
    anima(gsap, svg, g, mola) {
      const q = (s) => [...svg.querySelectorAll(s)];
      const a = ator(gsap, svg, g, mola);
      const van = svg.querySelector(".v-van"), cenaCao = svg.querySelector(".cena-cao");
      const tl = gsap.timeline();
      a.inicio(tl);
      if (mola) tl.set(mola, { lado: -1 }, 0);
      tl.add(a.respira(), 0).add(a.piscadas([1.4, 5.2, 5.45, 8.6], 10.5), 0);
      // a rua corre sem parar (os prédios devagar, a calçada rápido; a de lá, pelo vidro, no passo da van) e a roda gira
      // no mesmo passo: a 30 km/h, uma volta do pneu de 68 cm a cada 0,26 s
      const { u } = this.medidas(g);
      tl.fromTo(svg.querySelector(".v-longe"), { x: 0 }, { x: -900, duration: 9, ease: "none", repeat: -1 }, 0)
        .fromTo(svg.querySelector(".v-perto"), { x: 0 }, { x: -650, duration: 0.8, ease: "none", repeat: -1 }, 0)
        .fromTo(svg.querySelector(".v-faixa"), { x: 0 }, { x: -240, duration: 0.2, ease: "none", repeat: -1 }, 0)
        .fromTo(svg.querySelector(".v-dentro"), { x: 0 }, { x: -118 * u, duration: 1.4, ease: "none", repeat: -1 }, 0);
      q(".v-roda").forEach((rd) => tl.fromTo(rd, { rotation: 0, svgOrigin: rd.dataset.c }, { rotation: 360, svgOrigin: rd.dataset.c, duration: 0.26, ease: "none", repeat: -1 }, 0));
      // a van (com o cão junto) alcança a câmera pela esquerda e segue balançando na suspensão
      const p = { x: -1150, y: 0 };
      const vx = gsap.quickSetter(van, "x"), vy = gsap.quickSetter(van, "y"), cx = gsap.quickSetter(cenaCao, "x"), cy = gsap.quickSetter(cenaCao, "y");
      const mover = () => { vx(p.x); vy(p.y); cx(p.x * g.k); cy(p.y * g.k); };
      tl.fromTo(p, { x: -1150 }, { x: 0, duration: 1.7, ease: "power3.out", onUpdate: mover }, 0);
      const balanco = gsap.timeline({ repeat: -1 });
      balanco.to(p, { y: -3, duration: 0.22, ease: "sine.inOut", onUpdate: mover }).to(p, { y: 0, duration: 0.22, ease: "sine.inOut", onUpdate: mover })
        .to(p, { y: -2, duration: 0.2, ease: "sine.inOut", onUpdate: mover }).to(p, { y: 0, duration: 0.2, ease: "sine.inOut", onUpdate: mover })
        .to(p, { y: -3, duration: 0.24, ease: "sine.inOut", onUpdate: mover }).to(p, { y: 0, duration: 0.24, ease: "sine.inOut", onUpdate: mover })
        // um buraco na rua: tranco; a cabeça chega atrasada e balança, e as orelhas pulam
        .add("buraco")
        .to(p, { y: -12, duration: 0.11, ease: "power2.out", onUpdate: mover }, "buraco").to(p, { y: 0, duration: 0.45, ease: "bounce.out", onUpdate: mover }, "buraco+=0.11")
        .to(p, { y: -2, duration: 0.3, ease: "sine.inOut", onUpdate: mover, yoyo: true, repeat: 3 }, "buraco+=0.56");
      if (a.cabeca) balanco.to(a.cabeca, { y: a.H * 0.016, rotation: -2, svgOrigin: a.pc, duration: 0.09, ease: "power2.in" }, "buraco+=0.05")
        .to(a.cabeca, { y: 0, rotation: 0, svgOrigin: a.pc, duration: 0.7, ease: "elastic.out(1, 0.32)" }, "buraco+=0.14");
      tl.add(balanco, 0.9);
      // vento na cara: orelhas para trás, olhos apertados, boca aberta e língua batendo
      a.vento(tl, 0.85, 0.2, 0.7);
      a.olhos(tl, 0.55, 0.4, 0.4);
      tl.to(a.todo, { "--ofego": 1.3, duration: 0.3, ease: "power2.out" }, 0.8)
        .add(oscila(gsap, a.todo, "--ofego", 1.22, 1.4, 0.075, Infinity), 1.1)
        // a língua vai para trás com o vento (a esquerda da cena) e bate, num passo diferente do ofego
        .add(oscila(gsap, a.todo, "--lingua-giro", "10deg", "30deg", 0.09, Infinity), 1.0);
      // olha para trás, para algo que passou, e volta para o vento; depois, de vez em quando, olha para os lados
      tl.add(a.vira(-1, 7, 0.4), 2.4).add(a.vira(0, 0, 0.5), 3.6);
      const olha = gsap.timeline({ repeat: -1 });
      // e fareja o ar da rua, de focinho para a frente
      olha.add(a.vira(1, 5, 0.45), 2.2).add(a.vira(0, 0, 0.5), 3.5).add(a.fareja(0.55, 1), 4.5).add(a.vira(-1, 6, 0.4), 6.3).add(a.vira(0, 0, 0.5), 7.4).set({}, {}, 9.2);
      tl.add(olha, 4.1);
      return tl;
    },
  },

  // 2. Banho numa banheira de inox de pet shop: a ducha na mão molha o pelo (escurece onde a água bate), a outra mão
  //    espalha o xampu com a ponta dos dedos na cabeça e espalmada no peito (a espuma nasce onde ela passa), ele sacode a
  //    cabeça, o enxágue leva a espuma embora e, no fim, a chacoalhada inteira. Tudo em tamanho real.
  banho: {
    // banheira de 1,2 m: a borda da frente na altura do peito (o cão fica sentado numa grade lá dentro),
    // a borda de trás aparece 7 cm acima (vemos um pouco de cima); torneira na parede, 24 cm acima da borda de trás
    medidas(g) {
      const u = O.cm(g), k = lim(g.alt / 600, 0.62, 1);
      const borda = r(lim(g.pescoco + g.alt * 0.05 + 110 * k, 600, 745)), atras = r(borda - 7 * u);
      return { u, k, borda, atras, x0: r(500 - 60 * u), x1: r(500 + 60 * u), aba: Math.max(10, 2.4 * u), tx: r(Math.min(500 + 34 * u, 935)), ty: r(atras - 24 * u) };
    },
    // onde a água bate (cena) e o giro da ducha, sempre de cima: alto da cabeça, ombro direito, alto da cabeça do lado
    // esquerdo. A água nunca vai no rosto e a ducha fica acima da borda; o peito molha com a água que escorre.
    alvos(g) {
      const m = medir(g), p = (x, y) => g.cena(x, y);
      const topo = pontoEm(g, "cabeca", 268), esq = pontoEm(g, "cabeca", 244);
      return {
        topo: topo ? [...p(topo.x, topo.y + m.cab * 0.06), -8] : null,
        ombro: [...p(m.px + m.W * 0.2, m.py + m.H * 0.02), 2],
        esquerda: esq ? [...p(esq.x + m.W * 0.02, esq.y + m.cab * 0.08), -16] : null,
      };
    },
    // cabeça com menos de 15 cm de altura: a mão é maior que ela e esfrega só com a ponta dos dedos
    cabecaPequena(g) { return (medir(g).cab * g.escala) / O.cm(g) < 15; },
    // o peito aparece o bastante (12 cm acima da borda) para a mão espalmada esfregar sem cobrir o focinho?
    temPeito(g) {
      const m = medir(g), { borda, u } = this.medidas(g);
      return borda - g.cena(0, m.py)[1] >= 12 * u;
    },
    // espuma no peito (desenho): manchas no meio do peito, acima da borda da banheira
    espumaPeito(g) {
      const m = medir(g), { borda } = this.medidas(g), fundo = (borda - g.topo) * g.k - m.W * 0.05;
      return [[0, 0.02, 1], [-0.1, 0.05, 0.8], [0.1, 0.04, 0.9], [-0.05, 0.1, 1.1], [0.06, 0.11, 0.85], [-0.15, 0.12, 0.7], [0.15, 0.13, 0.75], [0, 0.16, 0.9]]
        .map(([dx, dy, s]) => [m.px + dx * m.W, m.py + dy * m.H, s * m.W * 0.045]).filter(([x, y]) => y < fundo && noCaoEm(g, x, y));
    },
    fundo(g) {
      const { u, borda, atras, x0, x1, aba, tx, ty } = this.medidas(g);
      // azulejo de 15 cm, com rejunte
      const t = 15 * u, linhas = [];
      for (let y = atras - t; y > -1000; y -= t) linhas.push(`M-1000 ${r(y)}H2000`);
      for (let y = atras; y < 2000; y += t) linhas.push(`M-1000 ${r(y)}H2000`);
      for (let x = 500 - t * 0.5 - t * Math.ceil(1500 / t); x < 2000; x += t) linhas.push(`M${r(x)} 2000V-1000`);
      const az = `<rect x="-1000" y="-1000" width="3000" height="3000" class="l"/><path d="${linhas.join("")}" style="fill:none;stroke:var(--tinta);stroke-width:${f1(Math.max(2.5, 0.25 * u))};opacity:.16"/>`;
      // dentro da banheira: a parede de trás (na sombra), as bordas de trás e dos lados
      const dentro = `<rect x="${x0}" y="${atras}" width="${x1 - x0}" height="${borda - atras + 40}" style="fill:var(--aco-sombra)"/>`
        + `<path d="M${x0 + aba} ${r(atras + aba)}H${x1 - aba}" style="fill:none;stroke:var(--tinta);stroke-width:4;opacity:.35"/>`;
      const aro = (x, y, w, h) => `<rect class="o" x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${r(aba / 2)}" style="fill:var(--aco);stroke-width:5"/>`;
      const bordas = aro(x0, atras - aba / 2, x1 - x0, aba) + aro(x0, atras - aba / 2, aba, borda - atras + aba) + aro(x1 - aba, atras - aba / 2, aba, borda - atras + aba);
      // misturador de parede: espelho redondo, corpo, alavanca em cima e a bica para baixo, onde a mangueira de aço entra
      const s = O.mm(g), mang = Math.max(7, 1.6 * u);
      const tubo = (d, w, cor) => `<path d="${d}" style="fill:none;stroke:var(--tinta);stroke-width:${f1(w + 7)};stroke-linecap:round"/><path d="${d}" style="fill:none;stroke:${cor};stroke-width:${f1(w)};stroke-linecap:round"/>`;
      const desce = `M${tx} ${r(ty + 9 * u)}C${tx} ${r(ty + 30 * u)} ${r(tx - 6 * u)} ${r(atras + 2 * u)} ${r(tx - 10 * u)} ${r(borda + 30 * u)}`;
      const mangueira = tubo(desce, mang, "var(--aco)") + `<path d="${desce}" style="fill:none;stroke:var(--aco-sombra);stroke-width:${f1(mang)};stroke-dasharray:${f1(mang * 0.18)} ${f1(mang * 0.32)}"/>`;
      const torneira = `<g transform="translate(${tx} ${ty}) scale(${s.toFixed(4)})">`
        + `<circle r="34" class="o" style="fill:var(--aco);stroke-width:${f1(5 / s)}"/>`
        + `<rect x="-70" y="-16" width="140" height="32" rx="16" class="o" style="fill:var(--aco);stroke-width:${f1(5 / s)}"/>`
        + `<path d="M-6 -14L-30 -60" style="stroke:var(--tinta);stroke-width:${f1(14 + 10 / s)};stroke-linecap:round"/><path d="M-6 -14L-30 -60" style="stroke:var(--aco);stroke-width:14;stroke-linecap:round"/>`
        + `<rect x="-14" y="10" width="28" height="80" rx="6" class="o" style="fill:var(--aco);stroke-width:${f1(5 / s)}"/>`
        + `<path d="M-52 -4H52" style="stroke:var(--papel-3);stroke-width:5;stroke-linecap:round"/></g>`;
      return az + dentro + mangueira + bordas + torneira;
    },
    noCao(g) {
      const m = medir(g);
      // pelo molhado fica mais escuro e saturado (multiplica pela sombra do próprio pelo), não cinza
      const molhado = `<rect class="b-molhado" x="-60" y="-60" width="${m.W + 120}" height="${m.H + 120}" style="fill:var(--pelo-sombra);opacity:.6;mix-blend-mode:multiply"/>`;
      // espuma no alto da cabeça (um pouco para dentro do contorno) e no peito
      const bolhas = angulos(200, 340, 14).map((ang) => pontoEm(g, "cabeca", ang)).filter(Boolean).map((p, i) => {
        const dx = p.x - m.px, dy = p.y - m.cy, d = Math.hypot(dx, dy) || 1;
        return [p.x - (dx / d) * m.W * 0.03, p.y - (dy / d) * m.W * 0.03, m.W * (0.036 + ((i * 7) % 4) * 0.007)];
      });
      const k = g.k, e = (lista, cls) => lista.map(([x, y, s], i) => `<circle class="t ${cls}${i}" cx="${f1(x)}" cy="${f1(y)}" r="${f1(s + 5 * k)}"/>`).join("")
        + lista.map(([x, y, s], i) => `<circle class="l ${cls}${i}" cx="${f1(x)}" cy="${f1(y)}" r="${f1(s)}"/>`).join("")
        + lista.map(([x, y, s], i) => `<circle class="${cls}${i}" cx="${f1(x - s * 0.3)}" cy="${f1(y - s * 0.32)}" r="${f1(s * 0.22)}" style="fill:#fff;opacity:.8"/>`).join("");
      return {
        peleCabeca: molhado, peleCorpo: molhado, peleOrelha: molhado,
        cabeca: `<g class="b-espuma">${e(bolhas, "b-e")}</g>`,
        sobreCorpo: this.temPeito(g) ? `<g class="b-espuma-peito">${e(this.espumaPeito(g), "b-p")}</g>` : "",
      };
    },
    frente(g) {
      const { u, borda, x0, x1, aba } = this.medidas(g), { s, sw } = real(g, 2.6);
      const al = this.alvos(g), mira = this.mira(g, al.topo || al.ombro);
      // parede da frente: inox escovado, aro enrolado em cima e dois reflexos
      const frenteB = `<rect class="o" x="${x0}" y="${borda}" width="${x1 - x0}" height="${1200 - borda}" rx="${r(4 * u)}" style="fill:var(--aco);stroke-width:5"/>`
        + `<path d="M${r(x0 + 0.27 * (x1 - x0))} ${r(borda + aba)}l${r(-6 * u)} 600M${r(x0 + 0.33 * (x1 - x0))} ${r(borda + aba)}l${r(-6 * u)} 600M${r(x0 + 0.71 * (x1 - x0))} ${r(borda + aba)}l${r(-6 * u)} 600" style="fill:none;stroke:var(--papel-3);stroke-width:${f1(Math.max(6, 1.4 * u))};opacity:.6"/>`
        + `<rect class="o" x="${x0}" y="${r(borda - aba / 2)}" width="${x1 - x0}" height="${r(aba * 1.2)}" rx="${r(aba * 0.6)}" style="fill:var(--aco);stroke-width:5"/>`
        + `<path d="M${r(x0 + aba)} ${r(borda - aba * 0.1)}H${r(x1 - aba)}" style="stroke:var(--papel-3);stroke-width:${f1(Math.max(3, aba * 0.25))};stroke-linecap:round"/>`;
      const d = O.ducha(sw), mang = Math.max(7, 1.6 * u), cm = this.caminhos(g, mira);
      const jatos = cm.jatos.map((dd) => `<path d="${dd}"/>`).join("");
      return `<path class="b-mangueira" d="${cm.mangueira}" style="fill:none;stroke:var(--tinta);stroke-width:${f1(mang + 7)};stroke-linecap:round"/>`
        + `<path class="b-mangueira" d="${cm.mangueira}" style="fill:none;stroke:var(--aco);stroke-width:${f1(mang)};stroke-linecap:round"/>`
        + `<path class="b-mangueira" d="${cm.mangueira}" style="fill:none;stroke:var(--aco-sombra);stroke-width:${f1(mang)};stroke-dasharray:${f1(mang * 0.18)} ${f1(mang * 0.32)}"/>`
        + frenteB
        + `<g class="b-agua" style="fill:none;stroke:var(--tinta);stroke-width:${f1(Math.max(2.5, 0.28 * u))};stroke-linecap:round;stroke-dasharray:${f1(2.2 * u)} ${f1(1.6 * u)};opacity:.5">${jatos}</g>`
        + `<g class="b-ducha" ${posto(mira.x, mira.y, mira.r, s)}>${d.svg}</g>`
        + `<g class="b-mao-topo" transform="translate(-3000 0)">${O.esfrega(sw, this.cabecaPequena(g) ? "pontas" : "topo")}</g>`
        + `<g class="b-mao-peito" transform="translate(-3000 0)">${O.esfrega(sw, "peito")}</g>`
        + gotas(16) + gotas(3, "x-pinga")
        + Array.from({ length: 6 }, () => `<g class="x-floco" style="opacity:0"><circle class="l o" r="11" style="stroke-width:4"/></g>`).join("");
    },
    // a ducha a 15 cm do alvo [x, y, giro]: onde fica o crivo e o giro dela
    mira(g, [x, y, giro]) {
      const d = this.duchaInfo || (this.duchaInfo = O.ducha(1)), u = O.cm(g), a = giro * RAD;
      const jx = d.jato[0] * Math.cos(a) - d.jato[1] * Math.sin(a), jy = d.jato[0] * Math.sin(a) + d.jato[1] * Math.cos(a);
      // a mão e o cabo ficam acima da borda (sobem junto com o alvo, se preciso)
      const { borda } = this.medidas(g), ny = Math.min(y - jy * 15 * u, borda - 18 * u);
      return { x: x - jx * 15 * u, y: ny, r: giro };
    },
    // a água sai do crivo em leque e para no primeiro pelo que encontra (ou na borda da banheira); a mangueira
    // sai do fim do cabo e cai para dentro da banheira, atrás da borda da frente
    caminhos(g, o) {
      const d = this.duchaInfo || (this.duchaInfo = O.ducha(1)), { u, borda } = this.medidas(g), s = O.mm(g);
      const a = o.r * RAD, c = Math.cos(a), sn = Math.sin(a), gira = ([x, y]) => [x * c - y * sn, x * sn + y * c];
      const [jx, jy] = gira(d.jato), [nx, ny] = [-jy, jx];
      const jatos = Array.from({ length: 7 }, (_, i) => {
        const k = i - 3, b = k * 6 * RAD, dx = jx * Math.cos(b) - jy * Math.sin(b), dy = jx * Math.sin(b) + jy * Math.cos(b);
        const x = o.x + nx * k * 0.45 * u + jx * u, y = o.y + ny * k * 0.45 * u + jy * u, L = alcance(g, x, y, dx, dy, 24 * u, borda);
        return `M${f1(x)} ${f1(y)}L${f1(x + dx * L)} ${f1(y + dy * L)}`;
      });
      const [cx, cy] = gira([d.cauda[0] * s, d.cauda[1] * s]), [sx, sy] = gira(d.saida), x0 = o.x + cx, y0 = o.y + cy;
      const xf = x0 + 6 * u, yf = borda + 40 * u;
      const mangueira = `M${f1(x0)} ${f1(y0)}C${f1(x0 + sx * 14 * u)} ${f1(y0 + sy * 14 * u)} ${f1(xf)} ${f1(Math.min(y0 + 30 * u, borda - 2 * u))} ${f1(xf)} ${f1(yf)}`;
      return { jatos, mangueira };
    },
    desenhaAgua(g, svg, o) {
      const { jatos, mangueira } = this.caminhos(g, o);
      svg.querySelectorAll(".b-agua path").forEach((p, i) => p.setAttribute("d", jatos[i]));
      svg.querySelectorAll(".b-mangueira").forEach((p) => p.setAttribute("d", mangueira));
    },
    anima(gsap, svg, g, mola) {
      const q = (s) => [...svg.querySelectorAll(s)];
      const a = ator(gsap, svg, g, mola), m = medir(g), { u, borda } = this.medidas(g), { s } = real(g, 2.6);
      const al = this.alvos(g), tl = gsap.timeline();
      a.inicio(tl);
      tl.add(a.respira(), 0).add(a.piscadas([10.6, 12.9, 13.15], 14), 0);
      const nb = q(".b-espuma .l").length, bolhas = Array.from({ length: nb }, (_, i) => q(`.b-e${i}`));
      const np = q(".b-espuma-peito .l").length, peito = Array.from({ length: np }, (_, i) => q(`.b-p${i}`));
      const molhado = q(".b-molhado"), agua = svg.querySelector(".b-agua");
      // começa seco, sem espuma, a água fechada, as mãos longe
      tl.set(molhado, { scaleY: 0, transformOrigin: "50% 0%" }, 0)
        .set([...bolhas.flat(), ...peito.flat()], { scale: 0, x: 0, y: 0, opacity: 1, transformOrigin: "50% 50%" }, 0).set(agua, { opacity: 0 }, 0);
      // a ducha: posição do crivo, giro; a cada quadro a água e a mangueira vão junto
      const duc = movel(svg.querySelector(".b-ducha"), 0, 0, 0, s), poeDuc = duc.poe;
      duc.poe = () => { poeDuc(); this.desenhaAgua(g, svg, duc); };
      const longe = (alvo, quanto = 1500) => { const mm = this.mira(g, alvo); return { x: mm.x + 0.6 * quanto, y: mm.y - 0.45 * quanto, r: mm.r }; };
      const vai = (alvo, t, dur, ease = "sine.inOut") => leva(tl, duc, this.mira(g, alvo), t, dur, ease);
      const aguaLiga = (t, dur) => {
        tl.to(agua, { opacity: 0.5, duration: 0.12 }, t)
          .fromTo(q(".b-agua path"), { strokeDashoffset: 0 }, { strokeDashoffset: -3.8 * u * 4, duration: 0.3, ease: "none", repeat: Math.max(1, Math.round(dur / 0.3)) - 1 }, t)
          .to(agua, { opacity: 0, duration: 0.15 }, t + dur);
      };
      // respingos onde a água bate
      const gs = q(".x-gota");
      const respinga = (alvo, t0, n, de) => { for (let i = 0; i < n; i++) {
        const lado = i % 2 ? 1 : -1;
        tl.add(voa(gsap, gs[(de + i) % gs.length], { x: alvo[0], y: alvo[1], vx: lado * (60 + (i * 37) % 80) * u / 8, vy: -(120 + (i * 53) % 90) * u / 8, T: 0.4, grav: 900 * u / 8, esc: 0.28 * u / 8 }), t0 + i * 0.13);
      } };
      // 1. molha: a ducha chega aberta em cima da cabeça e desce varrendo até o peito; o pelo escurece de cima para baixo
      const ordem = [al.topo, al.ombro, al.esquerda, al.topo].filter(Boolean);
      leva(tl, duc, longe(ordem[0]), 0.01);
      vai(ordem[0], 0.1, 0.5, "power2.out");
      aguaLiga(0.55, 1.75);
      a.olhos(tl, 0.12, 0.6, 0.15);
      a.orelhas(tl, -10, 14, 0.65, 0.5);
      if (a.cabeca) tl.to(a.cabeca, { y: m.H * 0.012, rotation: -2, svgOrigin: a.pc, duration: 0.4, ease: "power2.out" }, 0.6).to(a.cabeca, { y: 0, rotation: 0, svgOrigin: a.pc, duration: 0.5, ease: "power2.inOut" }, 2.2);
      ordem.slice(1).forEach((alvo, i) => vai(alvo, 1.0 + i * 0.42, 0.38));
      ordem.forEach((alvo, i) => respinga(alvo, 0.65 + i * 0.42, 3, i * 3));
      tl.to(molhado, { scaleY: 1, duration: 1.6, ease: "power1.inOut" }, 0.6);
      leva(tl, duc, longe(ordem[ordem.length - 1]), 2.35, 0.5, "power2.in");
      // fecha a água: o friozinho dá uma tremedeira
      a.treme(tl, 2.4, 0.55);
      // 2. xampu: a mão espalmada esfrega o alto da cabeça em voltinhas, de uma orelha à outra; a espuma nasce onde passa
      const topo = movel(svg.querySelector(".b-mao-topo"), -3000, 0, 0, s), mp = movel(svg.querySelector(".b-mao-peito"), -3000, 0, 0, s);
      const dentro = this.cabecaPequena(g) ? 0.4 * u : 1.4 * u;
      const noTopo = (ang) => { const p = pontoEm(g, "cabeca", ang); return p ? g.cena(p.x, p.y + Math.min(m.cab * 0.1, dentro / g.escala)) : null; };
      const passos = [236, 250, 264, 278, 292, 302, 288, 268, 248].map(noTopo).filter(Boolean);
      if (passos.length) {
        leva(tl, topo, { x: passos[0][0] - 900, y: passos[0][1] - 420 }, 2.6);
        leva(tl, topo, { x: passos[0][0], y: passos[0][1] }, 2.65, 0.45, "power2.out");
        passos.slice(1).forEach(([x, y], i) => leva(tl, topo, { x: x + (i % 2 ? 1.2 : -1.2) * u, y: y + (i % 2 ? 0.9 : -0.6) * u }, 3.1 + i * 0.15, 0.15, "sine.inOut"));
        // cada bolha nasce quando os dedos passam por cima dela
        bolhas.forEach((b, i) => {
          const bx = Number(b[1]?.getAttribute("cx")) * g.escala + g.x0;
          const k = passos.findIndex(([x]) => x >= bx - 2 * u);
          tl.to(b, { scale: 1, duration: 0.35, ease: "back.out(2)" }, 3.05 + Math.max(0, k) * 0.15 + (i % 3) * 0.05);
        });
        if (a.cabeca) tl.to(a.cabeca, { y: m.H * 0.006, svgOrigin: a.pc, duration: 0.3 }, 2.95).to(a.cabeca, { y: 0, svgOrigin: a.pc, duration: 0.4 }, 4.4);
        a.olhos(tl, 0.5, 3.0, 0.4);
        // sem peito para esfregar (cão pequeno), os dedos fazem mais uma passada na cabeça
        const mais = this.temPeito(g) ? [] : [262, 284, 298, 276, 254, 242].map(noTopo).filter(Boolean);
        mais.forEach(([x, y], i) => leva(tl, topo, { x: x + (i % 2 ? 1.2 : -1.2) * u, y: y + (i % 2 ? 0.9 : -0.6) * u }, 4.4 + i * 0.17, 0.17, "sine.inOut"));
        const fim = mais.length ? mais[mais.length - 1] : passos[passos.length - 1], tf = 4.4 + mais.length * 0.17;
        if (a.cabeca && mais.length) tl.to(a.cabeca, { y: m.H * 0.006, rotation: -2, svgOrigin: a.pc, duration: 0.3 }, 4.45).to(a.cabeca, { y: 0, rotation: 0, svgOrigin: a.pc, duration: 0.4 }, tf);
        leva(tl, topo, { x: fim[0] - 900, y: fim[1] - 420 }, tf, 0.4, "power2.in");
      }
      // ... e espalmada no peito, em círculos
      const [pcx, pcy] = [g.cena(m.px + m.W * 0.06, 0)[0], (borda + g.cena(0, m.py)[1]) / 2 + 1.5 * u], temPeito = this.temPeito(g);
      if (temPeito) {
        leva(tl, mp, { x: pcx - 900, y: pcy - 600 }, 4.4);
        leva(tl, mp, { x: pcx, y: pcy }, 4.5, 0.4, "power2.out");
        for (let i = 1; i <= 8; i++) leva(tl, mp, { x: pcx + Math.cos(i * 1.6) * 2.5 * u, y: pcy - (1 + Math.sin(i * 1.6)) * 1.2 * u }, 4.9 + (i - 1) * 0.13, 0.13, "sine.inOut");
        peito.forEach((b, i) => tl.to(b, { scale: 1, duration: 0.35, ease: "back.out(2)" }, 4.95 + i * 0.11));
        leva(tl, mp, { x: pcx - 900, y: pcy - 600 }, 6.0, 0.45, "power2.in");
      }
      // 3. sacode a cabeça: espuma e água voam pela tangente
      tl.add(a.chacoalha(true), 6.35);
      const piv = g.cena(m.px, m.py);
      const altoCabeca = angulos(190, 350, 20).map((ang) => pontoEm(g, "cabeca", ang)).filter(Boolean).map((p) => g.cena(p.x, p.y));
      respingos(gsap, tl, q(".x-floco"), altoCabeca, piv, 6.45, 0.5, 0.8);
      bolhas.forEach((b, i) => { if (i % 3 === 1) tl.to(b, { scale: 0, duration: 0.15 }, 6.5 + i * 0.02); });
      a.olhos(tl, 0.5, 6.35 + a.fimChacoalha, 0.2);
      // 4. enxágue: a ducha volta no alto da cabeça e desce; a espuma escorre e some, pinga do queixo
      leva(tl, duc, longe(ordem[0]), 7.0);
      vai(ordem[0], 7.05, 0.5, "power2.out");
      aguaLiga(7.5, 1.6);
      a.olhos(tl, 0.12, 7.55, 0.15);
      ordem.slice(1).forEach((alvo, i) => vai(alvo, 8.0 + i * 0.4, 0.36));
      respinga(ordem[0], 7.6, 3, 0);
      bolhas.forEach((b, i) => tl.to(b, { y: m.cab * 0.45, scale: 0.4, opacity: 0, duration: 0.8, ease: "power1.in" }, 7.6 + ((i * 3) % nb) * 0.05));
      peito.forEach((b, i) => tl.to(b, { y: m.H * 0.12, scale: 0.5, opacity: 0, duration: 0.7, ease: "power1.in" }, 8.1 + i * 0.06));
      const queixo = g.cena(m.px, m.py);
      q(".x-pinga").forEach((el, i) => tl.add(voa(gsap, el, { x: queixo[0] + (i - 1) * 0.8 * u, y: queixo[1], vx: 0, vy: 30, T: 0.45, grav: 1300, esc: 0.05 * u }), 8.2 + i * 0.32));
      leva(tl, duc, longe(ordem[ordem.length - 1]), 9.15, 0.5, "power2.in");
      // 5. a chacoalhada inteira, da cabeça ao rabo, com água para todo lado
      tl.add(a.chacoalha(), 9.55);
      const contorno = [...altoCabeca, ...angulos(150, 390, 30).map((ang) => pontoEm(g, "corpo", ang)).filter(Boolean).map((p) => g.cena(p.x, p.y)).filter(([, y]) => y < borda)];
      respingos(gsap, tl, gs, contorno, piv, 9.65, 0.7, 0.9);
      // limpinho: olhos meio abertos, contente; orelhas voltam e ele lambe a água do focinho
      a.olhos(tl, 0.6, 9.6 + a.fimChacoalha, 0.5);
      a.orelhas(tl, 0, 0, 9.8 + a.fimChacoalha, 1.2);
      a.lambe(tl, 10.3 + a.fimChacoalha, 1);
      a.suspira(tl, 10.9 + a.fimChacoalha, 0.6);
      // ciclo calmo: pinga do queixo, uma tremidinha, espia a torneira de orelha em pé
      const calmo = gsap.timeline({ repeat: -1 });
      q(".x-pinga").forEach((el, i) => calmo.add(voa(gsap, el, { x: queixo[0] + (i - 1) * 0.8 * u, y: queixo[1], vx: 0, vy: 30, T: 0.45, grav: 1300, esc: 0.05 * u }), 0.8 + i * 2.1));
      a.chute(calmo, 0, 120, 1.2);
      if (a.cabeca) calmo.to(a.cabeca, { rotation: 2.5, svgOrigin: a.pc, duration: 0.8, ease: "sine.inOut" }, 2.4).to(a.cabeca, { rotation: 0, svgOrigin: a.pc, duration: 0.9, ease: "sine.inOut" }, 4.2);
      a.treme(calmo, 3.5, 0.35, 0.6);
      calmo.add(a.vira(1, 4, 0.35), 5.2);
      a.orelhas(calmo, 6, -4, 5.25, 0.3);
      calmo.add(a.vira(0, 0, 0.4), 6.0);
      a.orelhas(calmo, 0, 0, 6.0, 0.4);
      calmo.set({}, {}, 6.5);
      tl.add(calmo, 12.2);
      return tl;
    },
  },

  // 3. Secagem na mesa, em cima da toalha: o bico do soprador na mão passeia pelo corpo a 12 cm do pelo; onde o ar bate
  //    o pelo ondula e abre, os tufos do contorno ali tremulam e voa uma garoa de gotinhas. O pelo clareia ao secar.
  //    Ele aperta os olhos e desvia quando o ar chega na cabeça; no fim, a chacoalhada e o pelo fofinho.
  secagem: {
    fundo(g) {
      const u = O.cm(g), cx = g.x0 + g.larg / 2, y = g.chao;
      // toalha dobrada embaixo do cão, caindo pela beirada da frente da mesa
      const x0 = r(cx - 34 * u), x1 = r(cx + 34 * u), cai = 13 * u;
      const borda = Array.from({ length: 9 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 8; return `${r(x)} ${r(y + cai + (i % 2 ? 0.8 : -0.6) * u)}`; }).join("L");
      const toalha = `<path class="o" d="M${x0 + r(2 * u)} ${r(y - 1.6 * u)}H${x1 - r(2 * u)}L${x1} ${r(y + 1.2 * u)}L${r(x1 + 0.6 * u)} ${r(y + cai)}L${borda.split("L").reverse().join("L")}L${x0} ${r(y + 1.2 * u)}Z" style="fill:var(--papel-3);stroke-width:5"/>`
        + `<path d="M${r(x0 + 0.3 * u)} ${r(y + cai - 3.4 * u)}H${r(x1 + 0.3 * u)}M${r(x0 + 0.2 * u)} ${r(y + cai - 2.2 * u)}H${r(x1 + 0.4 * u)}" style="fill:none;stroke:var(--caramelo);stroke-width:${f1(Math.max(4, 0.6 * u))}"/>`
        + `<path d="M${r(x0 + 9 * u)} ${r(y + 2 * u)}q${r(-0.6 * u)} ${r(5 * u)} ${r(0.4 * u)} ${r(cai - 3 * u)}M${r(x1 - 12 * u)} ${r(y + 2 * u)}q${r(0.6 * u)} ${r(5 * u)} ${r(-0.3 * u)} ${r(cai - 3 * u)}" style="fill:none;stroke:var(--tinta);stroke-width:3;opacity:.3"/>`;
      return mesa(g, { braco: true }) + toalha + sombra(g);
    },
    // tufos em volta da cabeça e do corpo, que tremulam quando o ar passa perto
    tufos(g) {
      if (g.tufosSeca) return g.tufosSeca;
      const m = medir(g), u = O.cm(g) * g.k;
      const tam = lim(3.4 * u * (PELO[g.tipo] ?? 0.8), m.W * 0.025, m.W * 0.09);
      g.tufosSeca = [...tufos(g, "cabeca", angulos(186, 354, 14), tam, 9).map((t) => ({ ...t, parte: "cabeca" })),
        ...tufos(g, "corpo", [...angulos(300, 420, 15), ...angulos(130, 230, 20)], tam * 1.1, 10).map((t) => ({ ...t, parte: "corpo" }))];
      return g.tufosSeca;
    },
    noCao(g) {
      const m = medir(g), u = O.cm(g) * g.k;
      // tufos deitados no pelo (escala 0) até o ar levantar; no quadro parado, levantados onde o ar bate
      const parado = this.paradoTufos(g);
      const peca = (t, i) => `<g transform="translate(${f1(t.x)} ${f1(t.y)})"><g class="s-tufo" data-i="${i}" transform="${parado[i]}"><path d="${t.d}" style="fill:${t.cor}"/></g></g>`;
      const ts = this.tufos(g);
      const molhado = `<rect class="s-molhado" x="-60" y="-60" width="${m.W + 120}" height="${m.H + 120}" style="fill:var(--pelo-sombra);opacity:.22;mix-blend-mode:multiply"/>`;
      // onde o ar bate, o pelo abre em ondas (arcos que fogem do ponto, na direção do ar); presa à silhueta
      const arco = (k, cor, w, dx = 0) => `<path d="M${f1((-0.9 + dx) * u)} ${f1(-(1.4 + k) * u)}Q${f1((0.6 + k * 0.5 + dx) * u)} 0 ${f1((-0.9 + dx) * u)} ${f1((1.4 + k) * u)}" style="fill:none;stroke:${cor};stroke-width:${f1(w * u)};stroke-linecap:round"/>`;
      const arcos = [0, 1, 2].map((k) => `<g class="s-arco">${arco(k, "var(--pelo-sombra)", 0.6, 0.35)}${arco(k, "var(--pelo-claro)", 0.45)}</g>`).join("");
      // no quadro parado, a onda já está onde o ar bate
      const al = this.alvos(g), c = this.caminhos(g, this.mira(g, al[1] || al[0]));
      const ang = Math.atan2(c.sy, c.sx) / RAD, pos = c.bate ? `translate(${f1((c.bate[0] - g.x0) * g.k)} ${f1((c.bate[1] - g.topo) * g.k)}) rotate(${f1(ang)})` : "translate(-9999 0)";
      const onda = `<g clip-path="url(#cao-silhueta)"><g class="s-onda" transform="${pos}" style="opacity:.8">${arcos}</g></g>`;
      return {
        peleCabeca: molhado, peleCorpo: molhado, peleOrelha: molhado,
        cabeca: ts.map((t, i) => (t.parte === "cabeca" ? peca(t, i) : "")).join(""),
        corpo: ts.map((t, i) => (t.parte === "corpo" ? peca(t, i) : "")).join(""),
        todo: onda,
      };
    },
    // quanto cada tufo levanta e gira com o ar batendo em (bx, by), força f, no instante t
    vento(g, bx, by, f, t) {
      const u = O.cm(g);
      return this.tufos(g).map((tf, i) => {
        const [tx, ty] = g.cena(tf.x, tf.y), d2 = ((tx - bx) ** 2 + (ty - by) ** 2) / (81 * u * u), perto = Math.exp(-d2 / 2);
        const sobe = lim(f * (1.25 * perto - 0.08), 0, 1), giro = f * (26 * perto + 3) * Math.sin(t * (38 + (i % 4) * 6) + i);
        return sobe < 0.02 ? "scale(0)" : `rotate(${f1(giro)}) scale(${sobe.toFixed(3)})`;
      });
    },
    paradoTufos(g) {
      const al = this.alvos(g), mm = this.mira(g, al[1] || al[0]), c = this.caminhos(g, mm);
      return c.bate ? this.vento(g, ...c.bate, 1, 0.6) : this.tufos(g).map(() => "scale(0)");
    },
    // onde o ar bate (cena) e o giro do bico: flanco direito, peito, pescoço e alto da cabeça (de leve, de mais longe)
    alvos(g) {
      const m = medir(g), p = (x, y) => g.cena(x, y);
      const lado = pontoEm(g, "corpo", 350), topo = pontoEm(g, "cabeca", 300);
      return [
        lado ? [...p(lado.x - m.W * 0.03, lado.y), -8, 12] : null,
        [...p(m.px + m.W * 0.1, m.py + m.H * 0.16), 8, 12],
        [...p(m.px + m.W * 0.16, m.py + m.H * 0.03), -4, 13],
        topo ? [...p(topo.x, topo.y + m.cab * 0.08), -32, 20] : null,
        lado ? [...p(lado.x - m.W * 0.05, lado.y + m.H * 0.1), 6, 12] : null,
      ].filter(Boolean);
    },
    // o bico a "dist" cm do alvo [x, y, giro, dist]
    mira(g, [x, y, giro, dist]) {
      const d = this.info || (this.info = O.soprador(1)), u = O.cm(g), a = giro * RAD;
      const sx = d.sopro[0] * Math.cos(a) - d.sopro[1] * Math.sin(a), sy = d.sopro[0] * Math.sin(a) + d.sopro[1] * Math.cos(a);
      return { x: x - sx * dist * u, y: y - sy * dist * u, r: giro };
    },
    // o ar (riscos tremidos do bico até o pelo) e a mangueira sanfonada, que desce para o soprador no chão (direita)
    caminhos(g, o, t = 0) {
      const d = this.info || (this.info = O.soprador(1)), u = O.cm(g), s = O.mm(g);
      const a = o.r * RAD, c = Math.cos(a), sn = Math.sin(a), gira = ([x, y]) => [x * c - y * sn, x * sn + y * c];
      const [sx, sy] = gira(d.sopro), [nx, ny] = [-sy, sx];
      const L = alcance(g, o.x, o.y, sx, sy, 30 * u, g.chao);
      const ar = [-1.5, -0.5, 0.5, 1.5].map((k, i) => {
        const x0 = o.x + nx * k * 0.5 * u + sx * u, y0 = o.y + ny * k * 0.5 * u + sy * u, ab = 1 + 0.35 * Math.abs(k);
        const x1 = o.x + sx * L + nx * k * ab * u, y1 = o.y + sy * L + ny * k * ab * u, w = Math.sin(t * 40 + i * 1.7) * 0.6 * u;
        return `M${f1(x0)} ${f1(y0)}Q${f1((x0 + x1) / 2 + nx * w)} ${f1((y0 + y1) / 2 + ny * w)} ${f1(x1)} ${f1(y1)}`;
      });
      const [cx, cy] = gira([d.cauda[0] * s, d.cauda[1] * s]), [ex, ey] = gira(d.saida), x0 = o.x + cx, y0 = o.y + cy;
      const mangueira = `M${f1(x0)} ${f1(y0)}C${f1(x0 + ex * 16 * u)} ${f1(y0 + ey * 16 * u)} ${f1(x0 + 22 * u)} ${f1(g.chao - 10 * u)} ${f1(x0 + 30 * u)} ${f1(g.chao + 60 * u)}`;
      return { ar, mangueira, bate: L < 30 * u ? [o.x + sx * L, o.y + sy * L] : null, sx, sy };
    },
    frente(g) {
      const { s, sw, u } = real(g, 2.6), al = this.alvos(g), mira = this.mira(g, al[1] || al[0]), cm = this.caminhos(g, mira);
      const mang = 5.5 * u;
      return `<path class="s-mangueira" d="${cm.mangueira}" style="fill:none;stroke:var(--tinta);stroke-width:${f1(mang + 7)};stroke-linecap:round"/>`
        + `<path class="s-mangueira" d="${cm.mangueira}" style="fill:none;stroke:var(--borracha);stroke-width:${f1(mang)};stroke-linecap:round"/>`
        + `<path class="s-mangueira" d="${cm.mangueira}" style="fill:none;stroke:var(--papel-3);stroke-width:${f1(mang * 0.92)};stroke-dasharray:${f1(0.45 * u)} ${f1(1.1 * u)};opacity:.3"/>`
        + `<g class="s-ar" style="fill:none;stroke:var(--tinta);stroke-width:${f1(Math.max(2.5, 0.3 * u))};stroke-linecap:round;stroke-dasharray:${f1(2.6 * u)} ${f1(2 * u)};opacity:.4">${cm.ar.map((dd) => `<path d="${dd}"/>`).join("")}</g>`
        + `<g class="s-sopro" ${posto(mira.x, mira.y, mira.r, s)}>${O.soprador(sw).svg}</g>`
        + gotas(18);
    },
    anima(gsap, svg, g, mola) {
      const q = (s) => [...svg.querySelectorAll(s)];
      const a = ator(gsap, svg, g, mola), m = medir(g), { s, u } = real(g, 2.6);
      const tufo = q(".s-tufo"), ts = this.tufos(g), onda = svg.querySelector(".s-onda"), arcos = q(".s-arco");
      const ar = svg.querySelector(".s-ar"), arP = q(".s-ar path"), mang = q(".s-mangueira"), molhado = q(".s-molhado");
      const tl = gsap.timeline();
      a.inicio(tl);
      if (mola) tl.set(mola, { lado: -1 }, 0);
      tl.add(a.respira(), 0).add(a.piscadas([7.4, 9.9, 10.15], 12), 0);
      // chega molhado do banho: pelo escuro, sem vento
      tl.set(molhado, { opacity: 0.6 }, 0).set(ar, { opacity: 0 }, 0);
      // a cada quadro com o ar ligado: o ar, a mangueira, a onda no pelo e os tufos perto de onde ele bate
      const sop = movel(svg.querySelector(".s-sopro"), 0, 0, 0, s), poe = sop.poe;
      const vento = { t: 0, forca: 0 };
      const atualiza = () => {
        const c = this.caminhos(g, sop, vento.t);
        arP.forEach((p, i) => p.setAttribute("d", c.ar[i]));
        mang.forEach((p) => p.setAttribute("d", c.mangueira));
        const f = vento.forca;
        if (c.bate && f > 0.05) {
          const [bx, by] = c.bate, ang = Math.atan2(c.sy, c.sx) / RAD, k = 1 + 0.25 * Math.sin(vento.t * 47);
          onda.setAttribute("transform", `translate(${f1((bx - g.x0) * g.k)} ${f1((by - g.topo) * g.k)}) rotate(${f1(ang)}) scale(${(k * f).toFixed(3)})`);
          arcos.forEach((e, i) => e.setAttribute("transform", `translate(${f1(((vento.t * 9 + i / 3) % 1) * 2.4 * u * g.k)} 0)`));
          const tr = this.vento(g, bx, by, f, vento.t);
          tufo.forEach((e, i) => e.setAttribute("transform", tr[i]));
        } else {
          onda.setAttribute("transform", "translate(-9999 0)");
          tufo.forEach((e) => e.setAttribute("transform", "scale(0)"));
        }
      };
      sop.poe = () => { poe(); atualiza(); };
      tl.set(vento, { forca: 0, t: 0, onComplete: atualiza }, 0.001);
      const longe = (alvo) => { const mm = this.mira(g, alvo); return { x: mm.x + 1300, y: mm.y - 700, r: mm.r }; };
      const vai = (alvo, t, dur, linha = tl, ease = "sine.inOut") => leva(linha, sop, this.mira(g, alvo), t, dur, ease);
      // liga e desliga o ar (o relógio do vento corre enquanto ele sopra)
      const sopra = (linha, t0, dur, forca = 1) => {
        linha.to(ar, { opacity: 0.4, duration: 0.15 }, t0).to(ar, { opacity: 0, duration: 0.2 }, t0 + dur)
          .fromTo(arP, { strokeDashoffset: 0 }, { strokeDashoffset: -4.6 * u * 3, duration: 0.25, ease: "none", repeat: Math.max(1, Math.round(dur / 0.25)) - 1 }, t0)
          .to(vento, { forca, duration: 0.2, onUpdate: atualiza }, t0).to(vento, { forca: 0, duration: 0.2, onUpdate: atualiza }, t0 + dur)
          .fromTo(vento, { t: 0 }, { t: dur, duration: dur, ease: "none", onUpdate: atualiza, immediateRender: false }, t0);
      };
      // garoa: gotinhas sopradas do pelo, na direção do ar
      const gs = q(".x-gota");
      const garoa = (linha, alvo, t0, n, de) => {
        const mm = this.mira(g, alvo), dx = alvo[0] - mm.x, dy = alvo[1] - mm.y, L = Math.hypot(dx, dy) || 1;
        for (let i = 0; i < n; i++) {
          const v = (180 + (i * 41) % 120) * u / 8, abre = ((i % 3) - 1) * 0.5;
          linha.add(voa(gsap, gs[(de + i) % gs.length], { x: alvo[0], y: alvo[1], vx: (dx / L - abre * dy / L) * v, vy: (dy / L + abre * dx / L) * v - 40 * u / 8, T: 0.45, grav: 600 * u / 8, esc: 0.22 * u / 8 }), t0 + i * 0.11);
        }
      };
      // 1. o bico chega e passeia: flanco, peito, pescoço, alto da cabeça (de mais longe) e flanco de novo
      const al = this.alvos(g), T = [0.55, 1.35, 2.15, 2.95, 3.75];
      leva(tl, sop, longe(al[0]), 0.01);
      vai(al[0], 0.1, 0.45, tl, "power2.out");
      sopra(tl, 0.55, 3.75);
      al.slice(1).forEach((alvo, i) => vai(alvo, T[i + 1] - 0.35, 0.35));
      al.forEach((alvo, i) => garoa(tl, alvo, T[i] + 0.05, i === 3 ? 2 : 4, i * 4));
      tl.to(molhado, { opacity: 0.25, duration: 3.6, ease: "none" }, 0.6);
      // ele se inclina para longe do ar e aperta os olhos; na cabeça, desvia o focinho e as orelhas voam
      tl.to(a.mexe, { rotation: -1.4, svgOrigin: a.pe, duration: 0.6, ease: "power2.out" }, 0.6).to(a.mexe, { rotation: 0, svgOrigin: a.pe, duration: 0.5, ease: "power2.inOut" }, 4.3);
      a.olhos(tl, 0.55, 0.6, 0.3);
      a.vento(tl, 0.35, 0.7, 0.5);
      const naCabeca = T[3] - 0.35;
      a.olhos(tl, 0.15, naCabeca, 0.25);
      tl.add(a.vira(-1, 7, 0.4), naCabeca);
      a.vento(tl, 1, naCabeca, 0.35);
      a.vento(tl, 0.35, T[4] - 0.3, 0.4);
      tl.add(a.vira(0, 0, 0.4), T[4] - 0.2);
      a.olhos(tl, 0.55, T[4] - 0.2, 0.3);
      tl.add(a.abana("quieto", 4.4), 0);
      leva(tl, sop, longe(al[al.length - 1]), 4.35, 0.5, "power2.in");
      a.vento(tl, 0, 4.3, 0.4);
      a.olhos(tl, 1, 4.4, 0.25);
      // 2. a chacoalhada inteira: o resto da água sai do contorno
      tl.add(a.chacoalha(), 4.75);
      const pe = g.cena(m.W / 2, m.H);
      const contorno = [...angulos(180, 360, 20).map((ang) => pontoEm(g, "cabeca", ang)), ...angulos(300, 420, 20).map((ang) => pontoEm(g, "corpo", ang)), ...angulos(120, 240, 20).map((ang) => pontoEm(g, "corpo", ang))]
        .filter(Boolean).map((p) => g.cena(p.x, p.y));
      respingos(gsap, tl, gs.slice(0, 10), contorno, pe, 4.85, 0.9, 0.9);
      tl.to(molhado, { opacity: 0, duration: 0.6 }, 4.9);
      // fofinho: o pelo arma e ele fica feliz, ofegando
      const fofo = 4.75 + a.fimChacoalha + 0.1;
      tl.to(a.mexe, { scaleX: 1.045, scaleY: 1.035, svgOrigin: a.pe, duration: 0.18, ease: "power2.out" }, fofo)
        .to(a.mexe, { scaleX: 1.015, scaleY: 1.012, svgOrigin: a.pe, duration: 0.7, ease: "elastic.out(1, 0.45)" }, fofo + 0.18);
      a.olhos(tl, 0.7, fofo, 0.3);
      tl.add(a.ofego(), fofo + 0.15).add(a.abana("feliz"), fofo + 0.1);
      // e sacode a patinha que ainda estava molhada
      a.pata(tl, 1, 0.34, fofo + 1.05, 0.16);
      [13, -10, 9, -6, 0].forEach((v, i) => a.pulso(tl, 1, v, fofo + 1.2 + i * 0.07));
      a.pata(tl, 1, 0, fofo + 1.6, 0.2);
      // ciclo: o bico volta de vez em quando e dá uma passada no flanco
      const ciclo = gsap.timeline({ repeat: -1 });
      leva(ciclo, sop, longe(al[0]), 2.0);
      vai(al[0], 2.05, 0.45, ciclo, "power2.out");
      sopra(ciclo, 2.5, 1.3, 0.7);
      vai(al[al.length - 1], 3.0, 0.6, ciclo);
      garoa(ciclo, al[0], 2.55, 3, 0);
      leva(ciclo, sop, longe(al[al.length - 1]), 3.85, 0.5, "power2.in");
      a.olhos(ciclo, 0.5, 2.55, 0.25);
      a.olhos(ciclo, 0.7, 3.9, 0.3);
      a.ajeita(ciclo, 0, 1.2);
      ciclo.set({}, {}, 7.5);
      tl.add(ciclo, fofo + 0.8);
      return tl;
    },
  },

  // 4. Tosa: na mesa de tosa, com o laço do braço no pescoço. O pente entra no pelo e levanta o tufo, a tesoura fecha na linha
  //    do corte e a ponta cai na mesa; depois uma mão segura a pata e a outra corta a pontinha de cada unha com o alicate.
  //    Tudo em tamanho real (objetos.js): a tesoura tem 18 cm, o pente 19 cm, o alicate 13 cm.
  tosa: {
    fundo: (g) => mesa(g, { braco: true }) + sombra(g),
    // tufos compridos onde o tosador apara: a franja de fora de cada orelha e o alto da cabeça (entre as orelhas).
    // Cada um sai pela normal do contorno, com a base um pouco para dentro; os da orelha vão presos nela (mexem com ela).
    tufos(g) {
      if (g.tufosTosa) return g.tufosTosa;
      const m = medir(g), u = O.cm(g), cab = g.borda?.cabeca || [];
      if (!cab.length || !window.Path2D) return (g.tufosTosa = []);
      const ctx = document.createElement("canvas").getContext("2d");
      const ors = (g.meta.orelhas || []).map((o) => new Path2D(o.poligono));
      const naOrelha = (q, i) => ctx.isPointInPath(ors[i], q.x - Math.cos(q.a * RAD) * 6, q.y - Math.sin(q.a * RAD) * 6);
      const tam = lim(5 * u * g.k, m.W * 0.07, m.W * 0.13);
      const tufo = (q, orelha) => {
        const b = naBorda(g, "cabeca", q.a);
        return { x: b.p.x - b.nx * tam * 0.3, y: b.p.y - b.ny * tam * 0.3, ang: b.ang, cor: g.cor(b.p.x - b.nx * tam * 0.7, b.p.y - b.ny * tam * 0.7), d: caminhoTufo(tam, -90), tam, borda: b, orelha };
      };
      const lista = [];
      ors.forEach((_, i) => {
        const pts = cab.filter((q) => naOrelha(q, i));
        if (!pts.length) return;
        const lado = pts.reduce((t, q) => t + q.x, 0) / pts.length < m.px ? -1 : 1;
        lista.push(tufo(pts.reduce((a, b) => (b.x * lado > a.x * lado ? b : a)), i));
      });
      const topo = cab.filter((q) => q.a >= 236 && q.a <= 304 && !ors.some((_, i) => naOrelha(q, i)) && g.cor(q.x, q.y + 6) !== "var(--tinta)")
        .sort((a, b) => Math.abs(a.a - 270) - Math.abs(b.a - 270))[0];
      if (topo) lista.push(tufo(topo, -1));
      g.tufosTosa = lista.sort((a, b) => a.borda.x - b.borda.x);
      return g.tufosTosa;
    },
    // onde as ferramentas trabalham em cada tufo (cena): o pente entra 1,2 cm no pelo e levanta até 2,6 cm para fora;
    // a lâmina fixa da tesoura fica na linha do corte (30% do tufo para fora do contorno), o V abrindo para fora.
    // Cada ferramenta escolhe o giro e o espelho que deixam a mão e o braço do lado de fora, para cima.
    contatos(g) {
      const u = O.cm(g);
      return this.tufos(g).map((t) => {
        const { x, y, nx, ny } = t.borda, c = t.tam * 0.3 * g.escala;
        let fx = nx, fy = ny - 0.7;
        const L = Math.hypot(fx, fy) || 1; fx /= L; fy /= L;
        const gira = (r, vx, vy) => [vx * Math.cos(r * RAD) - vy * Math.sin(r * RAD), vx * Math.sin(r * RAD) + vy * Math.cos(r * RAD)];
        let tes = null;
        for (const sx of [1, -1]) for (const e of [1, -1]) {
          const r = Math.atan2(nx * sx, -ny * sx) / RAD - 180;
          const [ax, ay] = gira(r, 0, -e);
          if (ax * nx + ay * ny < 0.5) continue;
          const braco = gira(r, 1, -0.55 * e), nota = braco[0] * fx + braco[1] * fy;
          if (!tes || nota > tes.nota) tes = { r, e, nota, braco };
        }
        const rp = Math.atan2(nx, -ny) / RAD;
        const pen = [1, -1].map((e) => { const braco = gira(rp, -0.8 * e, -1); return { r: rp, e, braco, nota: braco[0] * fx + braco[1] * fy - (tes ? 0.6 * (braco[0] * tes.braco[0] + braco[1] * tes.braco[1]) : 0) }; })
          .sort((a, b) => b.nota - a.nota)[0];
        return { n: [nx, ny], dentro: [x - nx * 1.2 * u, y - ny * 1.2 * u], fora: [x + nx * 2.6 * u, y + ny * 2.6 * u], corte: [x + nx * c, y + ny * c], tes, pen };
      });
    },
    // onde cada ponta cortada para na mesa
    noChao(g, i) {
      const u = O.cm(g), [x] = this.contatos(g)[i]?.corte || [g.x0 + g.larg / 2];
      return [r(lim(x + (i % 2 ? 4 : -3) * u, g.x0 - 10 * u, g.x1 + 10 * u)), r(g.chao - 1.1 * u + (i % 3) * 0.6 * u)];
    },
    // o pé i (a parte da pata abaixo do pulso), no desenho: pontos, bordas, fundo e alto
    pe(g, i) {
      const p = g.meta.patas?.[i];
      if (!p) return null;
      const pts = p.poligono.replace(/[MZ]/g, "").split("L").map((q) => q.trim().split(/\s+/).map(Number)).filter((q) => q[1] > p.pe[1]);
      if (!pts.length) return null;
      return { pts, x0: Math.min(...pts.map((q) => q[0])), x1: Math.max(...pts.map((q) => q[0])), fundo: Math.max(...pts.map((q) => q[1])), topo: p.pe[1] };
    },
    // o pé i como aparece no desenho: o fundo de verdade (onde acaba o pelo, não o polígono) e a largura dos dedos ali
    peVisivel(g, i) {
      const pe = this.pe(g, i);
      if (!pe) return null;
      const L = ({ P: 0.45, M: 0.6, G: 0.75 }[g.porte] || 0.6) * O.cm(g) * g.k, cx = (pe.x0 + pe.x1) / 2;
      const fundoEm = (x) => { for (let y = pe.fundo + 4; y > pe.topo; y -= 1.5) if (noCaoEm(g, x, y)) return y; return null; };
      const yb = fundoEm(cx);
      if (yb == null) return null;
      const yy = yb - L * 0.9;
      let a = cx, b = cx;
      while (a > pe.x0 - 10 && noCaoEm(g, a - 1.5, yy)) a -= 1.5;
      while (b < pe.x1 + 10 && noCaoEm(g, b + 1.5, yy)) b += 1.5;
      return { ...pe, a, b, yb, L, fundoEm };
    },
    // onde a mão segura a perninha 1 (a da direita na imagem) nas unhas, no desenho: no eixo da perna, com a beirada
    // de baixo da mão logo acima da pata; e o raio da perna ali
    pataSegura(g) {
      const v = this.peVisivel(g, 1);
      if (!v) return null;
      const mmD = real(g).s * g.k, y = v.topo - 4 * mmD;
      let a = (v.a + v.b) / 2, b = a;
      while (a > v.x0 - 10 && noCaoEm(g, a - 1.5, y)) a -= 1.5;
      while (b < v.x1 + 10 && noCaoEm(g, b + 1.5, y)) b += 1.5;
      return { x: (a + b) / 2, y: v.topo - (O.SEGURA_BAIXO + 2) * mmD, raio: (b - a) * 0.45 };
    },
    // as quatro unhas na ponta dos dedos do pé i (desenho): a base entra no pelo e a ponta sai para baixo, abrindo
    // um pouco para os lados; "corte" é onde o alicate fecha (tira a pontinha, longe da parte viva)
    unhas(g, i) {
      const v = this.peVisivel(g, i);
      if (!v) return [];
      const { a, b, L } = v, w = b - a;
      return [0.18, 0.39, 0.61, 0.82].map((f, k) => {
        const x = a + w * f, y = (v.fundoEm(x) ?? v.yb) - L * 0.38, giro = -(k - 1.5) * 6, c = 0.62 * L, r = giro * RAD;
        return { x, y, L, larg: L * 0.62, giro, corte: [x - Math.sin(r) * c, y + Math.cos(r) * c] };
      });
    },
    noCao(g) {
      const ts = this.tufos(g), { s, sw } = real(g, 2.6), extra = {};
      if (ts.length) {
        const tam = ts[0].tam;
        const defs = `<defs><clipPath id="${g.id}-toco"><rect x="${f1(-tam)}" y="${f1(-0.6 * tam)}" width="${f1(2 * tam)}" height="${f1(2 * tam)}"/></clipPath></defs>`;
        // no quadro parado, o primeiro tufo já foi cortado (fica o toco, reto na linha do corte)
        const peca = (t, i) => `<g transform="translate(${f1(t.x)} ${f1(t.y)}) rotate(${f1(t.ang + 90)})"><g class="t-tufo" data-i="${i}">`
          + `<path class="t-inteiro" d="${t.d}" style="fill:${t.cor}${i ? "" : ";opacity:0"}"/><path class="t-toco" d="${t.d}" clip-path="url(#${g.id}-toco)" style="fill:${t.cor}${i ? ";opacity:0" : ""}"/></g></g>`;
        extra.cabeca = defs + ts.map((t, i) => (t.orelha < 0 ? peca(t, i) : "")).join("");
        extra.orelhas = [];
        ts.forEach((t, i) => { if (t.orelha >= 0) extra.orelhas[t.orelha] = (extra.orelhas[t.orelha] || "") + peca(t, i); });
      }
      // unhas nas duas patas da frente; na da direita, duas perdem a pontinha no corte
      const unha = ({ x, y, L, larg: W, giro }) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(giro)})" style="fill:color-mix(in srgb,var(--tinta) 80%,var(--papel))">`
        + `<g class="t-unha-ponta"><path d="M${f1(-W / 2)} 0Q${f1(-W * 0.42)} ${f1(L * 0.62)} ${f1(W * 0.06)} ${f1(L)}Q${f1(W * 0.3)} ${f1(L * 0.6)} ${f1(W / 2)} 0Z"/>`
        + `<path d="M${f1(-W * 0.2)} ${f1(L * 0.42)}Q${f1(-W * 0.14)} ${f1(L * 0.68)} ${f1(-W * 0.02)} ${f1(L * 0.8)}" style="fill:none;stroke:var(--papel-3);stroke-width:${f1(W * 0.14)};stroke-linecap:round;opacity:.45"/></g>`
        + `<path d="M${f1(-W / 2)} 0Q${f1(-W * 0.46)} ${f1(L * 0.42)} ${f1(-W * 0.22)} ${f1(L * 0.64)}L${f1(W * 0.32)} ${f1(L * 0.6)}Q${f1(W * 0.46)} ${f1(L * 0.32)} ${f1(W / 2)} 0Z"/></g>`;
      extra.pes = [0, 1].map((i) => ({ atras: "", frente: `<g class="t-unhas" data-pe="${i}">${this.unhas(g, i).map(unha).join("")}</g>` }));
      // a mão que segura a pata nas unhas vai presa no pé (mexe com ele): palma por trás, dedos pelo lado, polegar por cima.
      // Fica fora do quadro (para baixo) até a hora das unhas.
      const pt = this.pataSegura(g);
      if (pt) {
        const mao = O.segura(sw, (pt.raio * g.escala) / s), k = s * g.k;
        const pos = posto(pt.x - 300 / g.escala, pt.y + 900 / g.escala, 0, k);
        extra.pes[1].atras = `<g class="t-segura" ${pos}>${mao.atras}</g>`;
        extra.pes[1].frente += `<g class="t-segura" ${pos}>${mao.frente}</g>`;
      }
      return extra;
    },
    frente(g) {
      const { s, sw } = real(g, 2.6), ts = this.tufos(g), cs = this.contatos(g);
      const [, , W, H] = g.meta.viewBox;
      // máscara "fora do cão": os dentes do pente somem onde entram no pelo
      const defs = `<defs><mask id="${g.id}-fora" maskUnits="userSpaceOnUse" x="-3000" y="-3000" width="7000" height="7000"><rect x="-3000" y="-3000" width="7000" height="7000" style="fill:#fff"/>`
        + `<g transform="translate(${f1(g.x0)} ${f1(g.topo)}) scale(${g.escala.toFixed(4)})"><rect x="-50" y="-50" width="${W + 100}" height="${H + 100}" clip-path="url(#cao-silhueta)" style="fill:#000"/></g></mask>`
        + `<clipPath id="${g.id}-ponta"><rect x="-300" y="-300" width="600" height="300"/></clipPath></defs>`;
      // pontas cortadas, já na mesa (a animação as faz cair do tufo até aqui); no quadro parado, só a do primeiro tufo
      const pontas = ts.map((t, i) => {
        const [x, y] = this.noChao(g, i);
        return `<g class="t-cai" transform="translate(${x} ${y}) rotate(${70 + i * 61}) scale(${g.escala.toFixed(4)})"${i ? ' style="opacity:0"' : ""}><g transform="rotate(${f1(t.ang + 90)})">`
          + `<g clip-path="url(#${g.id}-ponta)"><path d="${t.d}" transform="translate(0 ${f1(0.6 * t.tam)})" style="fill:${t.cor}"/></g></g></g>`;
      }).join("");
      const fios = Array.from({ length: 8 }, () => `<g class="t-fio" style="opacity:0"><path d="M-6 0Q0-4 6 0" style="fill:none;stroke:var(--pelo);stroke-width:3;stroke-linecap:round"/></g>`).join("");
      // a pontinha de unha que salta a cada corte (em mm; a cena escala)
      const Lm = ({ P: 4.5, M: 6, G: 7.5 }[g.porte] || 6) * 0.38, Wm = Lm * 0.9;
      const lascas = Array.from({ length: 2 }, () => `<g class="t-lasca" style="opacity:0"><path d="M${f1(-Wm / 2)} 0Q${f1(-Wm * 0.4)} ${f1(Lm * 0.6)} ${f1(Wm * 0.08)} ${f1(Lm)}Q${f1(Wm * 0.3)} ${f1(Lm * 0.55)} ${f1(Wm / 2)} 0Z" style="fill:color-mix(in srgb,var(--tinta) 80%,var(--papel))"/></g>`).join("");
      // quadro parado: o pente levantando o último tufo e a tesoura aberta no do meio
      const cp = cs[cs.length - 1], ct = cs[Math.min(1, cs.length - 1)];
      const pe = O.pente(sw);
      const pente = cp ? `<g mask="url(#${g.id}-fora)"><g class="t-pente" ${posto(...cp.dentro, cp.pen.r, s, cp.pen.e)}>${pe.dentes}</g></g><g class="t-pente" ${posto(...cp.dentro, cp.pen.r, s, cp.pen.e)}>${pe.mao}</g>` : "";
      const tesoura = ct ? `<g class="t-tesoura" ${posto(...ct.corte, ct.tes.r, s, 1, ct.tes.e)}><g class="t-tes">${O.tesoura(sw, 14)}</g></g>` : "";
      // unhas: o alicate (fora do quadro até a hora dele)
      const unhas = `<g class="t-alicate" transform="translate(-3000 0)">${O.alicate(sw)}</g>`;
      return defs + pontas + fios + lascas + unhas + pente + tesoura;
    },
    anima(gsap, svg, g, mola) {
      const q = (s) => [...svg.querySelectorAll(s)];
      const a = ator(gsap, svg, g, mola), m = medir(g), { s, u, sw } = real(g, 2.6);
      const cs = this.contatos(g), cx = g.cena(m.px, 0)[0];
      const tl = gsap.timeline();
      a.inicio(tl);
      tl.add(a.respira(), 0).add(a.piscadas([0.9, 4.1, 7.6, 7.85, 9.9], 11), 0).add(a.abana("calmo"), 0);
      const tufo = q(".t-tufo"), inteiro = q(".t-inteiro"), toco = q(".t-toco"), cai = q(".t-cai"), fios = q(".t-fio"), lascas = q(".t-lasca");
      tl.set(inteiro, { opacity: 1 }, 0).set(toco, { opacity: 0 }, 0).set(cai, { opacity: 0 }, 0).set(tufo, { scaleY: 1, svgOrigin: "0 0" }, 0);
      // as ferramentas entram e saem pela direção do braço, de bem longe (fora de qualquer palco)
      const longe = 1500;
      const pente = movel(q(".t-pente"), 0, 0, 0, s), tes = movel(svg.querySelector(".t-tesoura"), 0, 0, 0, s), alic = movel(svg.querySelector(".t-alicate"), 0, 0, 0, s);
      const fora = (p, [bx, by], quanto = longe) => ({ x: p[0] + bx * quanto, y: p[1] + by * quanto });
      // a tesoura abre e fecha: a lâmina do polegar gira e a mão é redesenhada (o polegar acompanha a argola)
      const caixa = svg.querySelector(".t-tes"), lamina = { ang: 14 };
      let ultimo = 14;
      const abre = () => {
        if (!caixa || Math.abs(lamina.ang - ultimo) < 0.5) return;
        ultimo = lamina.ang;
        caixa.innerHTML = O.tesoura(sw, lamina.ang);
      };
      const corta = (alvo, t) => alvo.to(lamina, { ang: 0, duration: 0.08, ease: "power2.in", onUpdate: abre }, t).to(lamina, { ang: 13, duration: 0.2, ease: "power1.out", onUpdate: abre }, t + 0.14);
      tl.set(lamina, { ang: 14, onComplete: () => { ultimo = -1; abre(); } }, 0.001);
      // põe a peça no lugar e no espelho de um contato
      const noContato = (alvo, o, c, qual, t) => alvo.set(o, { ...(qual === "tes" ? { r: c.tes.r, ex: 1, ey: c.tes.e } : { r: c.pen.r, ex: c.pen.e, ey: 1 }), onComplete: o.poe }, t);
      if (cs.length) {
        noContato(tl, pente, cs[0], "pen", 0.001);
        leva(tl, pente, fora(cs[0].dentro, cs[0].pen.braco));
        noContato(tl, tes, cs[0], "tes", 0.001);
        leva(tl, tes, fora(cs[0].corte, cs[0].tes.braco));
      }
      leva(tl, alic, { x: -3000, y: 0, r: 0, s });
      // fiozinhos que saltam a cada corte
      let fio = 0;
      const fiapos = (alvo, t, [x, y], n = 2) => {
        for (let k = 0; k < n; k++, fio++) alvo.add(voa(gsap, fios[fio % fios.length], { x, y, vx: (k ? 50 : -40) * g.escala, vy: -50, T: 0.8, grav: 40 * u, giro: k ? 260 : -220, balanco: 0.8 * u, esc: g.escala }), t + k * 0.06);
      };
      // muda de contato: se o giro ou o espelho mudam muito, a peça sai e volta pelo braço; senão desliza
      const vaiPara = (alvo, o, de, para, qual, alvoPt, t, dur) => {
        const A = de?.[qual], B = para[qual], dr = A ? Math.abs((((B.r - A.r) % 360) + 540) % 360 - 180) : 999;
        if (!A || dr > 100 || (qual === "tes" ? A.e !== B.e : A.e !== B.e)) {
          if (A) leva(alvo, o, fora(qual === "tes" ? de.corte : de.dentro, A.braco, longe), t - 0.45, 0.4, "power2.in");
          noContato(alvo, o, para, qual, t - 0.04);
          leva(alvo, o, fora(alvoPt, B.braco, longe), t - 0.03, 0.01);
          leva(alvo, o, { x: alvoPt[0], y: alvoPt[1] }, t, dur + 0.15, "power2.out");
          return t + dur + 0.15;
        }
        leva(alvo, o, { x: alvoPt[0], y: alvoPt[1], r: A.r + ((((B.r - A.r) % 360) + 540) % 360 - 180) }, t, dur);
        return t + dur;
      };
      // a história: em cada tufo, o pente entra e levanta, a tesoura chega aberta e fecha; a ponta cai rodopiando na mesa
      let t = 0.35;
      cs.forEach((c, i) => {
        const lado = Math.sign(c.corte[0] - cx) || 1, ant = cs[i - 1];
        vaiPara(tl, pente, ant, c, "pen", c.dentro, t, i ? 0.34 : 0.6);
        const sobe = t + (i ? 0.38 : 0.66);
        leva(tl, pente, { x: c.fora[0], y: c.fora[1] }, sobe, 0.3, "power1.inOut");
        tl.to(tufo[i], { scaleY: 1.28, svgOrigin: "0 0", duration: 0.3, ease: "power1.out" }, sobe + 0.03);
        // o pente sai de lado (pela tangente, do lado da mão dele) e dá lugar à tesoura
        const [px, py] = c.n, ld = Math.sign(c.pen.braco[0] * -py + c.pen.braco[1] * px) || 1;
        leva(tl, pente, { x: c.fora[0] + px * 2 * u - py * 6 * u * ld, y: c.fora[1] + py * 2 * u + px * 6 * u * ld }, sobe + 0.34, 0.26);
        const chega = vaiPara(tl, tes, ant, c, "tes", c.corte, sobe - 0.05, i ? 0.42 : 0.62);
        // os olhos vão para a tesoura
        a.olhar(tl, lado * 0.8, sobe, 0.3);
        // só fecha depois de chegar ao tufo
        const fecha = Math.max(sobe + 0.55, chega + 0.08);
        corta(tl, fecha);
        tl.set(inteiro[i], { opacity: 0 }, fecha + 0.08).set(toco[i], { opacity: 1 }, fecha + 0.08).set(tufo[i], { scaleY: 1, svgOrigin: "0 0" }, fecha + 0.08);
        const [ex, ey] = this.noChao(g, i), grav = 46 * u, vy = -30, T = queda(c.corte[1], vy, grav, ey);
        tl.add(voa(gsap, cai[i], { x: c.corte[0], y: c.corte[1], vx: (ex - c.corte[0]) / T, vy, T, grav, giro: 70 + i * 61, esc: g.escala, balanco: 0, some: false }), fecha + 0.08);
        fiapos(tl, fecha + 0.09, c.corte);
        // corte perto da cara: pisca de reflexo; a orelha do lado treme
        tl.to(a.todo, { "--olho-y": 0.35, duration: 0.05, ease: "power2.in" }, fecha).to(a.todo, { "--olho-y": 1, duration: 0.16, ease: "power1.out" }, fecha + 0.08);
        a.chute(tl, lado > 0 ? 1 : 0, 150, fecha + 0.06);
        t = fecha + 0.3;
      });
      // pente e tesoura saem
      if (cs.length) {
        const ult = cs[cs.length - 1];
        leva(tl, pente, fora(ult.fora, ult.pen.braco), t + 0.1, 0.5, "power2.in");
        leva(tl, tes, fora(ult.corte, ult.tes.braco), t, 0.5, "power2.in");
      }
      a.olhar(tl, 0, t + 0.2, 0.3);
      // unhas: a mão pega a pata por baixo e levanta; o alicate chega aberto na pontinha da unha e corta duas vezes
      const pt = this.pataSegura(g), maoPe = q(".t-segura"), alto = 0.4, giroAlicate = -30;
      // as unhas da pata segura: as duas de fora perdem a pontinha (voltam inteiras quando a cena recomeça)
      const us = this.unhas(g, 1), pontas = q('.t-unhas[data-pe="1"] .t-unha-ponta');
      tl.set(pontas, { opacity: 1 }, 0);
      const segura = maoPe.length && pt ? movel(maoPe, pt.x - 300 / g.escala, pt.y + 900 / g.escala, 0, s * g.k) : null;
      if (segura) leva(tl, segura, { x: pt.x - 300 / g.escala, y: pt.y + 900 / g.escala });
      const unhas = (alvo, t0) => {
        if (!segura) return t0;
        // onde o alicate fecha em cada unha (cena), com a pata levantada
        const cortes = [3, 2].filter((k) => us[k]).map((k) => ({ k, p: a.noPe(1, alto, ...us[k].corte) }));
        if (!cortes.length) return t0;
        const unha = cortes[0].p;
        leva(alvo, segura, { x: pt.x, y: pt.y }, t0, 0.5, "power2.out");
        a.pata(alvo, 1, alto, t0 + 0.5, 0.4, "power2.inOut", false);
        // ele olha a pata, de orelhas um pouco para trás
        alvo.add(a.vira(1, 4, 0.35), t0 + 0.55);
        alvo.to(a.todo, { "--olho-y": 0.8, duration: 0.3 }, t0 + 0.6);
        a.orelhas(alvo, -6, 8, t0 + 0.6, 0.4);
        const al = (ang) => q(".t-al").forEach((e) => e.setAttribute("transform", `rotate(${f1(ang * Number(e.dataset.k))} 0 30)`));
        const jaw = { ang: 12 };
        alvo.set(jaw, { ang: 12, onComplete: () => al(12) }, t0 + 0.7);
        const bracoAl = [Math.cos((giroAlicate + 14) * RAD), Math.sin((giroAlicate + 14) * RAD)];
        leva(alvo, alic, { ...fora(unha, bracoAl), r: giroAlicate }, t0 + 0.69, 0.01);
        leva(alvo, alic, { x: unha[0], y: unha[1], r: giroAlicate }, t0 + 0.75, 0.45, "power2.out");
        cortes.forEach(({ k: qual, p }, k) => {
          const sx = [1.3, 1.75][k], [nx, ny] = p;
          if (k) leva(alvo, alic, { x: nx, y: ny }, t0 + sx - 0.2, 0.16);
          alvo.set(pontas[qual], { opacity: 0 }, t0 + sx + 0.05);
          alvo.to(jaw, { ang: 0, duration: 0.06, ease: "power2.in", onUpdate: () => al(jaw.ang) }, t0 + sx)
            .to(jaw, { ang: 12, duration: 0.14, ease: "power1.out", onUpdate: () => al(jaw.ang) }, t0 + sx + 0.12);
          alvo.add(voa(gsap, lascas[k], { x: nx, y: ny, vx: (k ? -45 : 55) * g.escala, vy: -70, T: 0.5, grav: 70 * u, giro: k ? -300 : 300, esc: s }), t0 + sx + 0.05);
          // tranquinho na pata e uma piscada
          a.pulso(alvo, 1, k ? -3 : 3, t0 + sx + 0.05, 0.05);
          a.pulso(alvo, 1, 0, t0 + sx + 0.12, 0.1);
          a.chute(alvo, 1, 90, t0 + sx + 0.05);
          alvo.to(a.todo, { "--pisca": 0.3, duration: 0.05 }, t0 + sx).to(a.todo, { "--pisca": 1, duration: 0.12 }, t0 + sx + 0.07);
        });
        leva(alvo, alic, fora(unha, bracoAl), t0 + 2.05, 0.45, "power2.in");
        a.pata(alvo, 1, 0, t0 + 2.2, 0.32, "power2.inOut", false);
        leva(alvo, segura, { x: pt.x - 300 / g.escala, y: pt.y + 900 / g.escala }, t0 + 2.45, 0.45, "power2.in");
        alvo.add(a.vira(0, 0, 0.35), t0 + 2.3);
        alvo.to(a.todo, { "--olho-y": 1, duration: 0.3 }, t0 + 2.3);
        a.orelhas(alvo, 0, 0, t0 + 2.3, 0.5);
        return t0 + 3.0;
      };
      const fimUnhas = unhas(tl, t + 0.5);
      // acabou: lambe o focinho e suspira de alívio
      a.lambe(tl, fimUnhas, 1);
      a.suspira(tl, fimUnhas + 0.5, 1);
      // ciclo: acabamento; o pente levanta o pelo de um lado e a tesoura apara (caem fiapos); a orelha treme
      const ciclo = gsap.timeline({ repeat: -1 });
      cs.slice(0, 2).forEach((c, i) => {
        const s0 = 0.6 + i * 2.6, lado = Math.sign(c.corte[0] - cx) || 1;
        noContato(ciclo, pente, c, "pen", s0 - 0.03);
        noContato(ciclo, tes, c, "tes", s0 - 0.03);
        leva(ciclo, pente, fora(c.dentro, c.pen.braco), s0 - 0.02, 0.01);
        leva(ciclo, tes, fora(c.corte, c.tes.braco), s0 - 0.02, 0.01);
        leva(ciclo, pente, { x: c.dentro[0], y: c.dentro[1] }, s0, 0.55, "power2.out");
        leva(ciclo, pente, { x: c.fora[0], y: c.fora[1] }, s0 + 0.6, 0.3);
        const [px, py] = c.n, ld = Math.sign(c.pen.braco[0] * -py + c.pen.braco[1] * px) || 1;
        leva(ciclo, pente, { x: c.fora[0] + px * 2 * u - py * 6 * u * ld, y: c.fora[1] + py * 2 * u + px * 6 * u * ld }, s0 + 0.92, 0.26);
        leva(ciclo, tes, { x: c.corte[0], y: c.corte[1] }, s0 + 0.55, 0.6, "power2.out");
        a.olhar(ciclo, lado * 0.8, s0 + 0.6, 0.3);
        [1.25, 1.6].forEach((k) => { corta(ciclo, s0 + k); fiapos(ciclo, s0 + k + 0.09, c.corte, 1); });
        a.chute(ciclo, lado > 0 ? 1 : 0, 120, s0 + 1.3);
        leva(ciclo, pente, fora(c.fora, c.pen.braco), s0 + 1.95, 0.5, "power2.in");
        leva(ciclo, tes, fora(c.corte, c.tes.braco), s0 + 1.9, 0.5, "power2.in");
        a.olhar(ciclo, 0, s0 + 2.0, 0.3);
      });
      a.ajeita(ciclo, 0, 5.9);
      ciclo.set({}, {}, 7.2);
      tl.add(ciclo, fimUnhas + 2.4);
      return tl;
    },
  },

  // 5. Laço: na mesa de tosa. Uma mão traz o laço pela alça e prende no pescoço (ou no topete); a outra borrifa a colônia
  //    no flanco, de uns 20 cm. Ele fareja o cheiro, sacode a cabeça, lambe o focinho e posa de peito estufado enquanto um
  //    brilho passa pelo pelo limpo. Em tamanho real: o laço tem de 5 a 10 cm de largura, o frasco de colônia 11 cm.
  laco: {
    fundo: (g) => mesa(g) + sombra(g),
    // o laço em tamanho real pelo porte (largura em cm: menor no topete, maior na coleira) e onde ele vai no desenho do cão;
    // cao.js o desenha com isto. O de lado (retrievers) desce pela coleira, e quem põe esse é a mão esquerda.
    lacoNo(g) {
      const m = medir(g), [x0, y0, lr = 0] = g.meta.laco || [m.W / 2, m.py, 0], lado = lr ? 1 : 0;
      const larg = (y0 < m.py * 0.5 ? { P: 5, M: 6, G: 7 } : { P: 6, M: 8, G: 10 })[g.porte] || 8;
      const lx = x0 - 12 * lado, ly = y0 + 30 * lado;
      return { lx, ly, le: (larg * O.cm(g)) / (60 * g.escala), giro: lr, esquerda: lado === 1 && lx < m.W / 2, noTopo: y0 < m.py * 0.5 };
    },
    // a pinça na cena: o polegar aperta a ponta da alça do lado da mão (na beirada de baixo; no topete, na de cima); k: mm por unidade do laço.
    // A mão gira "mg" para não tapar a cara: no topete ela vem de cima, com os dedos dobrados no alto da cabeça; na frente
    // do pescoço, de baixo, os dedos apontando para o laço e a mão na frente do peito. O laço de lado ela põe de lado.
    pinca(g) {
      const b = this.lacoNo(g), e = b.le * g.escala, a = b.giro * RAD, px = b.esquerda ? -22 : 22, py = b.noTopo ? -6 : 7;
      const [kx, ky] = g.cena(b.lx, b.ly), mg = (b.esquerda ? -1 : 1) * (b.noTopo ? -60 : b.giro ? 0 : 45);
      return { ...b, x: kx + (px * Math.cos(a) - py * Math.sin(a)) * e, y: ky + (px * Math.sin(a) + py * Math.cos(a)) * e, r: b.giro, mg, k: e / O.mm(g), px, py };
    },
    // a colônia: o furinho a 20 cm do flanco (15 no porte P), e o comprimento da névoa até o pelo
    borrifo(g) {
      const u = O.cm(g), d = this.info || (this.info = O.perfume(1)), m = medir(g);
      const p = pontoEm(g, "corpo", 345) || { x: m.W * 0.92, y: m.H * 0.6 };
      const [ax, ay] = g.cena(p.x - m.W * 0.04, p.y), L = (g.porte === "P" ? 15 : 20) * u;
      return { x: ax - d.jato[0] * L, y: ay - d.jato[1] * L, L, ang: Math.atan2(d.jato[1], d.jato[0]) / RAD };
    },
    // gotinhas da névoa ao longo do jato (x, y em volta do furinho, raio), mais densas perto do bico
    gotas(g) {
      const { L } = this.borrifo(g), u = O.cm(g);
      return Array.from({ length: 22 }, (_, i) => {
        const f = ((i * 9) % 22) / 22, x = L * (0.08 + 0.8 * f * f), a = ((((i * 7) % 11) - 5) / 5) * 9 * RAD;
        return [x * Math.cos(a), x * Math.sin(a), lim((0.09 + 0.06 * ((i * 3) % 4)) * u, 1.6, 3.4)];
      });
    },
    noCao(g) {
      const m = medir(g), inc = Math.tan(20 * RAD) * (m.H + 120);
      // dois fios de brilho inclinados, fora do cão à esquerda (a animação os faz atravessar o pelo).
      // Luz suave (soft-light): clareia o pelo sem lavar os olhos nem acinzentar as partes escuras.
      const faixa = (x, larg) => `<path d="M${f1(x)} -60H${f1(x + larg)}L${f1(x + larg - inc)} ${m.H + 60}H${f1(x - inc)}Z"/>`;
      const reflexo = `<g class="l-reflexo" style="opacity:0"><g style="fill:#fff;opacity:.6;mix-blend-mode:soft-light">${faixa(-40 - m.W * 0.1, m.W * 0.1)}${faixa(-40 - m.W * 0.17, m.W * 0.035)}</g></g>`;
      return { peleCabeca: reflexo, peleCorpo: reflexo, peleOrelha: reflexo };
    },
    // a mão do laço (escondida no quadro parado, em que o laço já está no cão), a névoa e a mão com a colônia borrifando
    frente(g) {
      const { s, sw, u } = real(g, 2.6), p = this.pinca(g), b = this.borrifo(g), k = p.k;
      const laco = `<g class="l-laco-mao" transform="rotate(${-p.mg}) translate(${f1(-p.px * k)} ${f1(-p.py * k)})"><use href="#laco" x="${f1(-30 * k)}" y="${f1(-20 * k)}" width="${f1(60 * k)}" height="${f1(40 * k)}"/></g>`;
      const mao = `<g class="l-mao-laco" ${posto(p.x, p.y, p.r + p.mg, s)} style="opacity:0">${O.pinca(sw, laco, { esquerda: p.esquerda })}</g>`;
      // névoa (no quadro parado, no meio do caminho): um cone claro que abre uns 10° e some antes do pelo, gotinhas finas
      // dentro dele e uma nuvenzinha que assenta no pelo
      const L = b.L, abre = 10 * RAD, id = `${g.id}-nevoa`;
      const cone = `<path class="l-cone" d="M0 ${f1(-0.25 * u)}L${f1(L * Math.cos(abre))} ${f1(-L * Math.sin(abre))}Q${f1(L * 1.06)} 0 ${f1(L * Math.cos(abre))} ${f1(L * Math.sin(abre))}L0 ${f1(0.25 * u)}Z" style="fill:url(#${id})"/>`;
      const gotas = this.gotas(g).map(([x, y, raio]) => `<circle class="l-gota" r="${f1(raio)}" transform="translate(${f1(x)} ${f1(y)})" style="fill:var(--papel-3);stroke:var(--tinta);stroke-width:1.2;opacity:.75"/>`).join("");
      const nuvens = [0, 1, 2].map((i) => `<circle class="l-nuvem" r="${f1((1.1 + 0.4 * i) * u)}" transform="translate(${f1(L * (0.92 + 0.06 * i))} ${f1((i - 1) * 0.9 * u)})" style="fill:var(--papel-3);opacity:.45"/>`).join("");
      const jato = `<defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="var(--papel-3)" stop-opacity=".95"/><stop offset=".55" stop-color="var(--papel-3)" stop-opacity=".6"/><stop offset="1" stop-color="var(--papel-3)" stop-opacity="0"/></linearGradient></defs>`
        + `<g transform="translate(${f1(b.x)} ${f1(b.y)}) rotate(${f1(b.ang)})">${nuvens}${cone}${gotas}</g>`;
      const frasco = `<g class="l-perfume" ${posto(b.x, b.y, 0, s)}>${O.perfume(sw).svg}</g>`;
      const pontos = [[g.x1 + 10, g.topo + 30, 0.9], [g.x0 - 14, g.topo + g.alt * 0.22, 0.7], [g.x0 + g.larg * 0.18, g.topo - 40, 0.55]]
        .map(([x, y, sc]) => brilho(r(lim(x, 60, 940)), r(lim(y, 70, 820)), sc));
      return mao + jato + frasco + pontos.join("");
    },
    anima(gsap, svg, g, mola) {
      const q = (sel) => [...svg.querySelectorAll(sel)];
      const a = ator(gsap, svg, g, mola), m = medir(g), { s, u } = real(g, 2.6);
      const p = this.pinca(g), b = this.borrifo(g), lado = p.esquerda ? -1 : 1;
      const lacoCao = svg.querySelector(".cena-laco"), lacoMao = svg.querySelector(".l-laco-mao"), maoEl = svg.querySelector(".l-mao-laco");
      const gotas = q(".l-gota"), nuvens = q(".l-nuvem"), cone = svg.querySelector(".l-cone"), pg = this.gotas(g), reflexo = q(".l-reflexo");
      const tl = gsap.timeline();
      a.inicio(tl);
      // parado enquanto põem o laço: sem respirar nem mexer a cabeça, o laço da mão cai certinho no lugar do dele
      tl.set(a.todo, { scaleY: 1, svgOrigin: a.pe }, 0).set(a.mexe, { rotation: 0, scaleX: 1, scaleY: 1, skewX: 0, svgOrigin: a.pe }, 0);
      if (a.cabeca) tl.set(a.cabeca, { rotation: 0, x: 0, y: 0, svgOrigin: a.pc }, 0);
      tl.add(a.piscadas([2.7, 6.6, 9.3, 9.55], 11), 0);
      tl.set(reflexo, { opacity: 0, x: 0 }, 0).set([...gotas, ...nuvens, cone], { opacity: 0 }, 0)
        .set(lacoCao, { opacity: 0 }, 0).set(lacoMao, { opacity: 1 }, 0).set(maoEl, { opacity: 1 }, 0);
      // 1. a mão traz o laço pela alça, na direção do braço; encosta, ajeita duas vezes e solta
      const ang = (p.r + p.mg) * RAD, bx = 0.86 * lado, by = 0.51;
      const dir = [bx * Math.cos(ang) - by * Math.sin(ang), bx * Math.sin(ang) + by * Math.cos(ang)];
      const em = (d, giro = 0) => ({ x: p.x + dir[0] * d, y: p.y + dir[1] * d, r: p.r + p.mg + giro * lado });
      const mao = movel(maoEl, 0, 0, 0, s);
      leva(tl, mao, em(900), 0);
      leva(tl, mao, em(1.1 * u), 0.15, 0.85, "power3.out");
      leva(tl, mao, em(0, 5), 1.0, 0.2);
      leva(tl, mao, em(0, -3), 1.2, 0.16);
      leva(tl, mao, em(0), 1.36, 0.14);
      tl.set(lacoCao, { opacity: 1 }, 1.52).set(lacoMao, { opacity: 0 }, 1.52);
      leva(tl, mao, em(0.9 * u), 1.54, 0.22, "power1.out");
      leva(tl, mao, em(900), 1.8, 0.55, "power2.in");
      tl.add(a.abana("calmo", 1.6), 0);
      a.olhar(tl, lado, 0.3, 0.3);
      a.olhos(tl, 0.72, 0.85, 0.2);
      a.olhos(tl, 1, 1.62, 0.25);
      // olha a mão ir embora, inclina a cabeça para o laço novo e abana feliz; volta a respirar
      tl.add(a.respira(), 1.9).add(a.abana("feliz", 1.1), 1.65);
      a.inclina(tl, -lado, 1.95, 10, 0.3);
      tl.add(a.vira(0, 0, 0.35), 2.45);
      a.orelhas(tl, 0, 0, 2.45, 0.3);
      // 2. a colônia: a mão chega pela direita, borrifa duas vezes no flanco e vai embora
      const fr = [0.914, 0.406], pf = movel(svg.querySelector(".l-perfume"), 0, 0, 0, s);
      const pfEm = (d, desce = 0) => ({ x: b.x + fr[0] * d, y: b.y + fr[1] * d + desce, r: 0 });
      leva(tl, pf, pfEm(900), 0);
      leva(tl, pf, pfEm(0), 2.5, 0.6, "power3.out");
      tl.add(a.abana("quieto", 2.2), 2.75);
      const borrifa = (t0) => {
        // o polegar afunda o botão: a mão desce um tiquinho e volta
        leva(tl, pf, pfEm(0, 0.12 * u), t0 - 0.04, 0.05, "power1.in");
        leva(tl, pf, pfEm(0), t0 + 0.08, 0.1, "power1.out");
        // o cone sai do bico num estalo e se desfaz abrindo; as gotinhas voam até o pelo; a nuvenzinha assenta nele
        tl.fromTo(cone, { scaleX: 0.05, scaleY: 0.5, opacity: 1, svgOrigin: "0 0" }, { keyframes: [
          { scaleX: 1, scaleY: 1, duration: 0.13, ease: "power2.out" }, { scaleX: 1.1, scaleY: 1.6, opacity: 0, duration: 0.5, ease: "power1.out" }], immediateRender: false }, t0);
        pg.forEach(([x, y], i) => tl.fromTo(gotas[i], { x: x * 0.1, y: y * 0.1, opacity: 0.85 }, { x: x * 1.3 + b.L * 0.15, y: y * 1.5, opacity: 0, duration: 0.42, ease: "power2.out", immediateRender: false }, t0 + (i % 4) * 0.015));
        nuvens.forEach((el, i) => tl.fromTo(el, { scale: 0.3, opacity: 0, y: (i - 1) * 0.9 * u }, { keyframes: [
          { scale: 1, opacity: 0.5, duration: 0.25, ease: "power2.out" }, { scale: 1.7, y: (i - 1.7) * 0.9 * u, opacity: 0, duration: 0.9, ease: "sine.out" }], immediateRender: false }, t0 + 0.1 + i * 0.04));
      };
      a.olhar(tl, 1, 2.6, 0.3);
      borrifa(3.2);
      borrifa(3.62);
      leva(tl, pf, pfEm(900), 4.15, 0.55, "power2.in");
      // a névoa chega: aperta os olhos e puxa as orelhas para trás; depois fareja o cheiro, de nariz para o lado dele
      a.olhos(tl, 0.35, 3.28, 0.12);
      a.orelhas(tl, -6, 12, 3.28, 0.25);
      a.olhos(tl, 0.6, 3.95, 0.2);
      tl.add(a.fareja(0.85, 1), 3.95);
      a.orelhas(tl, 0, 0, 4.5, 0.4);
      // 3. faz cócegas: sacode a cabeça (as orelhas batem), abre os olhos e lambe o focinho
      tl.add(a.chacoalha(true), 4.85);
      const fim = 4.85 + a.fimChacoalha;
      a.olhos(tl, 1, fim, 0.2);
      a.olhar(tl, 0, fim, 0.25);
      a.lambe(tl, fim + 0.12, 1);
      // 4. posa: peito estufado, cabeça erguida, dá a pata para a foto, e um brilho atravessa o pelo limpo
      const pose = fim + 0.7;
      tl.add(a.abana("feliz", 2.2), fim);
      tl.to(a.mexe, { scaleY: 1.03, scaleX: 0.985, svgOrigin: a.pe, duration: 0.35, ease: "back.out(2)" }, pose);
      if (a.cabeca) tl.to(a.cabeca, { rotation: 0, x: 0, y: -m.H * 0.01, svgOrigin: a.pc, duration: 0.35, ease: "back.out(2)" }, pose);
      a.olhos(tl, 0.75, pose + 0.05, 0.3);
      a.pata(tl, 1, 0.85, pose + 0.25, 0.34);
      [7, -5, 0].forEach((v, i) => a.pulso(tl, 1, v, pose + 0.65 + i * 0.12, 0.11));
      a.pata(tl, 1, 0, pose + 1.5, 0.3);
      const passa = (linha, t0) => linha.set(reflexo, { opacity: 1, x: 0 }, t0).to(reflexo, { x: m.W * 1.4 + Math.tan(20 * RAD) * m.H, duration: 1.1, ease: "power2.inOut" }, t0).set(reflexo, { opacity: 0 }, t0 + 1.1);
      passa(tl, pose + 0.2);
      q(".l-brilho").forEach((el, i) => {
        const pisca = gsap.timeline({ repeat: -1, delay: i * 0.45, repeatDelay: 0.8 });
        pisca.fromTo(el, { scale: 0, rotation: -45, transformOrigin: "50% 50%" }, { scale: 1, rotation: 0, duration: 0.45, ease: "back.out(2)" })
          .to(el, { scale: 0, rotation: 45, duration: 0.35, ease: "power2.in" }, "+=0.35");
        tl.add(pisca, pose + 0.1);
      });
      tl.set(q(".l-brilho"), { scale: 0, transformOrigin: "50% 50%" }, 0);
      // ciclo: orgulhoso e calmo, sem mãos; cheira o pelo perfumado, ajeita a pata, o brilho passa de novo e dá a pata
      const ciclo = gsap.timeline({ repeat: -1 });
      ciclo.add(a.abana("calmo", 7.4), 0);
      a.olhar(ciclo, 1, 1.0, 0.3);
      if (a.cabeca) ciclo.to(a.cabeca, { rotation: 7, y: m.H * 0.006, svgOrigin: a.pc, duration: 0.4, ease: "power2.inOut" }, 1.1);
      ciclo.add(a.fareja(0.6, 1), 1.55);
      if (a.cabeca) ciclo.to(a.cabeca, { rotation: 0, y: -m.H * 0.01, svgOrigin: a.pc, duration: 0.4, ease: "power2.inOut" }, 2.25);
      a.olhar(ciclo, 0, 2.3, 0.3);
      a.ajeita(ciclo, 0, 3.0);
      passa(ciclo, 4.2);
      a.pata(ciclo, 1, 0.75, 4.4, 0.3);
      a.pata(ciclo, 1, 0, 5.5, 0.3);
      ciclo.set({}, {}, 7.4);
      tl.add(ciclo, pose + 2.1);
      return tl;
    },
  },

  // 6. Em casa, no fim da tarde: ele espera sentado na varanda, ao lado da porta. Ouve a chave e vira a cabeça; a porta
  //    abre para dentro, a luz quente da sala passa pelo vão, se espalha no chão e pega nele de lado. Ele reconhece a
  //    casa: olhos apertados, língua de fora, rabo em hélice, sapateia, fica em pé e dá um pulinho.
  //    Em tamanho real e em perspectiva: a câmera na altura da cabeça dele, a 2 m; a parede a 2,4 m (porta de
  //    82 × 210 cm, batente de 7 cm, maçaneta a 1 m, soleira, capacho de 60 × 40 cm) e o fundo da sala a 4,9 m.
  casa: {
    medidas(g) {
      const u = O.cm(g), cx = 500, hc = 0.85 * (O.ALTURA[g.porte] || 50), yh = g.chao - hc * u;
      // um ponto a X cm do eixo da câmera, Y cm do chão, d metros à frente
      const P = (X, Y, d) => [cx + (X * u * 2) / d, yh - ((Y - hc) * u * 2) / d];
      const uw = (u * 2) / 2.4, pe = yh + hc * uw, xa = Math.max(g.x1 + 4 * u, 470);
      const Xa = (xa - cx) / uw, X0 = Xa + 7, X1 = X0 + 84;
      // quanto ela abre: o bastante para a borda da folha ficar no quadro (em cão pequeno a câmera chega mais perto)
      let ang = 74;
      while (ang > 42 && P(X1 - 1 - 82 * Math.cos(ang * RAD), 0, 2.4 + 0.82 * Math.sin(ang * RAD))[0] > 870) ang -= 1;
      return { u, cx, hc, yh, P, uw, pe, xa, Xa, X0, X1, Xc: X0 + 42, ang };
    },
    // a folha aberta "ang" graus para dentro (dobradiça à direita), desenhada em perspectiva, e a luz da sala que
    // passa entre o batente e a borda dela até a varanda (da lâmpada lá no fundo, em linha reta)
    porta(g, ang, m = this.medidas(g)) {
      const { P, X0, X1, Xc } = m, t = ang * RAD, c = Math.cos(t), s = Math.sin(t);
      const F = (lx, ly) => P(X1 - 1 - (82 - lx) * c, ly, 2.4 + ((82 - lx) / 100) * s);
      const q4 = (...ps) => `M${ps.map((p) => p.map(f1).join(" ")).join("L")}Z`;
      const ret = (a, b, c2, d2) => q4(F(a, b), F(c2, b), F(c2, d2), F(a, d2));
      const [hx, hy] = F(6.5, 102), [lx, ly] = F(17, 101), [kx, ky] = F(6.5, 91);
      const S = [Xc + 6, 4.3], L = [X1 - 1 - 82 * c, 2.4 + 0.82 * s], A = [X0, 2.4];
      const ate = (p, d) => { const k = (S[1] - d) / (S[1] - p[1]); return [S[0] + (p[0] - S[0]) * k, d]; };
      const B = ate(A, 1.05), C = ate(L, 1.05);
      return {
        folha: ret(0, 3.5, 82, 215),
        paineis: ret(12, 22, 70, 90) + ret(12, 108, 70, 200),
        frisos: ret(12, 22, 70, 90) + ret(12, 108, 70, 200),
        alavanca: `M${f1(hx)} ${f1(hy)}L${f1(lx)} ${f1(ly)}`,
        espelho: [f1(hx), f1(hy), f1(kx), f1(ky)],
        luz: ang < 0.5 ? "M0 0Z" : q4(P(A[0], 0, A[1]), P(B[0], 0, B[1]), P(C[0], 0, C[1]), P(L[0], 0, L[1])),
        escuro: (0.34 * s).toFixed(3),
      };
    },
    fundo(g) {
      const m = this.medidas(g), { u, P, X0, X1, Xa, Xc, pe, uw } = m, aberta = this.porta(g, m.ang, m);
      const q4 = (...ps) => `M${ps.map((p) => p.map(f1).join(" ")).join("L")}Z`;
      const plano = (xa, ya, xb, yb, d) => q4(P(xa, ya, d), P(xb, ya, d), P(xb, yb, d), P(xa, yb, d));
      const chao = (xa, xb, da, db, y = 0) => q4(P(xa, y, da), P(xb, y, da), P(xb, y, db), P(xa, y, db));
      const df = 4.9, id = g.id, quente = "color-mix(in srgb, var(--caramelo) 22%, var(--papel-3))";
      // lá dentro: parede do fundo com o brilho da luminária, rodapé, piso de tábuas (fugindo para o horizonte),
      // um tapete e o aparador com o abajur aceso
      const tabuas = Array.from({ length: 26 }, (_, k) => X0 - 120 + k * 13).map((X) => `M${P(X, 0, 2.4).map(f1).join(" ")}L${P(X, 0, df).map(f1).join(" ")}`).join("");
      const ad = 4.55, Lx = X1 - 1 - 82 * Math.cos(m.ang * RAD), dL = 2.4 + 0.82 * Math.sin(m.ang * RAD);
      const ve0 = (X0 * ad) / 2.4, ve1 = (Lx * ad) / dL, ap = (ve0 + ve1) / 2, la = Math.min(46, 0.4 * (ve1 - ve0));
      const madeira = "color-mix(in srgb, var(--caramelo-forte) 62%, var(--tinta))";
      const pernas = [ap - la, ap + la - 4].map((X) => q4(P(X, 0, ad), P(X + 4, 0, ad), P(X + 4.5, 70, ad), P(X - 0.5, 70, ad))).join("");
      const [bx, by] = P(ap + la * 0.45, 128, 4.72), halo = (70 * u * 2) / 4.72, kb = (u * 2) / 4.72;
      const [qx, qy] = P(ap - la * 0.15, 172, df), kq = (u * 2) / df;
      const dentro = `<clipPath id="${id}-vao"><path d="${plano(X0, -50, X1, 260, 2.4)}"/></clipPath>
        <radialGradient id="${id}-brilho" gradientUnits="userSpaceOnUse" cx="${f1(bx)}" cy="${f1(by)}" r="${f1(halo * 3)}"><stop offset="0" style="stop-color:var(--papel-3)"/><stop offset=".35" style="stop-color:${quente}"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--caramelo) 34%, var(--papel-2))"/></radialGradient>
        <g clip-path="url(#${id}-vao)">
          <path d="${plano(X0 - 200, -100, X1 + 200, 400, df)}" style="fill:url(#${id}-brilho)"/>
          <path d="${chao(X0 - 200, X1 + 200, 2.3, df)}" style="fill:color-mix(in srgb, var(--caramelo) 52%, var(--papel-3))"/>
          <path d="${tabuas}" style="fill:none;stroke:color-mix(in srgb, var(--caramelo-forte) 70%, var(--tinta));stroke-width:${f1(0.5 * u)};opacity:.4"/>
          <path d="${plano(X0 - 200, 0, X1 + 200, 9, df)}" style="fill:var(--papel-3)"/>
          <path class="o n" d="M${P(X0 - 200, 9, df).map(f1).join(" ")}L${P(X1 + 200, 9, df).map(f1).join(" ")}" style="stroke-width:${f1(0.35 * u)};opacity:.5"/>
          <path d="${chao(Xc - 36, Xc + 30, 2.85, 3.95, 0.6)}" style="fill:color-mix(in srgb, var(--tinta) 46%, var(--caramelo))"/>
          <path d="${chao(Xc - 32, Xc + 26, 2.95, 3.85, 0.7)}" style="fill:none;stroke:var(--papel-3);stroke-width:${f1(0.5 * u)};opacity:.45"/>
          <g transform="translate(${f1(qx)} ${f1(qy)}) scale(${kq.toFixed(4)})"><rect x="-26" y="-34" width="52" height="40" style="fill:var(--papel-3);stroke:${madeira};stroke-width:3"/><rect x="-19" y="-27" width="38" height="26" style="fill:color-mix(in srgb, var(--caramelo) 30%, var(--papel-2))"/><path d="M-19 -1C-10 -12 0 -6 6 -14S16 -20 19 -16V-1Z" style="fill:color-mix(in srgb, var(--tinta) 40%, var(--caramelo))"/></g>
          <g style="fill:${madeira}"><path d="${pernas}"/><path d="${plano(ap - la, 16, ap + la, 19, ad)}"/><path d="${plano(ap - la - 2, 82, ap + la + 2, 86, ad)}"/></g>
          <path d="${plano(ap - la + 0.5, 70, ap + la - 0.5, 82, ad)}" style="fill:color-mix(in srgb, var(--caramelo-forte) 72%, var(--tinta))"/>
          <path class="o n" d="M${P(ap, 70, ad).map(f1).join(" ")}L${P(ap, 82, ad).map(f1).join(" ")}" style="stroke-width:${f1(0.3 * u)};opacity:.5"/>
          ${[ap - la / 2, ap + la / 2].map((X) => { const [kx, ky] = P(X, 76, ad); return `<circle cx="${f1(kx)}" cy="${f1(ky)}" r="${f1(1 * kb)}" style="fill:var(--aco)"/>`; }).join("")}
          <path d="M${P(ap - la - 2, 86, ad).map(f1).join(" ")}L${P(ap + la + 2, 86, ad).map(f1).join(" ")}" style="stroke:var(--papel-3);stroke-width:${f1(0.4 * u)};opacity:.35"/>
          <radialGradient id="${id}-abajur" gradientUnits="userSpaceOnUse" cx="${f1(bx)}" cy="${f1(by)}" r="${f1(halo)}"><stop offset="0" style="stop-color:#fff6e4;stop-opacity:.95"/><stop offset=".3" style="stop-color:#ffe2b4;stop-opacity:.5"/><stop offset="1" style="stop-color:#ffe2b4;stop-opacity:0"/></radialGradient>
          <circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(halo)}" style="fill:url(#${id}-abajur)"/>
          <g transform="translate(${f1(P(ap + la * 0.45, 86, 4.72)[0])} ${f1(P(ap + la * 0.45, 86, 4.72)[1])}) scale(${kb.toFixed(4)})">
            <path d="M-7 0C-12 -4 -12 -14 -6 -19C-4 -21 -3 -24 -3 -27H3C3 -24 4 -21 6 -19C12 -14 12 -4 7 0Z" style="fill:var(--caramelo-forte)"/>
            <path d="M-1 -27V-31H1V-27Z" style="fill:var(--aco-sombra)"/>
            <path d="M-12 -31H12L8 -55H-8Z" style="fill:#fffaf0"/><path d="M-11 -32H11L10.3 -36H-10.3Z" style="fill:#ffe7bf"/>
            <path d="M${f1(-la * 0.9)} 0C${f1(-la * 0.9)} -4 ${f1(-la * 0.9 + 16)} -4 ${f1(-la * 0.9 + 16)} 0Z" style="fill:var(--papel-3)"/>
          </g>
        </g>`;
      // varanda: piso de placas de 40 cm em perspectiva
      const juntas = [2.0, 1.6, 1.2, 0.8, 0.6].map((d) => `M-700 ${f1(P(0, 0, d)[1])}H1700`).join("")
        + Array.from({ length: 22 }, (_, j) => X0 - 480 + j * 40).map((X) => `M${P(X, 0, 2.4).map(f1).join(" ")}L${P(X, 0, 0.45).map(f1).join(" ")}`).join("");
      const capacho = chao(Xc - 30, Xc + 30, 2.34, 1.94, 1.5);
      return `<path d="M-700 -700H1700V${f1(pe)}H-700Z" style="fill:color-mix(in srgb, var(--papel-2) 90%, var(--tinta))"/>
        ${dentro}
        <path class="c c-folha" d="${aberta.folha}"/>
        <path class="c-paineis" d="${aberta.paineis}" style="fill:var(--caramelo-forte)"/>
        <path class="c-frisos" d="${aberta.frisos}" style="fill:none;stroke:var(--tinta);stroke-width:${f1(0.6 * u)};opacity:.3"/>
        <path class="c-folha-sombra" d="${aberta.folha}" style="fill:var(--tinta);opacity:${aberta.escuro}"/>
        <path class="o n c-folha-borda" d="${aberta.folha}" style="stroke-width:${f1(0.9 * u)}"/>
        <g class="c-macaneta"><circle class="c-espelho" cx="${aberta.espelho[0]}" cy="${aberta.espelho[1]}" r="${f1(2.6 * uw)}" style="fill:var(--aco-sombra);stroke:var(--tinta);stroke-width:${f1(0.5 * u)}"/><circle class="c-chave" cx="${aberta.espelho[2]}" cy="${aberta.espelho[3]}" r="${f1(1.4 * uw)}" style="fill:var(--aco-sombra)"/><path class="c-alavanca" d="${aberta.alavanca}" style="fill:none;stroke:var(--aco);stroke-width:${f1(1.8 * uw)};stroke-linecap:round"/></g>
        <path d="${plano(Xa, 0, X0 + 0.6, 240, 2.4)}" class="o" style="fill:var(--papel-3);stroke-width:${f1(0.6 * u)}"/>
        <path d="${plano(X1 - 0.6, 0, X1 + 7, 240, 2.4)}" class="o" style="fill:var(--papel-3);stroke-width:${f1(0.6 * u)}"/>
        <path class="o n" d="M${P(Xa + 2.2, 0, 2.4).map(f1).join(" ")}V-10" style="stroke-width:${f1(0.3 * u)};opacity:.5"/>
        <path d="${plano(-400, 0, Xa, 8, 2.4)}${plano(X1 + 7, 0, X1 + 400, 8, 2.4)}" style="fill:var(--papel-3)"/>
        <path class="o n" d="M-700 ${f1(P(0, 8, 2.4)[1])}H${f1(P(Xa, 0, 2.4)[0])}M${f1(P(X1 + 7, 0, 2.4)[0])} ${f1(P(0, 8, 2.4)[1])}H1700" style="stroke-width:${f1(0.3 * u)};opacity:.6"/>
        <path d="M-700 ${f1(pe)}H1700V1700H-700Z" style="fill:color-mix(in srgb, var(--papel-2) 84%, var(--tinta))"/>
        <path d="${juntas}" style="fill:none;stroke:var(--tinta);stroke-width:${f1(0.35 * u)};opacity:.22"/>
        <path class="o n" d="M-700 ${f1(pe)}H1700" style="stroke-width:${f1(0.5 * u)}"/>
        <path d="${chao(Xa - 2, X1 + 9, 2.4, 2.35, 3)}" style="fill:var(--aco)"/>
        <path d="${plano(Xa - 2, 0, X1 + 9, 3, 2.35)}" style="fill:var(--aco-sombra)"/>
        <path d="${capacho}" style="fill:color-mix(in srgb, var(--caramelo-forte) 66%, var(--tinta))"/>
        <path d="${chao(Xc - 25, Xc + 25, 2.3, 1.98, 1.6)}" style="fill:color-mix(in srgb, var(--caramelo-forte) 86%, var(--tinta))"/>
        <path d="${plano(Xc - 30, 0, Xc + 30, 1.5, 1.94)}" style="fill:color-mix(in srgb, var(--caramelo-forte) 50%, var(--tinta))"/>
        <linearGradient id="${id}-luz" gradientUnits="userSpaceOnUse" x1="0" y1="${f1(pe - 40)}" x2="0" y2="1000"><stop offset="0" style="stop-color:#ffd9a0;stop-opacity:.55"/><stop offset="1" style="stop-color:#ffd9a0;stop-opacity:.22"/></linearGradient>
        <filter id="${id}-macia" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f1(0.9 * u)}"/></filter>
        <path class="c-luz" d="${aberta.luz}" style="fill:url(#${id}-luz);mix-blend-mode:screen;filter:url(#${id}-macia)"/>
        ${sombra(g)}`;
    },
    // a luz quente da porta pega no lado direito dele (no pelo, presa a cada parte)
    noCao(g) {
      const m = medir(g), id = `${g.id}-luzcao`;
      const faixa = `<rect x="${f1(m.W * 0.3)}" y="-80" width="${f1(m.W * 0.8)}" height="${f1(m.H + 160)}" style="fill:url(#${id});mix-blend-mode:soft-light"/>`
        + `<rect x="${f1(m.W * 0.3)}" y="-80" width="${f1(m.W * 0.8)}" height="${f1(m.H + 160)}" style="fill:url(#${id});mix-blend-mode:screen;opacity:.12"/>`;
      const luz = `<g class="c-luz-cao"><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f1(m.W * 0.35)}" y1="0" x2="${f1(m.W * 0.95)}" y2="0"><stop offset="0" style="stop-color:#ffd9a0;stop-opacity:0"/><stop offset=".6" style="stop-color:#ffd9a0;stop-opacity:.45"/><stop offset="1" style="stop-color:#ffd9a0;stop-opacity:.85"/></linearGradient>${faixa}</g>`;
      return { peleCabeca: luz, peleCorpo: luz, peleOrelha: luz };
    },
    anima(gsap, svg, g, mola) {
      const a = ator(gsap, svg, g, mola), m = this.medidas(g), sombraCao = svg.querySelector(".x-sombra");
      const q = (s) => [...svg.querySelectorAll(s)];
      const tl = gsap.timeline();
      a.inicio(tl);
      tl.add(a.respira(), 0).add(a.piscadas([0.4, 4.4, 7.1, 7.35, 9.8], 11), 0).add(a.abana("calmo", 1.6), 0);
      // a porta, redesenhada em perspectiva a cada quadro; a luz da sala passa pelo vão e chega nele
      const els = { folha: q(".c-folha, .c-folha-sombra, .c-folha-borda"), paineis: svg.querySelector(".c-paineis"), frisos: svg.querySelector(".c-frisos"),
        sombra: svg.querySelector(".c-folha-sombra"), alavanca: svg.querySelector(".c-alavanca"), espelho: svg.querySelector(".c-espelho"), chave: svg.querySelector(".c-chave"), luz: svg.querySelector(".c-luz") };
      const porta = { ang: 0, gira: 0 };
      const poe = () => {
        const p = this.porta(g, porta.ang, m);
        els.folha.forEach((e) => e.setAttribute("d", p.folha));
        els.paineis.setAttribute("d", p.paineis);
        els.frisos.setAttribute("d", p.frisos);
        els.sombra.style.opacity = p.escuro;
        // a alavanca desce quando a chave gira e a mão de dentro abre
        const [x0, y0] = p.espelho.slice(0, 2).map(Number), [x1, y1] = p.alavanca.slice(1).split("L")[1].split(" ").map(Number);
        const gr = porta.gira * 32 * RAD, dx = x1 - x0, dy = y1 - y0;
        els.alavanca.setAttribute("d", `M${f1(x0)} ${f1(y0)}L${f1(x0 + dx * Math.cos(gr) - dy * Math.sin(gr))} ${f1(y0 + dx * Math.sin(gr) + dy * Math.cos(gr))}`);
        els.espelho.setAttribute("cx", p.espelho[0]); els.espelho.setAttribute("cy", p.espelho[1]);
        els.chave.setAttribute("cx", p.espelho[2]); els.chave.setAttribute("cy", p.espelho[3]);
        els.luz.setAttribute("d", p.luz);
      };
      tl.call(() => { porta.ang = 0; porta.gira = 0; poe(); }, null, 0);
      porta.ang = 0; poe();
      const luzCao = q(".c-luz-cao");
      tl.set(luzCao, { opacity: 0 }, 0);
      // a chave gira (ele ouve: orelhas em pé, vira a cabeça para a porta), a alavanca desce e a porta abre
      a.orelhas(tl, 0.35, 0.2, 0.3, 0.25);
      tl.add(a.vira(1, 9, 0.35), 0.35);
      tl.to(porta, { gira: 1, duration: 0.18, ease: "power2.in", onUpdate: poe }, 0.55)
        .to(porta, { ang: m.ang, duration: 1.15, ease: "power2.inOut", onUpdate: poe }, 0.72)
        .to(porta, { gira: 0, duration: 0.25, ease: "power2.out", onUpdate: poe }, 1.3)
        .fromTo(luzCao, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: "power1.out" }, 0.85);
      // a luz pega nele: inclina a cabeça para a porta ("é a minha casa?"), olhos bem abertos
      a.inclina(tl, 1, 1.25, 12, 0.32);
      // reconhece: olhos apertados de alegria, língua de fora, rabo em hélice; sapateia, fica em pé e pula
      a.olhos(tl, 0.6, 1.75, 0.25);
      tl.to(a.todo, { "--ofego": 1.25, duration: 0.25 }, 1.75);
      tl.add(a.abana("helice"), 1.8);
      tl.add(a.vira(0, 0, 0.35), 1.8);
      a.orelhas(tl, 0, 0, 1.8, 0.4);
      a.sapateia(tl, 1.95, 4, 0.26, 0.22);
      const desceu = a.empina(tl, 2.85, 2);
      tl.add(a.pula(0.06, 1, sombraCao, 2), desceu);
      tl.add(a.ofego(), 4.3);
      // ciclo: feliz na porta; olha para dentro, sapateia, fica em pé de novo, ajeita as patas
      const ciclo = gsap.timeline({ repeat: -1 });
      ciclo.add(a.vira(1, 8, 0.4), 0.6).add(a.vira(0, 0, 0.45), 1.7);
      a.sapateia(ciclo, 2.3, 2, 0.22, 0.22);
      a.empina(ciclo, 3.0, 1);
      a.inclina(ciclo, 1, 5.0, 9, 0.3);
      a.ajeita(ciclo, 0, 6.3);
      a.olhos(ciclo, 0.6, 5.6, 0.3);
      ciclo.set({}, {}, 7.2);
      tl.add(ciclo, 4.8);
      return tl;
    },
  },
};
