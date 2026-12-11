"""Ilustração pela API do Gemini (Nano Banana). A chave fica no ambiente e entra pelo proxy; o script manda uma chave de mentira.

uso: python3 nb.py SAIDA.png prompt.txt [--ref img.png ...] [--modelo gemini-3-pro-image] [--proporcao 1:1] [--tamanho 2K]
"""
import base64, json, mimetypes, sys, time, urllib.request

args = sys.argv[1:]
saida, prompt_arq = args[:2]
opc = {"--modelo": "gemini-3-pro-image", "--proporcao": "1:1", "--tamanho": "2K"}
refs = []
i = 2
while i < len(args):
    if args[i] == "--ref":
        refs.append(args[i + 1])
    else:
        opc[args[i]] = args[i + 1]
    i += 2
partes = [{"text": open(prompt_arq).read().strip()}]
for r in refs:
    partes.append({"inline_data": {"mime_type": mimetypes.guess_type(r)[0] or "image/png", "data": base64.b64encode(open(r, "rb").read()).decode()}})
corpo = {"contents": [{"role": "user", "parts": partes}],
         "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": opc["--proporcao"], "imageSize": opc["--tamanho"]}}}
url = f"https://generativelanguage.googleapis.com/v1beta/models/{opc['--modelo']}:generateContent"
req = urllib.request.Request(url, data=json.dumps(corpo).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": "chave-de-mentira"})
t0 = time.time()
try:
    with urllib.request.urlopen(req, timeout=300) as r:
        d = json.load(r)
except urllib.error.HTTPError as e:
    print(saida, "erro", e.code, e.read().decode()[:600]); sys.exit(1)
for c in d.get("candidates", []):
    for p in c.get("content", {}).get("parts", []):
        dado = p.get("inlineData") or p.get("inline_data")
        if dado:
            open(saida, "wb").write(base64.b64decode(dado["data"]))
            print(saida, "ok", f"{time.time() - t0:.0f}s", d.get("usageMetadata", {}).get("totalTokenCount"))
            sys.exit(0)
print(saida, "sem imagem", json.dumps(d)[:600]); sys.exit(2)
