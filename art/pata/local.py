"""Imagem grátis gerada aqui na máquina: FLUX.2 klein 4B (Apache 2.0) pelo stable-diffusion.cpp, só com CPU.

uso: python3 local.py SAIDA.png prompt.txt[+estilo.txt] [--ref img.png ...] [--seed 147] [--w 1024] [--h 1024] [--passos 4]

O programa e os pesos ficam fora do repositório, na pasta GERADOR (padrão: a pasta temporária da sessão):
  GERADOR/sd/build/bin/sd-cli
  GERADOR/modelos/flux-2-klein-4b-Q8_0.gguf   (leejet/FLUX.2-klein-4B-GGUF)
  GERADOR/modelos/Qwen3-4B-Q8_0.gguf          (unsloth/Qwen3-4B-GGUF)
  GERADOR/modelos/flux2-vae.safetensors       (Comfy-Org/flux2-klein-4B, split_files/vae)
"""
import os, subprocess, sys, time

GERADOR = os.environ.get("GERADOR", "/tmp/claude-0/s/795834552363/scratchpad/gerador")
args = sys.argv[1:]
saida, prompt_arq = args[:2]
opc = {"--seed": "147", "--w": "1024", "--h": "1024", "--passos": "4"}
refs = []
i = 2
while i < len(args):
    if args[i] == "--ref":
        refs.append(args[i + 1])
    else:
        opc[args[i]] = args[i + 1]
    i += 2
m = f"{GERADOR}/modelos"
cmd = [f"{GERADOR}/sd/build/bin/sd-cli",
       "--diffusion-model", f"{m}/flux-2-klein-4b-Q8_0.gguf", "--vae", f"{m}/flux2-vae.safetensors", "--llm", f"{m}/Qwen3-4B-Q8_0.gguf",
       "-p", " ".join(open(a).read().strip() for a in prompt_arq.split("+")), "--cfg-scale", "1.0", "--steps", opc["--passos"],
       "-W", opc["--w"], "-H", opc["--h"], "-s", opc["--seed"], "-t", str(os.cpu_count()), "-o", saida]
for r in refs:
    cmd += ["-r", r]
t0 = time.time()
registro = os.path.splitext(saida)[0] + ".log"  # o andamento vai para SAIDA.log
with open(registro, "w") as log:
    p = subprocess.run(cmd, stdout=log, stderr=subprocess.STDOUT)
if p.returncode or not os.path.exists(saida):
    print(saida, "erro:", open(registro).read()[-800:], flush=True)
    sys.exit(1)
print(saida, "ok", f"{time.time() - t0:.0f}s", os.path.getsize(saida), flush=True)
