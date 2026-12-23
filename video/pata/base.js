// Peças que as cenas da propaganda usam: desenho em SVG, movimento por tempo, telas do site e os cães.
export const L = 1080, A = 1920, CX = L / 2, CY = A / 2, RAIO = 1180;
const NS = "http://www.w3.org/2000/svg";
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const el = (nome, attrs = {}, filhos = []) => {
  const e = document.createElementNS(NS, nome);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) e.setAttribute(k, v);
  for (const f of filhos) if (f) e.append(f);
  return e;
};
export const g = (html, attrs = {}) => { const e = el("g", attrs); e.innerHTML = html; return e; };
export const f1 = (v) => Math.round(v * 100) / 100;
export const palco = $("#palco"), defs = $("[data-defs]");
export const gsap = window.gsap;

/* ---------- movimento: tudo é função do tempo, para cada quadro sair igual em qualquer ordem ---------- */
export const de0a1 = (t, ini, dur) => Math.min(1, Math.max(0, (t - ini) / dur));
export const sai = (x) => 1 - (1 - x) ** 3;
export const vaiVem = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
export const passa = (x, s = 1.7) => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2; // passa do ponto e volta
export const mola = (t, freq = 2.6, freio = 7) => (t <= 0 ? 0 : 1 - Math.exp(-freio * t) * Math.cos(2 * Math.PI * freq * t)); // t em segundos
export const entre = (a, b, x) => a + (b - a) * x;
// posição, escala e giro em volta do centro (ox, oy) da peça
export const pos = (e, x, y, s = 1, giro = 0, ox = 0, oy = 0) => e.setAttribute("transform", `translate(${f1(x + ox)} ${f1(y + oy)})${giro ? ` rotate(${f1(giro)})` : ""}${s === 1 ? "" : ` scale(${s.toFixed(4)})`}${ox || oy ? ` translate(${f1(-ox)} ${f1(-oy)})` : ""}`);
export const ver = (e, v) => { e.style.display = v <= 0.001 ? "none" : ""; e.style.opacity = v >= 0.999 ? "" : f1(Math.max(0, v)); };

/* ---------- desenho ---------- */
export const txt = (x, y, t, tam, { peso = 800, cor = "var(--tinta)", ancora = "start", esp = -0.03, fam = "", cls = "" } = {}) =>
  `<text${cls ? ` class="${cls}"` : ""} x="${x}" y="${y}" font-size="${tam}" text-anchor="${ancora}" style="font-weight:${peso};letter-spacing:${esp}em;fill:${cor}${fam ? `;font-family:${fam}` : ""}">${t}</text>`;
export const cx = (x, y, w, h, r, cor, mais = "", cls = "") => `<rect${cls ? ` class="${cls}"` : ""} x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" style="fill:${cor}${mais ? `;${mais}` : ""}"/>`;
// sombra macia sem filtro (filtro borrado custa caro em cada quadro)
const PESO = Array.from({ length: 24 }, (_, i) => Math.exp(-(((i - 5) / 9) ** 2)));
const SOMA_PESO = PESO.reduce((a, b) => a + b, 0);
export const sombra = (x, y, w, h, r, forca = 1, desce = 20) => `<g style="fill:#1a1022">${PESO.map((p, i) => { const e = -14 + i * 2.7; return `<rect x="${f1(x - e)}" y="${f1(y - e + desce)}" width="${f1(w + 2 * e)}" height="${f1(h + 2 * e)}" rx="${f1(Math.max(4, r + e))}" style="opacity:${((0.33 * forca * p) / SOMA_PESO).toFixed(4)}"/>`; }).join("")}</g>`;
// peça que "salta" da tela: contorno claro de adesivo e sombra
export const adesivo = (x, y, w, h, r, cor, contorno = "#fff", b = 9) => sombra(x, y, w, h, r, 1.25) + cx(x - b, y - b, w + 2 * b, h + 2 * b, r + b, contorno) + cx(x, y, w, h, r, cor);
export const faisca = (x, y, r, cor = "#fff") => `<path class="faisca" data-c="${x} ${y}" d="M${x} ${y - r}C${x + r * 0.12} ${y - r * 0.34} ${x + r * 0.34} ${y - r * 0.12} ${x + r} ${y}C${x + r * 0.34} ${y + r * 0.12} ${x + r * 0.12} ${y + r * 0.34} ${x} ${y + r}C${x - r * 0.12} ${y + r * 0.34} ${x - r * 0.34} ${y + r * 0.12} ${x - r} ${y}C${x - r * 0.34} ${y - r * 0.12} ${x - r * 0.12} ${y - r * 0.34} ${x} ${y - r}Z" style="fill:${cor}"/>`;
export const faiscar = (lista, t, ini, passo = 0.1) => lista.forEach((e, i) => { const q = t - ini - i * passo, [x, y] = e.dataset.c.split(" ").map(Number), s = q <= 0 ? 0 : mola(q, 2, 8) * (0.72 + 0.28 * Math.cos(q * 5 + i)); ver(e, q <= 0 ? 0 : 1); pos(e, 0, 0, Math.max(0.001, s), q * 40, x, y); });
export const pontos = (id, cor, r = 5, passo = 34) => `<pattern id="${id}" width="${passo}" height="${passo}" patternUnits="userSpaceOnUse"><circle cx="${passo / 2}" cy="${passo / 2}" r="${r}" style="fill:${cor}"/></pattern>`;
export const chao = (cor) => `<rect x="-1500" y="-1500" width="4100" height="4900" style="fill:${cor}"/>`;

// o toque na tela: um círculo que chega, aperta e some (sem mão)
export const dedo = () => { const e = g(`<circle r="54" style="fill:#fff;opacity:.38"/><circle r="54" style="fill:none;stroke:#2a1f35;stroke-width:6;opacity:.75"/><circle r="24" style="fill:#2a1f35;opacity:.55"/>`, { class: "dedo" }); ver(e, 0); return e; };
export function tocar(e, x, y, t, quando, some = 0.16) {
  const a = sai(de0a1(t, quando - 0.3, 0.24)), aperta = de0a1(t, quando - 0.07, 0.07) - 0.7 * de0a1(t, quando + 0.02, 0.14), f = de0a1(t, quando + 0.06, some);
  ver(e, a * (1 - f));
  pos(e, x, y + (1 - a) * 90, (1.35 - 0.35 * a) * (1 - 0.26 * aperta));
}
// o botão afunda quando é tocado
export const afunda = (t, quando) => 1 - 0.055 * (sai(de0a1(t, quando - 0.06, 0.06)) - mola(t - quando - 0.02, 3, 11));

// celular com uma tela dentro: k é quantos px da cena valem 1 px do site
export function celular(id, { x, y, w, alto = 844 }) {
  const k = w / 390, h = alto * k, r = f1(50 * k), b = f1(11 * k);
  defs.append(el("clipPath", { id }, [el("rect", { x, y, width: w, height: h, rx: r })]));
  const antes = `${sombra(x - b, y - b, w + 2 * b, h + 2 * b, r + b, 1.6, 34)}${[[-b - 5 * k, 150, 44], [-b - 5 * k, 205, 44], [w + b - 3 * k, 175, 66]].map(([dx, dy, a]) => cx(f1(x + dx), f1(y + dy * k), f1(8 * k), f1(a * k), f1(3 * k), "#191122")).join("")}${cx(x - b, y - b, w + 2 * b, h + 2 * b, r + b, "#191122")}<rect x="${x - b + 4}" y="${y - b + 4}" width="${w + 2 * b - 8}" height="${h + 2 * b - 8}" rx="${r + b - 4}" style="fill:none;stroke:#fff;stroke-width:3;opacity:.16"/>`;
  return { k, x, y, w, h, antes, tela: (html) => `<g clip-path="url(#${id})">${html}</g>`, foto: (nome, cls = "") => `<image${cls ? ` class="${cls}"` : ""} href="/video/out/pata/${encodeURIComponent(nome)}.jpg" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>` };
}
export const seta = (x, y, s, cor) => `<path d="M${x} ${y + s}L${x + s} ${y}M${x + s * 0.2} ${y}H${x + s}V${y + s * 0.8}" style="fill:none;stroke:${cor};stroke-width:${f1(s * 0.16)};stroke-linecap:round;stroke-linejoin:round"/>`;
// balão de conversa genérico, na cor das mensagens
export const selo = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" style="fill:#fff"/><circle cx="${x}" cy="${y}" r="${f1(r * 0.86)}" style="fill:#1f9d5b"/><path d="M${f1(x - r * 0.46)} ${f1(y - r * 0.4)}h${f1(r * 0.92)}a${f1(r * 0.14)} ${f1(r * 0.14)} 0 0 1 ${f1(r * 0.14)} ${f1(r * 0.14)}v${f1(r * 0.44)}a${f1(r * 0.14)} ${f1(r * 0.14)} 0 0 1 ${f1(-r * 0.14)} ${f1(r * 0.14)}h${f1(-r * 0.56)}l${f1(-r * 0.3)} ${f1(r * 0.28)}v${f1(-r * 0.28)}h${f1(-r * 0.06)}a${f1(r * 0.14)} ${f1(r * 0.14)} 0 0 1 ${f1(-r * 0.14)} ${f1(-r * 0.14)}v${f1(-r * 0.44)}a${f1(r * 0.14)} ${f1(r * 0.14)} 0 0 1 ${f1(r * 0.14)} ${f1(-r * 0.14)}z" style="fill:#fff"/>`;

/* ---------- os cães do site ---------- */
// os módulos do site guardam as funções do cão só para eles: aqui o mesmo código é lido com as exportações de que o filme precisa
async function modulo(arquivo, exporta) {
  const texto = (await (await fetch(`/pata/${arquivo}`)).text()).replace(/(from|import)(\s*\(?\s*)"(?:\.|\/pata)\//g, `$1$2"${location.origin}/pata/`);
  return import(URL.createObjectURL(new Blob([`${texto}\n${exporta}`], { type: "text/javascript" })));
}
const rig = await modulo("cao.js", "export { boneco, montarSimbolo, reticulas, laco, criarMolas, borda, corEm, montarCena, carregarTipo }; export const usar = (m, d) => { META = m; DESENHOS = d; };");
const pecas = await modulo("cenas.js", "export { ator };");
const META = await (await fetch("/pata/caes/caes.json")).json();
rig.usar(META, pecas.CENAS);
rig.reticulas(defs);
rig.laco(defs);
export const molas = rig.criarMolas(gsap);

// o site mostra uma raça por vez, sempre com os mesmos ids; aqui várias aparecem juntas, então cada uma ganha os ids dela
const IDS = ["cao-arte", "cao-silhueta", "cao-base"];
function trocarIds(raiz, tipo) {
  if (tipo === "vira-lata") return;
  for (const e of [raiz, ...raiz.querySelectorAll("*")]) for (const a of [...e.attributes]) {
    const v = a.name === "id" ? (IDS.includes(a.value) ? `${tipo}-${a.value}` : a.value) : IDS.reduce((s, id) => s.replaceAll(`#${id}`, `#${tipo}-${id}`), a.value);
    if (v !== a.value) e.setAttribute(a.name, v);
  }
}
for (const tipo of ["vira-lata", "golden", "poodle", "shih-tzu", "spitz", "buldogue", "pinscher"]) {
  const d = el("defs");
  palco.prepend(d);
  rig.montarSimbolo(d, await rig.carregarTipo(tipo), META.tipos[tipo]);
  trocarIds(d, tipo);
  $("symbol", d).classList.add("arte-raca");
}
const roupa = (tipo, pelagem = "caramelo") => ({ class: "cao", "data-desenho": tipo, "data-pelagem": pelagem });

// um cão que se mexe: altura em px da cena, pés em "chao"
export function cao(id, { tipo = "vira-lata", pelagem, x, chao: pe, alt, vira = false }) {
  const meta = META.tipos[tipo], [, , W, H] = meta.viewBox, { todo, defs: ds } = rig.boneco(meta, id);
  ds.forEach((d) => trocarIds(d, tipo));
  trocarIds(todo, tipo);
  defs.append(...ds);
  const esc = alt / H, w = W * esc, x0 = x - w / 2, topo = pe - alt;
  const lugarDele = el("g", { transform: `translate(${f1(x0)} ${f1(topo)}) scale(${esc})` }, [el("g", { class: "cena-cao" }, [el("g", { class: "cena-mexe" }, [todo])])]);
  const dele = el("svg", { x: 0, y: 0, width: L, height: A, viewBox: `0 0 ${L} ${A}`, overflow: "visible", style: `width:${L}px;height:${A}px` }, [lugarDele]);
  const grupo = el("g", { ...roupa(tipo, pelagem), ...(vira ? { transform: `translate(${f1(2 * x)} 0) scale(-1 1)` } : {}) }, [dele]);
  const lugar = { id, x0, x1: x0 + w, topo, alt, larg: w, chao: pe, escala: esc, k: 1 / esc, porte: "M", tipo, meta, cena: (a, b) => [x0 + a * esc, topo + b * esc] };
  return { grupo, todo, lugar, H, cabeca: $(".cao-cabeca", todo), corpo: $(".cao-corpo", todo) };
}
// o mesmo cão, parado (para trocas rápidas e figurantes)
export const figura = (tipo, pelagem, { x, chao: pe, alt }, cls = "") => {
  const [, , W, H] = META.tipos[tipo].viewBox, w = (W * alt) / H;
  return `<g class="cao ${cls}" data-desenho="${tipo}" data-pelagem="${pelagem}" data-pe="${f1(x)} ${f1(pe)}"><use href="#${tipo === "vira-lata" ? "" : `${tipo}-`}cao-arte" x="${f1(x - w / 2)}" y="${f1(pe - alt)}" width="${f1(w)}" height="${f1(alt)}"/></g>`;
};
// a cara de uma raça dentro de um círculo (foto de perfil)
export const retrato = (tipo, pelagem, x, y, r, fundo) => {
  const { cabeca, viewBox: [, , W, H] } = META.tipos[tipo], n = cabeca.poligono.match(/-?[\d.]+/g).map(Number), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2);
  const x0 = Math.max(0, Math.min(...xs)), x1 = Math.min(W, Math.max(...xs)), y0 = Math.max(0, Math.min(...ys)), y1 = Math.min(H, Math.max(...ys)), e = (r * 1.72) / Math.max(x1 - x0, y1 - y0), id = `retrato-${tipo}-${Math.round(x)}-${Math.round(y)}`;
  return `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><g clip-path="url(#${id})"><circle cx="${x}" cy="${y}" r="${r}" style="fill:${fundo}"/><g class="cao" data-desenho="${tipo}" data-pelagem="${pelagem}"><use href="#${tipo === "vira-lata" ? "" : `${tipo}-`}cao-arte" x="${f1(x - ((x0 + x1) / 2) * e)}" y="${f1(y - ((y0 + y1) / 2) * e + r * 0.1)}" width="${f1(W * e)}" height="${f1(H * e)}"/></g></g>`;
};
// um cenário do site (1000 × 1000) dentro da cena, em escala e no lugar certo
export function doSite(id, esc, dx, dy) {
  const caixa = document.createElement("div");
  rig.montarCena(caixa, META.cenas.find((c) => c.id === id), META.tipos["vira-lata"], "vira-lata", "M", "filme", false);
  const svg = caixa.firstChild, lugar = caixa.lugar;
  svg.setAttribute("width", 1000); svg.setAttribute("height", 1000);
  return { svg, lugar, grupo: el("g", { ...roupa("vira-lata"), "data-porte": "M", transform: `translate(${dx} ${dy}) scale(${esc})` }, [svg]) };
}
// dá vida ao cão: devolve as ações do site (pisca, abana, inclina, vira...) para uma linha do tempo
export const elenco = (raiz, lugar) => { const m = molas.montar(raiz, lugar.meta.viewBox[3]); molas.ativar(m, true); return { a: pecas.ator(gsap, raiz, lugar, m), mola: m }; };
export const LACO = (cabeca, meta, le = 3.9) => { const [x, y] = meta.laco; cabeca.append(el("use", { href: "#laco", x: x - 30 * le, y: y - 20 * le, width: 60 * le, height: 40 * le })); };
// o centro e o tamanho de um elemento nas coordenadas da cena
export function onde(alvo, cena) {
  const M = cena.getScreenCTM().inverse().multiply(alvo.getScreenCTM()), b = alvo.getBBox();
  const p = new DOMPoint(b.x + b.width / 2, b.y + b.height / 2).matrixTransform(M), e = Math.hypot(M.a, M.b);
  return { x: p.x, y: p.y, w: b.width * e, h: b.height * e };
}
