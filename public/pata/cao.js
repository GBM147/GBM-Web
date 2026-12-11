// O cão ilustrado do Pata Club: SVG desenhado em código, montado por partes.
// svgCao(opções) devolve o SVG pronto; o porte, a pelagem, as orelhas e o pelo mudam o desenho.
// As partes que se mexem têm classe própria (cao-rabo, cao-cabeca, cao-olhos, cao-corpo, cao-orelha).

export const PELAGENS = {
  caramelo: { nome: "Caramelo", base: "#cf8a45", sombra: "#b06f32", claro: "#f2d6b3" },
  chocolate: { nome: "Chocolate", base: "#6e4330", sombra: "#56321f", claro: "#b98a6e" },
  preto: { nome: "Preto", base: "#2e2725", sombra: "#1d1817", claro: "#75675f" },
  branco: { nome: "Branco", base: "#f3ece2", sombra: "#ddd1c2", claro: "#fffaf3", contorno: "#cdbfae" },
  cinza: { nome: "Cinza", base: "#9b9aa3", sombra: "#7f7e88", claro: "#d6d4da" },
  malhado: { nome: "Malhado", base: "#f3ece2", sombra: "#ddd1c2", claro: "#fffaf3", mancha: "#cf8a45", contorno: "#cdbfae" },
};
export const PORTES = {
  P: { nome: "Pequeno", corpo: [0.86, 0.78], cabeca: 1.05, total: 0.8 },
  M: { nome: "Médio", corpo: [1, 1], cabeca: 1, total: 0.9 },
  G: { nome: "Grande", corpo: [1.1, 1.12], cabeca: 0.92, total: 1 },
};

const CHAO = 226, PESCOCO = 130;

// partes (caixa 240 x 240, cão sentado de frente, centro em x = 120)
const P = {
  corpo: "M96 128C88 146 74 172 74 196C74 216 92 226 120 226C148 226 166 216 166 196C166 172 152 146 144 128Z",
  ancaE: "M56 204C56 184 72 174 88 178C104 182 110 200 106 214C102 226 86 228 72 226C60 224 56 216 56 204Z",
  ancaD: "M184 204C184 184 168 174 152 178C136 182 130 200 134 214C138 226 154 228 168 226C180 224 184 216 184 204Z",
  pernaE: "M98 186C98 177 118 177 118 186V219H98Z",
  pernaD: "M122 186C122 177 142 177 142 186V219H122Z",
  peito: "M120 132C136 140 142 160 136 180C132 192 126 200 120 202C114 200 108 192 104 180C98 160 104 140 120 132Z",
  peitoLongo: "M120 130C140 138 146 160 140 182C138 190 134 186 130 194C127 200 124 198 120 204C116 198 113 200 110 194C106 186 102 190 100 182C94 160 100 138 120 130Z",
  rabo: "M152 210C178 212 194 196 198 174",
  raboLongo: "M150 210C172 216 192 206 200 184C203 176 200 168 196 166C196 182 186 196 168 200",
  cabeca: "M120 46C150 46 170 64 171 90C172 116 150 134 120 134C90 134 68 116 69 90C70 64 90 46 120 46Z",
  topete: "M106 50C107 40 114 38 117 46C119 36 127 36 128 46C132 39 139 42 135 52",
  orelhaE: "M90 52C72 50 58 62 56 84C54 104 60 122 74 124C86 126 92 110 94 92C95 76 96 60 90 52Z",
  orelhaD: "M150 52C168 50 182 62 184 84C186 104 180 122 166 124C154 126 148 110 146 92C145 76 144 60 150 52Z",
  orelhaLongaE: "M90 52C72 50 56 62 54 86C53 100 55 112 58 120C60 126 64 122 67 128C70 134 74 126 78 131C84 130 90 112 94 92C95 76 96 60 90 52Z",
  orelhaLongaD: "M150 52C168 50 184 62 186 86C187 100 185 112 182 120C180 126 176 122 173 128C170 134 166 126 162 131C156 130 150 112 146 92C145 76 144 60 150 52Z",
  orelhaPeE: "M72 82C62 62 60 40 68 28C74 20 84 20 92 26C102 34 108 44 112 56Z",
  orelhaPeD: "M168 82C178 62 180 40 172 28C166 20 156 20 148 26C138 34 132 44 128 56Z",
  dentroPeE: "M80 66C74 54 72 42 76 34C82 32 90 38 98 48Z",
  dentroPeD: "M160 66C166 54 168 42 164 34C158 32 150 38 142 48Z",
  focinho: "M120 96C140 96 150 106 150 117C150 129 137 136 120 136C103 136 90 129 90 117C90 106 100 96 120 96Z",
  nariz: "M108 103C108 96 132 96 132 103C132 109 126 113 120 113C114 113 108 109 108 103Z",
  boca: "M120 113V119M106 120C111 127 118 125 120 119C122 125 129 127 134 120",
  lingua: "M114 123C114 135 126 135 126 123C122 125 118 125 114 123Z",
  sobE: "M92 77Q99 72 106 75",
  sobD: "M148 77Q141 72 134 75",
  coleira: "M95 130C109 139 131 139 145 130",
  manchaOlho: "M86 72C94 62 112 66 112 82C112 96 98 102 90 96C82 90 80 80 86 72Z",
  manchaCorpo: "M134 150C148 146 160 160 158 176C156 190 142 192 136 182C130 172 124 154 134 150Z",
  manchaAnca: "M56 200C60 188 78 186 84 196C88 206 78 220 68 218C60 216 54 208 56 200Z",
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function svgCao({
  porte = "M", pelagem = "caramelo", orelhas = "caidas", pelo = "curto", estilo = "traco",
  inicial = "", id = "cao", lingua = true,
  cores = { tinta: "#201a24", papel: "#fbf7f0", destaque: "#cf8a45", lingua: "#d98272" },
} = {}) {
  const c = PELAGENS[pelagem] || PELAGENS.caramelo, pt = PORTES[porte] || PORTES.M;
  const traco = estilo === "traco";
  const T = cores.tinta, longo = pelo === "longo";
  // no traço tudo tem contorno; no chapado as partes de trás ficam no tom de sombra
  const linha = traco ? ` stroke="${T}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"`
    : c.contorno ? ` stroke="${c.contorno}" stroke-width="2" stroke-linejoin="round"` : "";
  const forma = (d, cor, extra = "") => `<path d="${d}" fill="${cor}"${linha}${extra}/>`;
  const fundo = traco ? c.base : c.sombra;
  const mancha = (d, clip) => (c.mancha ? `<path d="${d}" fill="${c.mancha}" clip-path="url(#${id}-${clip})"/>` : "");
  const clip = (nome, d) => `<clipPath id="${id}-${nome}"><path d="${d}"/></clipPath>`;

  const [sx, sy] = pt.corpo;
  const desce = (CHAO - PESCOCO) * (1 - sy); // a cabeça acompanha o tamanho do corpo
  const corpoT = `translate(120 ${CHAO}) scale(${sx} ${sy}) translate(-120 -${CHAO})`;
  const cabecaT = `translate(0 ${desce}) translate(120 ${PESCOCO}) scale(${pt.cabeca}) translate(-120 -${PESCOCO})`;
  const totalT = `translate(120 ${CHAO}) scale(${pt.total}) translate(-120 -${CHAO})`;

  const orelhaE = orelhas === "pe" ? P.orelhaPeE : longo ? P.orelhaLongaE : P.orelhaE;
  const orelhaD = orelhas === "pe" ? P.orelhaPeD : longo ? P.orelhaLongaD : P.orelhaD;
  const orelhasAtras = orelhas === "pe";
  const corOrelha = traco ? (c.mancha ? c.base : c.sombra) : c.sombra;
  const dentro = orelhas === "pe" ? `<path d="${P.dentroPeE}" fill="${c.claro}" opacity="0.7"/>` : "";
  const dentroD = orelhas === "pe" ? `<path d="${P.dentroPeD}" fill="${c.claro}" opacity="0.7"/>` : "";
  const orelhasSvg = `<g class="cao-orelha cao-orelha-e">${forma(orelhaE, corOrelha)}${dentro}</g><g class="cao-orelha cao-orelha-d">${forma(orelhaD, c.mancha || corOrelha)}${dentroD}</g>`;

  const olhoEscuro = pelagem === "preto";
  const olho = (x) => `<circle cx="${x}" cy="90" r="7" fill="${T}"${olhoEscuro ? ` stroke="${cores.papel}" stroke-width="1.6"` : ""}/><circle cx="${x + 2.4}" cy="87.6" r="2.1" fill="#fff"/>`;
  const placa = inicial
    ? `<g class="cao-placa"><circle cx="120" cy="143" r="8.5" fill="${cores.destaque}"${traco ? ` stroke="${T}" stroke-width="2.4"` : ""}/><text x="120" y="146.4" text-anchor="middle" font-family="Bricolage Grotesque, system-ui, sans-serif" font-weight="800" font-size="9.5" fill="${cores.papel}">${esc(inicial.slice(0, 1).toUpperCase())}</text></g>`
    : `<circle cx="120" cy="142" r="5" fill="${cores.destaque}"${traco ? ` stroke="${T}" stroke-width="2.2"` : ""}/>`;

  const raboSvg = longo
    ? `<path d="${P.raboLongo}" fill="${fundo}"${linha}/>`
    : (traco ? `<path d="${P.rabo}" fill="none" stroke="${T}" stroke-width="17" stroke-linecap="round"/>` : "") +
      `<path d="${P.rabo}" fill="none" stroke="${fundo}" stroke-width="${traco ? 10.6 : 12}" stroke-linecap="round"/>`;

  return `<svg class="cao" viewBox="0 0 240 240" role="img" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
<defs>${clip("cabeca", P.cabeca)}${clip("corpo", P.corpo)}${clip("anca", P.ancaE)}</defs>
<ellipse class="cao-chao" cx="120" cy="${CHAO + 2}" rx="${70 * pt.total * sx}" ry="5" fill="${T}" opacity="0.1"/>
<g transform="${totalT}">
  <g class="cao-corpo" transform="${corpoT}">
    <g class="cao-rabo">${raboSvg}</g>
    ${forma(P.ancaE, fundo)}${mancha(P.manchaAnca, "anca")}${forma(P.ancaD, fundo)}
    <ellipse cx="66" cy="222" rx="14" ry="6.5" fill="${c.claro}"${linha}/><ellipse cx="174" cy="222" rx="14" ry="6.5" fill="${c.claro}"${linha}/>
    ${forma(P.corpo, c.base)}${mancha(P.manchaCorpo, "corpo")}
    <path d="${longo ? P.peitoLongo : P.peito}" fill="${c.claro}"/>
    ${forma(P.pernaE, c.base)}${forma(P.pernaD, c.base)}
    ${traco ? "" : `<path d="M120 184V218" stroke="${c.sombra}" stroke-width="2.6" stroke-linecap="round"/>`}
    <ellipse cx="108" cy="219" rx="13" ry="7.5" fill="${c.claro}"${linha}/><ellipse cx="132" cy="219" rx="13" ry="7.5" fill="${c.claro}"${linha}/>
    <path d="M104 216v5M112 216v5M128 216v5M136 216v5" stroke="${traco ? T : c.sombra}" stroke-width="1.8" stroke-linecap="round"/>
  </g>
  <g class="cao-cabeca" transform="${cabecaT}">
    <path class="cao-coleira" d="${P.coleira}" fill="none" stroke="${T}" stroke-width="6" stroke-linecap="round"/>
    ${placa}
    ${orelhasAtras ? orelhasSvg : ""}
    ${forma(P.cabeca, c.base)}${mancha(P.manchaOlho, "cabeca")}
    ${longo ? `<path d="${P.topete}" fill="none" stroke="${traco ? T : c.sombra}" stroke-width="${traco ? 3 : 3.4}" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
    ${forma(P.focinho, c.claro)}
    ${lingua ? `<path d="${P.lingua}" fill="${cores.lingua}"${traco ? ` stroke="${T}" stroke-width="2.4" stroke-linejoin="round"` : ""}/>` : ""}
    <path d="${P.boca}" fill="none" stroke="${T}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${P.nariz}" fill="${T}"/>
    <g class="cao-olhos">${olho(100)}${olho(140)}</g>
    <path class="cao-sobrancelhas" d="${P.sobE}${P.sobD.replace("M", " M")}" fill="none" stroke="${T}" stroke-width="2.6" stroke-linecap="round"/>
    ${orelhasAtras ? "" : orelhasSvg}
  </g>
</g>
</svg>`;
}
