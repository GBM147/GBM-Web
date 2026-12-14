// Mão (de pele, com unhas e vincos) desenhada a partir de um esqueleto 3D simples: cada osso é um tronco de cone
// (duas esferas), a palma é a casca de algumas esferas. Projeção ortográfica; as peças são
// pintadas de trás para a frente, com o contorno de adesivo por fora, um lado na sombra e a
// linha fina só onde uma peça passa na frente de outra (as juntas ficam lisas).
// Unidades em mm. Eixos da mão direita: x para os dedos, z para as costas da mão, y = z × x
// (lado do polegar). Eixos da tela: X para a direita, Y para baixo, Z para longe de quem vê.

const RAD = Math.PI / 180;
export const soma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const menos = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vezes = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const escalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vetorial = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => vezes(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
// gira v em torno do eixo unitário e (Rodrigues)
export const gira = (v, e, ang) => {
  const c = Math.cos(ang * RAD), s = Math.sin(ang * RAD);
  return soma(soma(vezes(v, c), vezes(vetorial(e, v), s)), vezes(e, escalar(e, v) * (1 - c)));
};
const n1 = (v) => Math.round(v * 10) / 10;

// medidas de uma mão adulta: juntas da base, ossos e raios em cada junta
export const DEDOS = [
  { base: [87, 23, 0], L: [40, 24, 17], r: [10.3, 9.4, 8.4, 7.6], abre: 4 }, // indicador
  { base: [91, 5, 1], L: [44, 27, 18], r: [10.6, 9.7, 8.6, 7.8], abre: 0 }, // médio
  { base: [87, -12, 0], L: [41, 26, 17], r: [10.1, 9.2, 8.2, 7.5], abre: -4 }, // anelar
  { base: [78, -27, -2], L: [32, 20, 15], r: [9, 8.2, 7.4, 6.8], abre: -9 }, // mínimo
];
export const POLEGAR = { base: [22, 17, -9], L: [42, 31, 21], r: [13.5, 11.2, 10, 8.8] };
const PALMA = [[3, 13, -1, 12.5], [3, -13, -1, 12.5], [32, 20, -6, 13.5], [42, -21, -4, 11.5], [60, 3, -3, 12.5]];

// cadeia de ossos: u é a direção do osso, n a normal da unha; dobra em torno de n × u (para a palma)
export function cadeia(base, u, n, L, r, dobra) {
  const pts = [base], us = [], ns = [];
  let p = base, uu = unit(u), nn = unit(n);
  for (let k = 0; k < L.length; k++) {
    const a = unit(vetorial(nn, uu));
    uu = gira(uu, a, dobra[k] || 0);
    nn = gira(nn, a, dobra[k] || 0);
    p = soma(p, vezes(uu, L[k]));
    pts.push(p); us.push(uu); ns.push(nn);
  }
  return { pts, r: r.slice(0, pts.length), u: uu, n: nn, us, ns };
}

// direção do polegar: "abre" gira o osso da base para baixo da palma (oposição), "leque" o afasta do indicador no plano da palma
export function polegar(abre, leque, dobra = [0, 0], torce = 0) {
  let u = [Math.cos(leque * RAD), Math.sin(leque * RAD), 0];
  let n = unit(soma(vezes([-Math.sin(leque * RAD), Math.cos(leque * RAD), 0], 0.75), [0, 0, 0.66]));
  u = gira(u, [1, 0, 0], -abre);
  n = gira(n, [1, 0, 0], -abre);
  n = gira(n, u, torce);
  return { u, n, dobra };
}

// esqueleto pronto da mão (direita) numa pose: { dedos: [[base, meio, ponta, abre?] ×4], polegar, punho: [flexão, desvio] }
export function esqueleto(pose) {
  const dedos = DEDOS.map((d, i) => {
    const [m, p, q, abre = d.abre] = pose.dedos[i];
    return cadeia(d.base, gira([1, 0, 0], [0, 0, 1], abre), [0, 0, 1], d.L, d.r, [m, p, q]);
  });
  const t = pose.polegar;
  const pol = cadeia(POLEGAR.base, t.u, t.n, POLEGAR.L, POLEGAR.r, [0, ...t.dobra]);
  const [fl, dv] = pose.punho || [0, 0];
  const atras = pose.atras ? unit(pose.atras) : gira(gira([-1, 0, 0], [0, 1, 0], fl), [0, 0, 1], dv);
  return { dedos, polegar: pol, atras };
}

// eixos da mão vistos na tela: para onde apontam os dedos e as costas da mão
export function orienta(distal, costas) {
  const ex = unit(distal);
  const ez = unit(menos(costas, vezes(ex, escalar(costas, ex))));
  return [ex, vetorial(ez, ex), ez];
}
export const aplica = (R, p) => soma(soma(vezes(R[0], p[0]), vezes(R[1], p[1])), vezes(R[2], p[2]));

// ---------- desenho ----------
// formas: esfera [x, y, z, r] (já na tela) ou disco { c: [x, y, z], a: eixo, r } (ponta de um cilindro)
const LADOS = 22;
function amostra(f, encolhe = 0, dx = 0, dy = 0) {
  const pts = [];
  if (Array.isArray(f)) {
    const r = f[3] - encolhe;
    for (let k = 0; k < LADOS; k++) { const a = (k / LADOS) * 2 * Math.PI; pts.push([f[0] + dx + r * Math.cos(a), f[1] + dy + r * Math.sin(a), f]); }
  } else {
    // disco perpendicular ao eixo a: elipse na tela
    const a = f.a, e1 = unit(Math.abs(a[2]) > 0.9 ? vetorial(a, [1, 0, 0]) : vetorial(a, [0, 0, 1])), e2 = vetorial(a, e1), r = f.r - encolhe;
    for (let k = 0; k < LADOS; k++) {
      const t = (k / LADOS) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
      pts.push([f.c[0] + dx + r * (c * e1[0] + s * e2[0]), f.c[1] + dy + r * (c * e1[1] + s * e2[1]), f]);
    }
  }
  return pts;
}
function casca(formas, encolhe, luz, inteiras = []) {
  const pts = [];
  formas.forEach((f) => {
    if (!encolhe || inteiras.includes(f)) return pts.push(...amostra(f));
    const d = Math.min(4, Math.max(1.3, (Array.isArray(f) ? f[3] : f.r) * 0.24));
    let [lx, ly] = luz;
    // na ponta de um cilindro a luz só desloca de lado (a sombra corre ao longo dele, não na emenda)
    if (!Array.isArray(f)) { const ax = unit([f.a[0], f.a[1], 0]), k = lx * ax[0] + ly * ax[1]; lx -= k * ax[0]; ly -= k * ax[1]; }
    pts.push(...amostra(f, d * 1.05, lx * d, ly * d));
  });
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cruz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const baixo = [], cima = [];
  for (const p of pts) {
    while (baixo.length >= 2 && cruz(baixo[baixo.length - 2], baixo[baixo.length - 1], p) <= 0) baixo.pop();
    baixo.push(p);
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (cima.length >= 2 && cruz(cima[cima.length - 2], cima[cima.length - 1], p) <= 0) cima.pop();
    cima.push(p);
  }
  return baixo.slice(0, -1).concat(cima.slice(0, -1));
}
const caminho = (poli) => "M" + poli.map((p) => `${n1(p[0])} ${n1(p[1])}`).join("L") + "Z";
// linha fina da peça, menos as emendas: arestas com as duas pontas em formas do mesmo grupo escondido
function linha(poli, grupos, soltas = []) {
  const g = (f) => grupos.findIndex((gr) => gr.includes(f));
  const some = (a, b) => { const ga = g(a[2]); return (ga >= 0 && ga === g(b[2])) || soltas.includes(a[2]) || soltas.includes(b[2]); };
  const m = poli.length;
  const ini = poli.findIndex((p, i) => some(p, poli[(i + 1) % m]));
  if (ini < 0) return caminho(poli);
  let d = "", aberto = false;
  for (let k = 1; k <= m; k++) {
    const a = poli[(ini + k - 1) % m], b = poli[(ini + k) % m];
    if (some(a, b)) { aberto = false; continue; }
    if (!aberto) { d += `M${n1(a[0])} ${n1(a[1])}`; aberto = true; }
    d += `L${n1(b[0])} ${n1(b[1])}`;
  }
  return d;
}

// braço (mm a partir do pulso): antebraço de pele, fino no pulso e mais largo no músculo; a manga dobrada
// logo abaixo do cotovelo (dois rolos de pano) e a manga, que continua até sair da cena
const ANTEBRACO = [[6, 25.5], [80, 29], [150, 34.5], [214, 35.5]];
const ROLOS = [[[196, 39.5], [222, 41]], [[219, 42], [247, 41.5]]];
const MANGA = [[244, 41], [null, 47]];

// partes da mão na tela: corpos (palma, cada dedo, polegar, braço), cada um com peças
export function partes(pose, R, { lado = 1, braco = 1400, desloca = [0, 0, 0], corta = null, antebraco = null, cotovelo = null } = {}) {
  // antebraço numa direção da tela (o pulso dobra o que precisar)
  if (antebraco) pose = { ...pose, atras: naMao(R, [0, 0, 0], unit(antebraco), lado) };
  const e = esqueleto(pose);
  const tela = (p) => soma(aplica(R, [p[0], p[1] * lado, p[2]]), desloca);
  const eixo = (v) => aplica(R, [v[0], v[1] * lado, v[2]]);
  const C = (p, r) => { const q = tela(p); return [q[0], q[1], q[2], r]; };
  const D = (p, a, r) => ({ c: tela(p), a: unit(eixo(a)), r });
  const corpos = [];
  const corpo = (nome, pecas, prof, raiz) => corpos.push({ nome, pecas, raiz, prof: prof ?? pecas.reduce((t, p) => t + p.prof, 0) / pecas.length });
  const peca = (formas, grupos = [], tipo = "pele") => ({ formas, grupos, tipo, prof: formas.reduce((t, f) => t + (Array.isArray(f) ? f[2] : f.c[2]), 0) / formas.length });
  // braço: pele do pulso ao cotovelo, os rolos da manga por cima e a manga (o braço pode dobrar um pouco no cotovelo)
  const at = e.atras, pr = PALMA[0], pu = PALMA[1];
  const ao = (dist) => soma(vezes(at, dist), [0, 0, -1]);
  const pulso = [C(pr, pr[3]), C(pu, pu[3])];
  const zp = pulso[0][2] / 2 + pulso[1][2] / 2;
  const ab = ANTEBRACO.map(([s, r]) => D(ao(s), at, r));
  corpo("antebraco", [peca([...pulso, ab[0], ab[1]], [pulso, [ab[1]]]), peca(ab.slice(1), [[ab[1]]])], zp + 6, pulso);
  const at2 = cotovelo ? naMao(R, [0, 0, 0], unit(cotovelo), lado) : at;
  const cot = ao(MANGA[0][0]), ombro = soma(cot, vezes(at2, braco));
  const manga = peca([D(cot, at2, MANGA[0][1]), D(ombro, at2, MANGA[1][1])], [], "manga");
  manga.detalhe = (sw) => [0.06, 0.12].map((t, k) => dobraPano(tela(soma(cot, vezes(at2, 26 + 30 * k))), unit(eixo(at2)), 43, sw, k ? -0.3 : 0.25)).join("");
  corpo("manga", [manga], zp + 5);
  const rolos = ROLOS.map(([[s0, r0], [s1, r1]]) => peca([D(ao(s0), at, r0), D(ao(s1), at, r1)], [], "punho"));
  rolos.forEach((p, k) => { p.detalhe = (sw) => dobraPano(tela(ao(ROLOS[k][0][0] / 2 + ROLOS[k][1][0] / 2)), unit(eixo(at)), ROLOS[k][1][1], sw, 0.12, 0.2, 0.8); });
  corpo("punho", rolos, zp + 4);
  // palma: esferas da palma, juntas dos dedos e a base do polegar (com a membrana até o indicador)
  const nos = e.dedos.map((d) => C(d.pts[0], d.r[0] + 0.6));
  const pc = e.polegar.pts.map((p, k) => C(p, e.polegar.r[k]));
  const base = PALMA.map((p) => C(p, p[3]));
  const palma = peca([...base, ...nos, pc[0], pc[1]], [[base[0], base[1]], nos, [pc[1]]]);
  palma.soltas = [base[0], base[1]];
  corpo("palma", [palma]);
  // costas do dedo viradas para quem vê: unha na ponta e vincos na junta do meio
  const ve = (n) => -eixo(n)[2];
  const ossos = (ch, nome, de = 0) => {
    const cs = ch.pts.map((p, k) => C(p, ch.r[k]));
    const pecas = [];
    for (let k = de; k < cs.length - 1; k++) pecas.push(peca([cs[k], cs[k + 1]], k < cs.length - 2 ? [[cs[k]], [cs[k + 1]]] : [[cs[k]]]));
    const ult = ch.pts.length - 1, nu = ch.ns[ult - 1], uu = ch.us[ult - 1];
    if (ve(nu) > 0.22) pecas[pecas.length - 1].detalhe = (sw) => unha(ch.pts[ult], uu, nu, ch.r[ult], tela, sw);
    // vinco: na junta do meio dos dedos (no polegar, na única junta)
    const j = de ? 2 : 1, nj = unit(soma(ch.ns[j - 1], ch.ns[j])), uj = unit(soma(ch.us[j - 1], ch.us[j]));
    if (ve(nj) > 0.35 && pecas.length > 1 && escalar(ch.us[j - 1], ch.us[j]) > 0.64) pecas[j - de].vinco = (sw) => vinco(ch.pts[j], uj, nj, ch.r[j], tela, sw);
    corpo(nome, pecas, undefined, [cs[de]]);
  };
  e.dedos.forEach((d, i) => ossos(d, "d" + i));
  ossos(e.polegar, "p", 1);
  // um plano (de uma ferramenta) divide os corpos: o que fica atrás dele é pintado antes da ferramenta
  if (corta) {
    const lado = (f) => escalar(menos(Array.isArray(f) ? f.slice(0, 3) : f.c, corta.o), corta.n);
    const novos = [];
    for (const c of corpos) {
      const atras = c.pecas.filter((p) => p.formas.reduce((t, f) => t + lado(f), 0) / p.formas.length > 0);
      const frente = c.pecas.filter((p) => !atras.includes(p));
      if (atras.length) novos.push({ ...c, nome: c.nome + "-atras", pecas: atras, plano: 1 });
      if (frente.length) novos.push({ ...c, pecas: frente, plano: -1 });
    }
    corpos.length = 0;
    corpos.push(...novos);
  }
  return { corpos, esqueleto: e, tela };
}

// desenha os corpos (e as camadas extras {prof, svg}) de trás para a frente
export function desenha(corpos, { sw = 2.6, fina = 0.6, luz = [-0.5, -0.86], extras = [], cores = {}, camadas = false } = {}) {
  // em camadas: o que fica atrás do plano de corte e o que fica na frente, cada um com o seu contorno
  if (camadas) {
    const atras = corpos.filter((c) => c.plano === 1), frente = corpos.filter((c) => c.plano !== 1);
    return { atras: pinta(atras, { sw, fina, luz, cores, extras: [] }), frente: pinta(frente, { sw, fina, luz, cores, extras: [], emendas: true }) };
  }
  return pinta(corpos, { sw, fina, luz, extras, cores });
}
function pinta(corpos, { sw, fina, luz, extras, cores, emendas = false }) {
  const cor = { pele: "var(--pele)", peleSombra: "var(--pele-sombra)", punho: "var(--manga-punho)", punhoSombra: "var(--manga-sombra)", manga: "var(--manga)", mangaSombra: "var(--manga-sombra)", tinta: "var(--tinta)", ...cores };
  const tons = (p) => (p.tipo === "manga" ? [cor.manga, cor.mangaSombra] : p.tipo === "punho" ? [cor.punho, cor.punhoSombra] : [cor.pele, cor.peleSombra]);
  // com um plano de corte: primeiro o que está atrás dele, depois a ferramenta, depois o resto (cada grupo por profundidade)
  const chave = (c) => (c.extra ? 0 : c.plano || 0);
  const todos = [...corpos, ...extras.map((x) => ({ ...x, extra: true }))].sort((a, b) => chave(b) - chave(a) || b.prof - a.prof);
  corpos.forEach((c) => c.pecas.forEach((p) => { p.poli = casca(p.formas); }));
  // contorno de fora (traço largo embaixo de tudo). Na camada da frente, sem os arcos das emendas com o que ficou atrás
  const fora = emendas
    ? `<path d="${corpos.flatMap((c) => c.pecas.map((p) => linha(p.poli, p.grupos, p.soltas))).join("")}" style="fill:none"/>` + corpos.flatMap((c) => c.pecas.map((p) => `<path d="${caminho(p.poli)}" style="stroke:none"/>`)).join("")
    : corpos.flatMap((c) => c.pecas.map((p) => `<path d="${caminho(p.poli)}"/>`)).join("");
  let svg = `<g style="fill:${cor.tinta};stroke:${cor.tinta};stroke-width:${n1(sw * 2)};stroke-linejoin:round;stroke-linecap:round">${fora}</g>`;
  for (const c of todos) {
    if (c.extra) { svg += c.svg; continue; }
    const pecas = [...c.pecas].sort((a, b) => b.prof - a.prof);
    svg += pecas.map((p) => `<path d="${caminho(p.poli)}" style="fill:${tons(p)[1]}"/>`).join("");
    // as emendas com outro corpo (raiz do dedo, pulso) ficam inteiras na luz: sem meia-lua escura na junta
    svg += pecas.map((p) => `<path d="${caminho(casca(p.formas, true, luz, c.raiz || []))}" style="fill:${tons(p)[0]}"/>`).join("");
    svg += `<path d="${pecas.map((p) => linha(p.poli, p.grupos, p.soltas)).join("")}" style="fill:none;stroke:${cor.tinta};stroke-width:${n1(sw * fina)};stroke-linecap:round;stroke-linejoin:round"/>`;
    // vincos, unhas e dobras do pano por cima da peça
    svg += pecas.map((p) => (p.vinco ? p.vinco(sw) : "") + (p.detalhe ? p.detalhe(sw) : "")).join("");
  }
  return svg;
}

// ---------- detalhes ----------
const traco = (pts) => "M" + pts.map((p) => `${n1(p[0])} ${n1(p[1])}`).join("L");
// unha: placa nas costas da ponta do dedo (n = normal das costas, u = direção do osso), ponta livre mais reta que a cutícula
function unha(ponta, u, n, r, tela, sw) {
  const w = unit(vetorial(n, u)), c = soma(soma(ponta, vezes(u, -r * 0.4)), vezes(n, r * 0.72));
  const L = r * 0.8, W = r * 0.66, pts = [];
  for (let k = 0; k < 24; k++) {
    const t = (k / 24) * 2 * Math.PI, ct = Math.cos(t), st = Math.sin(t);
    const x = ct >= 0 ? L * Math.abs(ct) ** 0.55 : L * ct * 0.9;
    const y = W * Math.sign(st) * Math.abs(st) ** (ct >= 0 ? 0.75 : 1);
    pts.push(tela(soma(soma(c, vezes(u, x)), vezes(w, y))));
  }
  return `<path d="${traco(pts)}Z" style="fill:var(--unha);stroke:var(--pele-sombra);stroke-width:${n1(sw * 0.34)};stroke-linejoin:round"/>`;
}
// vincos da pele nas costas de uma junta esticada: dois arcos curtos em volta do dedo
function vinco(junta, u, n, r, tela, sw) {
  const w = unit(vetorial(n, u));
  const arco = (o, a) => {
    const pts = [];
    for (let k = -4; k <= 4; k++) { const f = (k / 4) * a; pts.push(tela(soma(soma(junta, vezes(u, o)), vezes(soma(vezes(n, Math.cos(f)), vezes(w, Math.sin(f))), r)))); }
    return traco(pts);
  };
  return `<path d="${arco(-1.8, 0.62) + arco(1.5, 0.42)}" style="fill:none;stroke:var(--pele-sombra);stroke-width:${n1(sw * 0.42)};stroke-linecap:round"/>`;
}
// dobra de pano numa manga: arco da seção do cilindro (centro c, eixo a, raio r, já na tela) do lado que olha para quem vê
function dobraPano(c, a, r, sw, curva = 0.25, de = 0.12, ate = 0.62) {
  const h = Math.hypot(a[0], a[1]);
  if (h < 0.2) return "";
  const e1 = [-a[1] / h, a[0] / h, 0], e2 = [(a[2] * a[0]) / h, (a[2] * a[1]) / h, -h];
  const pts = [];
  for (let k = 0; k <= 10; k++) {
    const th = Math.PI * (de + ((ate - de) * k) / 10);
    pts.push(soma(soma(soma(c, vezes(e1, r * Math.cos(th))), vezes(e2, r * Math.sin(th))), vezes(a, r * curva * Math.sin(th))));
  }
  return `<path d="${traco(pts)}" style="fill:none;stroke:var(--manga-sombra);stroke-width:${n1(sw * 0.55)};stroke-linecap:round"/>`;
}

// ---------- pegadas ----------
// distância de um ponto ao eixo de um cilindro (ponto o, direção w)
const aoEixo = (p, o, w) => { const v = menos(p, o); return Math.hypot(...menos(v, vezes(w, escalar(v, w)))); };
// amostras ao longo dos ossos de uma cadeia: [ponto, raio, osso]
function amostras(ch, por = 4) {
  const lista = [];
  for (let k = 0; k < ch.pts.length - 1; k++) for (let j = 0; j <= por; j++) {
    const t = j / por;
    lista.push([soma(ch.pts[k], vezes(menos(ch.pts[k + 1], ch.pts[k]), t)), ch.r[k] + (ch.r[k + 1] - ch.r[k]) * t, k]);
  }
  return lista;
}
// dedos fechados em volta de um cabo (cilindro): o = ponto do eixo, w = direção, R = raio; devolve [base, meio, ponta] de cada dedo
export function fecha(o, w, R, { abre = [2, 0, -2, -5], aperto = 1 } = {}) {
  w = unit(w);
  return DEDOS.map((d, i) => {
    const u = gira([1, 0, 0], [0, 0, 1], abre[i]);
    let melhor = null;
    for (let m = 0; m <= 100; m += 2) for (let p = 0; p <= 110; p += 2) {
      const q = Math.min(75, p * 0.72);
      const ch = cadeia(d.base, u, [0, 0, 1], d.L, d.r, [m, p, q]);
      let custo = 0;
      for (const [pt, r, k] of amostras(ch)) {
        const dd = aoEixo(pt, o, w) - R - r * aperto;
        if (dd < 0) custo += 60 * dd * dd;
        else if (k > 0) custo += dd * dd;
      }
      if (!melhor || custo < melhor.custo) melhor = { custo, a: [m, p, q, abre[i]] };
    }
    return melhor.a;
  });
}
// busca em grade e depois refinamento local (passo 1) de uma função de custo de n parâmetros
function busca(faixas, custo, passo = 5) {
  let melhor = null;
  const rec = (k, v) => {
    if (k === faixas.length) { const c = custo(v); if (!melhor || c < melhor.c) melhor = { c, v: [...v] }; return; }
    for (let x = faixas[k][0]; x <= faixas[k][1]; x += passo) { v[k] = x; rec(k + 1, v); }
  };
  rec(0, []);
  for (let rodada = 0; rodada < 3; rodada++) {
    const centro = melhor.v, faixa = centro.map((x, k) => [Math.max(faixas[k][0], x - passo), Math.min(faixas[k][1], x + passo)]);
    const p2 = Math.max(1, passo / (rodada === 0 ? 2.5 : 5));
    const rec2 = (k, v) => {
      if (k === faixa.length) { const c = custo(v); if (c < melhor.c) melhor = { c, v: [...v] }; return; }
      for (let x = faixa[k][0]; x <= faixa[k][1] + 1e-9; x += p2) { v[k] = x; rec2(k + 1, v); }
    };
    rec2(0, []);
  }
  return melhor.v;
}
const fura = (pt, r, obstaculos) => {
  let c = 0;
  for (const ob of obstaculos) {
    const dd = ob.w ? aoEixo(pt, ob.o, ob.w) - ob.R - r : Math.hypot(...menos(pt, ob.c)) - ob.r - r;
    if (dd < 0) c += 40 * dd * dd;
  }
  return c;
};
// polegar que leva a ponta a um alvo (e, se pedido, a junta do meio a outro) sem atravessar obstáculos
export function alcanca(alvo, obstaculos = [], { junta = null, abre = [0, 100], leque = [0, 75], dobra = [[0, 60], [0, 80]], torce = 0 } = {}) {
  const v = busca([abre, leque, dobra[0], dobra[1]], ([a, l, m, q]) => {
    const t = polegar(a, l, [m, q], torce);
    const ch = cadeia(POLEGAR.base, t.u, t.n, POLEGAR.L, POLEGAR.r, [0, m, q]);
    let c = Math.hypot(...menos(ch.pts[3], alvo)) ** 2;
    if (junta) c += Math.hypot(...menos(ch.pts[2], junta)) ** 2;
    for (const [pt, r, k] of amostras(ch, 3)) if (k > 0) c += fura(pt, r, obstaculos);
    return c;
  });
  return { ...polegar(v[0], v[1], [v[2], v[3]], torce), params: v };
}
// ponto da tela em coordenadas da mão (desfaz a rotação, o deslocamento e o espelho)
export const naMao = (R, desloca, p, lado = 1) => { const v = menos(p, desloca); return [escalar(v, R[0]), escalar(v, R[1]) * lado, escalar(v, R[2])]; };
// dedo i que leva a ponta (ou o meio do osso do meio) até um alvo, sem atravessar obstáculos
export function aponta(i, alvo, { obstaculos = [], por = "ponta", abre = [-14, 14], base = [-10, 100], meio = [0, 110], ponta = 0.72, junta = null } = {}) {
  const d = DEDOS[i];
  const v = busca([abre, base, meio], ([a, m, p]) => {
    const ch = cadeia(d.base, gira([1, 0, 0], [0, 0, 1], a), [0, 0, 1], d.L, d.r, [m, p, Math.min(80, p * ponta)]);
    const pt = por === "ponta" ? ch.pts[3] : vezes(soma(ch.pts[1], ch.pts[2]), 0.5);
    let c = Math.hypot(...menos(pt, alvo)) ** 2;
    if (junta) c += Math.hypot(...menos(ch.pts[1], junta)) ** 2;
    for (const [q, r] of amostras(ch, 3)) c += fura(q, r, obstaculos);
    return c;
  }, 4);
  return [v[1], v[2], Math.min(80, v[2] * ponta), v[0]];
}
