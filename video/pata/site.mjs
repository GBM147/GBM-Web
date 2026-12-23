// Fotografa o topo do site (/pata/) para a tela do celular do filme: bem nítido e sem o cão, que o filme desenha por cima.
// Uso: node video/pata/site.mjs   → grava video/out/pata/site.png e site.json (o lugar do cão, em px do site)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { require, startStaticServer } from "../../scripts/lib/static-server.mjs";
const { chromium } = require("playwright");

const saida = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "out", "pata");
fs.mkdirSync(saida, { recursive: true });
const server = await startStaticServer();
const browser = await chromium.launch();
try {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 8, reducedMotion: "reduce" })).newPage();
  await page.goto(`${server.base}/pata/`, { waitUntil: "networkidle" });
  // sem a faixa "site demonstrativo" (modo embutido) e sem a textura de papel, que o filme põe por cima de tudo
  await page.evaluate(() => document.documentElement.classList.add("embutido"));
  await page.addStyleTag({ content: "body::after{display:none!important}.cao-topo svg{visibility:hidden}" });
  await page.waitForTimeout(300);
  const cao = await page.evaluate(() => { const r = document.querySelector("[data-cao-topo] svg").getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  await page.screenshot({ path: path.join(saida, "site.png") });
  fs.writeFileSync(path.join(saida, "site.json"), JSON.stringify(cao));
  console.log("cão no site:", cao);
} finally {
  await browser.close();
  server.close();
}
