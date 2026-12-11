"""Imagem grátis no Space FLUX.2-dev (ZeroGPU). Com --ref, edita mantendo a pessoa.

uso: python3 flux2.py SAIDA.png prompt.txt [--ref foto.png ...] [--w 896] [--h 1120] [--seed 147] [--passos 30]
"""
import os, shutil, sys, time
from gradio_client import Client, handle_file

args = sys.argv[1:]
saida, prompt_arq = args[:2]
opc = {"--w": "896", "--h": "1120", "--seed": "147", "--passos": "30", "--space": "https://black-forest-labs-flux-2-dev.hf.space/"}
refs = []
i = 2
while i < len(args):
    if args[i] == "--ref":
        refs.append(args[i + 1])
    else:
        opc[args[i]] = args[i + 1]
    i += 2
t0 = time.time()
try:
    # token de mentira: o proxy troca pelo token salvo para o host do Space
    c = Client(opc["--space"], token="hf_" + "x" * 34, verbose=False)
    res = c.predict(open(prompt_arq).read().strip(), [{"image": handle_file(r)} for r in refs], int(opc["--seed"]), False,
                    int(opc["--w"]), int(opc["--h"]), int(opc["--passos"]), 4, False, api_name="/infer")
except Exception as e:
    msg = str(e)
    print(saida, "erro:", msg[:400], flush=True)
    sys.exit(3 if "quota" in msg.lower() else 1)
img = res[0] if isinstance(res, (list, tuple)) else res
caminho = img.get("path") if isinstance(img, dict) else img
shutil.copy(caminho, saida)
print(saida, "ok", f"{time.time() - t0:.0f}s", os.path.getsize(saida), flush=True)
