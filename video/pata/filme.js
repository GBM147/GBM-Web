// O filme do Pata Club: um zoom só, que atravessa o dia do Paçoca e volta para o celular.
// Cada cena tem 1080 × 1920 e um "portal": o lugar (x, y) e o tamanho (s) em que a cena seguinte aparece dentro dela.
// A câmera é um número só (u): 0 é a primeira cena inteira, 1 a segunda... e 6 é a primeira de novo.
// Usa o mesmo cão e os mesmos cenários do site (public/pata/cao.js e cenas.js), sem mexer neles.

const L = 1080, A = 1920, CX = L / 2, CY = A / 2, RAIO = 1180, RAD = Math.PI / 180;
const NS = "http://www.w3.org/2000/svg";
const $ = (s, r = document) => r.querySelector(s);
const el = (nome, attrs = {}, filhos = []) => {
  const e = document.createElementNS(NS, nome);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  for (const f of filhos) if (f) e.append(f);
  return e;
};
const g = (html, attrs = {}) => { const e = el("g", attrs); e.innerHTML = html; return e; };
const f1 = (v) => Math.round(v * 10) / 10;

// os módulos do site guardam as funções do cão só para eles: aqui o mesmo código é lido com as exportações de que o filme precisa
// (trocas: trechos que o filme faz diferente; se o site mudar e um deles sumir, o filme avisa em vez de sair errado)
async function modulo(arquivo, exporta, trocas = []) {
  let fonte = await (await fetch(`/pata/${arquivo}`)).text();
  for (const [de, para] of trocas) { if (!fonte.includes(de)) throw new Error(`${arquivo} mudou: não achei "${de}"`); fonte = fonte.replace(de, para); }
  const texto = fonte.replace(/(from|import)(\s*\(?\s*)"(?:\.|\/pata)\//g, `$1$2"${location.origin}/pata/`);
  return import(URL.createObjectURL(new Blob([`${texto}\n${exporta}`], { type: "text/javascript" })));
}
const rig = await modulo("cao.js", "export { boneco, montarSimbolo, reticulas, laco, criarMolas, borda, corEm, montarCena, carregarTipo }; export const usar = (m, d) => { META = m; DESENHOS = d; };");
const pecas = await modulo("cenas.js", "export { ator, medir, brilho };", [
  // na volta para casa a câmera está perto: em pé e sapateando, as patas pareciam soltas do chão. Aqui ele dá dois pulinhos
  ["a.sapateia(tl, 1.95, 4, 0.26, 0.22);", ""],
  ["const desceu = a.empina(tl, 2.85, 2);", "const desceu = 2.05;"],
  ["tl.add(a.pula(0.06, 1, sombraCao, 2), desceu);", "tl.add(a.pula(0.05, 2, sombraCao, 2.2), desceu); a.inclina(tl, 1, 3.5, 8, 0.3); tl.add(a.vira(0, 0, 0.35), 4.5);"],
  ["a.sapateia(ciclo, 2.3, 2, 0.22, 0.22);", ""],
  ["a.empina(ciclo, 3.0, 1);", ""],
]);
const META = await (await fetch("/pata/caes/caes.json")).json();
const meta = META.tipos["vira-lata"], TIPO = "vira-lata", PORTE = "M";
rig.usar(META, pecas.CENAS);

const defs = $("[data-defs]"), mundo = $("#mundo"), legendas = $("#legendas");
rig.reticulas(defs);
rig.laco(defs);
rig.montarSimbolo(defs, await rig.carregarTipo(TIPO), meta);
// de perto, o brilho do olho da direita é grande demais: no filme ele fica menor
const brilhos = defs.querySelectorAll("#cao-arte .r-olho .r-brilho");
// (o desenho do olho tem um furo no lugar do brilho: uma cópia escura tapa o que sobra em volta)
if (brilhos[1]) brilhos[1].before(Object.assign(brilhos[1].cloneNode(true), { style: "fill:var(--tinta)" }));
if (brilhos[1]) brilhos[1].style.cssText += ";transform-box:fill-box;transform-origin:30% 30%;transform:scale(.62)";
const gsap = window.gsap;
const molas = rig.criarMolas(gsap);

/* ---------- peças ---------- */
// um cão solto (fora dos cenários do site): altura em px da cena, pés em "chao"
function cao(id, { x, chao, alt, vira = false }) {
  const { todo, defs: ds } = rig.boneco(meta, id);
  defs.append(...ds);
  const esc = alt / meta.viewBox[3], w = meta.viewBox[2] * esc;
  const lugarDele = el("g", { transform: `translate(${f1(x - w / 2)} ${f1(chao - alt)}) scale(${esc})` }, [
    el("g", { class: "cena-cao" }, [el("g", { class: "cena-mexe" }, [todo])])]);
  const dele = el("svg", { x: 0, y: 0, width: L, height: A, viewBox: `0 0 ${L} ${A}`, overflow: "visible", style: `width:${L}px;height:${A}px` }, [lugarDele]);
  const grupo = vira ? el("g", { transform: `translate(${f1(2 * x)} 0) scale(-1 1)` }, [dele]) : dele;
  // o que o ator() e as cenas do site esperam saber do lugar do cão
  const x0 = x - w / 2, topo = chao - alt;
  const lugar = { id, x0, x1: x0 + w, topo, alt, larg: w, chao, escala: esc, k: 1 / esc, porte: PORTE, tipo: TIPO, meta, borda: rig.borda(TIPO, meta), cor: rig.corEm(TIPO), cena: (a, b) => [x0 + a * esc, topo + b * esc] };
  return { grupo, todo, lugar, cabeca: $(".cao-cabeca", todo), corpo: $(".cao-corpo", todo) };
}
// um cenário do site (1000 × 1000) dentro da cena, em escala e no lugar certo
function doSite(id, esc, dx, dy) {
  const caixa = document.createElement("div");
  rig.montarCena(caixa, META.cenas.find((c) => c.id === id), meta, TIPO, PORTE, "filme", false);
  const svg = caixa.firstChild, lugar = caixa.lugar;
  svg.setAttribute("width", 1000); svg.setAttribute("height", 1000);
  return { svg, lugar, grupo: el("g", { transform: `translate(${dx} ${dy}) scale(${esc})` }, [svg]) };
}
// o centro e o tamanho de um elemento nas coordenadas da cena
function onde(alvo, cena) {
  const M = cena.getScreenCTM().inverse().multiply(alvo.getScreenCTM()), b = alvo.getBBox();
  const p = (x, y) => { const q = new DOMPoint(x, y).matrixTransform(M); return [q.x, q.y]; };
  const [x, y] = p(b.x + b.width / 2, b.y + b.height / 2), e = Math.hypot(M.a, M.b);
  return { x, y, w: b.width * e, h: b.height * e };
}
const brilho = (x, y, r, cor = "#fff") => `<path class="faisca" data-c="${x} ${y}" d="M${x} ${y - r}C${x + r * 0.12} ${y - r * 0.34} ${x + r * 0.34} ${y - r * 0.12} ${x + r} ${y}C${x + r * 0.34} ${y + r * 0.12} ${x + r * 0.12} ${y + r * 0.34} ${x} ${y + r}C${x - r * 0.12} ${y + r * 0.34} ${x - r * 0.34} ${y + r * 0.12} ${x - r} ${y}C${x - r * 0.34} ${y - r * 0.12} ${x - r * 0.12} ${y - r * 0.34} ${x} ${y - r}Z" style="fill:${cor}"/>`;
const vinheta = (id, cor, de = 0.62) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="${RAIO}"><stop offset="${de}" style="stop-color:${cor};stop-opacity:0"/><stop offset=".93" style="stop-color:${cor}"/></radialGradient><circle cx="${CX}" cy="${CY}" r="${RAIO + 20}" style="fill:url(#${id})"/>`;

/* ---------- cenas ---------- */
const CENAS = {};
const site = await (await fetch("/video/out/pata/site.json")).json();

// 1. O celular no aparador da sala, com o site aberto. O fundo é a própria cena da casa (a última do filme), vista de perto.
CENAS.celular = () => {
  const c = el("g");
  const w = 470, h = (w * 844) / 390, x = 306, y = 548, k = w / 390, r = 62, b = 17;
  c.append(g(`
    <ellipse cx="${x + w / 2}" cy="${y + h + b}" rx="${w / 2 + 40}" ry="9" style="fill:#2a1f35;opacity:.35"/>
    <rect x="${x - b - 7}" y="${y + 210}" width="12" height="70" rx="5" class="t"/><rect x="${x - b - 7}" y="${y + 300}" width="12" height="70" rx="5" class="t"/><rect x="${x + w + b - 5}" y="${y + 240}" width="12" height="110" rx="5" class="t"/>
    <rect x="${x - b}" y="${y - b}" width="${w + 2 * b}" height="${h + 2 * b}" rx="${r + b}" class="t"/>
    <rect x="${x - b + 5}" y="${y - b + 5}" width="${w + 2 * b - 10}" height="${h + 2 * b - 10}" rx="${r + b - 5}" style="fill:none;stroke:var(--aco-sombra);stroke-width:3;opacity:.55"/>
    <clipPath id="tela"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>
    <g clip-path="url(#tela)"><rect x="${x}" y="${y}" width="${w}" height="${h}" style="fill:var(--papel)"/><image href="/video/out/pata/site.png" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/><rect class="sem-cabecalho" x="${x}" y="${y}" width="${w}" height="${62 * k}" style="fill:var(--papel);opacity:0"/><g class="no-site"></g></g>`));
  const alt = site.h * k;
  const p = cao("celular-cao", { x: x + (site.x + site.w / 2) * k, chao: y + (site.y + site.h) * k, alt });
  $(".no-site", c).append(p.grupo);
  const [bx, by] = p.lugar.cena(261, 121), be = p.lugar.escala;
  return { c, p, casca: g(`<ellipse cx="${bx}" cy="${by}" rx="${6.9 * be}" ry="${7.8 * be}" style="fill:#fff"/><circle cx="${bx - 17 * be}" cy="${by + 18 * be}" r="${2.2 * be}" style="fill:#fff;opacity:.7"/>`), portal() {
    // o centro da pupila do olho da esquerda de quem vê, no desenho do cão
    const [ox, oy] = p.lugar.cena(...OLHO.centro);
    return { x: ox, y: oy, s: (OLHO.raio * p.lugar.escala) / RAIO };
  } };
};
const OLHO = { centro: [250.5, 128.5], raio: 18 };

// 2. A van, vista dentro do olho dele.
CENAS.van = () => {
  const c = el("g"), esc = 1.62, s = doSite("van", esc, CX - 592 * esc, 1160 - 505 * esc);
  c.append(g(`<rect x="-1200" y="-1200" width="3500" height="4300" style="fill:var(--papel-2)"/>`), s.grupo);
  return { c, s, sobre: g(vinheta("v-olho", "#2a1f35")), portal() {
    const pata = [...s.svg.querySelectorAll("ellipse")].find((e) => e.getAttribute("rx") === "30" && e.getAttribute("ry") === "24");
    const q = onde(pata, c);
    return { x: q.x, y: q.y, s: (Math.min(q.w, q.h) * 0.49) / RAIO };
  } };
};

// 3. O banho, dentro da patinha pintada na van.
CENAS.banho = () => {
  const c = el("g"), esc = 2.3, s = doSite("banho", esc, CX - 494 * esc, 1172 - 430 * esc);
  s.svg.querySelectorAll(".b-espuma, .b-ducha, .b-agua, .b-mangueira, .b-mao-topo, .b-mao-peito").forEach((e) => { e.style.display = "none"; });
  s.svg.querySelectorAll(".b-molhado").forEach((e) => { e.style.display = "none"; });
  // o moicano de espuma: preso à cabeça, para mexer com ela
  const puffs = [[-62, 6, 44], [62, 8, 42], [-26, -12, 52], [30, -14, 52], [-36, -66, 46], [32, -70, 47], [-2, -96, 48], [-24, -138, 42], [26, -142, 43], [2, -186, 41], [14, -230, 33], [30, -264, 22]];
  const t = (cls, extra, cor) => puffs.map(([x, y, r], i) => `<circle data-i="${i}" cx="${x}" cy="${y}" r="${r + extra}" class="puff ${cls}" ${cor ? `style="fill:${cor}"` : ""}/>`).join("");
  const espuma = g(`${t("t", 8)}${t("", 0, "#fff")}${puffs.map(([x, y, r], i) => `<path class="puff" data-i="${i}" d="M${f1(x - r * 0.62)} ${f1(y + r * 0.2)}A${f1(r * 0.66)} ${f1(r * 0.66)} 0 0 0 ${f1(x + r * 0.2)} ${f1(y + r * 0.62)}" style="fill:none;stroke:var(--aco);stroke-width:7;stroke-linecap:round"/>`).join("")}`, { transform: "translate(329 40) scale(.94)", class: "moicano" });
  $(".cao-cabeca", s.svg).append(espuma);
  const bolha = (x, y, r, op = 1) => `<g class="solta" style="opacity:${op}"><circle cx="${x}" cy="${y}" r="${r}" style="fill:#fff;fill-opacity:.34;stroke:var(--tinta);stroke-width:${f1(Math.max(4, r * 0.055))};stroke-opacity:.55"/><path d="M${f1(x - r * 0.62)} ${f1(y - r * 0.2)}A${f1(r * 0.66)} ${f1(r * 0.66)} 0 0 1 ${f1(x - r * 0.1)} ${f1(y - r * 0.64)}" style="fill:none;stroke:#fff;stroke-width:${f1(Math.max(5, r * 0.13))};stroke-linecap:round"/></g>`;
  c.append(g(`<rect x="-1200" y="-1200" width="3500" height="4300" class="l"/>`), s.grupo,
    g([[150, 640, 46], [236, 540, 26], [118, 860, 30], [205, 1010, 54], [930, 980, 34], [990, 1120, 22], [96, 1190, 20], [760, 560, 22], [690, 640, 14], [1010, 620, 40]].map((b) => bolha(...b)).join("")));
  const P = { x: 868, y: 800, r: 132 };
  return { c, s, P, sobre: g(vinheta("v-pata", "#2a1f35")),
    // a película da bolha, por cima da cena que aparece nela
    casca: g(`<circle cx="${P.x}" cy="${P.y}" r="${P.r}" style="fill:none;stroke:var(--tinta);stroke-width:8;stroke-opacity:.6"/><path d="M${P.x - 88} ${P.y - 22}A92 92 0 0 1 ${P.x - 10} ${P.y - 92}" style="fill:none;stroke:#fff;stroke-width:17;stroke-linecap:round"/><path d="M${P.x + 78} ${P.y + 50}A92 92 0 0 1 ${P.x + 46} ${P.y + 80}" style="fill:none;stroke:#fff;stroke-width:10;stroke-linecap:round;opacity:.8"/>`),
    portal: () => ({ x: P.x, y: P.y, s: P.r / RAIO }) };
};

// 4. O secador, dentro da bolha: ele vira uma nuvem.
CENAS.secagem = () => {
  const c = el("g"), p = cao("nuvem", { x: 600, chao: 2190, alt: 1400 });
  const b = p.lugar.borda, cor = p.lugar.cor;
  // tufos redondos em volta do contorno, na cor do pelo dali: atrás, uma volta mais escura e maior
  const volta = (pts, cx, cy, fora, raio, dentro, filtro = () => true) => pts.filter(filtro).map((q, i) => {
    const dx = q.x - cx, dy = q.y - cy, d = Math.hypot(dx, dy) || 1, r = raio * (0.86 + (((i * 37) % 10) / 10) * 0.34), k = fora * (0.8 + (((i * 53) % 10) / 10) * 0.45);
    return { x: q.x + (dx / d) * k, y: q.y + (dy / d) * k, r, cor: cor(q.x - (dx / d) * dentro, q.y - (dy / d) * dentro) };
  });
  const cab = [329, 195], cor2 = [349, 640];
  const circ = (l, tom) => l.map((q) => `<circle class="tufo" cx="${f1(q.x)}" cy="${f1(q.y)}" r="${f1(q.r)}" style="fill:${tom ? tom(q.cor) : q.cor}"/>`).join("");
  const escuro = (v) => (v.includes("claro") ? "color-mix(in srgb, var(--pelo-claro) 72%, var(--pelo))" : v.includes("tinta") ? "#3d3148" : `color-mix(in srgb, ${v} 78%, #2a1f35)`);
  const atras = g(circ(volta(b.corpo, ...cor2, 40, 74, 30), escuro) + circ(volta(b.corpo, ...cor2, 8, 66, 30)) + circ(volta(b.cabeca, ...cab, 58, 60, 24, (q) => q.a < 40 || q.a > 140), escuro) + circ(volta(b.cabeca, ...cab, 20, 56, 24, (q) => q.a < 40 || q.a > 140)));
  p.todo.prepend(atras);
  // o topete e o peito fofos, na frente
  const topete = [[330, -14, 46], [278, -4, 38], [386, -6, 38], [246, 46, 46], [414, 44, 46], [300, 30, 54], [358, 28, 56]];
  p.cabeca.append(g(topete.map(([x, y, r]) => circ([{ x, y, r, cor: x === 330 ? "var(--pelo-claro)" : "var(--pelo)" }])
    + `<path class="tufo" d="M${f1(x - r * 0.72)} ${f1(y + r * 0.12)}A${f1(r * 0.74)} ${f1(r * 0.74)} 0 0 0 ${f1(x + r * 0.12)} ${f1(y + r * 0.72)}" style="fill:none;stroke:${x === 330 ? "color-mix(in srgb, var(--pelo-claro) 72%, var(--pelo))" : "var(--pelo-sombra)"};stroke-width:8;stroke-linecap:round"/>`).join("")));
  const parede = "color-mix(in srgb, #2a1f35 90%, #f2ebdf)", M = { x: 222, y: 640, r: 140 };
  c.append(g(`<rect x="-1200" y="-1200" width="3500" height="4300" style="fill:${parede}"/>
    <g style="fill:none;stroke:#f2ebdf;stroke-width:3;opacity:.09">${Array.from({ length: 40 }, (_, i) => `<path d="M${-1200 + i * 90} -1200V3100"/>`).join("")}</g>
    <path d="M${M.x} ${M.y - M.r - 90}L${M.x - 60} ${M.y - M.r + 10}M${M.x} ${M.y - M.r - 90}L${M.x + 60} ${M.y - M.r + 10}" style="stroke:var(--caramelo);stroke-width:8;stroke-linecap:round"/><circle cx="${M.x}" cy="${M.y - M.r - 92}" r="10" style="fill:var(--aco)"/>
    <circle cx="${M.x}" cy="${M.y}" r="${M.r + 24}" style="fill:var(--caramelo)"/><circle cx="${M.x}" cy="${M.y}" r="${M.r + 24}" style="fill:none;stroke:#2a1f35;stroke-width:7"/>`),
  p.grupo,
  // secador de pedestal, soprando da direita
  g(`<g transform="translate(968 1290) rotate(-12)"><rect x="60" y="20" width="46" height="900" style="fill:var(--aco-sombra);stroke:#2a1f35;stroke-width:8"/><path d="M-116 -52L-20 -84H120V84H-20L-116 52Z" style="fill:var(--aco);stroke:#2a1f35;stroke-width:9;stroke-linejoin:round"/><rect x="-138" y="-62" width="34" height="124" rx="14" style="fill:#2a1f35"/><path d="M-6 -52H100" style="stroke:#fff;stroke-width:9;stroke-linecap:round;opacity:.75"/><circle cx="60" cy="16" r="22" style="fill:var(--caramelo);stroke:#2a1f35;stroke-width:7"/></g>`),
  g(`<g class="sopro" style="fill:none;stroke:#f2ebdf;stroke-width:9;stroke-linecap:round;opacity:.85;stroke-dasharray:46 30"><path d="M806 1282q-34 -22 -66 0t-66 0"/><path d="M812 1340q-38 -20 -74 0t-74 0t-52 0"/><path d="M808 1398q-34 -22 -66 0t-66 0"/></g>`));
  return { c, p, M, sobre: g(vinheta("v-bolha", "#ffffff", 0.8)),
    casca: g(`<circle cx="${M.x}" cy="${M.y}" r="${M.r}" style="fill:none;stroke:#2a1f35;stroke-width:7"/><path d="M${M.x - 92} ${M.y + 30}L${M.x + 6} ${M.y - 104}M${M.x - 66} ${M.y + 62}L${M.x + 60} ${M.y - 110}" style="stroke:#fff;stroke-width:15;stroke-linecap:round;opacity:.55"/>`),
    portal: () => ({ x: M.x, y: M.y, s: M.r / RAIO }) };
};

// 5. O espelho: de laço, com a unha feita e o ego lá em cima.
CENAS.espelho = () => {
  const c = el("g"), p = cao("espelho-cao", { x: 552, chao: 1740, alt: 1180, vira: true });
  const le = 3.9, lx = 329, ly = 366, T = { x: 329, y: 470, r: 37 };
  p.cabeca.append(g(`<g class="pendurada" data-c="${T.x} ${ly + 8}"><path d="M${T.x} ${ly + 16}V${T.y - T.r - 6}" style="stroke:#2a1f35;stroke-width:9"/><circle cx="${T.x}" cy="${T.y - T.r - 4}" r="10" style="fill:none;stroke:#2a1f35;stroke-width:6"/><circle cx="${T.x}" cy="${T.y}" r="${T.r + 9}" style="fill:var(--caramelo);stroke:#2a1f35;stroke-width:6"/><circle class="medalha" cx="${T.x}" cy="${T.y}" r="${T.r}" style="fill:var(--papel-3)"/></g>`),
    el("use", { href: "#laco", x: lx - 30 * le, y: ly - 20 * le, width: 60 * le, height: 40 * le }));
  // esmalte caramelo nas patas da frente, preso a cada pé
  [[[152, 892], [182, 897], [213, 893]], [[362, 899], [393, 904], [423, 899]]].forEach((us, i) => {
    const pe = p.todo.querySelector(`.cao-pe[data-lado="${i}"]`);
    pe.append(g(us.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="8.5" ry="10" style="fill:var(--caramelo);stroke:#2a1f35;stroke-width:3.5"/><ellipse cx="${x - 2.6}" cy="${y - 3.6}" rx="2.2" ry="3" style="fill:#fff"/>`).join("")));
  });
  const fundo = "color-mix(in srgb, var(--aco) 62%, #fbf8f2)";
  c.append(g(`<rect x="-1200" y="-1200" width="3500" height="4300" style="fill:${fundo}"/>
    <path d="M-1200 1500H2300V3100H-1200Z" style="fill:color-mix(in srgb, var(--aco-sombra) 45%, var(--aco))"/>
    <g style="fill:#fff;opacity:.5"><path d="M-300 1500L420 -1200H640L-80 1500Z"/><path d="M20 1500L740 -1200H800L80 1500Z"/></g>
    <path d="M-1200 1500H2300" style="stroke:#2a1f35;stroke-width:6;opacity:.35"/>
    <rect x="-1200" y="1718" width="3500" height="74" style="fill:#2a1f35"/><path d="M-1200 1722H2300" style="stroke:var(--aco-sombra);stroke-width:8"/>
    <rect x="-1200" y="1792" width="3500" height="1300" style="fill:color-mix(in srgb, #2a1f35 82%, #f2ebdf)"/>
    <ellipse cx="552" cy="1726" rx="330" ry="20" style="fill:#000;opacity:.3"/>`),
  p.grupo, g(brilho(908, 850, 46) + brilho(972, 948, 24) + brilho(196, 730, 34) + brilho(900, 1590, 32) + brilho(462, 1652, 20)));
  return { c, p, T, portal: () => { const q = onde($(".medalha", p.cabeca), c); return { x: q.x, y: q.y, s: q.w / 2 / RAIO }; } };
};

// 6. A volta para casa, gravada na medalhinha. O celular está no aparador, lá dentro.
CENAS.casa = () => {
  const c = el("g"), esc = 1.6, X0 = 22 - 158 * esc, Y0 = 1610 - 860 * esc, s = doSite("casa", esc, X0, Y0);
  // a tigela do aparador sai: no filme, o lugar dela é do celular
  [...s.svg.querySelectorAll("path")].filter((e) => /^M(-[\d.]+) 0C\1 -4 /.test(e.getAttribute("d"))).forEach((e) => e.remove());
  c.append(g(`<rect x="-1400" y="-1400" width="3900" height="4700" style="fill:color-mix(in srgb, var(--papel-2) 90%, var(--tinta))"/>`), s.grupo, g(brilho(96, 936, 34) + brilho(402, 856, 26) + brilho(150, 826, 18)));
  // até onde a porta já abriu: a borda solta da folha (o celular fica atrás dela)
  const borda = () => X0 + Number(/^M(-?[\d.]+)/.exec(s.svg.querySelector(".c-folha").getAttribute("d"))[1]) * esc;
  return { c, s, borda, sobre: g(vinheta("v-medalha", "#d57a2b", 0.74)), portal() {
    // o lugar do celular no aparador, em cm de verdade (mesma conta do cenário do site)
    const m = pecas.CENAS.casa.medidas(s.lugar), ad = 4.55, sen = Math.sin(m.ang * RAD), cos = Math.cos(m.ang * RAD);
    const Lx = m.X1 - 1 - 82 * cos, dL = 2.4 + 0.82 * sen, ve0 = (m.X0 * ad) / 2.4, ve1 = (Lx * ad) / dL, ap = (ve0 + ve1) / 2, la = Math.min(46, 0.4 * (ve1 - ve0));
    const cm = (m.u * 2) / ad, [px, py] = m.P(ap - la * 0.12, 86, ad);
    // na cena do celular ele tem 15,5 cm e fica em pé sobre a linha do tampo
    const alto = (470 * 844) / 390 + 34, esc2 = (15.5 * cm * esc) / alto;
    const X = X0 + px * esc, Y = Y0 + py * esc, bx = 306 + 235, by = 548 + alto - 17;
    return { x: X + (CX - bx) * esc2, y: Y + (CY - by) * esc2, s: esc2 };
  } };
};

/* ---------- câmera ---------- */
const ORDEM = ["celular", "van", "banho", "secagem", "espelho", "casa"], N = ORDEM.length;
const cenas = ORDEM.map((nome) => ({ nome, ...CENAS[nome]() }));
cenas.forEach((c, i) => {
  // a janela por onde cada cena aparece (menos o celular, que está solto em cima do aparador)
  const pinta = [c.c, c.sobre].filter(Boolean);
  c.dentro = el("g", {}, pinta);
  if (c.nome !== "celular") {
    defs.append(el("clipPath", { id: `portal-${i}` }, [el("circle", { cx: CX, cy: CY, r: RAIO })]));
    c.dentro.setAttribute("clip-path", `url(#portal-${i})`);
  }
  c.camada = el("g", { "data-cena": c.nome }, [c.dentro]);
  c.capa = el("g", {}, [c.casca]);
  mundo.append(c.camada);
});

const vao = el("rect", { x: -90000, y: -90000, width: 1, height: 180000 });
defs.append(el("clipPath", { id: "vao-porta" }, [vao]));
const junta = ([a, b, c], [d, e, f]) => [a * d, a * e + b, a * f + c]; // aplica [d, e, f] e depois [a, b, c]
function camera(u) {
  u = ((u % N) + N) % N;
  const k = Math.floor(u), f = u - k;
  for (const c of cenas) { c.camada.removeAttribute("transform"); if (!c.camada.isConnected) mundo.append(c.camada); c.p2 = c.portal(); }
  const p = cenas[k].p2;
  const Fx = (p.x - p.s * CX) / (1 - p.s), Fy = (p.y - p.s * CY) / (1 - p.s), z = Math.pow(p.s, -f);
  const M = [z, Fx - z * Fx, Fy - z * Fy];
  const q = cenas[(k + N - 1) % N].p2;
  const lista = [[(k + N - 1) % N, junta(M, [1 / q.s, CX - q.x / q.s, CY - q.y / q.s])], [k, M]];
  let filho = junta(M, [p.s, p.x - p.s * CX, p.y - p.s * CY]);
  for (let i = 1; i < 3; i++) {
    const j = (k + i) % N, r = cenas[j].p2;
    if (filho[0] * L > (cenas[(j + N - 1) % N].nome === "celular" ? 22 : 6)) lista.push([j, filho]);
    filho = junta(filho, [r.s, r.x - r.s * CX, r.y - r.s * CY]);
  }
  // o celular visto de fora, na casa: só o pedaço que a porta já descobriu
  const fone = cenas[0], casa = cenas[N - 1], deLonge = k !== 0 && lista.some(([i]) => i === 0);
  if (deLonge) { vao.setAttribute("width", f1(90000 + CX + (casa.borda() - casa.p2.x) / casa.p2.s)); fone.dentro.setAttribute("clip-path", "url(#vao-porta)"); } else fone.dentro.removeAttribute("clip-path");
  const some = (v, de, ate) => Math.min(1, Math.max(0, (ate - v) / (ate - de)));
  mundo.replaceChildren(...lista.map(([i, m]) => {
    const c = cenas[i], t = `matrix(${m[0]} 0 0 ${m[0]} ${m[1]} ${m[2]})`;
    c.camada.setAttribute("transform", t);
    c.capa.setAttribute("transform", t);
    // a sombra da borda do portal some antes de a cena encher a tela; o brilho da bolha e do espelho, antes de encostar na lente
    c.dentro.style.opacity = c.nome === "van" ? 1 - some(m[0] * L, 22, 60) : 1;
    if (c.sobre) c.sobre.style.opacity = some(m[0], 0.3, 0.8);
    if (c.casca) c.capa.style.opacity = some(m[0] * c.p2.s, 0.3, 0.62);
    c.camada.classList.toggle("longe", m[0] > 4);
    if (c.nome === "celular") $(".sem-cabecalho", c.c).style.opacity = 1 - some(m[0], 1.25, 1.7);
    return c.camada;
  }), ...lista.slice().reverse().filter(([i]) => cenas[i].casca).map(([i]) => cenas[i].capa));
  return { cena: cenas[k].nome, zoom: z };
}

/* ---------- roteiro e tempos ---------- */
const R = await (await fetch("roteiro.json")).json();
// distância que a câmera anda entre as cenas, em "vezes" (log): com ela a velocidade do zoom fica uniforme
for (const c of cenas) { c.camada.removeAttribute("transform"); c.p2 = c.portal(); }
const passo = cenas.map((c) => Math.log(1 / c.p2.s)), soma = [0];
passo.forEach((p, i) => { soma[i + 1] = soma[i] + p; });
const paraG = (u) => { const k = Math.min(N - 1, Math.floor(u)); return soma[k] + (u - k) * passo[k]; };
const paraU = (G) => { let k = 0; while (k < N - 1 && G >= soma[k + 1]) k += 1; return k + (G - soma[k]) / passo[k]; };

// cada fala: [começo, fim]. Sem a voz gravada, o tempo sai do tamanho da frase
function tempos() {
  if (R.tempos) return R.tempos;
  const dur = (t) => 0.5 + t.length * 0.052;
  let t = 0.35;
  return R.cenas.map((c) => {
    const falas = c.falas.map((f) => { const d = [t, t + dur(f)]; t = d[1] + 0.34; return d; });
    t += (c.mergulho || 0) - 0.34;
    return falas;
  });
}
const T = tempos();
const FIM = R.fim || T.at(-1).at(-1)[1] + 0.55;
// a câmera: parada (com um empurrãozinho) enquanto ele fala, mergulho entre uma cena e outra
const pontos = [];
R.cenas.forEach((c, i) => {
  if (c.id === "de-novo") return;
  const G = c.u === N ? soma[N] : paraG(c.u), ini = i ? T[i][0][0] - 0.12 : 0, fim = c.u === N ? FIM : T[i].at(-1)[1] + 0.2;
  const [a, b] = i === 0 ? [0, 0.1] : c.u === N ? [-0.16, 0] : [-0.07, 0.07];
  pontos.push([ini, G + a], [fim, G + b]);
});
function zoomEm(t) {
  let i = 0;
  while (i < pontos.length - 2 && t >= pontos[i + 1][0]) i += 1;
  const [t0, g0] = pontos[i], [t1, g1] = pontos[i + 1], x = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))), h = t1 - t0;
  if (i % 2 === 0) return g0 + (g1 - g0) * x;
  // no mergulho, começa e termina na velocidade das paradas
  const v0 = (pontos[i][1] - pontos[i - 1][1]) / (pontos[i][0] - pontos[i - 1][0]) * h, v1 = (pontos[i + 2][1] - pontos[i + 1][1]) / (pontos[i + 2][0] - pontos[i + 1][0]) * h;
  const x3 = x * x * x, e = x3 * (10 + x * (-15 + 6 * x)), a = x3 * (-6 + x * (8 - 3 * x)) + x, b = x3 * (-4 + x * (7 - 3 * x));
  return g0 + (g1 - g0) * e + v0 * a + v1 * b;
}

/* ---------- legendas ---------- */
// a primeira linha conta; a segunda, em caramelo, dá a resposta
await document.fonts.ready;
await document.fonts.load("800 76px 'Bricolage Grotesque'");
const falas = [];
R.cenas.forEach((c, i) => {
  let topo = R.legendaY;
  c.falas.forEach((texto, k) => {
    const cara = k === 1, alt = 104;
    const t = el("text", { "font-size": 76, style: `fill:${cara ? "#2a1f35" : "#fbf8f2"}` });
    t.textContent = texto;
    const dentro = el("g", { class: "leg" }, [t]), fora = el("g", {}, [dentro]);
    legendas.append(fora);
    let b = t.getBBox();
    if (b.width > 850) { t.setAttribute("font-size", f1((76 * 850) / b.width)); b = t.getBBox(); }
    dentro.prepend(el("rect", { x: -28, y: -alt * 0.72, width: b.width + 56, height: alt, rx: 24, style: `fill:${cara ? "#d57a2b" : "#2a1f35"}` }));
    dentro.setAttribute("transform", `translate(${f1(-b.width / 2)} ${f1(alt * 0.22)})`);
    falas.push({ fora, y: topo + alt / 2, de: T[i][k][0], ate: T[i].at(-1)[1] + (c.id === "convite" ? 0.05 : 0.16), cena: i, k });
    topo += alt + 8;
  });
});
function legendar(t) {
  for (const f of falas) {
    // a primeira frase já está na tela no primeiro quadro (é ela que segura quem está rolando o feed)
    const e = f.cena || f.k ? Math.min(1, Math.max(0, (t - f.de + 0.08) / 0.26)) : 1, s = Math.min(1, Math.max(0, (t - f.ate) / 0.18));
    const volta = 1 + 2.2 * Math.pow(e - 1, 3) + 1.2 * Math.pow(e - 1, 2);
    f.fora.style.display = e > 0 && s < 1 ? "" : "none";
    f.fora.style.opacity = Math.min(1, e * 2.5) * (1 - s);
    f.fora.setAttribute("transform", `translate(${CX} ${f1(f.y + (1 - e) * 26 - s * 18)}) scale(${(0.86 + 0.14 * volta - s * 0.05).toFixed(4)})`);
  }
}

/* ---------- atuação ---------- */
const porNome = Object.fromEntries(cenas.map((c) => [c.nome, c]));
const mestre = gsap.timeline({ paused: true });
const H = meta.viewBox[3];
const fala = (id, k = 0) => T[R.cenas.findIndex((c) => c.id === id)][k]?.[0];
const chega = (id) => fala(id) - 0.12;
const elenco = (raiz, lugar) => { const mola = molas.montar(raiz, H); molas.ativar(mola, true); return { a: pecas.ator(gsap, raiz, lugar, mola), mola }; };
const cresce = (tl, els, t, dur, de = 0, ease = "back.out(2.2)", passoT = 0.02) => { gsap.set(els, { transformOrigin: "50% 50%", scale: de }); els.forEach((e, i) => tl.to(e, { scale: 1, duration: dur, ease }, t + i * passoT)); };
const faiscas = (tl, raiz, t) => [...raiz.querySelectorAll(".faisca")].forEach((e, i) => {
  gsap.set(e, { scale: 0, svgOrigin: e.dataset.c });
  tl.to(e, { scale: 1, rotation: 30, svgOrigin: e.dataset.c, duration: 0.3, ease: "back.out(2)" }, t + i * 0.13).to(e, { scale: 0.45, rotation: 60, svgOrigin: e.dataset.c, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: 9 }, t + 0.35 + i * 0.13);
});

// 1. no celular: abana o rabo, inclina a cabeça na reclamação; no fim, percebe que marcaram de novo
{
  const { p } = porNome.celular, { a } = elenco(p.grupo, p.lugar);
  a.inicio(mestre);
  mestre.add(a.respira(), 0).add(a.piscadas([0.9, 3.1], 100), 0).add(a.abana("feliz", fala("celular", 1) - 0.1), 0);
  a.inclina(mestre, 1, fala("celular", 1) - 0.1, 11);
  mestre.add(a.vira(0, 0, 0.3), fala("perto") - 0.3).add(a.abana("calmo", 3), fala("perto") - 0.2);
  a.olhos(mestre, 0.62, fala("perto", 1) - 0.1, 0.25);
  a.olhos(mestre, 1, fala("perto", 1) + 0.9, 0.2);
  const n = fala("de-novo");
  mestre.add(a.abana("feliz", n - fala("convite")), fala("convite") - 0.6);
  a.inclina(mestre, -1, n - 0.05, 12);
  a.orelhas(mestre, 30, -6, n - 0.05, 0.16);
  mestre.add(a.vira(0, 0, 0.34), FIM - 0.4);
  a.orelhas(mestre, 0, 0, FIM - 0.4, 0.3);
}
// 2. a van chega por dentro do olho dele (história do site)
{
  const { s } = porNome.van, mola = molas.montar(s.svg, H);
  molas.ativar(mola, true);
  mestre.add(pecas.CENAS.van.anima(gsap, s.svg, s.lugar, mola), chega("van") - 1.75);
}
// 3. o banho: a espuma vira moicano na segunda frase
{
  const { s, c } = porNome.banho, { a } = elenco(s.svg, s.lugar), t = fala("banho", 1) - 0.12;
  a.inicio(mestre);
  mestre.add(a.respira(), 0).add(a.piscadas([1.7, 4.4, 6.9], 8), chega("banho") - 2).add(a.abana("quieto"), 0);
  a.olhos(mestre, 0.45, chega("banho") - 0.6, 0.5);
  const puffs = [...c.querySelectorAll(".puff")], alto = puffs.filter((e) => +e.dataset.i > 4);
  gsap.set(puffs, { transformOrigin: "50% 50%" });
  gsap.set(alto, { scale: 0 });
  alto.forEach((e) => mestre.to(e, { scale: 1, duration: 0.3, ease: "back.out(2.6)" }, t + (+e.dataset.i - 5) * 0.05));
  a.olhos(mestre, 1.06, t + 0.12, 0.12);
  a.olhar(mestre, 0, t);
  a.olhos(mestre, 0.6, t + 1.05, 0.3);
  const topete = c.querySelector(".moicano > *") ? c.querySelector(".moicano") : null;
  if (topete) { const inner = el("g", {}, [...topete.childNodes]); topete.append(inner); mestre.fromTo(inner, { rotation: -2.4, svgOrigin: "0 30" }, { rotation: 2.4, svgOrigin: "0 30", duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0); }
  [...c.querySelectorAll(".solta")].forEach((e, i) => mestre.fromTo(e, { y: 14, x: -5 }, { y: -26 - (i % 3) * 14, x: 6, duration: 2.6 + (i % 4) * 0.5, ease: "sine.inOut", yoyo: true, repeat: -1 }, -i * 0.4 + 4));
}
// 4. o secador: na segunda frase ele estufa e vira nuvem
{
  const { p, c } = porNome.secagem, { a, mola } = elenco(p.grupo, p.lugar), t = fala("secagem", 1) - 0.1;
  a.inicio(mestre);
  mestre.add(a.respira(), 0).add(a.piscadas([1.2, 3.9, 6.1], 8), chega("secagem") - 2);
  a.olhos(mestre, 0.42, chega("secagem") - 1, 0.3);
  mestre.set(mola, { lado: -1 }, 0);
  a.vento(mestre, 0.5, chega("secagem") - 1, 0.4);
  cresce(mestre, [...c.querySelectorAll(".tufo")], t, 0.55, 0, "elastic.out(1, 0.45)", 0.0012);
  mestre.to(p.todo, { scaleX: 1.035, svgOrigin: a.pe, duration: 0.12, ease: "power2.out" }, t).to(p.todo, { scaleX: 1, svgOrigin: a.pe, duration: 0.6, ease: "elastic.out(1, 0.4)" }, t + 0.12);
  a.vento(mestre, 0.12, t, 0.2);
  a.olhos(mestre, 1.08, t, 0.1);
  mestre.add(a.vira(-1, 5, 0.4), t + 0.7);
  mestre.fromTo(c.querySelector(".sopro"), { strokeDashoffset: 0 }, { strokeDashoffset: 760, duration: 2, ease: "none", repeat: -1 }, 0);
}
// 5. o espelho: brilho nas unhas e no laço; na segunda frase, o olhar de quem se acha
{
  const { p, c } = porNome.espelho, { a } = elenco(p.grupo, p.lugar), t = fala("espelho", 1) - 0.1;
  a.inicio(mestre);
  mestre.add(a.respira(), 0).add(a.piscadas([1.4, 4.9], 8), chega("espelho") - 2).add(a.abana("calmo"), 0);
  faiscas(mestre, c, chega("espelho") + 0.1);
  a.inclina(mestre, 1, chega("espelho") - 0.2, 5);
  mestre.add(a.vira(-1, 8, 0.45), t);
  a.olhos(mestre, 0.46, t, 0.3);
  const m = c.querySelector(".pendurada");
  mestre.fromTo(m, { rotation: -5, svgOrigin: m.dataset.c }, { rotation: 5, svgOrigin: m.dataset.c, duration: 0.62, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0);
}
let festa;
// 6. em casa (história do site): a porta abre, e o celular está no aparador
{
  const { s, c } = porNome.casa, mola = molas.montar(s.svg, H);
  molas.ativar(mola, true);
  festa = { tl: pecas.CENAS.casa.anima(gsap, s.svg, s.lugar, mola).pause(), de: chega("casa") - 1.25 };
  faiscas(mestre, c, chega("casa") + 0.2);
}

/* ---------- um quadro do filme ---------- */
function quadro(t) {
  t = Math.min(Math.max(t, 0), FIM);
  mestre.time(t);
  festa.tl.time(t < chega("banho") ? FIM - festa.de + t : Math.max(0, t - festa.de));
  camera(t >= FIM ? 0 : paraU(Math.min(zoomEm(t), soma[N] - 1e-6)));
  legendar(t);
}
window.filme = { quadro, camera, FIM, T, R, falas, pontos, cenas };
quadro(0);
document.documentElement.dataset.pronto = "1";
