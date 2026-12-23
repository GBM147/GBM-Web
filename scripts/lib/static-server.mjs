// Servidor local usado pelos scripts de captura (vídeo e telas do celular 3D).
// Serve o site (public/), as bibliotecas direto do node_modules e as pastas
// video/ e scripts/screens/ num único endereço.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export const require = createRequire(import.meta.url);
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2"
};

export async function startStaticServer() {
  const routes = [
    ["/video/", path.join(root, "video")],
    ["/scripts/screens/", path.join(root, "scripts", "screens")],
    ["/vendor/gsap/", path.dirname(require.resolve("gsap/dist/gsap.min.js"))],
    ["/vendor/lenis/", path.dirname(require.resolve("lenis/dist/lenis.min.js"))],
    ["/", path.join(root, "public")]
  ];
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const [prefix, folder] = routes.find(([start]) => pathname.startsWith(start));
    let file = path.join(folder, pathname.slice(prefix.length));
    if (!file.startsWith(folder)) { response.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) { response.writeHead(404).end(); return; }
    response.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

// Phone-size print of a demo from /projetos, without the GBM tab bar, so it looks like the client's own site.
// A demo shown in an iframe (data-src="/pata/?embed=1") is opened on its own page, in embed mode, without the demo strip.
export async function captureDemo(page, base, demo, file, height) {
  await page.goto(`${base}/projetos.html#${demo}`, { waitUntil: "networkidle" });
  const frame = await page.evaluate((id) => document.querySelector(`#${id} iframe.demo-frame`)?.dataset.src || "", demo);
  if (frame) {
    await page.goto(new URL(frame, base).href, { waitUntil: "networkidle" });
    // Parts built only near the screen (the Pata Club journey) need a pass down the page first.
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
        window.scrollTo({ top: y, behavior: "instant" });
        await new Promise((done) => setTimeout(done, 120));
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    });
    // The journey drawings (cenas.js) load only when the page is idle: without this wait, the first one can come out empty.
    await page.waitForFunction(() => [...document.querySelectorAll(".etapa-cena")].every((cena) => cena.querySelector("svg")), null, { timeout: 10000 });
    // The paper grain (body::after, fixed) would cover only the first screen of the tall print.
    const tall = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.addStyleTag({ content: `body::after { position: absolute !important; inset: 0 0 auto !important; height: ${tall}px !important; }` });
    await page.waitForTimeout(600);
  } else {
    await page.addStyleTag({ content: ".demo-notice { display: none !important; } body { padding-top: 0 !important; }" });
  }
  await page.evaluate(() => document.fonts.ready);
  // The photo of a demo shown by a tab can still be loading when the network goes quiet.
  await page.evaluate(() => Promise.all([...document.images].filter((image) => image.offsetParent).map((image) => image.decode().catch(() => {}))));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: file, fullPage: true, clip: { x: 0, y: 0, width: 390, height } });
}
