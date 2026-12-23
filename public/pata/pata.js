// Pata Club · site demonstrativo da GBM Web.
// Modelo de pet shop: os dados do negócio ficam todos em NEGOCIO; o resto do arquivo só lê daqui.
export const NEGOCIO = {
  nome: "Pata Club",
  whatsapp: "5511958974750",
  endereco: "Rua das Laranjeiras, 147 · Perdizes · São Paulo",
  horario: "Seg a sáb, das 8h às 19h",
  bairros: ["Perdizes", "Pompeia", "Sumaré", "Água Branca", "Vila Madalena", "Pinheiros"],
  horas: ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00"],
  // banho por porte: preço em reais e tempo em minutos
  portes: {
    P: { nome: "pequeno", detalhe: "até 10 kg", preco: 60, minutos: 70 },
    M: { nome: "médio", detalhe: "10 a 25 kg", preco: 80, minutos: 90 },
    G: { nome: "grande", detalhe: "mais de 25 kg", preco: 105, minutos: 110 },
  },
  pelos: {
    curto: { nome: "curto", preco: 0, minutos: 0 },
    longo: { nome: "longo", preco: 20, minutos: 25 },
  },
  // raças com desenho pronto (public/pata/caes/<desenho>.svg). Sem porte e pelo fixos, o visitante escolhe.
  racas: {
    "vira-lata": { nome: "Vira-lata", desenho: "vira-lata", pelagens: ["caramelo", "chocolate", "preto", "cinza", "branco", "malhado"] },
    "shih-tzu": { nome: "Shih Tzu", desenho: "shih-tzu", porte: "P", pelo: "longo", pelagens: ["branco-caramelo", "preto-branco", "branco"] },
    yorkshire: { nome: "Yorkshire", desenho: "yorkshire", porte: "P", pelo: "longo", pelagens: ["natural"], natural: ["preto e caramelo", "preto-caramelo"] },
    spitz: { nome: "Spitz Alemão", desenho: "spitz", porte: "P", pelo: "longo", pelagens: ["caramelo", "branco", "preto"] },
    pinscher: { nome: "Pinscher", desenho: "pinscher", porte: "P", pelo: "curto", pelagens: ["preto-caramelo", "caramelo", "chocolate-caramelo"] },
    poodle: { nome: "Poodle", desenho: "poodle", porte: "P", pelo: "longo", pelagens: ["caramelo", "branco", "preto", "cinza", "chocolate"] },
    golden: { nome: "Golden Retriever", desenho: "golden", porte: "G", pelo: "longo", pelagens: ["caramelo", "creme"] },
    labrador: { nome: "Labrador", desenho: "labrador", porte: "G", pelo: "curto", pelagens: ["caramelo", "preto", "chocolate"] },
    buldogue: { nome: "Buldogue Francês", desenho: "buldogue", porte: "M", pelo: "curto", pelagens: ["caramelo", "preto-branco", "cinza"] },
  },
  // pelagens: o nome que o visitante vê; a cor sai do pata.css (.cao[data-pelagem]) e a amostra, do index.html (#am-<id>).
  // "natural" é o desenho com as cores dele mesmo; o nome e a amostra ficam na raça (natural: [nome, amostra]).
  pelagens: {
    caramelo: "caramelo", chocolate: "chocolate", preto: "preto", cinza: "cinza", branco: "branco", malhado: "malhado",
    "branco-caramelo": "branco e caramelo", "preto-branco": "preto e branco", "preto-caramelo": "preto e caramelo",
    "chocolate-caramelo": "chocolate e caramelo", creme: "creme",
  },
  extras: {
    higienica: { nome: "tosa higiênica", preco: 20, minutos: 10, rival: "tesoura" },
    tesoura: { nome: "tosa na tesoura", preco: 45, minutos: 40, rival: "higienica" },
    hidratacao: { nome: "hidratação", preco: 25, minutos: 15 },
    unhas: { nome: "unhas", preco: 15, minutos: 5 },
    dentes: { nome: "dentes", preco: 15, minutos: 5 },
    leva: { nome: "leva e traz", preco: 20, minutos: 0, padrao: true },
  },
  // planos do clube: "texto" aparece na seção do clube, sem valor; o preço por porte e a comparação ("avulso"), só no fim da página
  clube: [
    { id: "dois", nome: "2 banhos por mês", texto: "Um a cada quinze dias, sempre no mesmo dia e horário.", preco: { P: 99, M: 129, G: 169 }, avulso: (banho) => banho * 2 },
    { id: "quatro", nome: "4 banhos por mês", texto: "Um por semana, com uma hidratação inclusa.", preco: { P: 189, M: 239, G: 319 }, avulso: (banho) => banho * 4 + 25 },
  ],
  // a jornada do banho: hora da mensagem, título, texto e a mensagem que o dono recebe (sem valores: eles ficam só no fim da página)
  jornada: [
    { cena: "van", hora: "09:00", titulo: "A van busca na sua porta", texto: "O motorista chega na janela combinada, com caixa de transporte limpa.", msg: (n) => `${n} embarcou! Chegamos na loja em 15 minutos.` },
    { cena: "banho", hora: "09:20", titulo: "Banho morno", texto: "Shampoo certo para o pelo, água morna e massagem sem pressa.", msg: (n) => `${n} entrou no banho. Água morna e shampoo para pelo {pelo}.` },
    { cena: "secagem", hora: "09:45", titulo: "Secagem sem gaiola", texto: "Toalha e secador em temperatura baixa, com pausas se precisar.", msg: (n) => `Secando com calma. Falta pouco para ${n} ir para a tosa.` },
    { cena: "tosa", hora: "10:05", titulo: "Tosa e unhas", texto: "Higiênica ou na tesoura, do jeito que você pedir. Unhas cortadas e lixadas.", msg: (n) => `Tosa feita e unhas cortadas. Olha como ${n} ficou!` },
    { cena: "laco", hora: "10:20", titulo: "Laço e perfume", texto: "Colônia suave, que não incomoda o focinho, e um lacinho para a foto.", msg: (n) => `Lacinho e perfume: agora é só foto. ${n} adorou!` },
    { cena: "casa", hora: "10:40", titulo: "De volta para casa", texto: "Avisamos 15 minutos antes de chegar. Na mochila vai um petisco para a volta.", msg: (n) => `Chegamos! ${n} está no portão esperando você.` },
  ],
};

const params = new URLSearchParams(location.search);
const CAPTURA = params.has("captura");
const REDUZIR = !CAPTURA && matchMedia("(prefers-reduced-motion: reduce)").matches;
const AGORA = CAPTURA ? new Date(2026, 11, 10, 9, 40) : new Date();

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function reais(v) { return `R$ ${v}`; }
const duracao = (min) => { const h = Math.floor(min / 60), m = min % 60; return h ? `${h}h${m ? String(m).padStart(2, "0") : ""}` : `${m} min`; };
const horario = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`; };
const whats = (texto) => `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(texto)}`;

/* ---------- o cão do visitante ---------- */
const PADRAO = { nome: "", raca: "vira-lata", porte: "M", pelo: "curto", pelagem: "caramelo" };
const GUARDA = "pata-club:cao";
let cao = { ...PADRAO };
try { Object.assign(cao, JSON.parse(localStorage.getItem(GUARDA) || "{}")); } catch {}
if (!NEGOCIO.racas[cao.raca]) cao.raca = "vira-lata";
if (!NEGOCIO.portes[cao.porte]) cao.porte = "M";
if (!NEGOCIO.pelos[cao.pelo]) cao.pelo = "curto";
cao.nome = String(cao.nome || "").slice(0, 18);
const raca = () => NEGOCIO.racas[cao.raca];
// porte e pelo valem os da raça; no vira-lata, os que o visitante escolheu
const porteDe = () => raca().porte || cao.porte;
const peloDe = () => raca().pelo || cao.pelo;
const banho = () => { const a = NEGOCIO.portes[porteDe()], b = NEGOCIO.pelos[peloDe()]; return { porte: a, pelo: b, preco: a.preco + b.preco, minutos: a.minutos + b.minutos }; };
const acertarPelagem = () => { if (!raca().pelagens.includes(cao.pelagem)) cao.pelagem = raca().pelagens[0]; };
acertarPelagem();
const nomePelagem = (p = cao.pelagem) => (p === "natural" ? raca().natural[0] : NEGOCIO.pelagens[p]);
const amostraDe = (p) => (p === "natural" ? raca().natural[1] : p);
const nomeCao = () => cao.nome.trim() || "Paçoca";
const nomeRaca = () => (cao.raca === "vira-lata" ? "vira-lata" : raca().nome);
const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify(cao)); } catch {} };
const estadoDesenho = () => ({ ...cao, porte: porteDe(), pelo: peloDe(), desenho: raca().desenho });

let desenho = null; // módulo cao.js, carregado em seguida

/* ---------- topo ---------- */
const ficha = $("[data-ficha]");
const gigante = $("[data-gigante]");
const campoNome = $("[data-campo-nome]");
const campoRaca = $("[data-campo-raca]");
const caixaAmostras = $("[data-amostras]");

if (campoRaca) campoRaca.replaceChildren(...Object.entries(NEGOCIO.racas).map(([k, r]) => new Option(r.nome, k)));

// amostras de pelagem: só as da raça escolhida
let amostrasDe = null;
function desenharAmostras() {
  if (!caixaAmostras || amostrasDe === cao.raca) return;
  amostrasDe = cao.raca;
  caixaAmostras.replaceChildren(...raca().pelagens.map((p) => {
    const l = document.createElement("label");
    l.innerHTML = `<input type="radio" name="pelagem" value="${p}"><svg class="amostra" viewBox="-33 0 100 34" aria-hidden="true"><use href="#am-${amostraDe(p)}"/><circle class="anel" cx="17" cy="17" r="21.25"/><circle class="foco" cx="17" cy="17" r="25.5"/></svg>`;
    const nome = nomePelagem(p);
    l.querySelector("input").setAttribute("aria-label", nome[0].toUpperCase() + nome.slice(1));
    return l;
  }));
}

function ajustarGigante() {
  if (!gigante) return;
  const topo = gigante.closest(".topo");
  topo.style.removeProperty("--nome");
  const caixa = gigante.parentElement.getBoundingClientRect().width;
  gigante.style.fontSize = "";
  const base = parseFloat(getComputedStyle(gigante).fontSize);
  gigante.style.fontSize = "100px";
  gigante.style.width = "max-content";
  const largura = gigante.getBoundingClientRect().width;
  gigante.style.width = "";
  const cabe = (caixa / largura) * 100 * 0.98;
  const tamanho = `${Math.min(base, cabe)}px`;
  gigante.style.fontSize = tamanho;
  // no computador o cão sobe conforme o tamanho do nome (--nome no pata.css)
  topo.style.setProperty("--nome", tamanho);
}

function aplicarCao({ origem, pular } = {}) {
  const nome = nomeCao();
  $$("[data-pet]").forEach((el) => { el.textContent = nome; });
  // o texto só é trocado quando muda: trocar o mesmo nome repinta o título como novo (e atrasa o LCP)
  if (gigante && gigante.textContent !== nome) { gigante.textContent = nome; ajustarGigante(); }
  if (origem !== "topo" && campoNome) campoNome.value = cao.nome;
  const agendaNome = $("[data-nome-agenda]");
  if (origem !== "agenda" && agendaNome) agendaNome.value = cao.nome;
  const b = banho();
  if (ficha) {
    desenharAmostras();
    if (campoRaca) campoRaca.value = cao.raca;
    const livre = !raca().porte;
    ficha.classList.toggle("ficha-raca-fixa", !livre);
    $$("[data-so-vira-lata]", ficha).forEach((g) => { g.hidden = !livre; });
    for (const k of ["porte", "pelo", "pelagem"]) { const r = ficha.querySelector(`[name="${k}"][value="${cao[k]}"]`); if (r) r.checked = true; }
  }
  $$("[data-raca-nome]").forEach((el) => { el.textContent = raca().nome; });
  $$("[data-porte-nome]").forEach((el) => { el.textContent = b.porte.nome; });
  $$("[data-pelo-nome]").forEach((el) => { el.textContent = b.pelo.nome; });
  $("[data-tempo-topo]") && ($("[data-tempo-topo]").textContent = duracao(b.minutos));
  const figura = $("[data-cao-topo]");
  const cor = nomePelagem();
  const quem = cao.raca === "vira-lata" ? `vira-lata ${cor} de porte ${b.porte.nome} e pelo ${b.pelo.nome}` : `${raca().nome} ${cor}`;
  figura?.setAttribute("aria-label", `Desenho de ${nome}, ${quem}`);
  numeroSocio();
  desenho?.atualizar(estadoDesenho(), { pular });
  calcular(false);
}

ficha?.addEventListener("input", (e) => {
  if (e.target === campoNome) {
    cao.nome = campoNome.value.replace(/\s+/g, " ").slice(0, 18);
    guardar();
    aplicarCao({ origem: "topo" });
    desenho?.digitando();
  }
});
ficha?.addEventListener("change", (e) => {
  const { name, value } = e.target;
  if (["raca", "porte", "pelo", "pelagem"].includes(name)) {
    cao[name] = value;
    if (name === "raca") acertarPelagem();
    guardar();
    aplicarCao({ origem: "topo", pular: true });
  }
});
ficha?.addEventListener("submit", (e) => e.preventDefault());
addEventListener("resize", () => ajustarGigante(), { passive: true });

/* ---------- calculadora ---------- */
const calculo = $("[data-calculo]");
const orcamento = { total: 0, minutos: 0, servico: "", extras: [], leva: true };
let precoMostrado = null, precoRaf = 0;

function opcaoHtml(tipo, nome, valor, titulo, detalhe, marcado) {
  const label = document.createElement("label");
  label.className = "opcao";
  label.innerHTML = `<input type="${tipo}" name="${nome}" value="${valor}"${marcado ? " checked" : ""}><span></span>`;
  const span = label.querySelector("span");
  span.append(titulo);
  if (detalhe) { const s = document.createElement("small"); s.textContent = detalhe; span.append(s); }
  return label;
}
if (calculo) {
  $("[data-opcoes-extras]").replaceChildren(...Object.entries(NEGOCIO.extras).map(([k, x]) =>
    opcaoHtml("checkbox", "extra", k, x.nome[0].toUpperCase() + x.nome.slice(1), `+ ${reais(x.preco)}`, x.padrao)));
}
// "trocar" volta para a ficha do topo, com o foco na raça
$("[data-trocar]")?.addEventListener("click", (e) => {
  if (!campoRaca) return;
  e.preventDefault();
  $("#topo").scrollIntoView({ behavior: REDUZIR ? "auto" : "smooth" });
  campoRaca.focus({ preventScroll: true });
});

function contarPreco(alvo) {
  const el = $("[data-preco]");
  cancelAnimationFrame(precoRaf);
  if (REDUZIR || precoMostrado === null) { precoMostrado = alvo; el.textContent = reais(alvo); return; }
  const de = precoMostrado, t0 = performance.now();
  const passo = (t) => {
    const p = Math.min(1, (t - t0) / 380), e = 1 - (1 - p) ** 3;
    precoMostrado = Math.round(de + (alvo - de) * e);
    el.textContent = reais(precoMostrado);
    if (p < 1) precoRaf = requestAnimationFrame(passo);
  };
  precoRaf = requestAnimationFrame(passo);
}

function calcular(anunciar) {
  if (!calculo) return;
  const f = new FormData(calculo);
  const b = banho();
  const extras = f.getAll("extra");
  let total = b.preco, minutos = b.minutos;
  const servico = `banho porte ${b.porte.nome}, pelo ${b.pelo.nome}`;
  const linhas = [[`Banho porte ${b.porte.nome}, pelo ${b.pelo.nome}`, b.preco]];
  for (const k of extras) {
    const x = NEGOCIO.extras[k];
    total += x.preco; minutos += x.minutos;
    linhas.push([x.nome[0].toUpperCase() + x.nome.slice(1), x.preco]);
  }
  Object.assign(orcamento, { total, minutos, servico, extras: extras.map((k) => NEGOCIO.extras[k].nome), leva: extras.includes("leva") });
  $("[data-tempo]").textContent = duracao(minutos);
  $("[data-itens]").replaceChildren(...linhas.map(([nome, preco]) => {
    const li = document.createElement("li");
    const a = document.createElement("span"), c = document.createElement("span");
    a.textContent = nome; c.textContent = reais(preco);
    li.append(a, c);
    return li;
  }));
  $("[data-anuncio]").textContent = anunciar ? `Total ${reais(total)}, pronto em ${duracao(minutos)}.` : "";
  contarPreco(total);
  valoresClube();
  jornadaTextos();
  resumir();
}

calculo?.addEventListener("change", (e) => {
  const alvo = e.target;
  if (alvo.name === "extra" && alvo.checked) {
    const rival = NEGOCIO.extras[alvo.value].rival;
    if (rival) calculo.querySelector(`[value="${rival}"]`).checked = false;
  }
  if (alvo.value === "leva") { const leva = $("[data-leva]"); if (leva) { leva.checked = alvo.checked; mostrarBairro(); } }
  calcular(true);
});

/* ---------- agenda ---------- */
const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const SEMANA_CURTA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const dias = [];
{
  const d = new Date(AGORA); d.setHours(12, 0, 0, 0);
  if (AGORA.getHours() >= 16 || AGORA.getDay() === 0) d.setDate(d.getDate() + 1);
  while (dias.length < 7) { if (d.getDay() !== 0) dias.push(new Date(d)); d.setDate(d.getDate() + 1); }
}
const chave = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hoje = chave(AGORA);
const lotadoDia = dias.find((d, i) => i > 1 && d.getDay() === 6);
function livre(d, hora) {
  if (d === lotadoDia) return false;
  if (chave(d) === hoje && Number(hora.slice(0, 2)) <= AGORA.getHours() + 1) return false;
  let h = d.getDate() * 37 + Number(hora.slice(0, 2)) * 11;
  h = (h * 2654435761) % 4294967296;
  return h % 10 > 2;
}

const agenda = $("[data-agenda]");
const caixaDias = $("[data-dias]"), caixaHoras = $("[data-horas]");
function desenharHoras() {
  const d = dias[Number(agenda.elements.dia.value)];
  const livres = NEGOCIO.horas.filter((h) => livre(d, h));
  caixaHoras.replaceChildren(...NEGOCIO.horas.map((h) => {
    const o = opcaoHtml("radio", "hora", h, h, "", false);
    const i = o.querySelector("input");
    if (!livres.includes(h)) { i.disabled = true; i.setAttribute("aria-label", `${h}, lotado`); }
    return o;
  }));
  $("[data-horas-vazio]").hidden = livres.length > 0;
  if (livres.length) caixaHoras.querySelector(`[value="${livres[0]}"]`).checked = true;
  resumir();
}
function mostrarBairro() {
  const leva = $("[data-leva]").checked;
  $("[data-bairro-campo]").hidden = !leva;
  const extra = calculo?.querySelector('[value="leva"]');
  if (extra && extra.checked !== leva) { extra.checked = leva; calcular(true); }
  resumir();
}
function escolha() {
  if (!agenda || !agenda.elements.dia) return null;
  const d = dias[Number(agenda.elements.dia.value ?? 0)];
  const hora = agenda.querySelector('[name="hora"]:checked')?.value;
  const leva = $("[data-leva]").checked;
  const bairro = $("[data-bairro]").value;
  const diaTexto = chave(d) === hoje ? "hoje" : `${SEMANA[d.getDay()]}, ${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  let janela = "";
  if (hora) { const [h] = hora.split(":").map(Number); janela = `entre ${h - 1}h30 e ${h}h`; }
  return { d, hora, leva, bairro, diaTexto, janela };
}
function resumir() {
  const r = $("[data-resumo]"), conta = $("[data-quando]");
  const e = escolha();
  if (!r || !e) return;
  // o dia escolhido aparece na agenda e de novo junto do valor, no fim; o valor, só no fim
  const quando = e.hora ? `${e.diaTexto} às ${horario(e.hora)}. ${e.leva ? `Busca em ${e.bairro}, ${e.janela}.` : "Você traz na loja."}` : "";
  if (conta) conta.textContent = quando ? quando[0].toUpperCase() + quando.slice(1) : "Falta escolher o dia e o horário.";
  if (!quando) { r.textContent = ""; return; }
  r.textContent = `${nomeCao()} (${nomeRaca()}), ${quando}`;
}
if (agenda) {
  const dia = (d, i) => {
    const l = document.createElement("label");
    l.className = "opcao";
    l.innerHTML = `<input type="radio" name="dia" value="${i}"><span>${chave(d) === hoje ? "hoje" : SEMANA_CURTA[d.getDay()]}<strong>${d.getDate()}</strong><small>${MES[d.getMonth()]}</small></span>`;
    return l;
  };
  caixaDias.replaceChildren(...dias.map(dia));
  caixaDias.querySelector("input").checked = true;
  $("[data-bairro]").replaceChildren(...NEGOCIO.bairros.map((b) => new Option(b)));
  desenharHoras();
  caixaDias.addEventListener("change", desenharHoras);
  caixaHoras.addEventListener("change", resumir);
  $("[data-leva]").addEventListener("change", mostrarBairro);
  $("[data-bairro]").addEventListener("change", resumir);
  $("[data-nome-agenda]").addEventListener("input", (e) => { cao.nome = e.target.value.replace(/\s+/g, " ").slice(0, 18); guardar(); aplicarCao({ origem: "agenda" }); });
  const semHora = () => { if (escolha().hora) return false; caixaDias.querySelector("input:not(:checked)")?.focus(); return true; };
  // a agenda leva ao valor, que fica no fim da página; quem confirma é o botão de lá
  agenda.addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (semHora()) return;
    const titulo = $("#precos-titulo");
    titulo.scrollIntoView({ behavior: REDUZIR ? "auto" : "smooth" });
    titulo.focus({ preventScroll: true });
  });
  $("[data-confirmar]").addEventListener("click", () => {
    if (semHora()) return;
    const e = escolha();
    const b = banho();
    const extras = orcamento.extras.filter((x) => x !== "leva e traz");
    const servico = orcamento.servico + (extras.length ? `, com ${extras.join(", ").replace(/, ([^,]*)$/, " e $1")}` : "");
    const texto = [
      `Oi, ${NEGOCIO.nome}! Quero banho para ${nomeCao()} (${nomeRaca()}, porte ${b.porte.nome}, pelo ${b.pelo.nome}).`,
      "",
      `Dia: ${e.diaTexto}, às ${horario(e.hora)}`,
      `Serviço: ${servico}`,
      `Valor: ${reais(orcamento.total)}, pronto em ${duracao(orcamento.minutos)}`,
      e.leva ? `Leva e traz: ${e.bairro}, busca ${e.janela}` : "Levo o cão até a loja",
    ].join("\n");
    abrirPrevia(texto);
  });
}

/* ---------- prévia do WhatsApp ---------- */
const previa = $("[data-previa]");
function abrirPrevia(texto) {
  $("[data-previa-texto]").textContent = texto;
  const agora = CAPTURA ? AGORA : new Date();
  $("[data-previa-hora]").textContent = `${String(agora.getHours()).padStart(2, "0")}:${String(agora.getMinutes()).padStart(2, "0")}`;
  previa.dataset.link = whats(texto);
  previa.showModal();
}
const fecharPrevia = () => previa.close();
$("[data-previa-fechar]")?.addEventListener("click", fecharPrevia);
$("[data-previa-voltar]")?.addEventListener("click", fecharPrevia);
previa?.addEventListener("click", (e) => { if (e.target === previa) fecharPrevia(); });

/* ---------- clube ---------- */
const planos = $("[data-planos]");
// o valor de cada plano, para o porte do cão, fica no fim da página, ao lado da conta
function valoresClube() {
  $("[data-valores-clube]")?.replaceChildren(...NEGOCIO.clube.map((p) => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="no-clube-nome"></span><span class="no-clube-valor"><strong>${reais(p.preco[porteDe()])}</strong>/mês</span><span class="no-clube-avulso">Avulso sairia ${reais(p.avulso(banho().preco))}</span>`;
    li.firstChild.textContent = p.nome;
    return li;
  }));
}
if (planos) {
  planos.replaceChildren(...NEGOCIO.clube.map((p, i) => {
    const l = document.createElement("label");
    l.className = "plano";
    l.innerHTML = `<input type="radio" name="plano" value="${p.id}"${i ? "" : " checked"}><span class="plano-nome"></span><span class="plano-texto"></span>`;
    l.querySelector(".plano-nome").textContent = p.nome;
    l.querySelector(".plano-texto").textContent = p.texto;
    return l;
  }));
  planos.addEventListener("change", (e) => {
    $("[data-carteira-plano]").textContent = NEGOCIO.clube.find((p) => p.id === e.target.value).nome;
    desenho?.pulo($("[data-cao-carteira]"));
  });
}
function numeroSocio() {
  const el = $("[data-carteira-numero]");
  if (!el) return;
  let h = 147;
  for (const c of nomeCao().toLowerCase()) h = (h * 31 + c.charCodeAt(0)) % 9973;
  el.textContent = String(h).padStart(4, "0");
}
const desde = $("[data-desde]");
if (desde) desde.textContent = `${String(AGORA.getMonth() + 1).padStart(2, "0")}/${AGORA.getFullYear()}`;

/* ---------- jornada ---------- */
const etapas = $("[data-etapas]");
if (etapas) {
  etapas.replaceChildren(...NEGOCIO.jornada.map((j, i) => {
    const li = document.createElement("li");
    li.className = "etapa";
    li.dataset.etapa = i;
    li.innerHTML = `<figure class="etapa-cena" data-cena-mini="${j.cena}" aria-hidden="true"></figure>
      <p class="etapa-hora"></p><h3></h3><p></p>
      <p class="zap-msg"><span class="foto" data-cena-foto="${j.cena}" aria-hidden="true"></span><span class="msg"></span><span class="quando"></span></p>`;
    li.querySelector(".etapa-hora").textContent = j.hora;
    li.querySelector("h3").textContent = j.titulo;
    li.querySelector("h3 + p").textContent = j.texto;
    li.querySelector(".quando").textContent = `${j.hora} · WhatsApp`;
    return li;
  }));
}
function jornadaTextos() {
  if (!etapas) return;
  const pelo = banho().pelo.nome;
  NEGOCIO.jornada.forEach((j, i) => {
    const li = etapas.children[i];
    if (!li) return;
    li.querySelector(".msg").textContent = j.msg(nomeCao()).replace("{pelo}", pelo);
  });
}

/* ---------- barra ---------- */
const barra = $(".barra");
const marcarBarra = () => barra?.classList.toggle("rolou", scrollY > 8);
addEventListener("scroll", marcarBarra, { passive: true });
marcarBarra();

/* ---------- começa ---------- */
aplicarCao();
document.fonts?.ready.then(ajustarGigante);

// o cão (cao.js) é pedido logo depois da primeira pintura: o título e o texto aparecem sem esperar por ele
const pintou = new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0)));
const pronto = pintou.then(() => import("/pata/cao.js")).then(async (m) => {
  desenho = await m.iniciar({ cao: estadoDesenho(), REDUZIR, CAPTURA, NEGOCIO });
  aplicarCao();
  return desenho;
}).catch((erro) => { console.error("cão:", erro); return null; });

if (CAPTURA) window.__pata = { aplicarCao, calcular, abrirPrevia, pronto, cao };
