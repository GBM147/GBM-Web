// Conferência automática de um site-modelo antes de entregar.
// Uso: node scripts/conferir-site.mjs [/pata/] [--fotos pasta]
// Abre a página em 4 tamanhos de tela (e com movimento reduzido) e aponta:
// erros no console, arquivos que não carregam, rolagem para o lado, imagens sem texto alternativo,
// campos sem nome acessível, links de WhatsApp quebrados, mais de um h1 e o peso do primeiro carregamento.
import fs from "node:fs";
import path from "node:path";
import { require, startStaticServer } from "./lib/static-server.mjs";

const { chromium } = require("playwright");
const args = process.argv.slice(2);
const alvo = args.find((a) => a.startsWith("/")) || "/pata/";
const fotos = args.includes("--fotos") ? args[args.indexOf("--fotos") + 1] : null;
const telas = [
  { nome: "notebook", width: 1366, height: 625 },
  { nome: "desktop", width: 1440, height: 900 },
  { nome: "tablet", width: 820, height: 1180 },
  { nome: "celular", width: 390, height: 844 },
];
const LIMITE_KB = 600;

const server = await startStaticServer();
const browser = await chromium.launch();
const problemas = [];
const anota = (tela, texto) => problemas.push(`[${tela}] ${texto}`);
if (fotos) fs.mkdirSync(fotos, { recursive: true });

try {
  for (const reduzido of [false, true]) {
    for (const t of telas) {
      if (reduzido && t.nome !== "celular" && t.nome !== "desktop") continue;
      const nome = `${t.nome}${reduzido ? " (movimento reduzido)" : ""}`;
      const ctx = await browser.newContext({ viewport: { width: t.width, height: t.height }, reducedMotion: reduzido ? "reduce" : "no-preference" });
      const page = await ctx.newPage();
      let bytes = 0;
      page.on("console", (m) => { if (m.type() === "error") anota(nome, `console: ${m.text()}`); });
      page.on("pageerror", (e) => anota(nome, `erro de script: ${e.message}`));
      page.on("response", async (r) => {
        if (r.status() >= 400) anota(nome, `${r.status()} ${new URL(r.url()).pathname}`);
        try { bytes += (await r.body()).length; } catch {}
      });
      await page.goto(server.base + alvo, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      if (t.nome === "celular" && !reduzido && bytes / 1024 > LIMITE_KB) anota(nome, `primeiro carregamento com ${Math.round(bytes / 1024)} KB (limite ${LIMITE_KB} KB)`);
      // rola a página inteira devagar para acordar tudo o que depende de rolagem
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += Math.round(innerHeight * 0.6)) {
          scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
        scrollTo(0, 0);
      });
      const r = await page.evaluate(() => {
        const visivel = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden";
        const nomeAcessivel = (e) => e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.labels?.length || e.closest("label") || e.title;
        return {
          lado: document.documentElement.scrollWidth - innerWidth,
          h1: document.querySelectorAll("h1").length,
          semAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).map((i) => i.src),
          semNome: [...document.querySelectorAll("input:not([type=hidden]), select, textarea")].filter((e) => visivel(e) && !nomeAcessivel(e)).map((e) => e.outerHTML.slice(0, 80)),
          botoesVazios: [...document.querySelectorAll("button, a[href]")].filter((e) => visivel(e) && !e.textContent.trim() && !e.getAttribute("aria-label") && !e.querySelector("img[alt]")).map((e) => e.outerHTML.slice(0, 80)),
          zap: [...document.querySelectorAll('a[href*="wa.me"], a[href*="whatsapp"]')].map((a) => a.href).filter((h) => !/^https:\/\/wa\.me\/55\d{10,11}(\?text=.+)?$/.test(h)),
          blank: [...document.querySelectorAll('a[target="_blank"]')].filter((a) => !/noopener|noreferrer/.test(a.rel)).map((a) => a.href),
        };
      });
      if (r.lado > 1) anota(nome, `rola ${r.lado}px para o lado`);
      if (r.h1 !== 1) anota(nome, `${r.h1} títulos h1 (o certo é 1)`);
      r.semAlt.forEach((s) => anota(nome, `imagem sem alt: ${s}`));
      r.semNome.forEach((s) => anota(nome, `campo sem nome acessível: ${s}`));
      r.botoesVazios.forEach((s) => anota(nome, `botão ou link sem texto: ${s}`));
      r.zap.forEach((s) => anota(nome, `link de WhatsApp estranho: ${s.slice(0, 90)}`));
      r.blank.forEach((s) => anota(nome, `link em nova aba sem rel="noopener": ${s}`));
      if (fotos) await page.screenshot({ path: path.join(fotos, `${t.nome}${reduzido ? "-reduzido" : ""}.png`), fullPage: true });
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
const unicos = [...new Set(problemas)];
if (unicos.length) {
  console.log(`${alvo}: ${unicos.length} ponto(s) para olhar`);
  unicos.forEach((p) => console.log(" - " + p));
  process.exitCode = 1;
} else {
  console.log(`${alvo}: tudo certo nos 4 tamanhos de tela e com movimento reduzido.`);
}
