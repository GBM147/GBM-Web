"""Imagem grátis no Space flux-3-image-klein (ZeroGPU), com ou sem imagens de referência.

uso: python3 klein.py SAIDA.png prompt.txt [--ref img.png ...] [--w 1024] [--h 1024] [--seed 147] [--modo d|b]
"""
import os, shutil, sys, time
from gradio_client import Client, handle_file

args = sys.argv[1:]
saida, prompt_arq = args[:2]
opc = {"--w": "1024", "--h": "1024", "--seed": "147", "--modo": "d", "--space": "black-forest-labs/flux-3-image-klein"}
refs = []
i = 2
while i < len(args):
    if args[i] == "--ref":
        refs.append(args[i + 1])
    else:
        opc[args[i]] = args[i + 1]
    i += 2
base = opc["--modo"] == "b"
t0 = time.time()
try:
    c = Client(opc["--space"], verbose=False)
    res = c.predict(open(prompt_arq).read().strip(), [{"image": handle_file(r), "caption": None} for r in refs],
                    "Base (50 steps)" if base else "Distilled (16 steps)", int(opc["--seed"]), False,
                    int(opc["--w"]), int(opc["--h"]), 50 if base else 16, 4.0 if base else 1.0, False, api_name="/generate")
except Exception as e:
    msg = str(e)
    print(saida, "erro:", msg[:300], flush=True)
    sys.exit(3 if "quota" in msg.lower() else 1)
img = res[0]
caminho = img.get("path") if isinstance(img, dict) else img
shutil.copy(caminho, saida)
print(saida, "ok", f"{time.time() - t0:.0f}s", os.path.getsize(saida), flush=True)
