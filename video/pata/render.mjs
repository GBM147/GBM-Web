// Filme do Pata Club em MP4. Uso: node video/pata/render.mjs [--largura 1080] [--fps 30] [--de 0] [--ate 45] [--partes 4] [--quadros 1.2,5.8] [--saida arquivo.mp4]
// O relógio da página é controlado: cada quadro sai no tempo exato, com as molas das orelhas andando junto.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { require, startStaticServer } from "../../scripts/lib/static-server.mjs";
const { chromium } = require("playwright");

const aqui = path.dirname(fileURLToPath(import.meta.url));
const op = (nome, padrao) => { const i = process.argv.indexOf(`--${nome}`); return i < 0 ? padrao : process.argv[i + 1]; };
const largura = Number(op("largura", 1080)), fps = Number(op("fps", 30)), partes = Number(op("partes", 4));
const saida = path.resolve(op("saida", path.join(aqui, "..", "out", "pata", "filme.mp4"))), pasta = `${saida}.quadros`;
const soQuadros = op("quadros", "").split(",").filter(Boolean).map(Number);

const server = await startStaticServer();
async function abrir(browser) {
  const page = await (await browser.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
  page.on("pageerror", (e) => console.error("erro na página:", e.message));
  await page.clock.install({ time: new Date("2026-01-01T10:00:00") });
  await page.goto(`${server.base}/video/pata/filme.html`, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.dataset.pronto === "1", null, { timeout: 20000, polling: 100 });
  if (largura !== 1080) { await page.setViewportSize({ width: largura, height: Math.round((largura * 16) / 9) }); await page.addStyleTag({ content: `html,body{width:${largura}px;height:${(largura * 16) / 9}px}#palco{width:${largura}px;height:${(largura * 16) / 9}px}` }); }
  // folga de sobra: com a máquina ocupada, 20 ms já tinham passado quando a pausa chegava, e ela dava erro
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 5000);
  return page;
}
const tempo = async (page, t, dt) => { await page.evaluate((x) => window.filme.quadro(x), t); await page.clock.runFor(dt); };
async function trecho(browser, de, ate) {
  const page = await abrir(browser), dt = 1000 / fps;
  // um segundo antes, sem gravar, para as molas chegarem no estado certo
  for (let i = Math.max(0, de - fps); i < de; i++) await tempo(page, i / fps, dt);
  for (let i = de; i < ate; i++) { await tempo(page, i / fps, dt); await page.screenshot({ path: path.join(pasta, `${String(i).padStart(5, "0")}.jpg`), type: "jpeg", quality: largura < 1080 ? 82 : 95 }); }
  await page.close();
}
try {
  const browser = await chromium.launch();
  const page = await abrir(browser), FIM = await page.evaluate(() => window.filme.FIM);
  if (soQuadros.length) {
    for (const t of soQuadros) { for (let i = Math.max(0, Math.round((t - 1.2) * fps)); i <= Math.round(t * fps); i++) await tempo(page, i / fps, 1000 / fps); await page.screenshot({ path: `${saida}-${t}.png` }); }
    console.log("quadros:", soQuadros.join(", "), "| filme:", FIM.toFixed(2), "s");
  } else {
    await page.close();
    fs.rmSync(pasta, { recursive: true, force: true }); fs.mkdirSync(pasta, { recursive: true });
    const de = Math.round(Number(op("de", 0)) * fps), ate = Math.round(Math.min(Number(op("ate", FIM)), FIM) * fps), n = Math.ceil((ate - de) / partes), t0 = Date.now();
    await Promise.all(Array.from({ length: partes }, async (_, k) => trecho(k ? await chromium.launch() : browser, de + k * n, Math.min(ate, de + (k + 1) * n))));
    const audio = op("audio", ""), arg = ["-y", "-loglevel", "error", "-framerate", String(fps), "-start_number", String(de), "-i", path.join(pasta, "%05d.jpg"), ...(audio ? ["-i", audio, "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-shortest"] : []),
      // os quadros são JPEG (BT.601, faixa cheia): sem esta conversão, o laranja da marca sai diferente no vídeo
      "-vf", "scale=in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=limited:flags=accurate_rnd+full_chroma_int",
      "-c:v", "libx264", "-preset", "medium", "-crf", largura < 1080 ? "25" : "19", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-movflags", "+faststart", saida];
    execFileSync("ffmpeg", arg);
    fs.rmSync(pasta, { recursive: true, force: true });
    console.log(`${ate - de} quadros em ${Math.round((Date.now() - t0) / 1000)} s | ${(fs.statSync(saida).size / 1e6).toFixed(1)} MB | filme ${FIM.toFixed(2)} s → ${saida}`);
  }
} finally { server.close(); }
process.exit(0);
