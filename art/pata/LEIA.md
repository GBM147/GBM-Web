# Desenhos do Pata Club

Ferramentas que criam os desenhos dos cães de `public/pata/`. Nada aqui vai para o ar; o site só recebe os SVGs prontos.

Os cenários da jornada não saem daqui: são desenhados em código, em `public/pata/cenas.js`. A cena em arquivo (`vetor.py cena`) é opcional e substitui o cenário desenhado em código.

As mãos e os objetos das cenas também são desenhados em código, em tamanho real: as mãos em `public/pata/mao.js` e os objetos com a mão que os segura em `public/pata/objetos.js`. As medidas estão em `modelos/pet-shop.md`, no passo 7.

## Gerador local (grátis, sem internet depois de instalado)

- **Modelo:** FLUX.2 klein 4B, da Black Forest Labs, licença Apache 2.0, com uso comercial liberado.
- **Programa:** stable-diffusion.cpp, só com o processador.
- **Tempo:** com 4 núcleos, uma imagem de 640 × 640 leva uns 15 minutos, e uma de 1024 × 1024, uns 30.

### Instalação, uma vez por máquina

A pasta `GERADOR` fica fora do repositório, com uns 9 GB.

1. Compile o programa:
   ```bash
   git clone --recursive https://github.com/leejet/stable-diffusion.cpp $GERADOR/sd
   cmake -S $GERADOR/sd -B $GERADOR/sd/build -DCMAKE_BUILD_TYPE=Release -DGGML_NATIVE=ON
   cmake --build $GERADOR/sd/build -j --config Release
   ```
2. Baixe os pesos para `$GERADOR/modelos/`:

   | Arquivo | Origem no Hugging Face |
   |---|---|
   | `flux-2-klein-4b-Q8_0.gguf` | `leejet/FLUX.2-klein-4B-GGUF` |
   | `Qwen3-4B-Q8_0.gguf` | `unsloth/Qwen3-4B-GGUF` |
   | `flux2-vae.safetensors` | `Comfy-Org/flux2-klein-4B`, em `split_files/vae/` |

### Uso

```bash
GERADOR=/caminho python3 art/pata/local.py SAIDA.png prompt.txt+estilo.txt [--ref referencia.png] [--seed 11] [--w 640 --h 640]
```

- **Prompts:** ficam em `prompts/caes/` e `prompts/cenas/`. Os arquivos ligados por `+` viram um prompt só.
  - `vira-lata.txt` + `estilo.txt`: o Paçoca, que é a referência de traço;
  - `ref.txt` + `<raça>.txt` + `estilo-raca.txt`, com `--ref`: raças de silhueta marcante (Shih Tzu, Yorkshire, Spitz, Pinscher, Poodle);
  - `<raça>.txt` + `estilo-raca.txt`, sem `--ref`: raças de formato comum (Labrador, Golden, Buldogue). Com a referência, elas saíam com a cara do Paçoca: a mesma mancha branca, as mesmas orelhas e até dois rabos.
  - Lhasa Apso e Dachshund ficaram de fora: o modelo não desenhou nenhum dos dois de um jeito reconhecível. O Lhasa virava spaniel, com e sem referência; o Dachshund sentado perdia o corpo comprido.
- **`--ref`:** usa outro desenho como referência, para manter o traço. As raças usam o Paçoca reduzido para 640 px.
- O programa grava o andamento em `SAIDA.log`.

## Vetorização

`vetor.py` transforma o PNG em SVG leve, separado por papel de cor. Veja o passo a passo em `modelos/pet-shop.md`.

- **Cão:** `python3 art/pata/vetor.py cao ENTRADA.png shih-tzu --previa previa.png [--mapa "#66372d=sombra"]`
  - grava `public/pata/caes/shih-tzu.svg`;
  - atualiza `caes.json`;
  - as partes que se mexem (cabeça, orelhas, rabo, pescoço, patas da frente) e os consertos (`pintar`) saem de `partes.json`;
  - cada orelha tem polígono, pivô na raiz, o pelo de baixo (`base` e `papel`) e o tipo (`caida`);
  - cada pata da frente tem polígono (do cotovelo ao chão), `pivo` (o corte de cima) e `pe` (o pulso);
  - o rabo pode ter `dobra_rabo`, o ponto onde a ponta dobra. O passo a passo está em `modelos/pet-shop.md`.
- **Cena:** `python3 art/pata/vetor.py cena ENTRADA.png banho` grava `public/pata/cenas/banho.svg`.

## Versão anterior (mascote em vídeo, fora do site)

Ficaram as ferramentas do Paçoca em vídeo. Elas usam o Hugging Face ZeroGPU, que tem cota diária:

| Ferramenta | O que faz |
|---|---|
| `flux2.py` | imagens-chave |
| `ltx.py` e `wan.py` | vídeos |
| `recorte.py` e `placa.py` | recorte e fundo |

O token fica salvo no ambiente e entra pelo proxy.
