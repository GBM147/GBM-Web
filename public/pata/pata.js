// Pata Club · site demonstrativo da GBM Web.
const params = new URLSearchParams(location.search);
const CAPTURA = params.has("captura");
const REDUZIR = !CAPTURA && matchMedia("(prefers-reduced-motion: reduce)").matches;
// Marca os momentos-chave para sincronizar os efeitos sonoros do vídeo (?captura=1).
const marcar = (tipo) => { if (CAPTURA) (window.__eventos ||= []).push({ tipo, t: performance.now() }); };
const AGORA = CAPTURA ? new Date(2026, 11, 10, 9, 40) : new Date();

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reais = (v) => `R$ ${v}`;
const duracao = (min) => { const h = Math.floor(min / 60), m = min % 60; return h ? `${h}h${m ? String(m).padStart(2, "0") : ""}` : `${m} min`; };
const horario = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`; };
const mola = "cubic-bezier(0.34, 1.56, 0.64, 1)";
const pular = (el, escala = 1.08) => { if (!REDUZIR && el.animate) el.animate([{ transform: "scale(1)" }, { transform: `scale(${escala})` }, { transform: "scale(1)" }], { duration: 420, easing: mola }); };
const mascote = (clipe) => document.dispatchEvent(new CustomEvent("mascote", { detail: clipe }));

/* nome do pet, compartilhado entre agenda, carteirinha e banho ao vivo */
const PADRAO = "Paçoca";
let pet = "";
const nomePet = () => pet || PADRAO;
function definirPet(nome, origem) {
  pet = nome.trim().replace(/\s+/g, " ").slice(0, 20);
  $$("[data-pet]").forEach((el) => { el.textContent = nomePet(); });
  const mostra = $("[data-carteira-mostra]");
  if (mostra) mostra.textContent = nomePet();
  const numero = $("[data-carteira-numero]");
  if (numero) {
    let h = 147;
    if (pet) for (const c of pet.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) % 9973;
    numero.textContent = String(h).padStart(4, "0");
  }
  if (origem !== "agenda" && $("[data-nome]")) $("[data-nome]").value = pet;
  if (origem !== "carteira" && $("[data-carteira-nome]")) $("[data-carteira-nome]").value = pet;
  resumir();
}

/* monte o banho */
const PORTE = { mini: ["mini", 55, 60], pequeno: ["pequeno", 65, 75], medio: ["médio", 80, 90], grande: ["grande", 100, 105], gigante: ["gigante", 125, 130] };
const PELO = { curto: ["curto", 0, 0], longo: ["longo", 15, 20], duplo: ["duplo", 25, 30] };
const EXTRA = { higienica: ["tosa higiênica", 20, 10], tesoura: ["tosa na tesoura", 45, 40], hidratacao: ["hidratação", 25, 15], unhas: ["unhas", 15, 5], dentes: ["dentes", 15, 5], leva: ["leva e traz", 20, 0] };
const monte = $("[data-monte]");
const orcamento = { total: 85, minutos: 75, servico: "banho porte pequeno, pelo curto", extras: ["leva e traz"], leva: true };
let precoMostrado = 85, precoRaf = 0, ultimaCabeca = 0;

function contarPreco(alvo) {
  const el = $("[data-preco]");
  cancelAnimationFrame(precoRaf);
  if (REDUZIR) { precoMostrado = alvo; el.textContent = reais(alvo); return; }
  const de = precoMostrado, t0 = performance.now();
  const passo = (t) => {
    const p = Math.min(1, (t - t0) / 360), e = 1 - (1 - p) ** 3;
    precoMostrado = Math.round(de + (alvo - de) * e);
    el.textContent = reais(precoMostrado);
    if (p < 1) precoRaf = requestAnimationFrame(passo);
  };
  precoRaf = requestAnimationFrame(passo);
  pular(el);
}

function calcular(animar) {
  const f = new FormData(monte);
  const [porteNome, portePreco, porteMin] = PORTE[f.get("porte")];
  const [peloNome, peloPreco, peloMin] = PELO[f.get("pelo")];
  const extras = f.getAll("extra");
  let total = portePreco + peloPreco, minutos = porteMin + peloMin;
  const linhas = [[`Banho porte ${porteNome}, pelo ${peloNome}`, portePreco + peloPreco]];
  for (const k of extras) {
    const [nome, preco, min] = EXTRA[k];
    total += preco; minutos += min;
    linhas.push([nome[0].toUpperCase() + nome.slice(1), preco]);
  }
  Object.assign(orcamento, { total, minutos, servico: `banho porte ${porteNome}, pelo ${peloNome}`, extras: extras.map((k) => EXTRA[k][0]), leva: extras.includes("leva") });
  $("[data-tempo]").textContent = duracao(minutos);
  $("[data-itens]").replaceChildren(...linhas.map(([nome, preco]) => {
    const li = document.createElement("li");
    li.innerHTML = `<span></span><span>${reais(preco)}</span>`;
    li.firstChild.textContent = nome;
    return li;
  }));
  $("[data-anuncio]").textContent = animar ? `Total ${reais(total)}, pronto em ${duracao(minutos)}.` : "";
  if (animar) contarPreco(total);
  else { precoMostrado = total; $("[data-preco]").textContent = reais(total); }
  resumir();
}

monte?.addEventListener("change", (e) => {
  const alvo = e.target;
  if (alvo.name === "extra" && alvo.checked) {
    const rival = { higienica: "tesoura", tesoura: "higienica" }[alvo.value];
    if (rival) monte.querySelector(`[value="${rival}"]`).checked = false;
  }
  if (alvo.value === "leva") { const leva = $("[data-leva]"); if (leva) { leva.checked = alvo.checked; mostrarBairro(); } }
  calcular(true);
  marcar("monte");
  const t = performance.now();
  if (t - ultimaCabeca > 2500) { ultimaCabeca = t; mascote("cabeca"); }
});

/* agenda */
const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const SEMANA_CURTA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const HORAS = ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00"];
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
function opcao(nome, valor, html, desabilitado) {
  const label = document.createElement("label");
  label.className = "opcao";
  label.innerHTML = `<input type="radio" name="${nome}" value="${valor}"${desabilitado ? " disabled" : ""}><span>${html}</span>`;
  return label;
}
function desenharHoras() {
  const d = dias[Number(agenda.elements.dia.value)];
  const livres = HORAS.filter((h) => livre(d, h));
  caixaHoras.replaceChildren(...HORAS.map((h) => {
    const o = opcao("hora", h, h, !livres.includes(h));
    if (!livres.includes(h)) o.querySelector("input").setAttribute("aria-label", `${h}, lotado`);
    return o;
  }));
  $("[data-horas-vazio]").hidden = livres.length > 0;
  if (livres.length) caixaHoras.querySelector(`[value="${livres[0]}"]`).checked = true;
  resumir();
}
function mostrarBairro() {
  const leva = $("[data-leva]").checked;
  $("[data-bairro-campo]").hidden = !leva;
  const extra = monte?.querySelector('[value="leva"]');
  if (extra && extra.checked !== leva) { extra.checked = leva; calcular(true); }
  resumir();
}
function escolha() {
  if (!agenda) return null;
  const d = dias[Number(agenda.elements.dia?.value ?? 0)];
  const hora = agenda.querySelector('[name="hora"]:checked')?.value;
  const leva = $("[data-leva]").checked;
  const bairro = $("[data-bairro]").value;
  const diaTexto = chave(d) === hoje ? "hoje" : `${SEMANA[d.getDay()]}, ${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  let janela = "";
  if (hora) {
    const [h] = hora.split(":").map(Number);
    janela = `entre ${h - 1}h30 e ${h}h`;
  }
  return { d, hora, leva, bairro, diaTexto, janela };
}
function resumir() {
  const r = $("[data-resumo]");
  const e = escolha();
  if (!r || !e) return;
  if (!e.hora) { r.textContent = ""; return; }
  r.textContent = `${nomePet()}, ${e.diaTexto} às ${horario(e.hora)}. ${e.leva ? `Busca em ${e.bairro}, ${e.janela}.` : "Você traz na loja."} Total ${reais(orcamento.total)}.`;
}
if (agenda) {
  caixaDias.replaceChildren(...dias.map((d, i) => opcao("dia", i,
    `${chave(d) === hoje ? "hoje" : SEMANA_CURTA[d.getDay()]}<strong>${d.getDate()}</strong><small>${MES[d.getMonth()]}</small>`)));
  caixaDias.querySelector("input").checked = true;
  desenharHoras();
  caixaDias.addEventListener("change", () => { desenharHoras(); marcar("dia"); });
  caixaHoras.addEventListener("change", () => { resumir(); marcar("hora"); });
  $("[data-leva]").addEventListener("change", mostrarBairro);
  $("[data-bairro]").addEventListener("change", resumir);
  $("[data-nome]").addEventListener("input", (e) => definirPet(e.target.value, "agenda"));
  agenda.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const e = escolha();
    if (!e.hora) { caixaDias.querySelector("input:not(:checked)")?.focus(); return; }
    const extras = orcamento.extras.filter((x) => x !== "leva e traz");
    const servico = orcamento.servico + (extras.length ? `, com ${extras.join(", ").replace(/, ([^,]*)$/, " e $1")}` : "");
    const texto = [
      `Olá, Pata Club! Quero marcar um banho para ${pet ? `o ${pet}` : "o meu cão"}.`,
      "",
      `Dia: ${e.diaTexto}, às ${horario(e.hora)}`,
      `Serviço: ${servico}`,
      `Valor: ${reais(orcamento.total)}, pronto em ${duracao(orcamento.minutos)}`,
      e.leva ? `Leva e traz: ${e.bairro}, busca ${e.janela}` : "Levo o cão até a loja",
    ].join("\n");
    abrirPrevia(texto);
    marcar("zap");
  });
}
$("[data-levar]")?.addEventListener("click", () => marcar("levar"));

/* prévia do WhatsApp */
const previa = $("[data-previa]");
function abrirPrevia(texto) {
  $("[data-previa-texto]").textContent = texto;
  const agora = CAPTURA ? AGORA : new Date();
  $("[data-previa-hora]").textContent = `${String(agora.getHours()).padStart(2, "0")}:${String(agora.getMinutes()).padStart(2, "0")}`;
  previa.showModal();
  mascote("festa");
}
const fecharPrevia = () => previa.close();
$("[data-previa-fechar]")?.addEventListener("click", fecharPrevia);
$("[data-previa-voltar]")?.addEventListener("click", fecharPrevia);
previa?.addEventListener("click", (e) => { if (e.target === previa) fecharPrevia(); });

/* banho ao vivo */
const palco = $("[data-aovivo]");
const MSG_DA_ETAPA = { 0: 0, 1: 1, 3: 2, 4: 3 };
let aoVivoFeito = false;
function aoVivo() {
  if (aoVivoFeito || !palco) return;
  aoVivoFeito = true;
  const etapas = $$(".etapa", palco), msgs = $$(".msg", palco), carimbo = $("[data-carimbo]");
  etapas.forEach((el, i) => setTimeout(() => {
    etapas[i - 1]?.classList.replace("agora", "feita");
    el.classList.add("agora");
    const m = msgs[MSG_DA_ETAPA[i]];
    if (m) m.classList.add("vista");
    marcar(`etapa-${i}`);
  }, 250 + i * 1100));
  setTimeout(() => {
    etapas.at(-1).classList.replace("agora", "feita");
    carimbo.classList.add("batido");
    marcar("carimbo");
  }, 250 + etapas.length * 1100);
}
if (palco && !REDUZIR && "IntersectionObserver" in window) {
  palco.classList.add("anima");
  if (!CAPTURA) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); aoVivo(); } }, { threshold: 0.5 });
    io.observe($(".celular", palco));
  }
}

/* clube */
const planos = $("[data-planos]");
planos?.addEventListener("change", (e) => {
  $("[data-carteira-plano]").textContent = e.target.closest(".plano").querySelector(".plano-nome").textContent;
  pular($("[data-carteira]"), 1.03);
  marcar("plano");
});
$("[data-carteira-nome]")?.addEventListener("input", (e) => definirPet(e.target.value, "carteira"));

/* começa */
if (monte) calcular(false);
resumir();

const fontes = document.fonts?.ready ?? Promise.resolve();
const motor = import("/pata/mascote.js").then((m) => m.iniciar({ CAPTURA, REDUZIR })).catch((erro) => { console.warn("mascote:", erro); return null; });

// Usado só para gravar o vídeo de demonstração (?captura=1).
if (CAPTURA) window.__pata = { aoVivo, abrirPrevia, calcular, definirPet, motor, pronto: Promise.all([fontes, motor]) };
