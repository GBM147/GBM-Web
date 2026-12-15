// Época Barbearia: site demonstrativo da GBM Web.
// Espelho que desembaça ao rolar, agenda em 3 toques com prévia do WhatsApp,
// galeria que leva para a agenda e conta do clube de assinatura.

const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);

const params = new URLSearchParams(location.search);
const CAPTURA = params.has("captura");
const REDUZIR = !CAPTURA && matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];
const brl = (valor) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
// Marca os momentos-chave para sincronizar os efeitos sonoros do vídeo (?captura=1).
const marcar = (tipo) => { if (CAPTURA) (window.__eventos ||= []).push({ tipo, t: performance.now() }); };

// Na gravação o relógio é fixo, para a agenda sair sempre igual.
const AGORA = CAPTURA ? new Date(2026, 11, 9, 13, 40) : new Date();

const SERVICOS = {
  corte: { nome: "Corte", preco: 45, min: 45 },
  barba: { nome: "Barba", preco: 35, min: 30 },
  pezinho: { nome: "Pezinho", preco: 15, min: 15 },
  sobrancelha: { nome: "Sobrancelha", preco: 15, min: 15 },
};
const DESCONTO_COMBO = 10;
const BARBEIROS = { rafa: "Rafa", du: "Dú", bia: "Bia" };
// dia da semana → [abre, fecha], em horas
const EXPEDIENTE = { 2: [10, 20], 3: [10, 20], 4: [10, 20], 5: [10, 20], 6: [9, 18] };
const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const SEMANA_LONGA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const PLANOS = {
  corte: { nome: "Clube Corte", mensal: 79, avulso: 45 },
  completo: { nome: "Clube Completo", mensal: 119, avulso: 70 },
};

const fmtHora = (min) => `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}`;
const fmtData = (dia) => `${String(dia.getDate()).padStart(2, "0")}/${String(dia.getMonth() + 1).padStart(2, "0")}`;
const mesmoDia = (a, b) => a.toDateString() === b.toDateString();
const sorteio = (texto) => {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
};

// ---------- agenda simulada ----------
function horariosDoDia(dia) {
  const expediente = EXPEDIENTE[dia.getDay()];
  if (!expediente) return [];
  const lista = [];
  for (let m = expediente[0] * 60; m <= expediente[1] * 60 - 30; m += 30) lista.push(m);
  return lista;
}
// cada barbeiro está ocupado por um tempo diferente a partir de agora
const FILA = { rafa: 20, du: 50, bia: 140 };
function ocupado(barbeiro, dia, min) {
  const inicio = new Date(dia);
  inicio.setHours(0, min, 0, 0);
  if (inicio - AGORA < (30 + (mesmoDia(dia, AGORA) ? FILA[barbeiro] : 0)) * 60 * 1000) return true;
  return sorteio(`${barbeiro}|${dia.getMonth()}-${dia.getDate()}|${min}`) < 0.4;
}
function proximosDias(quantos = 7) {
  const dias = [];
  const dia = new Date(AGORA);
  dia.setHours(0, 0, 0, 0);
  for (let i = 0; dias.length < quantos && i < 21; i++) {
    const livres = horariosDoDia(dia).some((m) => Object.keys(BARBEIROS).some((b) => !ocupado(b, dia, m)));
    if (livres) dias.push(new Date(dia));
    dia.setDate(dia.getDate() + 1);
  }
  return dias;
}
const DIAS = proximosDias();
function proximoLivre(barbeiro) {
  for (const dia of DIAS) {
    const min = horariosDoDia(dia).find((m) => !ocupado(barbeiro, dia, m));
    if (min != null) return { dia, min };
  }
  return null;
}
function rotuloDia(dia) {
  const amanha = new Date(AGORA);
  amanha.setDate(amanha.getDate() + 1);
  if (mesmoDia(dia, AGORA)) return "hoje";
  if (mesmoDia(dia, amanha)) return "amanhã";
  return SEMANA[dia.getDay()];
}
const rotuloLivre = ({ dia, min }) => (mesmoDia(dia, AGORA) ? `livre ${fmtHora(min)}` : `${rotuloDia(dia)} ${fmtHora(min)}`);

// ---------- status da barra e horário de hoje ----------
function status() {
  const caixa = $("[data-status]");
  const texto = $("[data-status-texto]");
  const expediente = EXPEDIENTE[AGORA.getDay()];
  const agora = AGORA.getHours() + AGORA.getMinutes() / 60;
  const aberto = expediente && agora >= expediente[0] && agora < expediente[1];
  const livres = Object.keys(BARBEIROS).map(proximoLivre).filter(Boolean).sort((a, b) => a.dia - b.dia || a.min - b.min);
  const primeiro = livres[0];
  if (aberto && primeiro && mesmoDia(primeiro.dia, AGORA)) {
    texto.textContent = `Aberto · próximo ${fmtHora(primeiro.min)}`;
  } else {
    caixa.classList.add("fechado");
    texto.textContent = primeiro ? `Fechado · abre ${rotuloDia(primeiro.dia)}` : "Fechado agora";
  }
  const linha = $$("[data-dias-semana]").find((tr) => tr.dataset.diasSemana.split(" ").includes(String(AGORA.getDay())));
  linha?.classList.add("hoje");
}

// ---------- prévia do WhatsApp ----------
function previa() {
  const dialogo = $("[data-previa]");
  const texto = $("[data-previa-texto]");
  const hora = $("[data-previa-hora]");
  const fechar = () => dialogo.close();
  $("[data-previa-fechar]").addEventListener("click", fechar);
  $("[data-previa-voltar]").addEventListener("click", fechar);
  dialogo.addEventListener("click", (evento) => { if (evento.target === dialogo) fechar(); });
  return {
    abrir(mensagem) {
      texto.textContent = mensagem;
      hora.textContent = `${String(AGORA.getHours()).padStart(2, "0")}:${String(AGORA.getMinutes()).padStart(2, "0")}`;
      dialogo.showModal();
      marcar("whats");
    },
    fechar,
  };
}

// ---------- agenda em 3 toques ----------
function agenda(zap) {
  const form = $("[data-agenda]");
  const dias = $("[data-dias]");
  const horas = $("[data-horas]");
  const dica = $("[data-horas-dica]");
  const combo = $("[data-combo]");
  const linha1 = $("[data-resumo-1]");
  const linha2 = $("[data-resumo-2]");
  const confirmar = $("[data-confirmar]");
  const estado = { barbeiro: null, servicos: new Set(), dia: 0, hora: null };

  for (const [id] of Object.entries(BARBEIROS)) {
    const livre = proximoLivre(id);
    $(`[data-livre="${id}"]`).textContent = livre ? rotuloLivre(livre) : "";
  }
  dias.innerHTML = DIAS.map((dia, i) => `
    <label class="dia">
      <input type="radio" name="dia" value="${i}"${i === 0 ? " checked" : ""}>
      <span class="dia-semana">${rotuloDia(dia)}</span>
      <span class="dia-num">${dia.getDate()}</span>
      <span class="sr-only">${SEMANA_LONGA[dia.getDay()]}, ${fmtData(dia)}</span>
    </label>`).join("");

  const total = () => {
    let soma = 0, min = 0;
    for (const id of estado.servicos) { soma += SERVICOS[id].preco; min += SERVICOS[id].min; }
    if (estado.servicos.has("corte") && estado.servicos.has("barba")) soma -= DESCONTO_COMBO;
    return { soma, min };
  };
  const nomesServicos = () => Object.keys(SERVICOS).filter((id) => estado.servicos.has(id)).map((id) => SERVICOS[id].nome).join(" + ");

  const desenharHoras = () => {
    const dia = DIAS[estado.dia];
    if (!estado.barbeiro) {
      horas.innerHTML = "";
      dica.hidden = false;
      return;
    }
    dica.hidden = true;
    if (estado.hora != null && ocupado(estado.barbeiro, dia, estado.hora)) estado.hora = null;
    horas.innerHTML = horariosDoDia(dia).map((m) => {
      const tomado = ocupado(estado.barbeiro, dia, m);
      return `<label class="hora"><input type="radio" name="hora" value="${m}"${tomado ? " disabled" : ""}${estado.hora === m ? " checked" : ""}><span>${fmtHora(m)}</span>${tomado ? '<span class="sr-only"> ocupado</span>' : ""}</label>`;
    }).join("");
  };

  const desenharResumo = () => {
    const { soma } = total();
    combo.hidden = !(estado.servicos.has("corte") && estado.servicos.has("barba"));
    const faltam = [];
    if (!estado.barbeiro) faltam.push("barbeiro");
    if (!estado.servicos.size) faltam.push("serviço");
    if (estado.hora == null) faltam.push("horário");
    const partes = [estado.barbeiro && BARBEIROS[estado.barbeiro], estado.servicos.size && nomesServicos()].filter(Boolean);
    linha1.textContent = partes.length ? partes.join(" · ") : "Seu horário";
    const dia = DIAS[estado.dia];
    const nomeDia = rotuloDia(dia) === "hoje" ? "Hoje" : `${SEMANA[dia.getDay()][0].toUpperCase()}${SEMANA[dia.getDay()].slice(1)} ${fmtData(dia)}`;
    if (!faltam.length) linha2.textContent = `${nomeDia}, ${fmtHora(estado.hora)} · ${brl(soma)}`;
    else if (partes.length) linha2.textContent = `Falta escolher ${faltam.join(" e ")}${estado.servicos.size ? ` · ${brl(soma)}` : ""}`;
    else linha2.textContent = "Escolha barbeiro, serviço e horário";
    confirmar.disabled = faltam.length > 0;
  };

  const mensagem = () => {
    const dia = DIAS[estado.dia];
    const { soma, min } = total();
    return [
      "Olá, Época! Quero agendar:",
      "",
      `Barbeiro: ${BARBEIROS[estado.barbeiro]}`,
      `Serviço: ${nomesServicos()}`,
      `Dia: ${SEMANA_LONGA[dia.getDay()]}, ${fmtData(dia)} às ${fmtHora(estado.hora)}`,
      `Total: ${brl(soma)} (${min} min)`,
      "",
      "Pode confirmar?",
    ].join("\n");
  };

  form.addEventListener("change", (evento) => {
    const campo = evento.target;
    if (campo.name === "barbeiro") { estado.barbeiro = campo.value; desenharHoras(); marcar("toque"); }
    if (campo.name === "servico") { campo.checked ? estado.servicos.add(campo.value) : estado.servicos.delete(campo.value); marcar("toque"); }
    if (campo.name === "dia") { estado.dia = Number(campo.value); desenharHoras(); marcar("toque"); }
    if (campo.name === "hora") { estado.hora = Number(campo.value); marcar("toque"); }
    desenharResumo();
  });
  form.addEventListener("submit", (evento) => evento.preventDefault());
  confirmar.addEventListener("click", () => { if (!confirmar.disabled) zap.abrir(mensagem()); });

  // Botões "Agendar" dos serviços e da galeria
  const preparar = (servicos, barbeiro) => {
    estado.servicos = new Set(servicos);
    $$('input[name="servico"]', form).forEach((input) => { input.checked = estado.servicos.has(input.value); });
    if (barbeiro) {
      estado.barbeiro = barbeiro;
      const input = $(`input[name="barbeiro"][value="${barbeiro}"]`, form);
      input.checked = true;
    }
    desenharHoras();
    desenharResumo();
    $("#agendar").scrollIntoView({ behavior: REDUZIR ? "auto" : "smooth", block: "start" });
  };
  $$("[data-agendar-servico]").forEach((botao) => botao.addEventListener("click", () => {
    preparar(botao.dataset.agendarServico.split(" "), botao.dataset.agendarBarbeiro);
  }));

  desenharHoras();
  desenharResumo();
  // usado pelo gravador do Reel
  const escolher = (nome, valor) => {
    const input = $(`input[name="${nome}"][value="${valor}"]`, form);
    if (!input || input.disabled) return false;
    input.checked = nome === "servico" ? !input.checked : true;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  };
  return { estado, escolher, mensagem, confirmar: () => confirmar.click(), primeiraHoraLivre: (barbeiro, dia = 0) => horariosDoDia(DIAS[dia]).find((m) => !ocupado(barbeiro, DIAS[dia], m)) };
}

// ---------- clube ----------
function clube(zap) {
  const painel = $("[data-clube]");
  const avulso = $("[data-avulso]");
  const mensal = $("[data-mensal]");
  const economia = $("[data-economia]");
  const rotulo = $("[data-economia-rotulo]");
  const linha = economia.closest(".economia");
  const contador = { v: 11 };
  const ler = () => ({ plano: PLANOS[$('input[name="plano"]:checked', painel).value], vezes: Number($('input[name="vezes"]:checked', painel).value) });

  const desenhar = (animar = true) => {
    const { plano, vezes } = ler();
    const semClube = plano.avulso * vezes;
    const diferenca = semClube - plano.mensal;
    avulso.textContent = brl(semClube);
    mensal.textContent = brl(plano.mensal);
    const ganha = diferenca > 0;
    linha.classList.toggle("avulso-ganha", !ganha);
    rotulo.textContent = ganha ? "Você economiza por mês" : "Vindo só 1 vez, o avulso sai mais em conta";
    if (!ganha) { gsap.killTweensOf(contador); economia.textContent = "—"; contador.v = 0; return; }
    if (!animar || REDUZIR) { contador.v = diferenca; economia.textContent = brl(diferenca); return; }
    gsap.to(contador, { v: diferenca, duration: 0.7, ease: "power3.out", overwrite: true, onUpdate: () => { economia.textContent = brl(Math.round(contador.v)); } });
  };
  painel.addEventListener("change", () => { desenhar(); marcar("preco"); });
  $("[data-assinar]").addEventListener("click", () => {
    const { plano } = ler();
    zap.abrir(`Olá, Época! Quero assinar o ${plano.nome} (${brl(plano.mensal)}/mês).\n\nComo faço para começar?`);
  });
  desenhar(false);
  const escolher = (nome, valor) => {
    const input = $(`input[name="${nome}"][value="${valor}"]`, painel);
    input.checked = true;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };
  return { escolher };
}

// ---------- espelho que desembaça ----------
function espelho() {
  const vidro = $(".espelho-vidro");
  const aplicar = (p) => {
    vidro.style.setProperty("--corte", p.toFixed(4));
    vidro.style.setProperty("--fio", p > 0.005 && p < 0.995 ? 1 : 0);
  };
  if (REDUZIR) { aplicar(1); return { aplicar }; }
  aplicar(0);
  let antes = 0;
  ScrollTrigger.create({
    trigger: "[data-topo]",
    pin: "[data-topo-fixo]",
    start: "top top",
    end: () => `+=${Math.round(innerHeight * 0.9)}`,
    scrub: CAPTURA ? true : 0.6,
    invalidateOnRefresh: true,
    onUpdate: (st) => {
      aplicar(st.progress);
      if (antes < 0.02 && st.progress >= 0.02) marcar("navalha");
      antes = st.progress;
    },
  });
  return { aplicar };
}

const zap = previa();
status();
const reserva = agenda(zap);
const assinatura = clube(zap);
const vidro = espelho();
$("[data-duvida]").addEventListener("click", () => zap.abrir("Olá, Época! Vi o site e queria tirar uma dúvida."));

const fontes = document.fonts ? document.fonts.ready : Promise.resolve();
const imagem = $(".espelho-foto").decode ? $(".espelho-foto").decode().catch(() => {}) : Promise.resolve();
// Usado só para gravar o vídeo de demonstração (?captura=1).
if (CAPTURA) window.__epoca = { reserva, assinatura, vidro, zap, dias: DIAS, pronto: Promise.all([fontes, imagem]) };
