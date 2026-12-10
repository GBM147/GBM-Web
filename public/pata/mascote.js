// Paçoca, o mascote do Pata Club.
// Os vídeos guardam a cor na metade de cima e a transparência na de baixo; o WebGL junta as duas.
const PASTA = "/pata/video/";
const TIPOS = { av1: 'video/mp4; codecs="av01.0.08M.08"', hevc: 'video/mp4; codecs="hvc1.1.6.H120.b0"' };

const VERT = `
attribute vec2 a;
uniform vec2 uTela;
uniform vec4 uRet;
uniform vec4 uFonte;
uniform vec3 uGiro;
varying vec2 vUv;
void main() {
  vec2 p = mix(uRet.xy, uRet.zw, a) - uGiro.xy;
  float c = cos(uGiro.z), s = sin(uGiro.z);
  p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + uGiro.xy;
  gl_Position = vec4(p.x / uTela.x * 2.0 - 1.0, 1.0 - p.y / uTela.y * 2.0, 0.0, 1.0);
  vUv = mix(uFonte.xy, uFonte.zw, a);
}`;
const FRAG_VIDEO = `
precision mediump float;
uniform sampler2D uImg;
uniform float uOpac;
uniform float uMeio;
varying vec2 vUv;
void main() {
  vec3 cor = texture2D(uImg, vec2(vUv.x, min(vUv.y * 0.5, 0.5 - uMeio))).rgb;
  float al = texture2D(uImg, vec2(vUv.x, max(0.5 + vUv.y * 0.5, 0.5 + uMeio))).g;
  al = clamp((al - 0.04) * 1.09, 0.0, 1.0) * uOpac;
  gl_FragColor = vec4(cor * al, al);
}`;
const FRAG_SOMBRA = `
precision mediump float;
uniform float uOpac;
varying vec2 vUv;
void main() {
  vec2 d = vUv * 2.0 - 1.0;
  float r = clamp(1.0 - dot(d, d), 0.0, 1.0);
  float al = r * r * uOpac;
  gl_FragColor = vec4(vec3(0.17, 0.106, 0.243) * al, al);
}`;

const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
const misturar = (a, b, t) => a + (b - a) * t;
const suave = (u) => u * u * (3 - 2 * u);
const voltaComMola = (u) => { const c = 1.70158 * 1.3; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };

function criarVideo(src, loop) {
  const v = document.createElement("video");
  v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = !!loop; v.preload = "auto";
  v.disablePictureInPicture = true; v.disableRemotePlayback = true;
  v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true"); v.tabIndex = -1;
  v.src = src;
  return v;
}

export async function iniciar({ CAPTURA = false, REDUZIR = false } = {}) {
  const tela = document.querySelector("[data-mascote-tela]");
  const cartao = document.querySelector("[data-cartao]");
  const balao = document.querySelector("[data-balao]");
  const botao = document.querySelector("[data-mascote-pausa]");
  const botaoTexto = document.querySelector("[data-mascote-pausa-texto]");
  if (!tela || !cartao) return null;

  const manifesto = await fetch(PASTA + "mascote.json").then((r) => r.json());
  const teste = document.createElement("video");
  const formato = (manifesto.formatos || ["av1"]).find((f) => TIPOS[f] && teste.canPlayType(TIPOS[f]));
  const gl = !REDUZIR && formato && tela.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: CAPTURA });
  if (!gl) return foto(cartao, REDUZIR);

  /* WebGL */
  const compilar = (tipo, fonte) => { const s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s); return s; };
  const programa = (frag) => {
    const p = gl.createProgram();
    gl.attachShader(p, compilar(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, compilar(gl.FRAGMENT_SHADER, frag));
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (const n of ["uTela", "uRet", "uFonte", "uGiro", "uImg", "uOpac", "uMeio"]) u[n] = gl.getUniformLocation(p, n);
    return { p, u };
  };
  const pVideo = programa(FRAG_VIDEO), pSombra = programa(FRAG_SOMBRA);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  /* clipes */
  const deposito = document.createElement("div");
  deposito.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;overflow:hidden;opacity:0.01;pointer-events:none;z-index:-1";
  document.body.append(deposito);
  const rvfc = "requestVideoFrameCallback" in HTMLVideoElement.prototype;
  const clipes = {};
  function clipe(nome) {
    if (clipes[nome]) return clipes[nome];
    const info = manifesto.clipes[nome];
    if (!info) return null;
    const video = criarVideo(`${PASTA}${nome}.${formato}.mp4`, info.loop);
    deposito.append(video);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const c = { nome, info, video, tex, novo: true, temQuadro: false, meio: 0, ultimo: -1, viuRvfc: false };
    if (rvfc) { const cb = () => { c.novo = true; c.viuRvfc = true; video.requestVideoFrameCallback(cb); }; video.requestVideoFrameCallback(cb); }
    video.addEventListener("ended", () => { if (est.atual === c && !c.info.loop) tocar("sentado"); });
    video.addEventListener("seeked", () => { c.novo = true; agendar(); });
    video.addEventListener("loadeddata", () => { c.novo = true; agendar(); });
    clipes[nome] = c;
    return c;
  }
  function enviar(c) {
    const v = c.video;
    if (v.readyState < 2) return c.temQuadro;
    const mudou = c.novo || (!c.viuRvfc && v.currentTime !== c.ultimo);
    if (!mudou && c.temQuadro) return true;
    gl.bindTexture(gl.TEXTURE_2D, c.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v); } catch { return c.temQuadro; }
    c.novo = false; c.temQuadro = true; c.ultimo = v.currentTime; c.meio = 0.5 / (v.videoHeight || 1024);
    return true;
  }
  const tocarVideo = (v) => v.play()?.catch(() => { est.bloqueado = true; });

  /* estado */
  const Q = manifesto.quadro, PATAS = manifesto.patas, CORPO = manifesto.corpo;
  const poleiros = [...document.querySelectorAll("[data-poleiro]")];
  const controles = [...document.querySelectorAll("main a, main button, main input, main select, main textarea, main label, main summary")];
  const est = {
    fase: "espera", atual: null, anterior: null, pendente: null, mistura: 1,
    solto: 0, doca: null, surge: 0, pausado: false, bloqueado: false, fala: 0,
    w: 0, h: 0, dpr: 0, t: 0, desenhou: false, checou: 0, cobre: false, abaixouEm: -1e9,
  };
  // marca a borda de baixo da área visível, já sem a barra do iPhone
  const sonda = document.createElement("div");
  sonda.style.cssText = "position:fixed;left:0;bottom:env(safe-area-inset-bottom,0px);width:0;height:0;visibility:hidden;pointer-events:none";
  document.body.append(sonda);

  function redimensionar() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = tela.clientWidth, h = tela.clientHeight;
    if (w === est.w && h === est.h && dpr === est.dpr) return;
    est.w = w; est.h = h; est.dpr = dpr;
    tela.width = Math.round(w * dpr); tela.height = Math.round(h * dpr);
    gl.viewport(0, 0, tela.width, tela.height);
  }
  const noCartao = () => { const r = cartao.getBoundingClientRect(); return { x: r.left, y: r.top, s: r.width / Q[0], r }; };
  function docaAlvo() {
    const W = document.documentElement.clientWidth, H = sonda.getBoundingClientRect().top;
    const alto = W < 640 ? 116 : W < 960 ? 150 : 190;
    const s = alto / CORPO[3], larg = CORPO[2] * s, sobra = (W - 1140) / 2;
    let x = sobra >= larg + 24 ? W - sobra / 2 : W - (W < 640 ? 10 : 20) - larg / 2;
    let y = H - (W < 640 ? 12 : 22);
    for (const el of poleiros) {
      const r = el.getBoundingClientRect();
      if (r.width && r.top > H * 0.42 && r.top < H - 40 && r.bottom > H - 70 && r.right > W - larg - 60) {
        y = r.top + 4; x = Math.min(x, r.right - 18 - larg / 2);
      }
    }
    // se em pé ele ficaria sobre um botão ou campo, abaixa atrás da borda e só a cabeça aparece
    const agora = performance.now();
    if (agora - est.checou > 120) {
      est.checou = agora;
      const l = x - (PATAS[0] - CORPO[0]) * s, r = x + 300 * s, t = y - CORPO[3] * s;
      est.cobre = controles.some((el) => { const q = el.getBoundingClientRect(); return q.width > 0 && q.bottom > t && q.top < y - 4 && q.right > l && q.left < r; });
    }
    if (est.cobre) est.abaixouEm = agora;
    const a = agora - est.abaixouEm < 450 ? 0.6 : 0;
    return { x: x - PATAS[0] * s, y: y - PATAS[1] * s + a * CORPO[3] * s, s, b: y, a };
  }
  const distancia = () => Math.max(260, innerHeight * 0.42);

  /* tocar clipes */
  function tocar(nome) {
    const c = clipe(nome) || (nome === "pulinho" ? null : clipe("pulinho"));
    if (!c || est.pausado) return false;
    if (c === est.atual && (c.info.loop || !c.video.ended && !c.video.paused)) return true;
    c.temQuadro = false; c.novo = true;
    try { c.video.currentTime = 0; } catch {}
    tocarVideo(c.video);
    est.pendente = c;
    agendar();
    return true;
  }
  function trocar(t) {
    const c = est.pendente;
    if (!c || !enviar(c)) return;
    est.pendente = null;
    if (est.atual && est.atual !== c) { est.anterior = est.atual; est.mistura = est.desenhou ? 0 : 1; }
    est.atual = c;
    if (est.fase === "soltando") {
      est.fase = "solto";
      cartao.classList.add("solto");
      const r = cartao.getBoundingClientRect();
      if (r.bottom < 90 || r.top > innerHeight - 90) { est.solto = scrollY - distancia(); est.surge = t; }
      else est.solto = scrollY;
      ["pulinho", "festa", "cabeca", "chacoalha", "deita"].forEach((n) => { if (manifesto.clipes[n]) clipe(n); });
    }
  }

  /* entrada no cartão */
  const lugar = cartao.querySelector("[data-cartao-video]");
  const entrada = criarVideo(`${PASTA}entrada.${formato}.mp4`, false);
  entrada.className = "cartao-video";
  lugar?.replaceWith(entrada);
  const mostrarEntrada = () => entrada.classList.add("vivo");
  if (rvfc) entrada.requestVideoFrameCallback(mostrarEntrada); else entrada.addEventListener("playing", () => setTimeout(mostrarEntrada, 60), { once: true });
  entrada.addEventListener("ended", soltar);
  entrada.addEventListener("error", soltar);
  clipe("sentado");

  function comecar() {
    if (est.fase !== "espera") return;
    if (scrollY > 40) return soltar();
    est.fase = "intro";
    botao.hidden = false;
    tocarVideo(entrada);
    agendar();
  }
  function soltar() {
    if (est.fase === "soltando" || est.fase === "solto") return;
    est.fase = "soltando";
    botao.hidden = false;
    tocar("sentado");
  }
  const tentarDeNovo = () => {
    if (!est.bloqueado || est.pausado) return;
    est.bloqueado = false;
    if (est.fase === "intro") tocarVideo(entrada);
    if (est.atual) tocarVideo(est.atual.video);
    if (est.pendente) tocarVideo(est.pendente.video);
  };
  for (const ev of ["pointerup", "touchend", "keydown"]) addEventListener(ev, tentarDeNovo, { passive: true });

  /* reações das seções */
  function reagir(nome, fala) {
    if (est.fase !== "solto" || est.pausado) return;
    if (scrollY - est.solto < distancia() * 0.9) return;
    const ok = tocar(nome);
    if (fala && ok) { balao.textContent = fala; balao.classList.add("ativo"); est.fala = performance.now() + 2600; agendar(); }
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        if (e.target.dataset.mascote) reagir(e.target.dataset.mascote, e.target.dataset.fala);
        else if (est.fala) est.fala = 1;
      }
    }, { rootMargin: "-42% 0px -42% 0px" });
    document.querySelectorAll("main > section").forEach((s) => io.observe(s));
  }
  document.addEventListener("mascote", (e) => {
    if (e.detail === "festa" || e.detail === "cabeca") {
      if (est.fase === "solto" && !est.pausado) tocar(e.detail);
    }
  });

  /* pausa */
  function pausar(sim) {
    est.pausado = sim;
    botao.setAttribute("aria-pressed", String(sim));
    botaoTexto.textContent = sim ? "Retomar animação do mascote" : "Pausar animação do mascote";
    const videos = [entrada, ...Object.values(clipes).map((c) => c.video)];
    if (sim) { videos.forEach((v) => v.pause()); balao.classList.remove("ativo"); }
    else if (est.fase === "intro") tocarVideo(entrada);
    else if (est.atual) tocarVideo(est.atual.video);
    agendar();
  }
  botao.addEventListener("click", () => pausar(!est.pausado));
  document.addEventListener("visibilitychange", () => {
    if (est.pausado) return;
    const videos = [entrada, ...Object.values(clipes).map((c) => c.video)];
    if (document.hidden) videos.forEach((v) => v.pause());
    else if (est.fase === "intro") tocarVideo(entrada);
    else if (est.atual) tocarVideo(est.atual.video);
  });

  /* desenho */
  function desenharClipe(c, T, opac, giro) {
    const [x0, y0, x1, y1] = c.info.corte;
    gl.useProgram(pVideo.p);
    gl.uniform2f(pVideo.u.uTela, est.w, est.h);
    gl.uniform4f(pVideo.u.uRet, T.x + x0 * T.s, T.y + y0 * T.s, T.x + x1 * T.s, T.y + y1 * T.s);
    gl.uniform4f(pVideo.u.uFonte, 0, 0, 1, 1);
    gl.uniform3f(pVideo.u.uGiro, giro[0], giro[1], giro[2]);
    gl.uniform1f(pVideo.u.uOpac, opac);
    gl.uniform1f(pVideo.u.uMeio, c.meio);
    gl.uniform1i(pVideo.u.uImg, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, c.tex);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function desenharSombra(px, py, larg, opac) {
    gl.useProgram(pSombra.p);
    gl.uniform2f(pSombra.u.uTela, est.w, est.h);
    gl.uniform4f(pSombra.u.uRet, px - larg / 2, py - larg * 0.09, px + larg / 2, py + larg * 0.09);
    gl.uniform4f(pSombra.u.uFonte, 0, 0, 1, 1);
    gl.uniform3f(pSombra.u.uGiro, 0, 0, 0);
    gl.uniform1f(pSombra.u.uOpac, opac);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  let raf = 0, ultimoT = 0;
  function agendar() { if (!raf) raf = requestAnimationFrame(quadro); }
  function quadro(t) {
    raf = 0;
    const dt = limitar((t - (ultimoT || t)) / 1000, 0, 0.05); ultimoT = t;
    redimensionar();
    if (est.pendente) trocar(t);

    const A = noCartao();
    let T = { x: A.x, y: A.y, s: A.s }, giro = 0, u = 0, mexendo = false, linha = Infinity, afunda = 0;
    if (est.fase === "solto") {
      est.solto = Math.min(est.solto, scrollY);
      u = limitar((scrollY - est.solto) / distancia(), 0, 1);
      const alvo = docaAlvo();
      if (!est.doca) est.doca = { ...alvo };
      const k = 1 - Math.exp(-dt * 12);
      for (const p of ["x", "y", "s", "b", "a"]) {
        est.doca[p] += (alvo[p] - est.doca[p]) * k;
        if (Math.abs(alvo[p] - est.doca[p]) > (p === "s" ? 0.0005 : p === "a" ? 0.002 : 0.3)) mexendo = true;
      }
      if (alvo.a && !est.cobre) mexendo = true;
      const e = suave(u), arco = Math.sin(Math.PI * e);
      linha = est.doca.b + (1 - e) * 4000; afunda = est.doca.a * e;
      T = { x: misturar(A.x, est.doca.x, e), y: misturar(A.y, est.doca.y, e) - arco * Math.min(130, innerHeight * 0.14), s: misturar(A.s, est.doca.s, e) };
      giro = -0.13 * arco;
      if (u > 0.04 && !est.pulou) { est.pulou = true; tocar("pulinho"); }
      else if (u === 0) est.pulou = false;
    }
    let surgir = 1;
    if (est.surge) {
      const p = limitar((t - est.surge) / 520, 0, 1);
      surgir = p < 1 ? voltaComMola(p) : 1;
      if (p >= 1) est.surge = 0; else mexendo = true;
    }
    const pataX = T.x + PATAS[0] * T.s, pataY = T.y + PATAS[1] * T.s;
    if (surgir !== 1) { T = { x: pataX - (pataX - T.x) * surgir, y: pataY - (pataY - T.y) * surgir, s: T.s * surgir }; }

    if (est.mistura < 1) { est.mistura = Math.min(1, est.mistura + dt / 0.14); mexendo = true; if (est.mistura >= 1 && est.anterior) { est.anterior.video.pause(); est.anterior = null; } }

    gl.clear(gl.COLOR_BUFFER_BIT);
    est.desenhou = false;
    if (est.fase === "solto" && est.atual && enviar(est.atual)) {
      const piv = [pataX, pataY, giro], corta = linha < est.h;
      if (corta) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Math.round((est.h - Math.max(linha, 0)) * est.dpr), tela.width, Math.round(Math.max(linha, 0) * est.dpr)); }
      desenharSombra(pataX, pataY, CORPO[2] * T.s * 0.95, 0.2 * (1 - 0.5 * Math.sin(Math.PI * suave(u))) * surgir * (1 - afunda / 0.6));
      if (est.anterior && est.mistura < 1 && enviar(est.anterior)) desenharClipe(est.anterior, T, 1 - est.mistura, piv);
      desenharClipe(est.atual, T, est.anterior ? est.mistura : 1, piv);
      if (corta) gl.disable(gl.SCISSOR_TEST);
      est.desenhou = true;
    }

    // o botão de pausa é o próprio cão; o balão fica acima e à esquerda da cabeça
    if (!botao.hidden) {
      const s = botao.style;
      s.setProperty("--x", `${(T.x + CORPO[0] * T.s).toFixed(1)}px`); s.setProperty("--y", `${(T.y + CORPO[1] * T.s).toFixed(1)}px`);
      const topo = T.y + CORPO[1] * T.s;
      s.setProperty("--w", `${(CORPO[2] * T.s).toFixed(1)}px`); s.setProperty("--h", `${Math.max(0, Math.min(CORPO[3] * T.s, linha - topo)).toFixed(1)}px`);
      botao.classList.toggle("abaixado", afunda > 0.3);
    }
    if (est.fala) {
      if (t > est.fala || est.pausado) { est.fala = 0; balao.classList.remove("ativo"); }
      else {
        const cx = T.x + (CORPO[0] + CORPO[2] * 0.22) * T.s, cy = T.y + CORPO[1] * T.s + 6;
        const bx = limitar(cx - balao.offsetWidth, 8, est.w - balao.offsetWidth - 8), by = Math.max(8, cy - balao.offsetHeight);
        balao.style.setProperty("--x", `${bx.toFixed(1)}px`); balao.style.setProperty("--y", `${by.toFixed(1)}px`);
        mexendo = true;
      }
    }

    const tocando = !est.pausado && !document.hidden && (est.fase === "intro" || est.fase === "soltando" || (est.atual && !est.atual.video.paused));
    if (tocando || mexendo || est.pendente) agendar();
  }
  addEventListener("scroll", agendar, { passive: true });
  addEventListener("resize", agendar);
  tela.addEventListener("webglcontextlost", (e) => { e.preventDefault(); tela.remove(); foto(cartao, false); });

  if (!CAPTURA) {
    if (entrada.readyState >= 3) comecar();
    else entrada.addEventListener("canplay", comecar, { once: true });
    setTimeout(() => { if (est.fase === "espera") comecar(); }, 2500);
  }
  agendar();
  const api = { comecar, soltar, tocar, pausar, estado: () => ({ ...est, atual: est.atual?.nome, anterior: est.anterior?.nome, pendente: est.pendente?.nome }) };
  if (CAPTURA) window.__mascote = api;
  return api;
}

// Sem WebGL ou com movimento reduzido: foto recortada, parada, no canto da tela.
function foto(cartao, reduzir) {
  if (!reduzir) {
    const img = cartao.querySelector("[data-cartao-foto]");
    if (img) img.src = "/pata/img/topo-perto.webp";
  }
  const el = document.createElement("img");
  el.className = "mascote-foto";
  el.src = "/pata/img/pacoca.webp";
  el.alt = "";
  el.setAttribute("aria-hidden", "true");
  el.width = 260; el.height = 360;
  el.hidden = true;
  document.body.append(el);
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { el.hidden = es[0].isIntersecting; }).observe(cartao);
  return null;
}
