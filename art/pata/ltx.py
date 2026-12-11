"""Vídeo grátis com o LTX-2.3 (Hugging Face ZeroGPU). Token entra pelo proxy (x-hf-authorization).

uso: python3 ltx.py NOME prompt.txt primeiro.png [ultimo.png] [--dur 8] [--seed 147] [--alta 1] [--h 1536 --w 1024]
com ultimo.png usa o Space de primeiro e último quadro; sem ele, o Space oficial.
saída 0 = ok; 3 = sem cota (tentar depois); 1 = outro erro
"""
import os, shutil, sys, time
from gradio_client import Client, handle_file
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
# pasta de trabalho (fora do repositório): imagens, vídeos crus e conferências
DIR = os.environ.get("PATA_TRABALHO", "/tmp/pata-trabalho")
os.makedirs(DIR, exist_ok=True)
args = sys.argv[1:]
pos = [a for i, a in enumerate(args) if not a.startswith("--") and (i == 0 or not args[i - 1].startswith("--"))]
opc = {"--dur": "8", "--seed": "147", "--alta": "1", "--h": "", "--w": ""}
for i, a in enumerate(args):
    if a.startswith("--"): opc[a] = args[i + 1]
nome, prompt_arq, primeiro = pos[:3]
ultimo = pos[3] if len(pos) > 3 else None
prompt = open(prompt_arq).read().strip()
# tamanho pelo formato da foto: retrato 2:3 em alta = 1024x1536 (o Space aceita múltiplos de 32)
iw, ih = Image.open(primeiro).size
alta = opc["--alta"] == "1"
if opc["--h"]: h, w = int(opc["--h"]), int(opc["--w"])
else:
    lado = 1536 if alta else 768
    h, w = (lado, round(lado * iw / ih / 32) * 32) if ih >= iw else (round(lado * ih / iw / 32) * 32, lado)
t0 = time.time()
try:
    if ultimo:
        c = Client("https://linoyts-ltx-2-3-first-last-frame.hf.space/", token="hf_" + "x" * 34, verbose=False)
        video, seed = c.predict(handle_file(primeiro), handle_file(ultimo), None, prompt, float(opc["--dur"]), False,
                                float(opc["--seed"]), False, int(h), int(w), api_name="/generate_video")
    else:
        c = Client("https://lightricks-ltx-2-3.hf.space/", token="hf_" + "x" * 34, verbose=False)
        video, seed = c.predict(handle_file(primeiro), prompt, float(opc["--dur"]), False, float(opc["--seed"]), False,
                                int(h), int(w), api_name="/generate_video")
except Exception as e:
    msg = str(e)
    print(nome, "erro:", msg[:300], flush=True)
    sys.exit(3 if ("quota" in msg.lower() or "runs limit" in msg.lower() or "zerogpu" in msg.lower()) else 1)
caminho = video["video"] if isinstance(video, dict) else video
destino = f"{DIR}/video/{nome}.mp4"
os.makedirs(f"{DIR}/video", exist_ok=True)
shutil.copy(caminho, destino)
print(nome, "ok", f"{time.time() - t0:.0f}s", f"{w}x{h}", destino, os.path.getsize(destino), "seed", seed, flush=True)
