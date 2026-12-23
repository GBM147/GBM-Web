// Propaganda da GBM Web: um zoom só, que segue o caminho do cliente dentro do site de um pet shop.
// Cada toque num botão abre um círculo, e a câmera entra nele: é a cena seguinte. A última volta para a primeira.
import { $, $$, L, CX, CY, RAIO, el, f1, defs, gsap, de0a1, passa } from "./base.js";
import { CENAS } from "./cenas.js";

const R = await (await fetch("roteiro.json")).json();
const T = R.tempos, FIM = R.fim, N = R.cenas.length;
if (!T) throw new Error("faltam os tempos: rode som.py antes");
await document.fonts.ready;
await Promise.all(["800 76px 'Bricolage Grotesque'", "600 76px Unbounded", "800 76px Unbounded", "700 40px Manrope"].map((f) => document.fonts.load(f)));

/* ---------- câmera ---------- */
const mundo = $("#mundo"), legendas = $("#legendas");
const cenas = R.cenas.map(({ id }, i) => {
  const c = { id, e: T[id], ...CENAS[id]() };
  c.janela = el("circle", { cx: CX, cy: CY, r: RAIO });
  defs.append(el("clipPath", { id: `porta-${i}` }, [c.janela]));
  c.dentro = el("g", {}, [c.c]);
  c.camada = el("g", { "data-cena": id }, [c.dentro]);
  // o contorno do círculo, para a porta se destacar do botão
  c.aro = el("circle", { style: "fill:none;stroke:#fff;stroke-width:12" });
  mundo.append(c.camada);
  c.pronto?.();
  return c;
});
// distância entre as cenas em "vezes" (logaritmo): com ela o zoom anda em velocidade uniforme
const passo = cenas.map((c) => Math.log(1 / c.alvo.s)), soma = [0];
passo.forEach((p, i) => { soma[i + 1] = soma[i] + p; });
const EMPURRA = 0.045;
const pontos = [];
cenas.forEach((c, i) => pontos.push([i ? c.e.chega : 0, soma[i] + (i ? -EMPURRA : 0)], [c.e.sai, soma[i] + EMPURRA]));
pontos.push([FIM, soma[N]], [FIM + cenas[0].e.sai, soma[N] + EMPURRA]);
function zoomEm(t) {
  let i = 0;
  while (i < pontos.length - 2 && t >= pontos[i + 1][0]) i += 1;
  const [t0, g0] = pontos[i], [t1, g1] = pontos[i + 1], h = t1 - t0, x = de0a1(t, t0, h);
  if (i % 2 === 0) return g0 + (g1 - g0) * x;
  // no mergulho, começa e termina na velocidade das paradas
  const v = (a) => ((pontos[a + 1][1] - pontos[a][1]) / (pontos[a + 1][0] - pontos[a][0])) * h, x3 = x * x * x;
  return g0 + (g1 - g0) * x3 * (10 + x * (-15 + 6 * x)) + v(i - 1) * (x3 * (-6 + x * (8 - 3 * x)) + x) + v(i + 1) * x3 * (-4 + x * (7 - 3 * x));
}
const junta = ([a, b, c], [d, e, f]) => [a * d, a * e + b, a * f + c]; // aplica [d, e, f] e depois [a, b, c]
const matriz = ([a, b, c]) => `matrix(${a} 0 0 ${a} ${b} ${c})`;
function camera(t) {
  const G = Math.min(zoomEm(t), soma[N] - 1e-9);
  let k = 0;
  while (k < N - 1 && G >= soma[k + 1]) k += 1;
  const c = cenas[k], f = (G - soma[k]) / passo[k], { x, y, s } = c.alvo;
  const Fx = (x - s * CX) / (1 - s), Fy = (y - s * CY) / (1 - s), z = s ** -f, M = [z, Fx - z * Fx, Fy - z * Fy];
  c.cada(t, c.e);
  c.dentro.removeAttribute("clip-path");
  c.camada.setAttribute("transform", matriz(M));
  c.camada.style.opacity = "";
  const pilha = [c.camada];
  const p = c.porta ? c.porta(t, c.e) : { ...c.alvo, abre: passa(de0a1(t, c.e.sai, 0.24), 1.1) };
  if (p.abre > 0.01) {
    const n = cenas[(k + 1) % N], m = junta(M, [p.s, p.x - p.s * CX, p.y - p.s * CY]);
    n.cada(k === N - 1 ? 0 : t, n.e);
    n.janela.setAttribute("r", f1(RAIO * p.abre));
    n.dentro.setAttribute("clip-path", `url(#porta-${(k + 1) % N})`);
    n.camada.setAttribute("transform", matriz(m));
    pilha.push(n.camada);
    const perto = 1 - de0a1(m[0], 0.42, 0.4);
    if (perto > 0) {
      n.aro.setAttribute("transform", matriz(M));
      for (const [a, v] of [["cx", p.x], ["cy", p.y], ["r", p.s * RAIO * p.abre]]) n.aro.setAttribute(a, f1(v));
      n.aro.style.strokeWidth = c.capa ? 7 : 12;
      n.aro.style.opacity = perto;
      pilha.push(n.aro);
      if (c.capa) { const [a, b] = c.capaEm(t, c.e); c.capa.setAttribute("transform", matriz(junta(M, [1, a, b]))); c.capa.style.opacity = perto; pilha.push(c.capa); }
    }
  }
  mundo.replaceChildren(...pilha);
  return { cena: c.id, zoom: z };
}

/* ---------- legendas ---------- */
// cada linha tem a própria caixa; "*" na frente é a linha de destaque e "|" abre uma tela nova
const CORES = { tinta: ["#2a1f35", "#fbf8f2"], papel: ["#fbf8f2", "#2a1f35"], caramelo: ["#d57a2b", "#2a1f35"] };
const TEMA = { recados: ["tinta", "caramelo"], site: ["tinta", "papel"], agenda: ["tinta", "caramelo"], preco: ["papel", "caramelo"], pedido: ["papel", "caramelo"], marca: ["tinta", "papel"] };
const linhas = [], comecos = R.cenas.flatMap((c) => T[c.id].falas.map((f) => f[0]));
let ordem = 0;
for (const c of R.cenas) c.falas.forEach((fala, i) => {
  const [de, ate] = T[c.id].falas[i], telas = [], proxima = comecos[(ordem += 1)] ?? Infinity;
  (fala.legenda || []).forEach(([em, texto]) => { if (!telas.length || texto.startsWith("|")) telas.push([]); telas.at(-1).push([de + em * (ate - de), texto.replace("|", "")]); });
  telas.forEach((tela, j) => tela.forEach(([em, texto], k) => {
    const [fundo, cor] = CORES[TEMA[c.id][texto.startsWith("*") ? 1 : 0]], alt = 106;
    const t = el("text", { "font-size": 80, style: `fill:${cor}` });
    t.textContent = texto.replace("*", "");
    const dentro = el("g", { class: "leg" }, [t]), fora = el("g", {}, [dentro]);
    legendas.append(fora);
    let b = t.getBBox();
    if (b.width > 890) { t.setAttribute("font-size", f1((80 * 890) / b.width)); b = t.getBBox(); }
    dentro.prepend(el("rect", { x: -28, y: -alt * 0.72, width: b.width + 56, height: alt, rx: 26, style: `fill:${fundo}` }));
    dentro.setAttribute("transform", `translate(${f1(-b.width / 2)} ${f1(alt * 0.22)})`);
    // cada tela sai antes de a próxima entrar, mesmo quando a frase atravessa o mergulho; a última fica um pouco depois da voz
    const fim = telas[j + 1] ? telas[j + 1][0][0] - 0.2 : Math.min(ate + 0.23, proxima - 0.2, T[c.id].sai - 0.02);
    linhas.push({ fora, y: R.legendaY + alt / 2 + k * (alt + 6), de: em, ate: fim });
  }));
});
function legendar(t) {
  for (const l of linhas) {
    const e = de0a1(t, l.de - 0.08, 0.24), s = de0a1(t, l.ate, 0.12);
    l.fora.style.display = e > 0 && s < 1 ? "" : "none";
    l.fora.style.opacity = Math.min(1, e * 2.5) * (1 - s);
    l.fora.setAttribute("transform", `translate(${CX} ${f1(l.y + (1 - e) * 26 - s * 14)}) scale(${(0.84 + 0.16 * passa(e, 2) - s * 0.05).toFixed(4)})`);
  }
}

/* ---------- atuação dos cães (as mesmas ações do site) ---------- */
const mestre = gsap.timeline({ paused: true }), abertura = gsap.timeline({ paused: true });
cenas.forEach((c, i) => c.atua?.(i ? mestre : abertura, c.e));

/* ---------- um quadro do filme ---------- */
function quadro(t) {
  t = Math.min(Math.max(t, 0), FIM);
  mestre.time(t);
  // no fim, a primeira cena reaparece parada no quadro zero, para o vídeo repetir sem corte
  abertura.time(t < cenas[1].e.chega + 0.5 ? t : 0);
  camera(t);
  legendar(t);
}
window.filme = { quadro, camera, FIM, T, R, cenas, soma, pontos };
quadro(0);
document.documentElement.dataset.pronto = "1";
