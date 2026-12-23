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
  // por baixo de cada olho, a pálpebra: o mesmo desenho em tom de sombra, que aparece quando o olho fecha
  // (sem ela, no olho fechado aparecia o pelo claro da cara e o furo do brilho)
  $$(".r-olho", simbolo).forEach((olho) => {
    const tampa = olho.cloneNode(true);
    tampa.querySelectorAll("*").forEach((n) => ["style", "id", "class"].forEach((a) => n.removeAttribute(a)));
    tampa.setAttribute("class", "r-palpebra");
    tampa.setAttribute("style", "fill:var(--pelo-sombra)");
    olho.before(tampa);
  });
  // manchas do malhado: entram acima da sombra e ficam presas à silhueta (o grupo .r-recorte já corta)
  let corte = $("#cao-silhueta", defs);
  if (!corte) { corte = el("clipPath", { id: "cao-silhueta" }, [el("use", { href: "#cao-base" })]); defs.append(corte); }
  const manchas = el("g", { class: "r-mancha", style: "fill:var(--mancha)" }, (meta.manchas || []).map((d) => el("path", { d })));
  const sombra = $(".r-sombra", simbolo), recorte = $(".r-recorte", simbolo);
  if (sombra) sombra.after(manchas);
  else if (recorte) recorte.prepend(manchas);
}

const COR = { claro: "--pelo-claro", sombra: "--pelo-sombra", cinza: "--pelo-cinza", tinta: "--tinta" };
const cor = (papel) => `var(${COR[papel] || "--pelo"})`;

// o cão articulado: corpo, cabeça, orelhas e rabo recortados do mesmo símbolo.
// Vale para o cão do topo, a carteirinha, o final e as cenas da jornada.
function boneco(meta, id) {
  const [, , w, h] = meta.viewBox;
  const patas = meta.patas || [];
  const recortes = [meta.cabeca?.poligono, meta.rabo?.poligono, ...patas.map((p) => p.poligono)].filter(Boolean);
  const orelhas = meta.cabeca ? meta.orelhas || [] : [];
  const defs = [el("clipPath", { id: `${id}-corpo` }, [el("path", { d: [`M-50 -50H${w + 50}V${h + 50}H-50Z`, ...recortes].join(" "), "clip-rule": "evenodd" })])];
  // cabeça, orelhas e rabo usam máscara com uma folga de 2 px por cima do que fica atrás: sem a folga, a emenda vira um fio claro.
  // A cabeça sai sem as orelhas (o corte delas é exato, e a folga fica por conta da orelha, que vem por cima).
  // A máscara vale pela transparência (mask-type: alpha), nunca pela cor, e o que ela não mostra sai por recorte: no "forçar
  // páginas escuras" (Opera, Chrome) o preto das máscaras por cor é ignorado, e cada peça desenhava o cão inteiro.
  const quadro = `M-50 -50H${w + 50}V${h + 50}H-50Z`;
  const area = { maskUnits: "userSpaceOnUse", x: -50, y: -50, width: w + 100, height: h + 100, style: "mask-type:alpha" };
  const sem = (nome, tira) => {
    defs.push(el("clipPath", { id: `${id}-${nome}-sem` }, [el("path", { d: [...tira, quadro].join(" "), "clip-rule": "evenodd" })]));
    return { "clip-path": `url(#${id}-${nome}-sem)` };
  };
  const mascara = (nome, d, { tira = [], tinta = "#fff" } = {}) => defs.push(el("mask", { id: `${id}-${nome}`, ...area }, [
    el("path", { d, style: `fill:${tinta};stroke:${tinta};stroke-width:4;stroke-linejoin:round`, ...(tira.length ? sem(nome, tira) : {}) }),
  ]));
  if (meta.cabeca) mascara("cabeca", meta.cabeca.poligono, { tira: orelhas.map((o) => o.poligono) });
  // rabo com dobra: a base vai até um pouco depois da linha da dobra e a ponta começa um pouco antes dela,
  // para a emenda não abrir quando a ponta gira em volta da dobra
  const dobra = meta.rabo?.dobra;
  if (meta.rabo && dobra) {
    const [px, py] = meta.rabo.pivo, [jx, jy] = dobra, L = Math.hypot(jx - px, jy - py) || 1;
    const ux = (jx - px) / L, uy = (jy - py) / L, N = 4000, folga = 6;
    // tudo o que fica do lado da base, até um pouco antes da dobra: sai da ponta
    const cx = jx - ux * folga, cy = jy - uy * folga, fx = cx - ux * N, fy = cy - uy * N;
    const antes = [[cx - uy * N, cy + ux * N], [cx + uy * N, cy - ux * N], [fx + uy * N, fy - ux * N], [fx - uy * N, fy + ux * N]]
      .map(([x, y], i) => `${i ? "L" : "M"}${Math.round(x)} ${Math.round(y)}`).join("") + "Z";
    // o fim da base some aos poucos (de "folga" a "folga + 9" depois da dobra): sem linha reta no meio do pelo
    const fim = `${id}-rabo-fim`, xy = (d) => [Math.round(jx + ux * d), Math.round(jy + uy * d)];
    const [x1, y1] = xy(folga), [x2, y2] = xy(folga + 9);
    defs.push(el("linearGradient", { id: fim, gradientUnits: "userSpaceOnUse", x1, y1, x2, y2 }, [
      el("stop", { offset: 0, "stop-color": "#fff" }), el("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 })]));
    mascara("rabo", meta.rabo.poligono, { tinta: `url(#${fim})` });
    mascara("rabo-ponta", meta.rabo.poligono, { tira: [antes] });
  } else if (meta.rabo) mascara("rabo", meta.rabo.poligono);
  orelhas.forEach((o, i) => {
    mascara(`orelha${i}`, o.poligono);
    defs.push(el("clipPath", { id: `${id}-orelha${i}-corte` }, [el("path", { d: o.poligono })]));
  });
  // patas da frente: antebraço e pé em peças separadas (o pé se solta no pulso), com a mesma folga por cima do corpo
  patas.forEach((p, i) => {
    const y = p.pe[1];
    mascara(`pata${i}`, p.poligono, { tira: [`M-50 ${y + 1}H${w + 50}V${h + 50}H-50Z`] });
    mascara(`pe${i}`, p.poligono, { tira: [`M-50 -50H${w + 50}V${y - 1}H-50Z`] });
    defs.push(el("clipPath", { id: `${id}-pata${i}-corte` }, [el("path", { d: p.poligono })]));
  });
  const uso = (corte) => el("use", { href: "#cao-arte", width: w, height: h, [corte === "corpo" ? "clip-path" : "mask"]: `url(#${id}-${corte})` });
  const todo = el("g", { class: "cao-todo" });
  // pescoço e base do rabo ficam atrás do corpo e só aparecem quando a cabeça inclina ou o rabo abana
  const fundo = (classe, [cx, cy, rx, ry, papel]) => todo.append(el("ellipse", { class: classe, cx, cy, rx, ry, style: `fill:${cor(papel)}` }));
  if (meta.pescoco) fundo("cao-pescoco", meta.pescoco);
  if (meta.cabeca) {
    // ombros por baixo da cabeça: faixa ao longo da borda de baixo do recorte, presa à silhueta.
    // Quando a cabeça vira, é ela que aparece no lugar do vão (o corpo é cortado sem a cabeça).
    const faixa = Math.round(h * 0.07);
    const acima = meta.cabeca.poligono.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${x} ${Number(y) - faixa}`);
    defs.push(el("mask", { id: `${id}-ombros`, ...area }, [
      el("path", { d: `${meta.cabeca.poligono} ${acima}`, style: "fill:#fff;fill-rule:evenodd", ...(orelhas.length ? { "clip-path": `url(#${id}-cabeca-sem)` } : {}) }),
    ]));
    todo.append(el("g", { mask: `url(#${id}-ombros)` }, [
      el("rect", { class: "cao-ombros", x: -50, y: -50, width: w + 100, height: h + 100, "clip-path": "url(#cao-silhueta)", style: `fill:${cor(meta.pescoco?.[4])}` }),
    ]));
  }
  if (meta.rabo?.base) fundo("cao-rabo-base", meta.rabo.base);
  todo.append(el("g", { class: "cao-corpo" }, [uso("corpo")]));
  // a ponta é filha da base: gira com ela e, por cima, em volta da dobra (mola em criarMolas)
  if (meta.rabo) todo.append(el("g", { class: "cao-rabo" }, dobra
    ? [uso("rabo"), el("g", { class: "cao-rabo-ponta", "data-dobra": dobra.join(" ") }, [uso("rabo-ponta")])]
    : [uso("rabo")]));
  // atrás de cada pata, a barriga e a coxa na sombra (até o pulso; abaixo dele, o chão): só aparecem quando a pata sai do lugar
  patas.forEach((p, i) => {
    const pts = p.poligono.replace(/[MZ]/g, "").split("L").map((s) => s.trim().split(/\s+/).map(Number));
    const y0 = p.pivo[1] - 4, y1 = p.pe[1], xs = pts.filter((q) => q[1] <= y1).map((q) => q[0]);
    const xa = Math.min(...xs) - 4, xb = Math.max(...xs) + 4, rr = Math.min((xb - xa) * 0.4, (y1 - y0) / 2);
    const d = `M${xa} ${y0}H${xb}V${y1 - rr}Q${xb} ${y1} ${xb - rr} ${y1}H${xa + rr}Q${xa} ${y1} ${xa} ${y1 - rr}Z`;
    todo.append(el("g", { "clip-path": `url(#${id}-pata${i}-corte)` }, [el("path", { class: "cao-pata-base", d, "clip-path": "url(#cao-silhueta)", style: "fill:var(--pelo-sombra)" })]));
  });
  // o pé fica fora do antebraço (irmão, não filho): assim ele não entorta quando o antebraço encurta
  patas.forEach((p, i) => todo.append(
    el("g", { class: "cao-pata", "data-lado": i, "data-pivo": p.pivo.join(" "), "data-pe": p.pe.join(" ") }, [uso(`pata${i}`)]),
    el("g", { class: "cao-pe", "data-lado": i }, [uso(`pe${i}`)]),
  ));
  if (meta.cabeca) {
    // embaixo de cada orelha, o pelo da lateral da cabeça: preso à silhueta e ao corte da orelha, só aparece quando ela mexe
    const bases = orelhas.map((o, i) => el("g", { "clip-path": `url(#${id}-orelha${i}-corte)` }, [
      el("path", { class: "cao-orelha-base", d: o.base, "clip-path": "url(#cao-silhueta)", style: `fill:${cor(o.papel)}` }),
    ]));
    // o centro da orelha (média dos pontos do polígono) é onde a mola põe o peso dela
    const centro = (d) => {
      const p = d.replace(/[MZ]/g, "").split("L").map((s) => s.trim().split(/\s+/).map(Number));
      return [0, 1].map((k) => Math.round(p.reduce((t, q) => t + q[k], 0) / p.length)).join(" ");
    };
    const pecas = orelhas.map((o, i) => el("g", { class: "cao-orelha", "data-lado": i, "data-pivo": o.pivo.join(" "), "data-centro": centro(o.poligono), "data-caida": o.caida ? "1" : "0" }, [uso(`orelha${i}`)]));
    todo.append(el("g", { class: "cao-cabeca" }, [...bases, uso("cabeca"), ...pecas]));
  }
  // pivôs no espaço do desenho (o GSAP usa svgOrigin)
  const origem = (g, p) => { if (g && p) g.dataset.pivo = `${p[0]} ${p[1]}`; };
  origem($(".cao-cabeca", todo), meta.cabeca?.pivo);
  origem($(".cao-rabo", todo), meta.rabo?.pivo);
  if (meta.rabo?.giro) $(".cao-rabo", todo).dataset.giro = meta.rabo.giro.join(" ");
  origem(todo, [w / 2, h]);
  return { todo, defs };
}

// camada de pele: um grupo cortado na silhueta e no recorte da parte, para pelo molhado e brilho seguirem a parte
function pele(id, parte) {
  const corte = parte === "corpo" ? { "clip-path": `url(#${id}-corpo)` } : { mask: `url(#${id}-cabeca)` };
  return el("g", corte, [el("g", { class: `cao-pele cao-pele-${parte}`, "clip-path": "url(#cao-silhueta)" })]);
}

function montarCao(caixa, meta, id) {
  const svg = el("svg", { viewBox: meta.viewBox.join(" "), "aria-hidden": "true", focusable: "false" });
  const { todo, defs } = boneco(meta, id);
  svg.append(el("defs", {}, defs), todo);
  caixa.replaceChildren(svg);
}

// borda do cão, no espaço do desenho: raios que partem do centro da cabeça e do corpo e param no contorno de fora.
// Serve para pôr espuma, tufos e gotas no lugar certo de qualquer raça (calculada uma vez por raça).
const bordas = new Map();
function borda(tipo, meta) {
  if (bordas.has(tipo)) return bordas.get(tipo);
  const d = $("#cao-base")?.getAttribute("d");
  const ctx = d && document.createElement("canvas").getContext("2d");
  if (!ctx || !window.Path2D) return null;
  const forma = new Path2D(d);
  const [, , w, h] = meta.viewBox;
  const pts = (meta.cabeca?.poligono || "").replace(/[MZ]/g, "").split("L").map((s) => s.trim().split(/\s+/).map(Number));
  const topo = Math.min(...pts.map((p) => p[1]));
  const [px, py] = meta.cabeca?.pivo || [w / 2, h * 0.42];
  const raios = (cx, cy) => {
    const saida = [];
    for (let a = 0; a < 360; a += 10) {
      const rad = (a * Math.PI) / 180, dx = Math.cos(rad), dy = Math.sin(rad);
      let r = Math.hypot(w, h);
      while (r > 0 && !ctx.isPointInPath(forma, cx + dx * r, cy + dy * r)) r -= 6;
      let fora = r + 6;
      for (let k = 0; k < 4; k++) { const m = (r + fora) / 2; if (ctx.isPointInPath(forma, cx + dx * m, cy + dy * m)) r = m; else fora = m; }
      if (r > 0) saida.push({ a, x: Math.round(cx + dx * r), y: Math.round(cy + dy * r) });
    }
    return saida;
  };
  const b = { cabeca: raios(px, (Math.max(topo, 0) + py) / 2), corpo: raios(w / 2, (py + h) / 2) };
  bordas.set(tipo, b);
  return b;
}

// cor do desenho num ponto (espaço do desenho): o papel de cima que cobre o ponto. Tufos de pelo saem da cor certa.
const cores = new Map();
function corEm(tipo) {
  if (cores.has(tipo)) return cores.get(tipo);
  const ctx = document.createElement("canvas").getContext("2d");
  const papeis = [["r-tinta", "--tinta"], ["r-claro", "--pelo-claro"], ["r-cinza", "--pelo-cinza"], ["r-sombra", "--pelo-sombra"]]
    .map(([c, v]) => [$$(`#cao-arte .${c}`).map((p) => p.getAttribute("d")).filter(Boolean).map((d) => new Path2D(d)), v]);
  const f = (x, y) => {
    for (const [ps, v] of papeis) if (ps.some((p) => ctx.isPointInPath(p, x, y))) return `var(${v})`;
    return "var(--pelo)";
  };
  cores.set(tipo, f);
  return f;
}

// Molas das orelhas: a cada quadro, cada orelha segue o movimento da cabeça com atraso, como um pêndulo preso na raiz.
// Entra a aceleração da raiz (pulo, chacoalhada) e o giro da cabeça; o vento empurra de lado e faz tremular.
// Orelha caída: mola mole e balançante; em pé: dura, só treme. Graus para fora são positivos.
function criarMolas(gsap) {
  const ativos = new Set();
  let ligado = false;
  const RAD = Math.PI / 180;
  // ruído suave para a rajada (soma de senos de frequências que não se repetem juntas)
  const rajada = (t, f) => Math.sin(t * 7.3 * f) * 0.5 + Math.sin(t * 11.9 * f + 1.7) * 0.3 + Math.sin(t * 17.1 * f + 0.4) * 0.2;
  // ponta do rabo: pêndulo preso na dobra, que segue a base com atraso (o chicote do abano).
  // Entra a aceleração do giro da base e a da dobra (pulo, chacoalhada); limite de 11° para cada lado.
  function cauda(p, dt) {
    const M = p.base.getCTM?.();
    if (!M) return;
    const ang = Math.atan2(M.b, M.a), sc = Math.hypot(M.a, M.b) || 1;
    if (p.ant !== null && Math.abs(ang - p.ant) < 1) {
      const v = (ang - p.ant) / dt;
      p.alfa += ((v - p.vAng) / dt - p.alfa) * Math.min(1, dt * 40);
      p.vAng = v;
    } else { p.alfa = 0; p.vAng = 0; }
    p.ant = ang;
    const wx = M.a * p.jx + M.c * p.jy + M.e, wy = M.b * p.jx + M.d * p.jy + M.f;
    let ax = 0, ay = 0;
    if (p.wx !== null && Math.hypot(wx - p.wx, wy - p.wy) < 60 * sc) {
      const vx = (wx - p.wx) / dt, vy = (wy - p.wy) / dt;
      p.ax += ((vx - p.vx) / dt - p.ax) * Math.min(1, dt * 40);
      p.ay += ((vy - p.vy) / dt - p.ay) * Math.min(1, dt * 40);
      p.vx = vx; p.vy = vy; ax = p.ax; ay = p.ay;
    } else { p.vx = p.vy = p.ax = p.ay = 0; }
    p.wx = wx; p.wy = wy;
    const dx = M.a * p.dx + M.c * p.dy, dy = M.b * p.dx + M.d * p.dy, L2 = dx * dx + dy * dy || 1;
    const w0 = 4 * 2 * Math.PI, z = 0.4;
    p.w += (-w0 * w0 * p.r - 2 * z * w0 * p.w + (1.5 / L2) * (dy * ax - dx * ay) - p.alfa) * dt;
    p.r += p.w * dt;
    const lim = 11 * RAD;
    if (Math.abs(p.r) > lim) { p.r = Math.sign(p.r) * lim; p.w *= -0.3; }
    const graus = p.r / RAD;
    if (Math.abs(graus - p.escrito) > 0.04) {
      p.g.setAttribute("transform", `rotate(${graus.toFixed(2)} ${p.jx} ${p.jy})`);
      p.escrito = graus;
    }
  }
  function passo(tempo, dms) {
    const dt = Math.min(Math.max(dms / 1000, 1 / 240), 1 / 20);
    for (const m of ativos) {
      if (m.ponta) cauda(m.ponta, dt);
      const M = m.cabeca?.getCTM?.();
      if (!M || !m.orelhas.length) continue;
      const sc = Math.hypot(M.a, M.b) || 1;
      const g = 16 * m.altura * sc; // um "g" em px/s² (o cão tem uns 60 cm)
      const ang = Math.atan2(M.b, M.a);
      // giro da cabeça no mundo: velocidade e aceleração por diferença, com um filtro leve
      if (m.ant && Math.abs(ang - m.ant.ang) < 1) {
        const v = (ang - m.ant.ang) / dt;
        m.alfa += ((v - m.vAng) / dt - m.alfa) * Math.min(1, dt * 40);
        m.vAng = v;
      } else { m.alfa = 0; m.vAng = 0; }
      for (const o of m.orelhas) {
        const wx = M.a * o.px + M.c * o.py + M.e, wy = M.b * o.px + M.d * o.py + M.f;
        let ax = 0, ay = 0;
        if (m.ant && Math.hypot(wx - o.wx, wy - o.wy) < 60 * sc) {
          const vx = (wx - o.wx) / dt, vy = (wy - o.wy) / dt;
          o.ax += ((vx - o.vx) / dt - o.ax) * Math.min(1, dt * 40);
          o.ay += ((vy - o.vy) / dt - o.ay) * Math.min(1, dt * 40);
          o.vx = vx; o.vy = vy; ax = o.ax; ay = o.ay;
        } else { o.vx = o.vy = o.ax = o.ay = 0; }
        o.wx = wx; o.wy = wy;
        // braço da orelha no mundo (da raiz ao centro dela)
        const dx = M.a * o.dx + M.c * o.dy, dy = M.b * o.dx + M.d * o.dy;
        const L2 = dx * dx + dy * dy || 1;
        // vento de lado, com rajadas; a orelha caída também sobe com ele
        const v = m.vento * (1 + 0.45 * rajada(tempo, o.caida ? 1 : 1.6)) * g * m.lado;
        const fx = -ax * o.k + v, fy = -ay * o.k - Math.abs(v) * (o.caida ? 0.35 : 0);
        const w0 = o.caida ? 2.6 * 2 * Math.PI : 8 * 2 * Math.PI, z = o.caida ? 0.18 : 0.28;
        // a orelha caída pende com o peso: se a cabeça inclina, ela volta a ficar quase na vertical
        const alvo = o.alvo * RAD * o.s + (o.caida ? -ang * 0.65 : 0);
        let acc = -w0 * w0 * (o.r - alvo) - 2 * z * w0 * o.w + (3 / L2) * (dx * fy - dy * fx) - m.alfa * o.k;
        o.w += acc * dt;
        o.r += o.w * dt;
        // limites: a orelha não atravessa a cara e não dá a volta
        const fora = o.r * o.s, [min, max] = o.caida ? [-16, 58] : [-12, 16];
        if (fora > max * RAD || fora < min * RAD) { o.r = Math.min(max, Math.max(min, fora / RAD)) * RAD * o.s; o.w *= -0.3; }
        const graus = o.r / RAD;
        if (Math.abs(graus - o.escrito) > 0.04) {
          o.g.setAttribute("transform", `rotate(${graus.toFixed(2)} ${o.px} ${o.py})`);
          o.escrito = graus;
        }
      }
      m.ant = { ang };
    }
  }
  const ligar = () => {
    if (ativos.size && !ligado) { gsap.ticker.add(passo); ligado = true; }
    if (!ativos.size && ligado) { gsap.ticker.remove(passo); ligado = false; }
  };
  return {
    // prende as molas no cão de um svg; devolve os controles que as cenas usam (alvo de cada orelha, vento, chute)
    montar(svg, altura) {
      const cabeca = $(".cao-cabeca", svg);
      const pontaG = $(".cao-rabo-ponta", svg), baseG = pontaG?.parentElement;
      let ponta = null;
      if (pontaG && baseG?.dataset.pivo) {
        const [jx, jy] = pontaG.dataset.dobra.split(" ").map(Number), [px, py] = baseG.dataset.pivo.split(" ").map(Number);
        // o peso da ponta fica um pouco depois da dobra, na direção do rabo
        ponta = { g: pontaG, base: baseG, jx, jy, dx: (jx - px) * 0.6, dy: (jy - py) * 0.6, r: 0, w: 0, escrito: 0,
          ant: null, alfa: 0, vAng: 0, wx: null, wy: null, vx: 0, vy: 0, ax: 0, ay: 0 };
      }
      if (!cabeca && !ponta) return null;
      const orelhas = !cabeca ? [] : $$(".cao-orelha", svg).map((g) => {
        const [px, py] = g.dataset.pivo.split(" ").map(Number);
        const [cx, cy] = g.dataset.centro.split(" ").map(Number);
        const caida = g.dataset.caida === "1", lado = Number(g.dataset.lado);
        // s: sinal que leva "para fora" ao giro do SVG (horário positivo); k: quanto a inércia pesa
        return { g, px, py, dx: cx - px, dy: cy - py, caida, lado, s: (caida ? 1 : -1) * (lado === 0 ? 1 : -1), k: caida ? 0.45 : 0.3,
          r: 0, w: 0, alvo: 0, escrito: 0, wx: 0, wy: 0, vx: 0, vy: 0, ax: 0, ay: 0 };
      });
      if (!orelhas.length && !ponta) return null;
      const m = { cabeca, orelhas, ponta, altura, vento: 0, lado: -1, alfa: 0, vAng: 0, ant: null,
        // empurrão numa orelha (graus por segundo, para fora): a tremidinha quando a tesoura corta perto
        chute(i, v) { const o = orelhas[i]; if (o) o.w += v * RAD * o.s; },
      };
      return m;
    },
    ativar(m, sim) {
      if (!m) return;
      if (sim) {
        if (!ativos.has(m)) { m.ant = null; if (m.ponta) { m.ponta.ant = null; m.ponta.wx = null; } ativos.add(m); }
      } else ativos.delete(m);
      ligar();
    },
  };
}

// cena da jornada: cenário, o cão no lugar dele e a frente do cenário por cima
// cena da jornada: cenário, o cão articulado no lugar dele e a frente do cenário por cima.
// A miniatura do WhatsApp (simples) leva o desenho inteiro, parado.
function montarCena(caixa, cena, meta, tipo, porte, copia, simples) {
  const [, , w, h] = meta.viewBox;
  // a cena pode dar a altura do cão em tamanho real (a van: a mesma câmera para todos os portes)
  const desenho = !cena.arte && DESENHOS[cena.id];
  const escala = (desenho?.altura?.(porte) || cena.cao.altura * (META.portes[porte] || 1)) / h;
  // o cão se apoia no chão (cao.chao) ou, na van, pelo pescoço (cao.pescoco: a cabeça fica na janela)
  const [px, py] = meta.cabeca?.pivo || [w / 2, h * 0.42];
  const x = cena.cao.pescoco ? cena.cao.x - px * escala : cena.cao.x - (w * escala) / 2;
  const y = cena.cao.pescoco ? cena.cao.pescoco - py * escala : cena.cao.chao - h * escala;
  const id = `cena-${cena.id}-${copia}`;
  // lugar do cão na cena, para os objetos do cenário se ajustarem à raça e ao porte
  const lugar = {
    id, x0: x, x1: x + w * escala, topo: y, alt: h * escala, larg: w * escala, chao: cena.cao.chao ?? y + h * escala,
    escala, k: 1 / escala, porte, tipo, meta, borda: simples ? null : borda(tipo, meta), cor: simples || !window.Path2D ? () => "var(--pelo)" : corEm(tipo),
    // ponto do desenho → ponto da cena
    cena: (a, b) => [x + a * escala, y + b * escala],
  };
  // pescoço: onde a cabeça termina (o pivô da cabeça), para a espuma do banho parar logo abaixo
  lugar.pescoco = y + py * escala;
  const img = (attrs = {}) => el("image", { href: `/pata/cenas/${cena.id}.svg`, width: 1000, height: 1000, ...attrs });
  const svg = el("svg", { viewBox: "0 0 1000 1000", "aria-hidden": "true", focusable: "false", class: "cena-arte" });
  const defs = el("defs");
  // sem arte em arquivo (cena.arte falso), o cenário vem de cenas.js
  const filhos = [defs, ...(cena.arte ? [img()] : [])];
  if (desenho?.fundo) filhos.push(parte(desenho.fundo(lugar)));
  // o lugar do cão fica no grupo de fora; o do meio (.cena-cao) entra na troca de etapa
  // e o de dentro (.cena-mexe) leva o corpo todo nos pulos da etapa
  let cao;
  if (simples) cao = el("use", { href: "#cao-arte", width: w, height: h });
  else {
    const r = boneco(meta, id);
    defs.append(...r.defs);
    cao = r.todo;
    const extra = desenho?.noCao?.(lugar) || {};
    const no = (sel) => $(sel, cao);
    const corpo = no(".cao-corpo"), cabeca = no(".cao-cabeca");
    let sobre = corpo;
    if (extra.peleCorpo && corpo) { const p = pele(id, "corpo"); p.firstChild.innerHTML = extra.peleCorpo; corpo.after(p); sobre = p; }
    if (extra.corpo && corpo) corpo.append(parte(extra.corpo));
    // por cima da pele do corpo (a espuma não molha), ainda embaixo das patas e da cabeça
    if (extra.sobreCorpo && sobre) sobre.after(parte(extra.sobreCorpo));
    // a pele do corpo também vai em cada peça das patas (mexe com elas), presa ao corte de cada uma
    if (extra.peleCorpo) $$(".cao-pata, .cao-pe", cao).forEach((g) => {
      const nome = `${g.classList.contains("cao-pe") ? "pe" : "pata"}${g.dataset.lado}`;
      g.append(el("g", { mask: `url(#${id}-${nome})` }, [el("g", { class: "cao-pele", "clip-path": "url(#cao-silhueta)" }, [parte(extra.peleCorpo)])]));
    });
    if (cabeca) {
      const usoCabeca = $(":scope > use", cabeca);
      if (extra.peleCabeca) { const p = pele(id, "cabeca"); p.firstChild.innerHTML = extra.peleCabeca; usoCabeca.after(p); }
      // a pele das orelhas vai dentro de cada orelha (gira com ela), presa ao corte dela
      if (extra.peleOrelha) $$(".cao-orelha", cabeca).forEach((o, i) => o.append(el("g", { mask: `url(#${id}-orelha${i})` }, [el("g", { class: "cao-pele cao-pele-orelha", "clip-path": "url(#cao-silhueta)" }, [parte(extra.peleOrelha)])])));
      if (extra.cabeca) cabeca.append(parte(extra.cabeca));
      // peças presas a cada orelha (tufos da borda), por cima dela: mexem com a orelha
      if (extra.orelhas) $$(".cao-orelha", cabeca).forEach((o, i) => { if (extra.orelhas[i]) o.append(parte(extra.orelhas[i])); });
    }
    // peças presas a cada pé (a mão que segura a pata): "atras" fica embaixo do pé, "frente" por cima; mexem com ele
    if (extra.pes) $$(".cao-pe", cao).forEach((p) => {
      const e = extra.pes[p.dataset.lado];
      if (e?.atras) p.prepend(parte(e.atras));
      if (e?.frente) p.append(parte(e.frente));
    });
    if (extra.todo) cao.append(parte(extra.todo));
    // a van corta o corpo na janela; a cabeça fica de fora
    const janela = desenho?.janela?.(lugar);
    if (janela) {
      const [jx, jy, jw, jh, jr = 0] = janela;
      defs.append(el("clipPath", { id: `${id}-janela` }, [el("rect", { x: (jx - x) / escala, y: (jy - y) / escala, width: jw / escala, height: jh / escala, rx: jr / escala })]));
      $$(":scope > :not(.cao-cabeca)", cao).forEach((g) => g.setAttribute("clip-path", `url(#${id}-janela)`));
    }
  }
  const movel = el("g", { class: "cena-mexe" }, [cao]);
  if (cena.extra === "laco" && meta.laco) {
    // na etapa do laço ele aparece maior, para ler bem no cartão; vai na coleira, que mexe com a cabeça
    // O laço de lado (inclinado, nos retrievers) desce pela coleira e cresce menos: maior, ele cobriria a boca aberta.
    // Com as cenas carregadas, o tamanho vem de cenas.js (em cm, como um laço de verdade para o porte)
    const [x0, y0, lr = 0, l0 = 2] = meta.laco, lado = lr ? 1 : 0;
    const { lx, ly, le } = desenho?.lacoNo?.(lugar) || { lx: x0 - 12 * lado, ly: y0 + 30 * lado, le: l0 * (lado ? 1.25 : 1.6) };
    const laco = el("g", { class: "cena-laco" }, [el("use", { href: "#laco", x: lx - 30 * le, y: ly - 20 * le, width: 60 * le, height: 40 * le, transform: `rotate(${lr} ${lx} ${ly})` })]);
    ($(".cao-cabeca", movel) || movel).append(laco);
  }
  filhos.push(el("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${escala.toFixed(4)})` }, [el("g", { class: "cena-cao" }, [movel])]));
  if (cena.arte && cena.frente) {
    defs.append(el("clipPath", { id }, [el("path", { d: cena.frente })]));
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
    montarCena(caixa, pedido[0], metaAtual, tipoAtual, porteAtual, pedido[1], caixa.matches("[data-cena-foto]"));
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

  // movimento de cada etapa: só se mexe a cena que está na tela (no computador, a do palco; no celular, cada cartão).
  // A história da etapa começa do zero cada vez que a cena volta à tela.
  const molas = mexe ? criarMolas(gsap) : null;
  const filmes = new Map();
  const vistos = new Set();
  const olho = mexe && "IntersectionObserver" in window
    ? new IntersectionObserver((es) => { for (const e of es) e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target); tocar(); }, { threshold: 0.2 })
    : null;
  // a miniatura da mensagem do WhatsApp é uma foto: fica parada
  function filmar(caixa) {
    const antes = filmes.get(caixa);
    if (antes) { antes.tl.kill(); molas?.ativar(antes.mola, false); }
    filmes.delete(caixa);
    if (!mexe || caixa.matches("[data-cena-foto]")) return;
    const desenho = DESENHOS[caixa.dataset.cena], svg = $("svg", caixa);
    if (!desenho?.anima || !svg) return;
    const mola = molas.montar(svg, metaAtual.viewBox[3]);
    filmes.set(caixa, { tl: desenho.anima(gsap, svg, caixa.lugar, mola).pause(), mola, visto: false });
    olho?.observe(caixa.classList.contains("palco-cena") ? caixa.parentElement : caixa);
    tocar();
  }
  function tocar() {
    filmes.forEach((f, caixa) => {
      const doPalco = caixa.classList.contains("palco-cena");
      const ver = doPalco ? vistos.has(caixa.parentElement) && caixa.classList.contains("ativa") : vistos.has(caixa);
      if (!ver) { f.tl.pause(); f.visto = false; }
      else if (!f.visto) { f.visto = true; f.tl.restart(); }
      molas?.ativar(f.mola, ver);
    });
  }

  // vida do cão do topo: respira, pisca e abana o rabo; as orelhas têm mola enquanto ele está na tela
  let vivos = [];
  let molaTopo = null;
  const topoNaTela = { sim: true };
  if (mexe && "IntersectionObserver" in window && $("[data-cao-topo]")) {
    new IntersectionObserver((es) => { topoNaTela.sim = es[0].isIntersecting; molas.ativar(molaTopo, topoNaTela.sim); }).observe($("[data-cao-topo]"));
  }
  function vida() {
    vivos.forEach((t) => t.kill());
    vivos = [];
    molas?.ativar(molaTopo, false);
    const svg = $("[data-cao-topo] svg");
    if (!mexe || !svg) return;
    molaTopo = molas.montar(svg, metaAtual.viewBox[3]);
    molas.ativar(molaTopo, topoNaTela.sim);
    const todo = $(".cao-todo", svg);
    vivos.push(gsap.to(todo, { scaleY: 1.014, svgOrigin: todo.dataset.pivo, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1 }));
    const rabo = $(".cao-rabo", svg);
    if (rabo) {
      const [de, ate] = (rabo.dataset.giro || "-6 8").split(" ").map(Number);
      // o pivô vai nos dois lados: sem ele no "de", o GSAP compensa a troca de origem com um deslocamento fixo
      const svgOrigin = rabo.dataset.pivo;
      vivos.push(gsap.fromTo(rabo, { rotation: de, svgOrigin }, { rotation: ate, svgOrigin, duration: 0.24, ease: "sine.inOut", yoyo: true, repeat: -1 }));
    }
    // piscadas irregulares, às vezes duplas, em cada cópia (--pisca, pata.css): topo, carteirinha e final
    $$("[data-cao-topo] .cao-todo, [data-cao-carteira] .cao-todo, [data-cao-final] .cao-todo").forEach((alvo, i) => {
      const piscar = () => {
        const t = gsap.timeline().to(alvo, { "--pisca": 0.08, duration: 0.06, ease: "power1.in" }).to(alvo, { "--pisca": 1, duration: 0.1, ease: "power1.out" });
        if (Math.random() < 0.25) t.to(alvo, { "--pisca": 0.08, duration: 0.06, ease: "power1.in" }, "+=0.08").to(alvo, { "--pisca": 1, duration: 0.1, ease: "power1.out" });
        vivos.push(t, gsap.delayedCall(2.2 + Math.random() * 3.6, piscar));
      };
      gsap.set(alvo, { "--pisca": 1 });
      vivos.push(gsap.delayedCall(1.2 + i * 0.9, piscar));
    });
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
    // agacha (alarga), sobe esticado, cai e amassa na chegada; a escala vertical fica com a respiração
    gsap.timeline({ overwrite: false, defaults: { svgOrigin: todo.dataset.pivo } })
      .to(todo, { scaleX: 1.05, duration: 0.1, ease: "power2.out" })
      .to(todo, { y: -alto, scaleX: 0.97, duration: 0.22, ease: "power2.out" })
      .to(todo, { y: 0, scaleX: 1, duration: 0.2, ease: "power2.in" })
      .to(todo, { scaleX: 1.06, duration: 0.06, ease: "power1.out" })
      .to(todo, { scaleX: 1, duration: 0.35, ease: "elastic.out(1, 0.5)" });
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
    // a cena nova entra pela cortina; a história dela começa sozinha (tocar)
    gsap.fromTo(entra, { clipPath: i > antes ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.75, ease: "expo.out" });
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
  // o código dos cenários (cenas.js, objetos.js, mao.js) só desce depois que a página carregou e ficou ociosa:
  // assim não disputa a rede com o topo e não atrasa a primeira pintura
  const ocioso = (fn) => {
    const vai = () => ("requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 600));
    if (document.readyState === "complete") vai(); else addEventListener("load", vai, { once: true });
  };
  let pediuCenas = false;
  const abrirCenas = () => {
    if (pediuCenas) return;
    pediuCenas = true;
    // as cenas só são montadas com os desenhos já carregados (uma troca de raça na espera não monta cena vazia)
    ocioso(() => import("/pata/cenas.js").then((m) => { DESENHOS = m.CENAS; }).catch(() => {}).finally(() => { cenasProntas = true; cenas(); }));
  };
  if (jornada && "IntersectionObserver" in window) {
    new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); abrirCenas(); } }, { rootMargin: "120% 0px" }).observe(jornada);
  } else abrirCenas();

  await atualizar(cao);
  mostrar(0);
  return { atualizar, digitando, pulo };
}
