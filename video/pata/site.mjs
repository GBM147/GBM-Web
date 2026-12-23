// Fotografa o site de verdade (/pata/) para as telas de celular da propaganda, bem nítido e sem o cão, que o filme desenha por cima.
// Uso: node video/pata/site.mjs   → grava em video/out/pata: site-<nome>.jpg, marca-<n>.jpg e site.json (lugar do cão e do nome gigante, em px do site)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { require, startStaticServer } from "../../scripts/lib/static-server.mjs";
const { chromium } = require("playwright");

const aqui = path.dirname(fileURLToPath(import.meta.url)), saida = path.join(aqui, "..", "out", "pata");
const { caes, marcas } = JSON.parse(fs.readFileSync(path.join(aqui, "exemplos.json")));
fs.mkdirSync(saida, { recursive: true });
const server = await startStaticServer();
const browser = await chromium.launch();
async function abrir(cao, escala) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: escala, reducedMotion: "reduce" });
  await ctx.addInitScript((c) => localStorage.setItem("pata-club:cao", JSON.stringify(c)), { porte: "M", pelo: "curto", pelagem: "caramelo", ...cao });
  const page = await ctx.newPage();
  await page.goto(`${server.base}/pata/`, { waitUntil: "networkidle" });
  // sem a faixa "site demonstrativo" (modo embutido) e sem a textura de papel, que o filme põe por cima de tudo
  await page.evaluate(() => document.documentElement.classList.add("embutido"));
  await page.addStyleTag({ content: "body::after{display:none!important}.cao-topo svg{visibility:hidden}" });
  await page.waitForTimeout(250);
  return page;
}
// onde ficam o cão e o nome gigante (a linha de base do texto, para o filme escrever no mesmo lugar)
const medir = (page) => page.evaluate(() => {
  const r = document.querySelector("[data-cao-topo] svg").getBoundingClientRect(), g = document.querySelector("[data-gigante]");
  const nome = g.textContent, pe = Object.assign(document.createElement("i"), { style: "display:inline-block;width:0;height:0" });
  g.append(pe);
  const base = pe.getBoundingClientRect().bottom, x = g.getBoundingClientRect().left;
  pe.remove();
  return { nome, cao: { x: r.left, y: r.top, w: r.width, h: r.height }, titulo: { x, y: base, tam: parseFloat(getComputedStyle(g).fontSize) } };
});
try {
  const fora = { caes: [], marcas: [] };
  await Promise.all(caes.map(async (c, i) => {
    const page = await abrir(c, 6);
    fora.caes[i] = { ...c, ...(await medir(page)) };
    if (c.foto) { await page.addStyleTag({ content: "[data-gigante]{color:transparent!important}" }); await page.screenshot({ path: path.join(saida, `site-${c.nome}.jpg`), type: "jpeg", quality: 92 }); }
    await page.context().close();
  }));
  await Promise.all(marcas.map(async (m, i) => {
    const page = await abrir(m.cao, 4);
    await page.addStyleTag({ content: ".ficha-pelagem{visibility:hidden}" }); // as amostras de pelagem usam as cores da marca
    await page.evaluate(({ cores, nome }) => { for (const [k, v] of Object.entries(cores)) document.documentElement.style.setProperty(`--${k}`, v); document.querySelector(".barra .marca").textContent = nome; }, m);
    await page.waitForTimeout(150);
    fora.marcas[i] = { ...m, ...(await medir(page)) };
    await page.screenshot({ path: path.join(saida, `marca-${i}.jpg`), type: "jpeg", quality: 92 });
    await page.context().close();
  }));
  fs.writeFileSync(path.join(saida, "site.json"), JSON.stringify(fora, null, 1));
  console.log(fora.caes.map((c) => `${c.nome} ${Math.round(c.titulo.tam)}px`).join(" | "), "|", fora.marcas.length, "marcas");
} finally {
  await browser.close();
  server.close();
}
process.exit(0);
