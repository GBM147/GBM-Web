// As cenas da propaganda. Cada uma tem 1080 × 1920 e um portal: o lugar do toque, por onde a câmera entra na cena seguinte.
// cada(t, e) desenha a cena no tempo t; "e" são os tempos da cena (roteiro.json, gravado por som.py).
import { $, $$, CX, L, A, RAIO, el, g, f1, defs, gsap, de0a1, sai, vaiVem, passa, mola, entre, pos, ver, txt, cx, sombra, adesivo, faisca, faiscar, pontos, chao, dedo, tocar, afunda, celular, seta, selo, cao, figura, retrato, doSite, elenco, LACO } from "./base.js";

const TINTA = "#2a1f35", PAPEL = "#f2ebdf", CLARO = "#faf6f0", CARAMELO = "#d57a2b", LINHA = "#d9cebd", SUAVE = "#5f566a";
const SITE = await (await fetch("/video/out/pata/site.json")).json();
export const CENAS = {};
const portal = (x, y, r) => ({ x, y, s: r / RAIO });
// a vida básica de um cão: respira, pisca e abana o rabo
const vida = (tl, a, humor, pisca = [0.9, 3.1, 5.6]) => { a.inicio(tl); tl.add(a.respira(), 0).add(a.piscadas(pisca, 7), 0).add(a.abana(humor), 0); };

/* 1. Os recados: um cão no banho e o celular que não para. A foto de quem pergunta por último é a porta para o site. */
CENAS.recados = () => {
  const c = el("g", { class: "cena-arte" }), esc = 2.3, s = doSite("banho", esc, CX - 494 * esc, 1395 - 430 * esc);
  $$(".b-espuma, .b-ducha, .b-agua, .b-mangueira, .b-mao-topo, .b-mao-peito, .b-molhado", s.svg).forEach((e) => { e.style.display = "none"; });
  const puffs = [[-62, 6, 44], [62, 8, 42], [-26, -12, 52], [30, -14, 52], [3, -52, 40]];
  const bola = (cls, extra, cor) => puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + extra}" class="${cls}" ${cor ? `style="fill:${cor}"` : ""}/>`).join("");
  $(".cao-cabeca", s.svg).append(g(`${bola("t", 8)}${bola("", 0, "#fff")}${puffs.map(([x, y, r]) => `<path d="M${f1(x - r * 0.62)} ${f1(y + r * 0.2)}A${f1(r * 0.66)} ${f1(r * 0.66)} 0 0 0 ${f1(x + r * 0.2)} ${f1(y + r * 0.62)}" style="fill:none;stroke:var(--aco);stroke-width:7;stroke-linecap:round"/>`).join("")}`, { transform: "translate(329 40) scale(.94)" }));
  const bolha = (x, y, r) => `<g class="solta"><circle cx="${x}" cy="${y}" r="${r}" style="fill:#fff;fill-opacity:.34;stroke:${TINTA};stroke-width:${f1(Math.max(4, r * 0.055))};stroke-opacity:.5"/><path d="M${f1(x - r * 0.62)} ${f1(y - r * 0.2)}A${f1(r * 0.66)} ${f1(r * 0.66)} 0 0 1 ${f1(x - r * 0.1)} ${f1(y - r * 0.64)}" style="fill:none;stroke:#fff;stroke-width:${f1(Math.max(5, r * 0.13))};stroke-linecap:round"/></g>`;
  c.append(g(chao("var(--papel-3)")), s.grupo, g([[118, 1010, 34], [205, 1190, 54], [930, 1130, 40], [990, 1290, 24], [96, 1370, 20], [880, 960, 22]].map((b) => bolha(...b)).join("")));
  // os recados, na ordem em que chegam
  const W = 960, H = 178, FX = 106, FY = H / 2, FR = 66;
  const cartoes = [
    ["Marina", "Oi, quanto é o banho?", ["poodle", "branco", "#cbbfe0"]],
    ["Valdir", "Quanto tá o banho?", ["buldogue", "preto-branco", "#ffd3a1"]],
    ["Dona Célia", "Quanto custa o banho?", ["shih-tzu", "branco-caramelo", "#c5def5"]],
    ["Caio", "Quanto é o banho, hein?", ["pinscher", "preto-caramelo", "#c6e8c4"]],
    ["Bia", "Banho e tosa, quanto é?", ["spitz", "caramelo", "#f8cbd3"]],
    ["Rafa", "Quanto é o banho do Thor?", null],
  ].map(([nome, recado, foto], i) => {
    const e = g(`${sombra(0, 0, W, H, 48, 1.1)}${cx(0, 0, W, H, 48, "#fff")}${foto ? retrato(foto[0], foto[1], FX, FY, FR, foto[2]) : `<circle cx="${FX}" cy="${FY}" r="${FR}" style="fill:${CARAMELO}"/>`}${i === 5 ? "" : selo(FX + 48, FY + 46, 25)}${txt(200, 70, nome, 36, { peso: 700, cor: SUAVE, esp: -0.02 })}${txt(200, 134, recado, 57)}${txt(W - 34, 68, "agora", 30, { peso: 600, cor: SUAVE, ancora: "end", esp: -0.01, cls: "agora" })}`);
    c.append(e);
    return e;
  });
  const conta = g(`<circle r="70" style="fill:#fff"/><circle r="60" style="fill:#e5383b"/>${txt(0, 23, "47", 66, { cor: "#fff", ancora: "middle", esp: -0.05 })}`);
  // o selo do último recado fica por cima da porta
  const seloFim = g(selo(0, 0, 25));
  c.append(conta);
  const lugar = (i, t, e) => {
    const n = cartoes.length - 1, fundo = n - i;
    let vaga = 0;
    for (let j = i + 1; j <= n; j++) vaga += mola(t - e.cartoes[j], 1.9, 9);
    const chegou = i ? t - e.cartoes[i] : 9, q = vaiVem(de0a1(t, e.recolhe, 0.42));
    const treme = chegou > 0 && chegou < 0.34 && i ? Math.sin(chegou * 95) * 7 * (1 - chegou / 0.34) : 0;
    return { x: 60 + treme, y: entre(entre(-250, 250, i ? passa(de0a1(chegou, 0, 0.3), 1.2) : 1) + vaga * 196, 596 + fundo * 26, q), s: entre(1, 1 - fundo * 0.055, q), v: chegou <= 0 ? 0 : fundo > 2 ? 1 - q : 1 };
  };
  const YF = 596;
  return {
    c, alvo: portal(60 + FX, YF + FY, FR), folga: 0.5,
    porta: (t, e) => { const k = lugar(5, t, e); return { x: k.x + W / 2 + (FX - W / 2) * k.s, y: k.y + H / 2 + (FY - H / 2) * k.s, s: (FR * k.s) / RAIO, abre: k.v ? 1 : 0 }; },
    capa: seloFim, capaEm: (t, e) => { const k = lugar(5, t, e); return [k.x + FX + 48, k.y + FY + 46]; },
    cada(t, e) {
      cartoes.forEach((k, i) => { const p = lugar(i, t, e); ver(k, p.v); pos(k, p.x, p.y, p.s, 0, W / 2, H / 2); });
      const q = t - e.recolhe - 0.18, n = Math.round(entre(6, 47, sai(de0a1(q, 0, 0.7))));
      ver($(".agora", cartoes[5]), 1 - de0a1(t, e.recolhe, 0.2));
      ver(conta, q <= 0 ? 0 : 1); pos(conta, 60 + W - 34, YF + 6, Math.max(0.001, mola(q, 2.2, 8)), 0);
      $("text", conta).textContent = n;
      $$(".solta", c).forEach((b, i) => pos(b, Math.sin(t * 0.9 + i) * 7, Math.sin(t * 1.3 + i * 1.7) * 13));
    },
    atua(tl, e) {
      const { a } = elenco(s.svg, s.lugar);
      vida(tl, a, "quieto", [1.05, 3.9, 6.2]);
      a.olhos(tl, 1.06, e.cartoes[1], 0.12);
      a.orelhas(tl, 14, 14, e.cartoes[1], 0.16);
      a.orelhas(tl, 0, 0, e.cartoes[1] + 0.5, 0.3);
      a.olhos(tl, 0.5, e.cartoes[3] + 0.1, 0.25);
      a.inclina(tl, 1, e.falas.at(-2)[0], 9);
      a.olhos(tl, 0.72, e.falas.at(-1)[0], 0.3);
    },
  };
};

/* 2. O site: a pessoa diz a raça, e o nome e o cão mudam na hora. */
CENAS.site = () => {
  const c = el("g"), F = celular("tela-site", { x: 180, y: 520, w: 720 }), k = F.k, caes = SITE.caes;
  defs.append(g(pontos("p-site", "#c46b20", 5, 36)));
  const em = (d) => ({ x: F.x + (d.cao.x + d.cao.w / 2) * k, chao: F.y + (d.cao.y + d.cao.h) * k, alt: d.cao.h * k });
  c.append(g(`${chao(CARAMELO)}${chao("url(#p-site)")}${F.antes}`));
  const tela = g(F.tela(`${F.foto("site-Paçoca", "foto-a")}${F.foto("site-Thor", "foto-b")}<g class="nomes"></g><g class="bichos"></g>`));
  c.append(tela);
  const nomes = caes.map((d) => { const e = g(`<text x="${f1(F.x + d.titulo.x * k)}" y="${f1(F.y + d.titulo.y * k)}" font-size="${f1(d.titulo.tam * k)}" style="font-weight:800;letter-spacing:-.045em;fill:${TINTA};font-variation-settings:'opsz' 96">${d.nome}</text>`); $(".nomes", tela).append(e); return e; });
  const p = [cao("site-pacoca", { ...em(caes[0]) }), null, null, null, cao("site-thor", { tipo: "golden", ...em(caes[4]) })];
  const bichos = caes.map((d, i) => { const e = p[i] ? p[i].grupo : g(figura(d.raca, d.pelagem, em(d))), fora = el("g", {}, [e]); $(".bichos", tela).append(fora); return fora; });
  // a ficha do site, ampliada
  const X = 90, Y = 1226, W = 900, H = 262, PASSO = 140;
  defs.append(el("clipPath", { id: "rolo" }, [el("rect", { x: X + 36, y: Y + 88, width: W - 72, height: PASSO, rx: 24 })]));
  const ficha = g(`${adesivo(X, Y, W, H, 42, TINTA)}${txt(X + 40, Y + 60, "Raça do seu cão", 38, { peso: 700, cor: PAPEL, esp: -0.02 })}${cx(X + 36, Y + 88, W - 72, PASSO, 24, PAPEL)}<g clip-path="url(#rolo)"><g class="rolo">${caes.map((d, i) => txt(X + 72, Y + 88 + PASSO * i + 92, d.rotulo, 66)).join("")}</g></g><path d="M${X + W - 122} ${Y + 146}l22 22l22 -22" style="fill:none;stroke:${TINTA};stroke-width:9;stroke-linecap:round;stroke-linejoin:round"/>`);
  const botao = g(`${adesivo(X, Y + 50, W, 162, 36, CARAMELO)}${txt(CX, Y + 153, "Agendar o banho de Thor", 63, { ancora: "middle" })}`);
  const d = dedo();
  c.append(ficha, botao, d);
  const BY = Y + 131;
  return {
    c, alvo: portal(CX, BY, 150),
    cada(t, e) {
      const n = e.trocas.filter((q) => t >= q).length, desde = n ? t - e.trocas[n - 1] : 9;
      const pulo = n ? mola(desde, 2.4, 9) : 1;
      nomes.forEach((x, i) => { ver(x, i === n ? 1 : 0); if (i === n) pos(x, 0, 0, 0.86 + 0.14 * pulo, 0, F.x + 20 * k, F.y + 160 * k); });
      bichos.forEach((x, i) => { ver(x, i === n ? 1 : 0); if (i === n) pos(x, 0, 0, 0.72 + 0.28 * pulo, 0, em(caes[i]).x, em(caes[i]).chao); });
      ver($(".foto-b", c), n === 4 ? 1 : 0);
      const rolou = e.trocas.reduce((s, q) => s + vaiVem(de0a1(t, q - 0.09, 0.15)), 0);
      $(".rolo", ficha).setAttribute("transform", `translate(0 ${f1(-rolou * PASSO)})`);
      const entra = t - e.ficha, troca = t - e.botao;
      ver(ficha, entra <= 0 ? 0 : 1 - de0a1(troca, 0.02, 0.12));
      pos(ficha, 0, (1 - Math.min(1, sai(de0a1(entra, 0, 0.3)))) * 240, (0.6 + 0.4 * mola(entra, 2, 8)) * (1 - 0.12 * de0a1(troca, 0, 0.14)), 0, CX, Y + H / 2);
      ver(botao, troca <= 0.04 ? 0 : 1);
      pos(botao, 0, 0, (0.72 + 0.28 * mola(troca - 0.04, 2.2, 9)) * afunda(t, e.sai), 0, CX, BY);
      tocar(d, CX, BY, t, e.sai);
    },
    atua(tl, e) {
      const a = elenco(p[0].grupo, p[0].lugar).a, b = elenco(p[4].grupo, p[4].lugar).a;
      vida(tl, a, "feliz", [1.4, 4.2]);
      a.inclina(tl, -1, e.falas[0][0] + 0.2, 8);
      vida(tl, b, "feliz", [2.2, 5.2]);
      b.inclina(tl, 1, e.trocas[3] + 0.12, 9);
    },
  };
};

/* 3. A agenda: dia, hora e leva e traz. */
CENAS.agenda = () => {
  const c = el("g");
  defs.append(g(pontos("p-agenda", "#e4dac9", 5, 36)));
  c.append(g(`${chao(PAPEL)}${chao("url(#p-agenda)")}`));
  // cada opção tem dois desenhos: solta e escolhida
  const opcao = (x, y, w, h, r, miolo, { cheia = false } = {}) => {
    const claro = `${cx(x, y, w, h, r, cheia ? "#ebe3d5" : CLARO, `stroke:${LINHA};stroke-width:4`)}${miolo(cheia ? "#a79fae" : TINTA)}${cheia ? `<path d="M${x + w * 0.24} ${y + h * 0.5}H${x + w * 0.76}" style="stroke:#a79fae;stroke-width:4"/>` : ""}`;
    const e = g(`<g>${claro}</g><g class="sim">${sombra(x, y, w, h, r, 0.8, 14)}${cx(x, y, w, h, r, TINTA)}${miolo(PAPEL)}</g>`);
    c.append(e);
    return { e, sim: $(".sim", e), x: x + w / 2, y: y + h / 2 };
  };
  const dias = [["qui", 14], ["sex", 15], ["sáb", 16], ["seg", 18]].map(([d, n], i) => { const x = 72 + i * 240; return opcao(x, 420, 216, 226, 34, (cor) => txt(x + 108, 492, d, 46, { peso: 600, cor, ancora: "middle" }) + txt(x + 108, 602, n, 104, { cor, ancora: "middle", esp: -0.05 })); });
  const horas = [["09:00", 1], ["10:00", 0], ["11:00", 0], ["14:00", 1], ["15:00", 0], ["16:00", 0]].map(([h, cheia], i) => { const x = 72 + (i % 3) * 320, y = 690 + Math.floor(i / 3) * 148; return opcao(x, y, 296, 124, 30, (cor) => txt(x + 148, y + 82, h, 58, { cor, ancora: "middle" }), { cheia: !!cheia }); });
  const chave = g(`<g>${cx(72, 1012, 168, 100, 50, LINHA)}<g class="sim">${cx(72, 1012, 168, 100, 50, TINTA)}</g><circle class="pino" cx="122" cy="1062" r="38" style="fill:#fff"/></g>${txt(276, 1083, "Quero leva e traz", 66)}`);
  c.append(chave);
  // a van do leva e traz
  const van = g(`<ellipse cx="236" cy="256" rx="236" ry="12" style="fill:${TINTA};opacity:.18"/>
    <g class="corpo"><path d="M14 208V52Q14 10 56 10H326Q354 10 370 34L420 112Q458 118 460 156V208Q460 224 444 224H30Q14 224 14 208Z" style="fill:#fff"/>
    <path d="M14 150H460V208Q460 224 444 224H30Q14 224 14 208Z" style="fill:${CARAMELO}"/>
    <path d="M14 208V52Q14 10 56 10H326Q354 10 370 34L420 112Q458 118 460 156V208Q460 224 444 224H30Q14 224 14 208Z" style="fill:none;stroke:${TINTA};stroke-width:9;stroke-linejoin:round"/>
    <path d="M328 38H334Q348 38 356 50L394 112H328Z" style="fill:${TINTA}"/><path d="M340 102L362 68" style="stroke:#fff;stroke-width:7;stroke-linecap:round;opacity:.5"/>
    <rect x="152" y="36" width="146" height="84" rx="16" style="fill:${TINTA}"/>
    <g style="fill:${CARAMELO}"><ellipse cx="82" cy="110" rx="25" ry="20"/><ellipse cx="50" cy="88" rx="10" ry="13"/><ellipse cx="71" cy="73" rx="10" ry="13"/><ellipse cx="94" cy="73" rx="10" ry="13"/><ellipse cx="115" cy="88" rx="10" ry="13"/></g>
    <path d="M312 30V220" style="stroke:${TINTA};stroke-width:6;opacity:.35"/><path d="M328 138H354" style="stroke:${TINTA};stroke-width:8;stroke-linecap:round"/><rect x="438" y="140" width="22" height="32" rx="8" style="fill:#ffe9b8;stroke:${TINTA};stroke-width:6"/><g class="passageiro"></g></g>
    ${[106, 368].map((x) => `<g class="roda" data-x="${x}"><circle cx="${x}" cy="222" r="42" style="fill:${TINTA}"/><circle cx="${x}" cy="222" r="18" style="fill:#dcd9e3"/><path d="M${x - 12} 222H${x + 12}M${x} 210V234" style="stroke:${TINTA};stroke-width:5"/></g>`).join("")}`);
  const t0 = cao("van-thor", { tipo: "golden", x: 0, chao: 0, alt: 300 });
  [...t0.todo.children].forEach((e) => { if (!e.classList.contains("cao-cabeca")) e.style.display = "none"; });
  const [hx, hy] = t0.lugar.cena(...t0.lugar.meta.cabeca.pivo);
  $(".passageiro", van).append(el("g", { transform: `translate(${f1(228 - hx)} ${f1(134 - hy)})` }, [t0.grupo]));
  const pista = g(`<path d="M-1500 1366H2600" style="stroke:${TINTA};stroke-width:7"/><path class="faixas" d="M-1500 1366H2600" style="stroke:${TINTA};stroke-width:7"/>`);
  c.append(pista, van);
  const BX = 90, BY = 1400, botao = g(`${adesivo(BX, BY, 900, 142, 34, CARAMELO)}${txt(CX, BY + 93, "Ver o valor e confirmar", 60, { ancora: "middle" })}`);
  const d = dedo();
  c.append(botao, d);
  return {
    c, alvo: portal(CX, BY + 71, 150),
    cada(t, e) {
      const marca = (o, quando) => { const q = t - quando; ver(o.sim, q <= 0 ? 0 : 1); pos(o.sim, 0, 0, 0.8 + 0.2 * mola(q, 2.6, 10), 0, o.x, o.y); };
      dias.forEach((o, i) => marca(o, i === 1 ? e.dia : 99));
      horas.forEach((o, i) => marca(o, i === 1 ? e.hora : 99));
      const l = de0a1(t, e.leva, 0.18);
      ver($(".sim", chave), l); $(".pino", chave).setAttribute("cx", f1(122 + 68 * passa(l)));
      const v = de0a1(t, e.leva + 0.02, 0.72), vx = entre(-560, 306, 1 - (1 - v) ** 2.6), anda = v > 0 && v < 1;
      ver(van, v > 0 ? 1 : 0);
      pos(van, vx, 1112 + (anda ? Math.sin(t * 60) * 1.6 : 0));
      pos($(".corpo", van), 0, 0, 1, v >= 0.86 ? 2.6 * Math.exp(-(t - e.leva - 0.64) * 5) * Math.sin((t - e.leva - 0.64) * 17) + (v < 1 ? 1 : 0) : 0, 368, 224);
      $$(".roda", van).forEach((r) => pos(r, 0, 0, 1, (vx / 42) * 57.3, +r.dataset.x, 222));
      const b = t - e.botao;
      pos(botao, 0, 0, (0.94 + 0.06 * mola(b, 2.4, 9)) * afunda(t, e.sai), 0, CX, BY + 71);
      // o mesmo dedo passa por todas as escolhas
      const passos = [[e.dia, dias[1].x, dias[1].y + 30], [e.hora, horas[1].x, horas[1].y + 14], [e.leva, 156, 1066], [e.sai, CX, BY + 76]];
      let i = 0;
      while (i < 3 && t > passos[i][0] + 0.12) i += 1;
      const [q, x1, y1] = passos[i], [q0, x0, y0] = i ? passos[i - 1] : [q - 0.5, x1, y1 + 160], m = vaiVem(de0a1(t, q0 + 0.12, Math.max(0.12, q - q0 - 0.2)));
      tocar(d, entre(x0, x1, m), entre(y0, y1, m), t, i ? Math.max(q, t < q - 0.07 ? t + 0.07 : q) : q, i === 3 ? 0.16 : 9);
      if (i) ver(d, i === 3 ? 1 - de0a1(t, e.sai + 0.06, 0.16) : 1);
    },
    atua(tl, e) {
      const { a } = elenco(t0.grupo, t0.lugar);
      a.inicio(tl);
      tl.add(a.piscadas([1.1], 3), 0);
      a.vento(tl, 0.8, e.leva, 0.1);
      a.vento(tl, 0, e.leva + 0.7, 0.3);
    },
  };
};

/* 4. O preço, na hora. */
CENAS.preco = () => {
  const c = el("g");
  defs.append(g(pontos("p-preco", "#3a2d48", 5, 36)));
  const thor = cao("preco-thor", { tipo: "golden", x: 548, chao: 1466, alt: 960 });
  c.append(g(`${chao(TINTA)}${chao("url(#p-preco)")}`), thor.grupo);
  const X = 80, Y = 836, W = 920, H = 700;
  const linha = (y, a, b) => `${txt(X + 48, y, a, 38, { peso: 600, esp: -0.02 })}${txt(X + W - 48, y, b, 38, { peso: 700, ancora: "end", esp: -0.02 })}`;
  const conta = g(`${sombra(X, Y, W, H, 44, 2)}${cx(X, Y, W, H, 44, CLARO)}${txt(X + 48, Y + 82, "Banho de Thor", 56)}
    <g class="etiqueta">${cx(X + 48, Y + 112, 700, 222, 26, CARAMELO, "", "caixa")}<text class="valor" x="${X + 78}" y="${Y + 303}" font-size="226" style="font-weight:800;letter-spacing:-.05em;fill:${TINTA}">R$ 145</text></g>
    ${txt(X + 48, Y + 396, "Fica pronto em 2h15", 44, { peso: 700, esp: -0.02 })}<path d="M${X + 48} ${Y + 424}H${X + W - 48}" style="stroke:${LINHA};stroke-width:4"/>${linha(Y + 474, "Banho porte grande, pelo longo", "R$ 125")}${linha(Y + 526, "Leva e traz", "R$ 20")}`);
  const BY = Y + 558, botao = g(`${cx(X + 40, BY, W - 80, 112, 28, CARAMELO)}${txt(CX, BY + 75, "Confirmar pelo WhatsApp", 52, { ancora: "middle" })}`);
  const brilhos = g([[880, 930, 52], [952, 1030, 30], [820, 1186, 34], [104, 1000, 36], [936, 1180, 24]].map((q) => faisca(...q, "#fff")).join("") + [[118, 930, 26], [900, 1110, 22]].map((q) => faisca(...q, CARAMELO)).join(""));
  const d = dedo();
  c.append(conta, botao, brilhos, d);
  const valor = $(".valor", conta), caixa = $(".caixa", conta);
  return {
    c, alvo: portal(CX, BY + 56, 150),
    pronto() { valor.textContent = "R$ 145"; caixa.setAttribute("width", f1(valor.getBBox().width + 52)); },
    cada(t, e) {
      const x = de0a1(t, e.conta, e.valor - e.conta), n = Math.round(145 * vaiVem(x));
      valor.textContent = `R$ ${n}`;
      const q = t - e.valor;
      pos($(".etiqueta", conta), 0, 0, q > 0 ? 1 + 0.12 * Math.exp(-6 * q) * Math.cos(q * 17) : 1, q > 0 ? -2.2 * Math.exp(-5 * q) * Math.sin(q * 16) : 0, X + 380, Y + 222);
      faiscar($$(".faisca", brilhos), t, e.valor, 0.05);
      pos(botao, 0, 0, afunda(t, e.sai), 0, CX, BY + 56);
      tocar(d, CX, BY + 56, t, e.sai);
    },
    atua(tl, e) {
      const { a } = elenco(thor.grupo, thor.lugar);
      vida(tl, a, "feliz", [2.6, 6.1]);
      a.inclina(tl, 1, e.chega + 0.1, 10);
      a.olhos(tl, 1.1, e.valor, 0.1);
      tl.add(a.vira(0, 0, 0.3), e.valor);
    },
  };
};

/* 5. O pedido chega pronto, de noite, com a loja fechada. */
CENAS.pedido = () => {
  const c = el("g"), F = celular("tela-pedido", { x: 130, y: 520, w: 820 }), k = F.k;
  defs.append(g(`<radialGradient id="luar" gradientUnits="userSpaceOnUse" cx="${CX}" cy="1050" r="1050"><stop offset="0" stop-color="#5a4a7a"/><stop offset=".55" stop-color="#2b2140"/><stop offset="1" stop-color="#150f20"/></radialGradient>`));
  c.append(g(`${chao("#150f20")}${chao("url(#luar)")}<g style="fill:#f6e6cf"><circle cx="938" cy="150" r="66"/><circle cx="968" cy="128" r="58" style="fill:#1c1430"/>${[[120, 120, 5], [250, 210, 3.5], [420, 90, 4], [640, 170, 3.5], [770, 70, 5], [60, 400, 4], [1030, 420, 4], [48, 760, 3.5], [1040, 900, 4]].map(([x, y, r]) => `<circle class="estrela" cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>`));
  const linhas = ["Oi, Pata Club! Quero banho para", "Thor (Golden Retriever, porte", "grande, pelo longo).", "", "*Dia:* sexta, 15/01, às 10h", "*Serviço:* banho porte grande,", "pelo longo", "*Valor:* R$ 145, pronto em 2h15", "*Leva e traz:* Perdizes, busca", "entre 9h30 e 10h"];
  const TX = 176, TY = 856, PASSO = 56;
  const negrito = (s) => s.replace(/\*([^*]+)\*/g, '<tspan style="font-weight:800">$1</tspan>');
  const fone = g(`<rect x="${F.x - 70}" y="${F.y - 70}" width="${F.w + 140}" height="${F.h + 140}" rx="190" style="fill:#fff;opacity:.035"/><rect x="${F.x - 36}" y="${F.y - 36}" width="${F.w + 72}" height="${F.h + 72}" rx="150" style="fill:#fff;opacity:.05"/>${F.antes}${F.tela(`
    ${cx(F.x, F.y, F.w, F.h, 0, "#ece4d8")}${cx(F.x, F.y, F.w, 236, 0, "#0f5c4c")}
    ${txt(F.x + 74, F.y + 62, "22:47", 38, { cor: "#fff", peso: 700, esp: -0.01 })}<g style="fill:none;stroke:#fff;stroke-width:4"><rect x="${F.x + F.w - 124}" y="${F.y + 34}" width="52" height="28" rx="8"/></g>${cx(F.x + F.w - 118, F.y + 40, 24, 16, 3, "#fff")}
    <path d="M${F.x + 58} ${F.y + 138}l-22 22l22 22" style="fill:none;stroke:#fff;stroke-width:7;stroke-linecap:round;stroke-linejoin:round"/>${retrato("golden", "caramelo", F.x + 128, F.y + 158, 50, "#ffd3a1")}${txt(F.x + 200, F.y + 150, "Rafa", 48, { cor: "#fff", peso: 700, esp: -0.02 })}${txt(F.x + 200, F.y + 194, "online", 32, { cor: "#cfe9e0", peso: 500, esp: 0 })}`)}`);
  const alto = PASSO * linhas.length + 86, LB = 752;
  const bolha = g(`${sombra(TX - 22, TY - 64, LB, alto, 30, 0.7, 8)}<path d="M${TX - 22} ${TY - 64}h-20q26 6 26 44z" style="fill:#fff"/>${cx(TX - 22, TY - 64, LB, alto, 30, "#fff")}${linhas.map((l, i) => `<g class="linha">${l ? txt(TX + 12, TY + i * PASSO, negrito(l), 45, { peso: 500, esp: -0.02 }) : ""}</g>`).join("")}${txt(TX + LB - 50, TY - 64 + alto - 20, "22:47", 30, { peso: 600, cor: SUAVE, ancora: "end", esp: 0 })}`);
  // a placa da porta: a loja já fechou
  const placa = g(`<path d="M${CX - 170} -300L${CX - 190} 624M${CX + 170} -300L${CX + 190} 624" style="stroke:#f6e6cf;stroke-width:7;opacity:.85"/>${sombra(CX - 330, 600, 660, 216, 34, 1.8)}${cx(CX - 330, 600, 660, 216, 34, "#fff")}${cx(CX - 316, 614, 632, 188, 24, CARAMELO)}<circle cx="${CX - 190}" cy="634" r="9" style="fill:${TINTA}"/><circle cx="${CX + 190}" cy="634" r="9" style="fill:${TINTA}"/>${txt(CX, 755, "FECHADO", 124, { ancora: "middle", esp: -0.02 })}`);
  c.append(fone, bolha, placa);
  return {
    c, alvo: portal(CX, 712, 92),
    cada(t, e) {
      const q = t - e.bolha, treme = q > 0 && q < 0.4 ? Math.sin(q * 90) * 9 * (1 - q / 0.4) : 0;
      pos(fone, treme, 0);
      ver(bolha, q <= 0 ? 0 : 1);
      pos(bolha, treme, 0, 0.5 + 0.5 * mola(q, 2, 8), 0, TX, TY - 40);
      $$(".linha", bolha).forEach((l, i) => ver(l, sai(de0a1(q, 0.1 + i * 0.045, 0.14))));
      $$(".estrela", c).forEach((s, i) => { s.style.opacity = f1(0.55 + 0.45 * Math.sin(t * 2.4 + i * 1.9)); });
      const p = t - e.placa, cai = p <= 0 ? 0 : Math.min(1, (p / 0.26) ** 2);
      ver(placa, p <= 0 ? 0 : 1);
      const giro = p > 0.2 ? 6.5 * Math.exp(-(p - 0.2) * 2.1) * Math.sin((p - 0.2) * 9) : 0;
      placa.setAttribute("transform", `rotate(${f1(giro)} ${CX} -300) translate(0 ${f1(entre(-1150, 0, cai) + (p > 0.26 ? 22 * Math.exp(-(p - 0.26) * 9) * Math.sin((p - 0.26) * 30) : 0))})`);
    },
  };
};

/* 6. A marca: o mesmo site com o nome, as cores e os preços de quem compra. */
CENAS.marca = () => {
  const c = el("g"), F = celular("tela-marca", { x: 210, y: 586, w: 660 }), k = F.k;
  const CORES = SITE.marcas.map((m) => m.cores), BICHO = [["vira-lata", "caramelo"], ["poodle", "branco"], ["shih-tzu", "branco-caramelo"], ["spitz", "caramelo"]];
  const PX = 90, PY = 424, PW = 900, PH = 156;
  const versoes = CORES.map((q, i) => {
    const d = SITE.marcas[i], alvoCao = { x: F.x + (d.cao.x + d.cao.w / 2) * k, chao: F.y + (d.cao.y + d.cao.h) * k, alt: d.cao.h * k };
    const listras = 10, lw = PW / listras;
    const toldo = Array.from({ length: listras }, (_, j) => { const x = PX + j * lw; return `<path d="M${f1(x)} ${PY + PH - 14}H${f1(x + lw)}V${PY + PH + 62}A${f1(lw / 2)} 40 0 0 1 ${f1(x)} ${PY + PH + 62}Z" style="fill:${j % 2 ? "#fff" : q.caramelo};stroke:${q.tinta};stroke-width:6;stroke-linejoin:round"/>`; }).join("");
    defs.append(el("clipPath", { id: `tinta-${i}` }, [el("circle", { cx: CX, cy: 980, r: 10 })]));
    defs.append(g(pontos(`p-marca-${i}`, `color-mix(in srgb, ${q.caramelo} 84%, ${q.tinta})`, 5, 36)));
    const e = g(`${chao(q.caramelo)}${chao(`url(#p-marca-${i})`)}${F.antes}${F.tela(`${F.foto(`marca-${i}`)}<g class="bicho">${figura(...BICHO[i], alvoCao)}</g>`)}
      ${sombra(PX, PY + PH, PW, 80, 20, 1, 18)}${toldo}${sombra(PX, PY, PW, PH, 36, 1)}${cx(PX - 8, PY - 8, PW + 16, PH + 16, 42, "#fff")}${cx(PX, PY, PW, PH, 34, q.tinta)}
      <g class="letreiro">${txt(CX, PY + 113, "Seu Pet Shop", 116, { cor: q.papel, ancora: "middle", esp: -0.045 })}</g>`, i ? { "clip-path": `url(#tinta-${i})` } : {});
    c.append(e);
    return { e, bicho: $(".bicho", e), pe: alvoCao, clip: $(`#tinta-${i} circle`, defs) };
  });
  const TY = 1180, tabela = g(`${adesivo(90, TY, 900, 226, 40, "#fff", "#fff")}${[["Pequeno", 60, 0], ["Médio", 80, 1], ["Grande", 105, 2]].map(([n, , i]) => `${txt(240 + i * 300, TY + 66, n, 40, { peso: 700, ancora: "middle", cor: SUAVE, esp: -0.02 })}<g class="preco">${txt(240 + i * 300, TY + 168, "R$ 0", 88, { ancora: "middle", esp: -0.05 })}</g>${i ? `<path d="M${90 + i * 300} ${TY + 34}V${TY + 192}" style="stroke:${LINHA};stroke-width:4"/>` : ""}`).join("")}`);
  const BY = 1452, botao = g(`${adesivo(90, BY, 900, 146, 36, TINTA)}${txt(CX, BY + 96, "Quero um site assim", 70, { cor: "#fff", ancora: "middle" })}`);
  const d = dedo();
  c.append(tabela, botao, d);
  const ALVOS = [[60, 70], [80, 95], [105, 130]];
  return {
    c, alvo: portal(CX, BY + 73, 150),
    cada(t, e) {
      versoes.forEach((v, i) => {
        const q = i ? t - e.cores[i - 1] : 9, cobre = versoes[i + 1] && t - e.cores[i] > 0.4;
        ver(v.e, q <= 0 || cobre ? 0 : 1);
        if (i) v.clip.setAttribute("r", f1(1700 * de0a1(q, 0, 0.4) ** 1.7));
        pos(v.bicho, 0, 0, i ? 0.7 + 0.3 * mola(q - 0.04, 2.3, 8) : 1, 0, v.pe.x, v.pe.chao);
        const l = t - e.nome;
        pos($(".letreiro", v.e), 0, 0, l > 0 ? 1 + 0.1 * Math.exp(-6 * l) * Math.cos(l * 18) : 1, 0, CX, PY + 78);
        const apaga = de0a1(t, e.nome - 0.16, 0.14);
        $(".letreiro text", v.e).textContent = (apaga < 1 ? "Pata Club".slice(0, Math.round((1 - apaga) * 9)) : "Seu Pet Shop".slice(0, Math.round(de0a1(t, e.nome, 0.36) * 12))) || " ";
      });
      const p = t - e.precos;
      ver(tabela, p <= 0 ? 0 : 1);
      pos(tabela, 0, 0, 0.6 + 0.4 * mola(p, 2, 8), 0, CX, TY + 113);
      $$(".preco text", tabela).forEach((x, i) => { x.textContent = `R$ ${Math.round(entre(ALVOS[i][0] * sai(de0a1(p, 0.05, 0.3)), ALVOS[i][1], vaiVem(de0a1(p, 0.55 + i * 0.1, 0.3))))}`; });
      const b = t - e.botao;
      ver(botao, b <= 0 ? 0 : 1);
      pos(botao, 0, 0, (0.6 + 0.4 * mola(b, 2.1, 8)) * afunda(t, e.sai), 0, CX, BY + 73);
      tocar(d, CX, BY + 73, t, e.sai);
    },
  };
};

/* 7. A oferta da GBM Web, com a cara da GBM Web. */
CENAS.oferta = () => {
  const c = el("g"), NOITE = "#0e0d0b", OSSO = "#ede8df", LARANJA = "#e65a32", U = "Unbounded", M = "Manrope";
  defs.append(g(`<radialGradient id="brasa" gradientUnits="userSpaceOnUse" cx="940" cy="120" r="900"><stop offset="0" stop-color="#e65a32" stop-opacity=".42"/><stop offset="1" stop-color="#e65a32" stop-opacity="0"/></radialGradient>`));
  const marca = g(`<g transform="translate(88 252) scale(.98)" style="fill:none;stroke:${LARANJA};stroke-width:5.8"><path d="M71.49 15.41A43.16 43.16 0 1 0 91.14 51.61H48.2"/><path d="M76.62 51.61A28.64 28.64 0 1 1 68.73 31.86L95.38 5.23"/><path d="M77.43 5.23H95.38V22.77"/></g>${txt(206, 306, "GBM Web", 52, { cor: OSSO, peso: 700, fam: M, esp: -0.03 })}${txt(208, 344, "SITES PARA EMPRESAS", 24, { cor: "#b3ada2", peso: 600, fam: M, esp: 0.16 })}`);
  const titulo = ["Um site assim", "para o seu pet shop"].map((l, i) => g(txt(88, 450 + i * 82, l, 67, { cor: OSSO, peso: 600, fam: U, esp: -0.05 })));
  const preco = g(`${txt(92, 604, "a partir de", 50, { cor: OSSO, peso: 700, fam: M, esp: -0.02 })}${txt(80, 766, "R$ 500", 176, { cor: LARANJA, peso: 800, fam: U, esp: -0.07 })}`);
  const unico = g(`${txt(92, 834, "O valor final depende do tamanho do projeto.", 38, { cor: OSSO, peso: 700, fam: M, esp: -0.02 })}${txt(92, 880, "Plano Profissional. Domínio e hospedagem à parte.", 31, { cor: "#b3ada2", peso: 600, fam: M, esp: -0.01 })}${txt(92, 920, "Pata Club é um site de exemplo da GBM Web.", 31, { cor: "#b3ada2", peso: 600, fam: M, esp: -0.01 })}`);
  const BY = 956, botao = g(`${cx(88, BY, 904, 140, 14, LARANJA)}${txt(140, BY + 89, "Chame no WhatsApp", 58, { cor: NOITE, peso: 800, fam: M, esp: -0.03 })}${seta(886, BY + 46, 48, NOITE)}`);
  const contato = g(`${txt(88, 1168, "(11) 95897-4750", 66, { cor: OSSO, peso: 800, fam: M, esp: -0.02 })}${txt(944, 1164, "link na bio", 44, { cor: OSSO, peso: 700, fam: M, esp: -0.02, ancora: "end" })}`);
  // o produto: o site no celular, com o cão de verdade na tela e a turma em volta
  const F = celular("tela-oferta", { x: 295, y: 1238, w: 490 }), k = F.k, m0 = SITE.marcas[0];
  const p = cao("oferta-pacoca", { x: F.x + (m0.cao.x + m0.cao.w / 2) * k, chao: F.y + (m0.cao.y + m0.cao.h) * k, alt: m0.cao.h * k });
  LACO(p.cabeca, p.lugar.meta);
  const fone = g(`${F.antes}${F.tela(`${F.foto("marca-0")}<g class="na-tela"></g>`)}`);
  $(".na-tela", fone).append(p.grupo);
  const turma = [["golden", "caramelo", 246, 1940, 560], ["poodle", "branco", 104, 1985, 410], ["spitz", "caramelo", 1000, 1905, 430], ["shih-tzu", "branco-caramelo", 862, 1955, 480]].map(([q, pel, x, chaoY, alt]) => ({ e: g(figura(q, pel, { x, chao: chaoY, alt })), x, y: chaoY }));
  const sol = g(`<circle cx="540" cy="2130" r="800" style="fill:${OSSO}"/>`);
  c.append(g(`${chao(NOITE)}${chao("url(#brasa)")}`), sol, fone, ...turma.map((q) => q.e), marca, ...titulo, preco, unico, botao, contato);
  const d = dedo();
  c.append(d);
  const sobe = (e, t, ini, dy = 60) => { const q = de0a1(t, ini, 0.42), s = sai(q); ver(e, Math.min(1, q * 2.4)); pos(e, 0, (1 - s) * dy); };
  return {
    c, alvo: portal(CX, BY + 70, 150),
    cada(t, e) {
      ver(marca, 1);
      titulo.forEach((x, i) => sobe(x, t, e.chega - 0.5 + i * 0.09));
      const q = t - e.valor;
      ver(preco, q <= 0 ? 0 : 1);
      pos(preco, 0, 0, q <= 0 ? 0.001 : 0.4 + 0.6 * mola(q, 2.1, 7), 0, 90, 690);
      sobe(unico, t, e.valor + 0.3, 30);
      const b = t - e.chame;
      ver(botao, b <= 0 ? 0 : 1);
      pos(botao, 0, 0, (0.7 + 0.3 * mola(b, 2.1, 8)) * (1 + 0.018 * Math.max(0, Math.sin((b - 0.9) * 6.5)) * (b > 0.9 ? 1 : 0)) * afunda(t, e.sai), 0, CX, BY + 70);
      sobe(contato, t, e.chame + 0.22, 30);
      pos(sol, 0, entre(420, 0, sai(de0a1(t, e.chega - 0.75, 0.5))));
      const f = t - e.chega + 0.55;
      pos(fone, 0, (1 - mola(f, 1.5, 6)) * 760);
      turma.forEach((x, i) => { const z = t - e.chega + 0.36 - [0.1, 0, 0.14, 0.05][i], festa = Math.max(0, t - e.chame - i * 0.13), pula = Math.abs(Math.sin(festa * 5.2)) * 26 * (festa > 0 && festa < 1.81 ? 1 : 0); ver(x.e, z <= 0 ? 0 : 1); pos(x.e, 0, (1 - mola(z, 1.6, 6)) * 620 - pula, 1, 0); });
      tocar(d, CX, BY + 70, t, e.sai);
    },
    atua(tl, e) {
      const { a } = elenco(p.grupo, p.lugar);
      vida(tl, a, "feliz", [1.6, 4.7]);
      a.inclina(tl, 1, e.valor, 10);
      tl.add(a.vira(0, 0, 0.35), e.chame - 0.1);
      a.inclina(tl, -1, e.chame + 1.2, 9);
    },
  };
};
