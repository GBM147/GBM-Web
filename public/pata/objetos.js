// Objetos da jornada em tamanho real: mãos e ferramentas, desenhadas em milímetros.
// Cada peça tem a origem no ponto que importa (onde a ferramenta toca o pelo, onde a mão segura)
// e a cena escala tudo pelo cm(g): unidades da cena por centímetro, a partir do tamanho real do cão.
// O traço (sw) vem em mm; quem desenha passa o traço da cena dividido pela escala (traco()).
import * as M from "/pata/mao.js";

// altura do cão sentado, do chão ao alto da cabeça, por porte (cm)
export const ALTURA = { P: 30, M: 50, G: 75 };
export const cm = (g) => g.alt / (ALTURA[g.porte] || 50);
// escala de mm para a cena e traço da cena (unidades) em mm
export const mm = (g) => cm(g) / 10;
export const traco = (g, unidades) => unidades / mm(g);

const n = (v) => Math.round(v * 10) / 10;
const pts = (l) => l.map(([x, y]) => `${n(x)},${n(y)}`).join(" ");

// adesivo: peças (linhas grossas de ponta redonda, caminhos, círculos) com um contorno só por fora.
// Primeiro o contorno de todas (mais largo), depois o miolo por cima: as emendas internas somem.
export function adesivo(pecas, cor, sw, extra = "") {
  const fora = [], dentro = [];
  for (const p of pecas) {
    if (p.l) {
      fora.push(`<polyline points="${pts(p.l)}" style="fill:none;stroke:var(--tinta);stroke-width:${n(2 * p.r + 2 * sw)};stroke-linecap:round;stroke-linejoin:round"/>`);
      dentro.push(`<polyline points="${pts(p.l)}" style="fill:none;stroke:${p.cor || cor};stroke-width:${n(2 * p.r)};stroke-linecap:round;stroke-linejoin:round"/>`);
    } else if (p.d) {
      fora.push(`<path d="${p.d}" style="fill:var(--tinta);stroke:var(--tinta);stroke-width:${n(2 * sw)};stroke-linejoin:round"/>`);
      dentro.push(`<path d="${p.d}" style="fill:${p.cor || cor}"/>`);
    } else if (p.c) {
      const [x, y, r] = p.c;
      fora.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + sw)}" style="fill:var(--tinta)"/>`);
      dentro.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" style="fill:${p.cor || cor}"/>`);
    }
  }
  return `<g>${fora.join("")}${dentro.join("")}${extra}</g>`;
}
// risco de detalhe (vinco de dedo, reflexo), em tinta
const risco = (d, sw, cor = "var(--tinta)") => `<path d="${d}" style="fill:none;stroke:${cor};stroke-width:${n(sw)};stroke-linecap:round;stroke-linejoin:round"/>`;

// ---------- mãos ----------
// As mãos saem de um esqueleto 3D em mm (mao.js): ossos com o tamanho de uma mão adulta, poses
// calculadas antes (fora do site) para cada ferramenta e guardadas aqui como ângulos.
const giraX = (g) => { const c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180); return [[1, 0, 0], [0, c, s], [0, -s, c]]; };
const compoe = (Q, R) => R.map((col) => M.aplica(Q, col));
const base = (dist, costas, [yaw, pitch, roll]) => {
  const g3 = (v) => M.gira(M.gira(M.gira(v, [0, 1, 0], yaw), [1, 0, 0], pitch), [0, 0, 1], roll);
  return M.orienta(g3(M.unit(dist)), g3(M.unit(costas)));
};
const mistura = (chaves, t) => {
  const ks = Object.keys(chaves).map(Number).sort((a, b) => a - b);
  const x = Math.min(ks[ks.length - 1], Math.max(ks[0], t));
  let i = 0;
  while (i < ks.length - 2 && x > ks[i + 1]) i++;
  const a = ks[i], b = ks[i + 1], k = (x - a) / (b - a || 1);
  return chaves[a].map((v, j) => v + (chaves[b][j] - v) * k);
};

// ---------- ferramentas ----------
const ACO = "var(--aco)";
const traco3 = (sw, k = 1) => `stroke:var(--tinta);stroke-width:${n(sw * k)};stroke-linejoin:round;stroke-linecap:round`;

// Tesoura de tosa de 6,5" (16,5 cm) na mão direita, vista de três quartos por cima: o plano dela fica
// inclinado 38° em volta das lâminas, então as argolas viram elipses e os dedos aparecem entrando nelas.
// Pivô em (0, 0), lâminas para -x; argola do anelar em cima (lâmina fixa), do polegar embaixo (lâmina móvel).
// A origem da peça pronta é o ponto de corte, na lâmina fixa, 50 mm antes do pivô: o tufo cruza a linha y = 0 ali.
const TES = {
  inclina: -38, corte: 50, argDedo: [64, -21], argPol: [62, 22],
  R0: base([-1, 0.1, 0.3], [0.1, -0.3, -1], [-5, 10, 15]), desloca: [145.1, 2.4, -70],
  dedos: [[7, 40, 28.8, -5], [27.8, 73.6, 53, -1.2], [70, 35, 18, -4], [26.8, 73.6, 53, -14]],
  // polegar (abertura do polegar, leque, dobras) com a tesoura fechada, a 8° e a 16°
  pol: { 0: [75, 37, 1, 0], 8: [63, 40, 4, 5], 16: [57, 40, 1, 7] },
};
function arteTesoura(abre, sw) {
  const [dx, dy] = TES.argDedo, [px, py] = TES.argPol;
  const s = (k) => `style="fill:${ACO};${traco3(sw, k)}"`;
  // lâmina: dorso levemente curvo, fio reto em y = 0 (fixa embaixo da linha, móvel em cima)
  const lamina = (l) => `<path d="M3 ${5 * l}C-30 ${6.4 * l} -66 ${4.6 * l} -96 ${0.4 * l}L-96 ${-0.3 * l}C-60 ${-0.9 * l} -26 ${-1.4 * l} 3 ${-1.6 * l}Z" ${s(1)}/>`
    + `<path d="M-90 ${0.9 * l}C-60 ${1.8 * l} -28 ${2.2 * l} -4 ${2.4 * l}" style="fill:none;stroke:var(--aco-sombra);stroke-width:${n(sw * 0.9)};stroke-linecap:round"/>`;
  const haste = (l, ax, ay) => `<path d="M0 ${-3 * l}C18 ${-4 * l} 34 ${ay * 0.5} ${ax - 10} ${ay - 6 * l}L${ax - 5} ${ay + 3 * l}C34 ${ay * 0.4 + 6 * l} 18 ${4 * l} 0 ${4 * l}Z" ${s(1)}/>`;
  const argola = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${s(1)}/><ellipse cx="${x}" cy="${y}" rx="${rx - 3}" ry="${ry - 3}" style="fill:var(--borracha);${traco3(sw, 0.6)}"/>`;
  const apoio = `<path d="M${dx + 8} ${dy - 7}C${dx + 18} ${dy - 14} ${dx + 24} ${dy - 24} ${dx + 20} ${dy - 31}" style="fill:none;stroke:var(--tinta);stroke-width:${n(5 + sw * 2)};stroke-linecap:round"/>`
    + `<path d="M${dx + 8} ${dy - 7}C${dx + 18} ${dy - 14} ${dx + 24} ${dy - 24} ${dx + 20} ${dy - 31}" style="fill:none;stroke:${ACO};stroke-width:5;stroke-linecap:round"/>`;
  const fixa = `<g class="t-fixa">${apoio}${lamina(1)}${haste(-1, dx, dy)}${argola(dx, dy, 11.5, 11.5)}</g>`;
  const movel = `<g class="t-movel" transform="rotate(${n(abre)})">${lamina(-1)}${haste(1, px, py)}${argola(px, py, 12.5, 11)}`
    + `<circle r="4.4" style="fill:var(--aco-sombra);${traco3(sw, 0.8)}"/><path d="M-2.6 -1.6L2.6 1.6" style="${traco3(sw, 0.6)}"/></g>`;
  return fixa + movel;
}
// a tesoura na mão, aberta "abre" graus (0 fechada, 16 bem aberta); antebraco: direção do braço na peça
export function tesoura(sw, abre = 0, { antebraco = [1, -0.55, -0.25] } = {}) {
  const [a, l, m, q] = mistura(TES.pol, abre);
  const pose = { dedos: TES.dedos, polegar: M.polegar(a, l, [m, q]) };
  const Q = giraX(TES.inclina), R = compoe(Q, TES.R0), desloca = M.aplica(Q, TES.desloca);
  const { corpos } = M.partes(pose, R, { desloca, antebraco, corta: { o: [0, 0, 0], n: M.aplica(Q, [0, 0, 1]) } });
  const c = Math.cos(TES.inclina * Math.PI / 180).toFixed(3);
  return `<g transform="translate(${TES.corte} 0)">${M.desenha(corpos, { sw, extras: [{ prof: 0, svg: `<g transform="matrix(1 0 0 ${c} 0 0)">${arteTesoura(abre, sw)}</g>` }] })}</g>`;
}

// Pente de aço de 19 cm na mão esquerda, em pinça na ponta: polegar na face da frente, indicador e médio atrás.
// Vista de cima (o plano do pente inclinado 25°). Lombada em cima (y < 0), dentes para +y; a mão segura em x ≈ 16.
// Origem: a ponta dos dentes no meio da parte livre (x = 110). Devolve a mão com a lombada e os dentes perto da mão
// ("mao") e os dentes da parte livre à parte ("dentes"), para a cena esconder o que entra no pelo.
const PEN = {
  inclina: -25, origem: [110, 25.5], desloca: [4.2, -84.6, -103.3],
  R0: base([1, 0.8, 0.2], [-0.4, -0.7, -0.6], [0, 30, 30]),
  pose: { dedos: [[38, 45, 25, 0], [22.8, 55.2, 39.7, 13.2], [50, 70, 40, -4], [55, 75, 40, -9]], pol: [81, 29, 1, 0] },
};
function dentesPente(sw, de, ate) {
  let d = "";
  for (let x = 6; x <= 186; x += x < 96 ? 3.2 : 4.6) if (x >= de && x < ate) d += `M${n(x)} 0V${x < 96 ? 25 : 26}`;
  return d ? `<path d="${d}" style="stroke:var(--tinta);stroke-width:${n(1.5 + 2 * sw)};stroke-linecap:round"/><path d="${d}" style="stroke:${ACO};stroke-width:1.5;stroke-linecap:round"/>` : "";
}
export function pente(sw, { antebraco = [-0.8, -1, -0.3] } = {}) {
  const P = PEN.pose, Q = giraX(PEN.inclina), R = compoe(Q, PEN.R0), desloca = M.aplica(Q, PEN.desloca);
  const pose = { dedos: P.dedos, polegar: M.polegar(P.pol[0], P.pol[1], [P.pol[2], P.pol[3]]) };
  const { corpos } = M.partes(pose, R, { desloca, lado: -1, antebraco, corta: { o: [0, 0, 0], n: M.aplica(Q, [0, 0, 1]) } });
  const c = Math.cos(PEN.inclina * Math.PI / 180).toFixed(3), achata = (x) => `<g transform="matrix(1 0 0 ${c} 0 0)">${x}</g>`;
  const lombada = `<path d="M2 -7H188Q192 -7 192 -3V1H-2V-3Q-2 -7 2 -7Z" style="fill:${ACO};${traco3(sw)}"/><path d="M8 -4.6H182" style="stroke:var(--papel-3);stroke-width:${n(sw * 0.8)};stroke-linecap:round"/>`;
  const [ox, oy] = PEN.origem, volta = `translate(${-ox} ${n(-oy * c)})`;
  return {
    mao: `<g transform="${volta}">${M.desenha(corpos, { sw, extras: [{ prof: 0, svg: achata(dentesPente(sw, 0, 44) + lombada) }] })}</g>`,
    dentes: `<g transform="${volta}">${achata(dentesPente(sw, 44, 999))}</g>`,
  };
}

// Alicate de unha (tipo tesoura, 13 cm) na mão direita, vista pela palma: os dedos fecham nos cabos, o polegar por cima.
// Mordente para cima com o corte na ponta, na origem; o pivô em (0, 30); as metades (a, b) abrem girando nele.
const ALI = {
  dedos: [[64, 78, 56.2, 2], [80, 80, 57.6, 0], [76, 78, 56.2, -2], [54, 72, 51.8, -5]], pol: [3, 79, 50, 40],
  cabo: { o: [72, 0, -25], w: [0.1, 1, 0] }, pega: 100,
};
export function alicate(sw, { antebraco = [1, 0.25, -0.3], cotovelo = [0.4, 1, -0.3] } = {}) {
  const R = M.orienta([-1, 0, 0], [0, 0, 1]);
  const pose = { dedos: ALI.dedos, polegar: M.polegar(ALI.pol[0], ALI.pol[1], [ALI.pol[2], ALI.pol[3]]) };
  // o cabo (eixo da pegada) na tela: o alicate desenhado em pé é girado e posto nele
  const o = M.aplica(R, ALI.cabo.o), w = M.unit(M.aplica(R, ALI.cabo.w));
  const giro = Math.atan2(-w[0], -w[1]) * 180 / Math.PI;
  const desloca = M.vezes([o[0] + w[0] * ALI.pega, o[1] + w[1] * ALI.pega, 0], -1);
  const { corpos } = M.partes(pose, R, { desloca, antebraco, cotovelo });
  const metade = (k) => `<g class="t-al" data-k="${k}">${adesivo([
    { d: `M${2 * k} -2Q${-14 * k} -2 ${-14 * k} 14Q${-14 * k} 26 ${-6 * k} 32L${6 * k} 32Q${1 * k} 22 ${4 * k} 12Q${6 * k} 4 ${2 * k} -2Z` },
    { d: `M${-6 * k} 28L${-16 * k} 72Q${-20 * k} 120 ${-13 * k} 152L${-3 * k} 152Q${-7 * k} 112 ${0 * k} 72L${5 * k} 30Z`, cor: "var(--caramelo)" },
  ], ACO, sw)}</g>`;
  const arte = `<g transform="rotate(${n(-giro)})">${metade(-1)}${metade(1)}<circle cy="30" r="3.4" style="fill:var(--tinta)"/></g>`;
  return M.desenha(corpos, { sw, extras: [{ prof: o[2], svg: arte }] });
}

// Mão esquerda que segura a perninha logo acima da pata, para cortar as unhas: palma por trás da perna, os dedos
// fechando na frente dela e o polegar por cima dos dedos. A pata fica solta embaixo da mão, com as unhas à vista.
// Origem: o eixo da perna na altura da pegada; r = raio da perna (mm). Devolve { atras, frente } (a perna fica entre as duas).
const SEG = {
  dist: [1, 0.08, 0], costas: [0, 0, 1], antebraco: [-0.8, 0.55, 0.25], cotovelo: [-0.32, 1, -0.2],
  9: { dedos: [[86, 86, 61.9, 3], [96, 88, 63.4, 0], [88, 90, 64.8, -3], [58, 84, 60.5, -6]], pol: [52, 81, 60, 60], o: [70, 0, -21] },
  13: { dedos: [[78, 74, 53.3, 3], [86, 78, 56.2, 0], [78, 78, 56.2, -3], [50, 72, 51.8, -6]], pol: [57, 75, 51, 42], o: [70, 0, -25] },
  18: { dedos: [[68, 64, 46.1, 3], [76, 66, 47.5, 0], [68, 66, 47.5, -3], [42, 62, 44.6, -6]], pol: [71, 59, 5, 57], o: [70, 0, -30] },
  24: { dedos: [[58, 54, 38.9, 3], [68, 54, 38.9, 0], [60, 56, 40.3, -3], [36, 52, 37.4, -6]], pol: [68, 73, 35, 33], o: [70, 0, -36] },
};
export function segura(sw, r = 13, { antebraco = SEG.antebraco, cotovelo = SEG.cotovelo } = {}) {
  const k = r < 11 ? 9 : r < 15.5 ? 13 : r < 21 ? 18 : 24, P = SEG[k];
  const R = M.orienta(SEG.dist, SEG.costas), lado = -1;
  const desloca = M.vezes(M.aplica(R, [P.o[0], P.o[1] * lado, P.o[2]]), -1);
  const pose = { dedos: P.dedos, polegar: M.polegar(P.pol[0], P.pol[1], [P.pol[2], P.pol[3]]) };
  const { corpos } = M.partes(pose, R, { lado, desloca, antebraco, cotovelo, corta: { o: [0, 0, 0], n: [0, 0, 1] } });
  return M.desenha(corpos, { sw, camadas: true });
}
// distância (mm) do eixo da pegada até a beirada de baixo da mão (o dedo mínimo)
export const SEGURA_BAIXO = 44;

// Ducha de banho (chuveirinho de pet shop) na mão direita: cabo de 16 cm (Ø 26 mm) e crivo redondo de 8 cm
// na ponta, do lado do polegar. O braço vem da direita, por cima; o crivo aponta para baixo e para a esquerda,
// virado um pouco para nós (vemos os furinhos). Origem: o centro do crivo, de onde sai a água.
// Devolve o desenho, onde a mangueira entra no cabo (cauda, mm) e a direção da água na tela (jato).
const DUC = { ex: [-0.75, 0.45, -0.35], rola: 15, d: [1, -0.35, -0.4], o: [72, 0, -25], w: [0.1, 1, 0] };
export function ducha(sw, dd = DUC.d) {
  const ex = M.unit(DUC.ex), ref = M.unit(M.vetorial(ex, [0, -1, 0])), R = M.orienta(ex, M.gira(ref, ex, DUC.rola));
  const w = M.unit(DUC.w), o = DUC.o, d = M.unit(dd);
  const centro = M.soma(M.soma(o, M.vezes(w, 112)), M.vezes(d, 4)), dn = M.unit(M.aplica(R, d));
  const desloca = M.vezes(M.soma(M.aplica(R, centro), M.vezes(dn, 9)), -1);
  const tela = (p) => M.soma(M.aplica(R, p), desloca);
  const pose = { dedos: ALI.dedos, polegar: M.polegar(ALI.pol[0], ALI.pol[1], [ALI.pol[2], ALI.pol[3]]) };
  const { corpos } = M.partes(pose, R, { desloca, antebraco: M.vezes(ex, -1) });
  const cabo = (a, b, r, cor = ACO) => `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" style="stroke:var(--tinta);stroke-width:${n(2 * r + 2 * sw)};stroke-linecap:round"/>`
    + `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" style="stroke:${cor};stroke-width:${n(2 * r)};stroke-linecap:round"/>`;
  const A = tela(M.soma(o, M.vezes(w, -80))), O = tela(o), B = tela(M.soma(o, M.vezes(w, 78))), H = tela(centro);
  // crivo: um disco de 8 cm e 18 mm de espessura, visto com a normal dn (elipses das duas faces e a lateral entre elas)
  const R0 = 40, ang = Math.atan2(dn[1], dn[0]) * 180 / Math.PI, ry = R0 * Math.max(0.08, Math.abs(dn[2]));
  const face = (c, cor, k = 1, raio = R0) => `<ellipse cx="${n(c[0])}" cy="${n(c[1])}" rx="${n(raio * Math.max(0.08, Math.abs(dn[2])))}" ry="${raio}" transform="rotate(${n(ang)} ${n(c[0])} ${n(c[1])})" style="fill:${cor};${traco3(sw, k)}"/>`;
  const tras = M.soma(H, M.vezes(dn, -9)), frente = M.soma(H, M.vezes(dn, 9));
  const px = -Math.sin(ang * Math.PI / 180) * R0, py = Math.cos(ang * Math.PI / 180) * R0;
  const lateral = `<path d="M${n(tras[0] + px)} ${n(tras[1] + py)}L${n(frente[0] + px)} ${n(frente[1] + py)}L${n(frente[0] - px)} ${n(frente[1] - py)}L${n(tras[0] - px)} ${n(tras[1] - py)}Z" style="fill:var(--aco-sombra)"/>`
    + `<path d="M${n(tras[0] + px)} ${n(tras[1] + py)}L${n(frente[0] + px)} ${n(frente[1] + py)}M${n(frente[0] - px)} ${n(frente[1] - py)}L${n(tras[0] - px)} ${n(tras[1] - py)}" style="fill:none;${traco3(sw)}"/>`;
  // vemos a face de onde sai a água (com os furinhos) só quando ela vira para nós; senão, as costas abauladas
  const veFace = dn[2] < 0, perto = veFace ? frente : tras, longe = veFace ? tras : frente;
  const furos = veFace ? [0, 60, 120, 180, 240, 300].map((a) => {
    const c = Math.cos(a * Math.PI / 180) * 16, s2 = Math.sin(a * Math.PI / 180) * 16 * Math.abs(dn[2]);
    const t = ang * Math.PI / 180, x = perto[0] + s2 * Math.cos(t) - c * Math.sin(t), y = perto[1] + s2 * Math.sin(t) + c * Math.cos(t);
    return `<circle cx="${n(x)}" cy="${n(y)}" r="2.2" style="fill:var(--tinta)"/>`;
  }).join("") : "";
  const cabeca = face(longe, "var(--aco-sombra)") + lateral + face(perto, ACO) + (veFace ? face(perto, "var(--aco-sombra)", 0.6, 22) + furos : face(perto, "var(--papel-3)", 0, 14).replace(/stroke-width:[^;"]*/, "stroke-width:0"));
  const extras = [
    { prof: (A[2] + O[2]) / 2, svg: cabo(A, O, 13) + cabo(A, M.soma(A, M.vezes(M.unit(M.menos(A, O)), 10)), 11, "var(--borracha)") },
    { prof: (B[2] + O[2]) / 2 - 2, svg: cabo(O, B, 13) + cabo(B, H, 9) },
    { prof: H[2], svg: cabeca },
  ];
  const cauda = M.soma(A, M.vezes(M.unit(M.menos(A, O)), 16)), L = Math.hypot(dn[0], dn[1]) || 1;
  return { svg: M.desenha(corpos, { sw, extras }), cauda: [n(cauda[0]), n(cauda[1])], saida: M.unit(M.menos(A, O)).slice(0, 2), jato: [dn[0] / L, dn[1] / L] };
}

// Mão esquerda espalhando o xampu, as costas da mão para nós: "topo" espalmada no alto da cabeça, os dedos
// abertos e um pouco curvos por cima da testa; "pontas" com a ponta dos dedos (cabeça pequena, a mão é maior que
// ela); "peito" espalmada no peito. Origem: o meio dos dedos (ou o meio das pontas), o que encosta no pelo.
const ESF = {
  topo: { dist: [0.95, 0.3, -0.1], costas: [0.15, -0.35, -0.92], dedos: [[14, 20, 8, 9], [12, 18, 8, 1], [14, 20, 8, -6], [17, 22, 10, -13]], pol: [10, 30, 10, 10], antebraco: [-0.92, -0.38, 0.1] },
  pontas: { dist: [0.6, 0.8, 0.1], costas: [0.1, -0.5, -0.86], dedos: [[25, 28, 12, 10], [22, 26, 12, 2], [25, 28, 12, -6], [28, 30, 14, -13]], pol: [15, 35, 15, 10], antebraco: [-0.8, -0.6, 0.1], pontas: true },
  peito: { dist: [0.55, 0.82, 0.1], costas: [0.15, -0.25, -0.95], dedos: [[12, 16, 8, 8], [10, 14, 8, 1], [12, 16, 8, -6], [15, 18, 10, -12]], pol: [12, 32, 10, 10], antebraco: [-0.85, -0.5, 0.15] },
};
export function esfrega(sw, tipo = "topo") {
  const P = ESF[tipo], R = M.orienta(M.unit(P.dist), M.unit(P.costas)), lado = -1;
  const pose = { dedos: P.dedos, polegar: M.polegar(P.pol[0], P.pol[1], [P.pol[2], P.pol[3]]) };
  const { esqueleto: e, tela } = M.partes(pose, R, { lado });
  const meio = e.dedos.slice(0, 3).map((dd) => tela(P.pontas ? dd.pts[3] : M.vezes(M.soma(dd.pts[1], dd.pts[2]), 0.5)));
  const c = M.vezes(meio.reduce((t, p) => M.soma(t, p), [0, 0, 0]), -1 / meio.length);
  const { corpos } = M.partes(pose, R, { lado, desloca: c, antebraco: P.antebraco });
  return M.desenha(corpos, { sw });
}

// Bico do soprador (secador de pet shop) na mão direita: um cone de plástico de 21 cm, de 5 cm de diâmetro na mão
// a 3 cm na ponta, na ponta da mangueira sanfonada. A mão fecha em volta do bico com as costas para cima; o braço vem
// da direita. Origem: a ponta, de onde sai o ar. Devolve o desenho, onde a mangueira entra (cauda, mm), a direção
// dela saindo do bico (saida) e a direção do ar na tela (sopro).
const SOP = { ponta: [-0.9, 0.2, 0.4], costas: [-0.2, -0.9, -0.3], antebraco: [0.75, -0.55, 0.35], o: [70, 0, -36],
  dedos: [[58, 54, 38.9, 3], [68, 54, 38.9, 0], [60, 56, 40.3, -3], [36, 52, 37.4, -6]], pol: [68, 73, 35, 33] };
export function soprador(sw) {
  const y = M.unit(M.vezes(SOP.ponta, -1)), z0 = M.unit(SOP.costas), z = M.unit(M.menos(z0, M.vezes(y, M.escalar(z0, y))));
  const R = M.orienta(M.vetorial(y, z), z), o = SOP.o;
  const local = (yy) => M.aplica(R, [o[0], yy, o[2]]);
  const ponta0 = local(-150), desloca = M.vezes(ponta0, -1);
  const pose = { dedos: SOP.dedos, polegar: M.polegar(SOP.pol[0], SOP.pol[1], [SOP.pol[2], SOP.pol[3]]) };
  const { corpos, tela } = M.partes(pose, R, { desloca, antebraco: SOP.antebraco });
  const P = (yy) => tela([o[0], yy, o[2]]);
  const ponta = P(-150), meio = P(-40), mao = P(0), tras = P(60);
  // trecho do cone entre a e b, raios ra e rb (mm), com contorno
  const seg = (a, b, ra, rb, cor) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    return `<path d="M${n(a[0] + nx * ra)} ${n(a[1] + ny * ra)}L${n(b[0] + nx * rb)} ${n(b[1] + ny * rb)}L${n(b[0] - nx * rb)} ${n(b[1] - ny * rb)}L${n(a[0] - nx * ra)} ${n(a[1] - ny * ra)}Z" style="fill:${cor};${traco3(sw)}"/>`;
  };
  const anel = (c, r, cor) => `<circle cx="${n(c[0])}" cy="${n(c[1])}" r="${n(r)}" style="fill:${cor};${traco3(sw)}"/>`;
  const extras = [
    { prof: (tras[2] + mao[2]) / 2, svg: seg(tras, mao, 27, 25, "var(--caramelo)") + anel(tras, 27, "var(--borracha)") },
    { prof: (ponta[2] + meio[2]) / 2 - 3, svg: seg(mao, meio, 25, 21, "var(--caramelo)") + seg(meio, ponta, 21, 15, "var(--caramelo)")
      + `<path d="M${n(meio[0])} ${n(meio[1] - 14)}L${n(ponta[0] + 4)} ${n(ponta[1] - 9)}" style="fill:none;stroke:var(--papel-3);stroke-width:${n(sw * 1.4)};stroke-linecap:round;opacity:.7"/>`
      + anel(ponta, 15, "var(--tinta)") },
  ];
  const un = (v) => { const L = Math.hypot(v[0], v[1]) || 1; return [n(v[0] / L * 1000) / 1000, n(v[1] / L * 1000) / 1000]; };
  return { svg: M.desenha(corpos, { sw, extras }), cauda: [n(tras[0]), n(tras[1])], saida: un(M.menos(tras, mao)), sopro: un(M.menos(ponta, mao)) };
}

// Laço na pinça: a mão segura a alça de fora do laço entre o polegar (na frente) e o indicador (atrás), os outros
// dedos dobrados por trás. O braço vem da direita e de baixo (esquerda: espelhada, vem da esquerda). Origem: a pinça,
// onde a ponta do polegar aperta a alça; "arte" é o laço já posto em volta dessa origem (mm), entre o polegar e o indicador.
const PIN = {
  dist: [-0.9, -0.3, 0.3], costas: [0.1, -0.9, -0.4], p0: [86, 34, -24], antebraco: [0.85, 0.5, -0.1], cotovelo: [0.35, 1, -0.2],
  dedos: [[29, 100, 72, 25], [52, 66, 40, 2], [60, 72, 46, -4], [66, 74, 48, -9]], pol: [0, 38, 18, 80],
};
const espelha = (R) => R.map((c, i) => (i === 1 ? [c[0], -c[1], -c[2]] : [-c[0], c[1], c[2]]));
const fx = (v) => [-v[0], v[1], v[2]];
export function pinca(sw, arte = "", { esquerda = false } = {}) {
  let R = M.orienta(M.unit(PIN.dist), M.unit(PIN.costas)), lado = 1, antebraco = PIN.antebraco, cotovelo = PIN.cotovelo;
  if (esquerda) { R = espelha(R); lado = -1; antebraco = fx(antebraco); cotovelo = fx(cotovelo); }
  const desloca = M.vezes(M.aplica(R, [PIN.p0[0], PIN.p0[1] * lado, PIN.p0[2]]), -1);
  const pose = { dedos: PIN.dedos, polegar: M.polegar(PIN.pol[0], PIN.pol[1], [PIN.pol[2], PIN.pol[3]]) };
  const { corpos } = M.partes(pose, R, { lado, desloca, antebraco, cotovelo, corta: { o: [0, 0, 0], n: [0, 0, 1] } });
  return M.desenha(corpos, { sw, extras: [{ prof: 0, svg: arte }] });
}

// Colônia de pet (frasco de 120 mL, 11 cm, Ø 44 mm, com válvula de apertar) na mão direita: os dedos em volta do
// frasco, o polegar no botão; o braço vem da direita. O furinho do bico fica do lado esquerdo do botão.
// Origem: o furinho. Devolve o desenho e a direção da névoa na tela (jato); "aperta": o botão afundado (mm).
const PF = { dedos: [[58, 58, 41.8, 2], [70, 58, 41.8, 0], [64, 58, 41.8, -2], [44, 52, 37.4, -5]], pol: [1, 63, 32, 74], o: [70, 0, -34], w: [0.08, 1, 0], r: 22,
  topo: [-0.3, -0.95, 0], costas: [0.3, 0, 0.95], antebraco: [0.9, 0.4, -0.2], cotovelo: [0.35, 1, -0.2] };
export function perfume(sw, aperta = 0) {
  const y = M.unit(PF.topo), z0 = M.unit(PF.costas), z = M.unit(M.menos(z0, M.vezes(y, M.escalar(z0, y))));
  const R = M.orienta(M.vetorial(y, z), z), w = M.unit(PF.w), o = PF.o;
  const em = (k) => M.aplica(R, M.soma(o, M.vezes(w, k)));
  const W = M.unit(M.aplica(R, w)), L = Math.hypot(W[0], W[1]) || 1, u = [W[0] / L, W[1] / L];
  // "fr": de lado, para a esquerda (para onde o bico aponta)
  const fr = u[1] < 0 ? [u[1], -u[0]] : [-u[1], u[0]], bico = em(52);
  const desloca = M.vezes([bico[0] + fr[0] * 10, bico[1] + fr[1] * 10, bico[2]], -1);
  const T = (k, b = 0) => { const p = em(k); return [p[0] + fr[0] * b + desloca[0], p[1] + fr[1] * b + desloca[1]]; };
  const poli = (l) => "M" + l.map(([k, b]) => T(k, b).map(n).join(" ")).join("L") + "Z";
  const pose = { dedos: PF.dedos, polegar: M.polegar(PF.pol[0], PF.pol[1], [PF.pol[2], PF.pol[3]]) };
  const c = M.soma(M.aplica(R, o), desloca);
  const { corpos } = M.partes(pose, R, { desloca, antebraco: PF.antebraco, cotovelo: PF.cotovelo, corta: { o: c, n: [0, 0, 1] } });
  const r = PF.r, s = (d, cor, k = 1) => `<path d="${d}" style="fill:${cor};${traco3(sw, k)}"/>`;
  const corpo = poli([[-50, r - 3], [-53, r - 8], [-53, -r + 8], [-50, -r + 3], [30, -r], [36, -r + 6], [38, -10], [38, 10], [36, r - 6], [30, r]]);
  const rotulo = poli([[-30, r], [18, r], [18, -r], [-30, -r]]);
  const reflexo = `<path d="M${T(-40, -r + 6).map(n).join(" ")}L${T(26, -r + 6).map(n).join(" ")}" style="fill:none;stroke:var(--papel-3);stroke-width:${n(sw * 1.3)};stroke-linecap:round;opacity:.55"/>`;
  const gola = poli([[37, 9], [45, 9], [45, -9], [37, -9]]);
  const botao = poli([[45 - aperta, 10], [58 - aperta, 10], [58 - aperta, -10], [45 - aperta, -10]]);
  const furo = T(52 - aperta, 10);
  const frasco = s(corpo, "var(--caramelo)") + `<path d="${rotulo}" style="fill:var(--papel-3)"/>` + s(corpo, "none") + reflexo
    + s(gola, "var(--aco-sombra)") + s(botao, "var(--borracha)") + `<circle cx="${n(furo[0])}" cy="${n(furo[1])}" r="2.4" style="fill:var(--tinta)"/>`;
  return { svg: M.desenha(corpos, { sw, extras: [{ prof: 0, svg: frasco }] }), jato: [n(fr[0] * 1000) / 1000, n(fr[1] * 1000) / 1000] };
}

// frasco de xampu de 1 L com válvula (de pé, base na origem)
export function xampu(sw, cor = "var(--caramelo)", rotulo = "var(--papel-3)") {
  return adesivo([
    { d: "M-44 0Q-48 0 -48 -8V-176Q-48 -196 -26 -200H26Q48 -196 48 -176V-8Q48 0 44 0Z" },
    { d: "M-12 -200H12V-232H-12Z", cor: "var(--tinta)" },
    { d: "M-8 -232H8V-252H40V-240H8V-236Q8 -232 4 -232Z", cor: "var(--tinta)" },
  ], cor, sw, `<path d="M-48 -140H48V-70H-48Z" style="fill:${rotulo}"/>` + risco("M-48 -140H48M-48 -70H48", sw) + risco("M-30 -118H18M-30 -100H6", sw * 1.6, "var(--tinta)"));
}
