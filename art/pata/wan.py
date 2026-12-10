"""Cenas extras do mascote com o Wan 2.2 (Hugging Face ZeroGPU), a partir da foto do cão no fundo verde.
O token entra pelo proxy (x-hf-authorization); o script manda um token de mentira.

uso: python3 wan.py NOME prompt.txt foto.png [--fim foto.png] [--dur 4] [--passos 4] [--seed 147]
com --fim usa o Space de primeiro e último quadro (multimodalart): a cena termina exatamente na foto dada
(a mesma do começo = loop perfeito); sem --fim, o Space de foto para vídeo (zerogpu-aoti).
saída 0 = ok; 3 = sem cota (tentar depois); 1 = outro erro
"""
import os, shutil, sys, time
from gradio_client import Client, handle_file

DIR = os.environ.get("PATA_TRABALHO", "/tmp/pata-trabalho")
NEG = ("extra legs, extra paws, extra tail, two heads, deformed paws, deformed face, mutation, morphing, different dog, "
       "people, hands, text, watermark, logo, toys, objects, camera movement, zoom, pan, scene cut, background change, "
       "blurry, low quality, 色调艳丽, 过曝, 细节模糊不清, 字幕, 最差质量, 低质量, JPEG压缩残留, 畸形的")
args = sys.argv[1:]
nome, prompt_arq, foto = args[:3]
opc = {"--dur": "4", "--passos": "", "--seed": "147", "--fim": ""}
for i in range(3, len(args) - 1, 2):
    opc[args[i]] = args[i + 1]
t0 = time.time()
try:
    prompt = open(prompt_arq).read().strip()
    if opc["--fim"]:
        c = Client("https://multimodalart-wan-2-2-first-last-frame.hf.space/", token="hf_" + "x" * 34, verbose=False)
        video, seed = c.predict(handle_file(foto), handle_file(opc["--fim"]), prompt, NEG, float(opc["--dur"]),
                                float(opc["--passos"] or 8), 1, 1, float(opc["--seed"]), False, api_name="/generate_video")
    else:
        c = Client("https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space/", token="hf_" + "x" * 34, verbose=False)
        video, seed = c.predict(handle_file(foto), prompt, float(opc["--passos"] or 4), NEG,
                                float(opc["--dur"]), 1, 1, float(opc["--seed"]), False, api_name="/generate_video")
except Exception as e:
    msg = str(e)
    print(nome, "erro:", msg[:300], flush=True)
    sys.exit(3 if ("quota" in msg.lower() or "runs limit" in msg.lower()) else 1)
caminho = video["video"] if isinstance(video, dict) else video
os.makedirs(f"{DIR}/video", exist_ok=True)
destino = f"{DIR}/video/{nome}.mp4"
shutil.copy(caminho, destino)
print(nome, "ok", f"{time.time() - t0:.0f}s", destino, os.path.getsize(destino), "seed", seed, flush=True)
