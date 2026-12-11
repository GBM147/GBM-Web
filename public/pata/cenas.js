// Cenários da jornada, desenhados em código no traço do site: tinta, caramelo, papel e retícula.
// A cena mede 1000 × 1000 e o cão senta com os pés em y = 860, no meio (x = 500).
// Cada cena tem fundo (atrás do cão), frente (por cima dele) e anima (o movimento daquela etapa).
// g é o lugar do cão na cena: x0 e x1 (lados), topo, alt (altura) e larg (largura); os objetos se ajustam ao porte.
// Sem movimento (preferência do sistema ou miniatura do WhatsApp), fica o desenho parado como está aqui.
const r = Math.round;
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
// o chão passa das bordas: no palco do computador, mais largo que alto, a cena sobra dos lados
const CHAO = '<path class="o n" d="M-1000 860H2000" style="stroke-width:5"/>';

// peças pequenas, desenhadas em volta de (0, 0); o transform é a posição da cena parada
const bolha = (x, y, s, classe = "b-bolha") => `<g class="${classe}" transform="translate(${x} ${y})"><circle r="${s}" class="l o" style="stroke-width:5"/><path class="o n" d="M${-s * 0.55} ${-s * 0.05}A${s * 0.55} ${s * 0.55} 0 0 1 ${-s * 0.05} ${-s * 0.55}" style="stroke-width:4"/></g>`;
const gota = (x, y, giro = 0) => `<g class="s-gota" transform="translate(${x} ${y}) rotate(${giro})"><path class="l o" d="M0-22C7-10 13-3 13 5A13 13 0 0 1-13 5C-13-3-7-10 0-22Z" style="stroke-width:5"/></g>`;
const tufo = (x, y, giro = 0) => `<g class="t-tufo" transform="translate(${x} ${y}) rotate(${giro}) scale(1.25)"><path class="pe o" d="M-20 6C-24-6-14-14-6-8C-4-18 10-18 12-8C20-14 28-4 20 6C10 12-10 12-20 6Z" style="stroke-width:5"/></g>`;
const coracao = (x, y, s = 1) => `<g class="c-coracao" transform="translate(${x} ${y}) scale(${s})"><path class="c o" d="M0 26C-26 8-38-4-38-18C-38-32-22-40-10-32C-5-29-2-25 0-21C2-25 5-29 10-32C22-40 38-32 38-18C38-4 26 8 0 26Z" style="stroke-width:6"/></g>`;
const brilho = (x, y, s = 1) => `<g class="l-brilho" transform="translate(${x} ${y}) scale(${s})"><path class="c o" d="M0-34C4-12 12-4 34 0C12 4 4 12 0 34C-4 12-12 4-34 0C-12-4-4-12 0-34Z" style="stroke-width:5"/></g>`;

const roda = (cx) => `<g class="v-roda" data-c="${cx} 798"><circle class="t" cx="${cx}" cy="798" r="62"/><circle class="l" cx="${cx}" cy="798" r="30"/><path class="o n" d="M${cx} 798V770M${cx} 798L${cx + 24} 812M${cx} 798L${cx - 24} 812" style="stroke-width:7"/><circle class="t" cx="${cx}" cy="798" r="8"/></g>`;

export const CENAS = {
  van: {
    fundo: () => `${CHAO}
      <g class="v-van">
        <path class="o n v-linha" d="M-50 455H-230M-30 560H-260M-50 665H-200" style="stroke-width:10;opacity:0"/>
        <g class="v-fumaca" style="opacity:0"><circle class="l o" cx="14" cy="756" r="16" style="stroke-width:5"/><circle class="l o" cx="14" cy="756" r="16" style="stroke-width:5"/><circle class="l o" cx="14" cy="756" r="16" style="stroke-width:5"/></g>
        <rect class="t" x="20" y="750" width="44" height="13" rx="6"/>
        <path class="c o" d="M70 780V392Q70 342 120 342H700Q758 342 788 382L874 488Q935 502 935 562V780H848A80 80 0 0 0 692 780H308A80 80 0 0 0 152 780Z"/>
        <rect class="t" x="74" y="590" width="857" height="24"/>
        <rect class="l o" x="118" y="390" width="196" height="116" rx="16"/>
        <rect class="l o" x="352" y="390" width="214" height="116" rx="16"/>
        <path class="l o" d="M604 390H738Q754 390 764 403L828 488Q838 506 816 506H604Z"/>
        <path class="o n" d="M588 530V772"/>
        <rect class="t" x="604" y="540" width="44" height="13" rx="6"/>
        <g class="t"><ellipse cx="206" cy="700" rx="30" ry="24"/><ellipse cx="164" cy="663" rx="11" ry="14"/><ellipse cx="191" cy="645" rx="11" ry="14"/><ellipse cx="222" cy="645" rx="11" ry="14"/><ellipse cx="249" cy="663" rx="11" ry="14"/></g>
        <rect class="l o" x="894" y="626" width="34" height="38" rx="10"/>
        <rect class="t" x="886" y="744" width="62" height="26" rx="10"/>
        <rect class="t" x="52" y="744" width="46" height="26" rx="10"/>
        ${roda(230)}${roda(770)}
      </g>`,
    anima(gsap, svg) {
      const q = (s) => [...svg.querySelectorAll(s)];
      const van = svg.querySelector(".v-van"), cao = svg.querySelector(".cena-mexe");
      const longe = 1150, giro = -(longe / (2 * Math.PI * 62)) * 360;
      const tl = gsap.timeline();
      tl.fromTo(van, { x: -longe }, { x: 0, duration: 1.5, ease: "power3.out" }, 0);
      q(".v-roda").forEach((roda) => tl.fromTo(roda, { rotation: giro, svgOrigin: roda.dataset.c }, { rotation: 0, svgOrigin: roda.dataset.c, duration: 1.5, ease: "power3.out" }, 0));
      tl.fromTo(q(".v-linha"), { opacity: 1 }, { opacity: 0, duration: 0.45 }, 0.75)
        .to(van, { rotation: 1.4, svgOrigin: "880 860", duration: 0.16, ease: "power1.out", yoyo: true, repeat: 1 }, 1.3)
        .fromTo(cao, { y: 0 }, { y: -70, duration: 0.2, ease: "power2.out", yoyo: true, repeat: 1 }, 1.45);
      // parada: motor ligado e fumacinha saindo do escapamento
      const motor = gsap.timeline({ repeat: -1 });
      motor.to(van, { y: -2.5, duration: 0.11, ease: "sine.inOut", yoyo: true, repeat: 1 });
      const fumaca = gsap.timeline({ repeat: -1 });
      fumaca.set(q(".v-fumaca"), { opacity: 1 })
        .fromTo(q(".v-fumaca circle"), { x: 0, y: 0, scale: 0.4, opacity: 0.95, transformOrigin: "50% 50%" }, { x: -80, y: -56, scale: 1.6, opacity: 0, duration: 1.5, ease: "sine.out", stagger: 0.5 });
      tl.add(motor, 1.7).add(fumaca, 1.7);
      return tl;
    },
  },

  banho: {
    fundo: () => CHAO,
    // a banheira cobre o cão do pescoço para baixo; tamanho e altura acompanham o porte
    medidas(g) {
      const k = lim(g.alt / 600, 0.62, 1), f = (350 * k + 40) / 390;
      const borda = r(lim(g.pescoco + g.alt * 0.05 + 110 * k, 600, 745));
      return { k, f, borda, x: (x) => r(500 + (x - 500) * f) };
    },
    frente(g) {
      const { k, borda, x } = this.medidas(g);
      const espuma = [[176, 14, 40], [234, 36, 52], [302, 26, 44], [366, 46, 58], [440, 30, 46], [505, 50, 60], [574, 32, 48], [640, 44, 56], [706, 28, 46], [770, 38, 52], [826, 14, 40]]
        .map(([cx, dy, s]) => [x(cx), r(borda - dy * k), r(s * k)]);
      const topo = Math.max(g.topo - 30, 120);
      const bolhas = [[236, 0.3, 15], [300, 0.62, 11], [338, 0.12, 17], [668, 0.45, 13], [712, 0.75, 10], [790, 0.28, 16]]
        .map(([cx, a, s]) => bolha(x(cx), r(borda - 70 - a * (borda - 70 - topo)), s));
      const e = x(150), d = x(850), fundo = 822;
      const corpo = `M${e} ${borda + 12}H${d}L${d - 16} ${Math.min(borda + 120, fundo - 30)}Q${d - 26} ${fundo} ${d - 106} ${fundo + 2}H${e + 106}Q${e + 26} ${fundo} ${e + 16} ${Math.min(borda + 120, fundo - 30)}Z`;
      return `
        <defs><clipPath id="${g.id}-banheira"><path d="${corpo}"/></clipPath></defs>
        <g>${espuma.map(([cx, cy, s]) => `<circle class="t" cx="${cx}" cy="${cy}" r="${s + 7}"/>`).join("")}${espuma.map(([cx, cy, s]) => `<circle class="l" cx="${cx}" cy="${cy}" r="${s}"/>`).join("")}
          ${bolha(x(330), r(borda - 74 * k), r(12 * k), "b-fixa")}${bolha(x(560), r(borda - 86 * k), r(9 * k), "b-fixa")}</g>
        <g transform="translate(${x(752)} ${r(borda - 22 * k)}) scale(${k.toFixed(3)})"><g class="b-pato">
          <ellipse class="c o" rx="54" ry="34"/>
          <circle class="c o" cx="20" cy="-50" r="28"/>
          <path class="t" d="M44-56Q74-58 76-44Q60-36 44-40Z"/>
          <circle class="t" cx="28" cy="-58" r="5"/>
          <path class="o n" d="M-30-8Q-8 10 18-6" style="stroke-width:6"/>
        </g></g>
        <path class="c" d="${corpo}"/>
        <rect class="rc" x="100" y="${fundo - 60}" width="800" height="70" clip-path="url(#${g.id}-banheira)"/>
        <path class="o n" d="${corpo}"/>
        <rect class="l o" x="${e - 32}" y="${borda - 8}" width="${d - e + 64}" height="40" rx="20"/>
        <path class="t" d="M${e + 82} 818Q${e + 78} 852 ${e + 54} 862H${e + 130}Q${e + 116} 850 ${e + 118} 818Z"/>
        <path class="t" d="M${d - 118} 818Q${d - 116} 850 ${d - 130} 862H${d - 54}Q${d - 78} 852 ${d - 82} 818Z"/>
        ${bolhas.join("")}`;
    },
    anima(gsap, svg, g) {
      const q = (s) => [...svg.querySelectorAll(s)];
      const { borda } = this.medidas(g);
      const alto = Math.max(g.topo - 30, 120);
      const tl = gsap.timeline();
      tl.to(svg.querySelector(".cena-mexe"), { rotation: 1.6, transformOrigin: "50% 100%", duration: 1.7, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0)
        .fromTo(svg.querySelector(".b-pato"), { rotation: -5, y: 0 }, { rotation: 6, y: -7, transformOrigin: "50% 100%", duration: 0.85, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0);
      q(".b-bolha").forEach((b, i) => {
        const x = gsap.getProperty(b, "x");
        const sobe = gsap.timeline({ repeat: -1, delay: i * 0.55 });
        sobe.fromTo(b, { y: borda - 60, scale: 0.3, opacity: 0, transformOrigin: "50% 50%" }, { y: alto + (i % 3) * 40, scale: 1, opacity: 1, duration: 2.8, ease: "sine.out" })
          .fromTo(b, { x: x - 14 }, { x: x + 14, duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: 3 }, 0)
          .to(b, { scale: 1.5, opacity: 0, duration: 0.16, ease: "power1.out" });
        tl.add(sobe, 0);
      });
      return tl;
    },
  },

  secagem: {
    fundo: () => `${CHAO}
      <path class="l o" d="M196 836Q500 816 804 836L822 878Q500 858 178 878Z"/>
      <path class="c" d="M232 834L262 832L262 870L226 872ZM738 832L768 834L774 872L738 870Z"/>`,
    frente(g) {
      const y = r(lim(g.topo + g.alt * 0.2, 250, 470));
      const gotas = [[g.x0 + g.larg * 0.12, g.topo + g.alt * 0.5, -30], [g.x0 + g.larg * 0.06, g.topo + g.alt * 0.72, -60], [g.x1 - g.larg * 0.1, g.topo + g.alt * 0.55, 30], [g.x1 - g.larg * 0.04, g.topo + g.alt * 0.76, 60]]
        .map(([x, yy, giro]) => gota(r(x), r(yy), giro));
      return `
        <g class="s-ar o n" style="stroke-width:7;stroke-dasharray:30 24">
          <path d="M676 ${y - 26}C646 ${y - 44} 626 ${y - 8} 596 ${y - 26}"/>
          <path d="M676 ${y}C646 ${y - 18} 616 ${y + 18} 580 ${y}"/>
          <path d="M676 ${y + 26}C646 ${y + 8} 626 ${y + 44} 596 ${y + 26}"/>
        </g>
        <g class="s-secador">
          <path class="t o" d="M842 ${y + 48}L828 ${y + 170}Q826 ${y + 192} 848 ${y + 196}L872 ${y + 199}Q894 ${y + 201} 896 ${y + 180}L908 ${y + 56}Z"/>
          <circle class="c" cx="866" cy="${y + 120}" r="9"/>
          <path class="o n" d="M850 ${y + 198}C852 ${y + 300} 950 ${y + 260} 958 ${y + 360}S972 850 1040 857H1600" style="stroke-width:6"/>
          <path class="c o" d="M812 ${y - 36}L712 ${y - 22}Q700 ${y - 20} 700 ${y - 8}V${y + 8}Q700 ${y + 20} 712 ${y + 22}L812 ${y + 36}Z"/>
          <rect class="t" x="684" y="${y - 30}" width="24" height="60" rx="8"/>
          <circle class="c o" cx="868" cy="${y}" r="70"/>
          <circle class="rc o" cx="868" cy="${y}" r="38" style="stroke-width:6"/>
          <circle class="t" cx="868" cy="${y}" r="10"/>
        </g>
        ${gotas.join("")}`;
    },
    anima(gsap, svg, g) {
      const q = (s) => [...svg.querySelectorAll(s)];
      const cao = svg.querySelector(".cena-mexe");
      const tl = gsap.timeline();
      tl.to(q(".s-ar path"), { strokeDashoffset: 54, duration: 0.45, ease: "none", repeat: -1 }, 0)
        .to(svg.querySelector(".s-secador"), { rotation: 1.2, transformOrigin: "80% 50%", duration: 0.08, ease: "none", yoyo: true, repeat: -1 }, 0);
      // de tempos em tempos o cão chacoalha e as gotas voam
      const chacoalha = gsap.timeline({ repeat: -1, repeatDelay: 1.6 });
      chacoalha.to(cao, { keyframes: { rotation: [0, -5, 5, -4, 4, -2, 0] }, transformOrigin: "50% 75%", duration: 0.7, ease: "none" });
      q(".s-gota").forEach((gt, i) => {
        const x = gsap.getProperty(gt, "x"), y = gsap.getProperty(gt, "y"), lado = x < 500 ? -1 : 1;
        chacoalha.fromTo(gt, { x, y, scale: 0.4, opacity: 0, transformOrigin: "50% 50%" }, { keyframes: [{ x: x + lado * 60, y: y - 50, scale: 1, opacity: 1, duration: 0.3, ease: "power2.out" }, { x: x + lado * 110, y: y + 40, opacity: 0, duration: 0.45, ease: "power1.in" }] }, 0.15 + (i % 2) * 0.08);
      });
      tl.add(chacoalha, 0.4);
      return tl;
    },
  },

  tosa: {
    // a ponta da tesoura encosta no lado direito do cão; o pente, no lado esquerdo
    frente(g) {
      const px = lim(g.x1 - g.larg * 0.14, 560, 760), py = r(g.topo + g.alt * 0.4);
      const cx = r(px + 200 * 0.906), cy = r(py - 200 * 0.423);
      const tufos = [[px - 12, py + 40, -20], [px - 40, py + 150, 30], [px + 10, py + 260, 70]].map(([x, y, gi]) => tufo(r(x), r(Math.min(y, 820)), gi));
      const pente = r(lim(g.x0 + g.larg * 0.12 + 20, 240, 440)), pyy = r(g.topo + g.alt * 0.5);
      const argola = (y) => `<path class="o n" d="M8 ${y * 0.2}L52 ${y * 0.75}" style="stroke-width:24"/><path class="n" d="M8 ${y * 0.2}L52 ${y * 0.75}" style="stroke:var(--caramelo);stroke-width:9;stroke-linecap:round"/>
        <ellipse class="c o" cx="78" cy="${y}" rx="38" ry="27" style="stroke-width:7"/><ellipse class="p2 o" cx="80" cy="${y}" rx="18" ry="11" style="stroke-width:6"/>`;
      return `
        <g class="t-pente" transform="translate(${pente} ${pyy}) rotate(-24)">
          <rect class="c o" x="-170" y="-24" width="170" height="38" rx="10"/>
          <path class="o n" d="${Array.from({ length: 10 }, (_, i) => `M${-156 + i * 16} 14V46`).join("")}" style="stroke-width:7"/>
        </g>
        ${tufos.join("")}
        <g class="t-tesoura" transform="translate(${cx} ${cy}) rotate(-25)">
          <g class="t-peca" data-giro="-1">${argola(-40)}<path class="r o" d="M16 6Q-80 22-202 2Q-90-2 16-8Z" style="stroke-width:6"/></g>
          <g class="t-peca" data-giro="1">${argola(40)}<path class="l o" d="M16-6Q-80-22-202-2Q-90 2 16 8Z" style="stroke-width:6"/></g>
          <circle class="t" r="12"/><circle class="l" r="4"/>
        </g>`;
    },
    fundo: () => CHAO,
    anima(gsap, svg, g) {
      const q = (s) => [...svg.querySelectorAll(s)];
      const tesoura = svg.querySelector(".t-tesoura");
      const tl = gsap.timeline();
      // tesoura: abre e fecha duas vezes e descansa
      const corte = gsap.timeline({ repeat: -1, repeatDelay: 0.5 });
      q(".t-peca").forEach((p) => corte.fromTo(p, { rotation: 0, svgOrigin: "0 0" }, { rotation: Number(p.dataset.giro) * 11, svgOrigin: "0 0", duration: 0.14, ease: "power1.out", yoyo: true, repeat: 3 }, 0));
      const x = gsap.getProperty(tesoura, "x"), y = gsap.getProperty(tesoura, "y");
      tl.add(corte, 0)
        .fromTo(tesoura, { x, y }, { x: x - 12, y: y + 8, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0);
      // tufos: caem da ponta da tesoura até o chão
      const px = lim(g.x1 - g.larg * 0.14, 560, 760), py = g.topo + g.alt * 0.4;
      q(".t-tufo").forEach((t, i) => {
        const cai = gsap.timeline({ repeat: -1, delay: i * 0.6 });
        cai.fromTo(t, { x: px - 10, y: py + 10, rotation: 0, scale: 0.5, opacity: 0, transformOrigin: "50% 50%" }, { keyframes: [{ opacity: 1, scale: 1.25, duration: 0.2 }, { x: px - 50 - i * 24, y: 834, rotation: 120 + i * 40, duration: 1.4, ease: "power1.in" }, { opacity: 0, duration: 0.2 }] });
        tl.add(cai, 0);
      });
      const pente = svg.querySelector(".t-pente");
      const px2 = gsap.getProperty(pente, "x"), py2 = gsap.getProperty(pente, "y");
      tl.fromTo(pente, { x: px2, y: py2 }, { x: px2 + 10, y: py2 + 30, duration: 0.55, ease: "sine.inOut", yoyo: true, repeat: -1 }, 0);
      return tl;
    },
  },

  laco: {
    fundo: () => `${CHAO}
      <g class="l-perfume">
        <path class="o n" d="M118 668C96 666 80 680 76 700" style="stroke-width:6"/>
        <circle class="c o l-bomba" cx="70" cy="722" r="26"/>
        <rect class="t" x="132" y="676" width="44" height="34" rx="6"/>
        <rect class="c o" x="114" y="648" width="80" height="34" rx="9"/>
        <rect class="t" x="192" y="657" width="20" height="14" rx="4"/>
        <rect class="l" x="86" y="706" width="136" height="154" rx="34"/>
        <path class="c" d="M90 772H218V826Q218 856 188 856H120Q90 856 90 826Z"/>
        <rect class="l o n" x="86" y="706" width="136" height="154" rx="34"/>
        <path class="o n" d="M108 736V760" style="stroke-width:7;stroke:var(--papel-3)"/>
      </g>`,
    frente(g) {
      const pontos = [[g.x1 + 10, g.topo + 30, 0.9], [g.x0 - 14, g.topo + g.alt * 0.22, 0.7], [g.x1 + 40, g.topo + g.alt * 0.42, 0.6], [g.x0 + g.larg * 0.18, g.topo - 40, 0.55]]
        .map(([x, y, s]) => brilho(r(lim(x, 60, 940)), r(lim(y, 70, 820)), s));
      const nevoa = [[236, 652, 6], [252, 668, 5], [266, 650, 7], [282, 664, 5], [258, 638, 4], [296, 648, 6], [276, 680, 4]];
      return `<g class="l-nevoa">${nevoa.map(([x, y, s]) => `<circle class="t" cx="${x}" cy="${y}" r="${s}"/>`).join("")}</g>${pontos.join("")}`;
    },
    anima(gsap, svg) {
      const q = (s) => [...svg.querySelectorAll(s)];
      const tl = gsap.timeline();
      const laco = svg.querySelector(".cena-laco"), cao = svg.querySelector(".cena-mexe");
      // o laço chega com um estalo e o cão pula de alegria
      if (laco) tl.fromTo(laco, { scale: 0, rotation: -40, transformOrigin: "50% 50%" }, { scale: 1, rotation: 0, transformOrigin: "50% 50%", duration: 0.7, ease: "elastic.out(1, 0.45)" }, 0.3);
      tl.fromTo(cao, { y: 0 }, { y: -60, duration: 0.2, ease: "power2.out", yoyo: true, repeat: 1 }, 0.35);
      // perfume: aperta a bombinha e a névoa sai na direção do cão
      const spray = gsap.timeline({ repeat: -1, repeatDelay: 1.1 });
      spray.fromTo(svg.querySelector(".l-bomba"), { scale: 1, transformOrigin: "50% 50%" }, { scale: 0.75, duration: 0.14, ease: "power1.out", yoyo: true, repeat: 1 })
        .fromTo(q(".l-nevoa circle"), { x: -40, y: 0, opacity: 0, scale: 0.4, transformOrigin: "50% 50%" }, { keyframes: [{ x: 0, opacity: 1, scale: 1, duration: 0.25, ease: "power2.out" }, { x: 70, y: (i) => (i % 2 ? -18 : 14), opacity: 0, scale: 1.6, duration: 0.7, ease: "sine.out" }], stagger: 0.03 }, 0.05);
      tl.add(spray, 1);
      q(".l-brilho").forEach((b, i) => {
        const pisca = gsap.timeline({ repeat: -1, delay: 0.6 + i * 0.45, repeatDelay: 0.6 });
        pisca.fromTo(b, { scale: 0, rotation: -45, transformOrigin: "50% 50%" }, { scale: 1, rotation: 0, duration: 0.45, ease: "back.out(2)" })
          .to(b, { scale: 0, rotation: 45, duration: 0.35, ease: "power2.in" }, "+=0.35");
        tl.add(pisca, 0);
      });
      return tl;
    },
  },

  casa: {
    fundo: () => `${CHAO}
      <rect class="cs o" x="706" y="190" width="62" height="150"/>
      <rect class="l o" x="130" y="392" width="740" height="468"/>
      <path class="r o" d="M64 420L500 136L936 420Z" style="stroke-width:9"/>
      <path class="c o" d="M396 860V574Q396 474 500 474Q604 474 604 574V860Z"/>
      <circle class="t" cx="578" cy="700" r="10"/>
      <rect class="p2 o" x="178" y="478" width="140" height="132" rx="8"/>
      <path class="o n" d="M248 478V610M178 544H318"/>
      <rect class="p2 o" x="682" y="478" width="140" height="132" rx="8"/>
      <path class="o n" d="M752 478V610M682 544H822"/>
      <rect class="c o" x="326" y="842" width="348" height="26" rx="8"/>`,
    // corações saem dos lados da cabeça e de cima dela, sem cobrir a cara
    frente: (g) => [[g.x0 - 6, g.topo + g.alt * 0.1, 0.7], [g.x1 + 6, g.topo + g.alt * 0.04, 0.9], [530, g.topo - 64, 0.6]]
      .map(([x, y, s]) => coracao(r(lim(x, 60, 940)), r(lim(y, 80, 700)), s)).join(""),
    anima(gsap, svg, g) {
      const q = (s) => [...svg.querySelectorAll(s)];
      const cao = svg.querySelector(".cena-mexe");
      const tl = gsap.timeline();
      const festa = gsap.timeline({ repeat: -1, repeatDelay: 1.2 });
      festa.to(cao, { y: -54, duration: 0.18, ease: "power2.out", yoyo: true, repeat: 1 })
        .to(cao, { y: -30, duration: 0.15, ease: "power2.out", yoyo: true, repeat: 1 });
      tl.add(festa, 0.2);
      q(".c-coracao").forEach((c, i) => {
        const x = gsap.getProperty(c, "x"), s = gsap.getProperty(c, "scaleX");
        const sobe = gsap.timeline({ repeat: -1, delay: i * 0.7 });
        const y = gsap.getProperty(c, "y");
        sobe.fromTo(c, { x, y: y + 50, scale: 0.2 * s, opacity: 0, rotation: (i - 1) * 12, transformOrigin: "50% 50%" }, { keyframes: [{ opacity: 1, scale: s, y, duration: 0.5, ease: "back.out(2)" }, { y: y - 170, x: x + (i - 1) * 30, opacity: 0, duration: 1.4, ease: "sine.in" }] });
        tl.add(sobe, 0);
      });
      return tl;
    },
  },
};
