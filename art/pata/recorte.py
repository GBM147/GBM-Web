"""Recorte e codificação do mascote Paçoca.

  python3 recorte.py verde ULTIMO.png           -> verde.png (cão no fundo verde, para gerar as cenas), cao.png (RGBA), alfa.png, pacoca.webp
  python3 recorte.py foto                        -> só a pacoca.webp (foto parada do mascote), a partir de cao.png
  python3 recorte.py entrada VIDEO.mp4 ULTIMO_ALFA.png  -> entrada.av1/hevc.mp4, topo.webp, topo-perto.webp, quintal.webp
  python3 recorte.py clipe VIDEO.mp4 NOME x0,y0,x1,y1 [--loop] [--larg 432] [--emenda N] [--volta N]
      -> NOME.av1/hevc.mp4 (cor em cima, alfa embaixo); --emenda funde o fim no começo, --volta termina na pose inicial
  python3 recorte.py aparar NOME K1 K2 [--n 5]
      -> tira do clipe pronto os quadros entre K1 e K2 (ex.: o cão saindo do quadro) e emenda K1 em K2 com N quadros de mistura

O quadro de referência é 1024x1536 (2:3). As cenas extras são geradas num recorte desse quadro
(x0,y0,x1,y1) com fundo verde liso, e recortadas por chave de cor, sem IA.
"""
import json, os, subprocess, sys
import numpy as np, cv2
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
# pasta de trabalho (fora do repositório): imagens, vídeos crus e conferências
DIR = os.environ.get("PATA_TRABALHO", "/tmp/pata-trabalho")
os.makedirs(DIR, exist_ok=True)
SITE = os.path.normpath(os.path.join(AQUI, "../../public/pata"))
VERDE = np.array([31, 176, 74], np.float32) / 255
Q = (1024, 1536)


def ler_video(caminho, tam=None):
    w, h = tam or tuple(int(v) for v in subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", caminho]).decode().strip().split(","))
    fps = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", caminho]).decode().strip()
    cru = subprocess.run(["ffmpeg", "-v", "error", "-i", caminho, "-vf", f"scale={w}:{h}:flags=lanczos", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    q = np.frombuffer(cru, np.uint8).reshape(-1, h, w, 3)
    n, d = fps.split("/")
    return q, float(n) / float(d)


def gravar(nome, quadros, fps, pilha):
    """quadros: lista de arrays uint8 HxWx3 (já empilhados se pilha)."""
    h, w = quadros[0].shape[:2]
    saidas = {
        "av1": ["-c:v", "libaom-av1", "-crf", "40" if pilha else "36", "-b:v", "0", "-cpu-used", "4", "-row-mt", "1", "-pix_fmt", "yuv420p"],
        "hevc": ["-c:v", "libx265", "-crf", "30" if pilha else "28", "-preset", "slow", "-tag:v", "hvc1", "-pix_fmt", "yuv420p", "-x265-params", "log-level=error"],
    }
    for fmt, cod in saidas.items():
        destino = f"{SITE}/video/{nome}.{fmt}.mp4"
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", f"{fps:.3f}", "-i", "-",
                              *cod, "-an", "-movflags", "+faststart", destino], stdin=subprocess.PIPE)
        for q in quadros: p.stdin.write(np.ascontiguousarray(q).tobytes())
        p.stdin.close(); p.wait()
        print(destino, os.path.getsize(destino) // 1024, "KB")


def fundo_estimado(img, peso, sigma=31):
    """Estima o fundo atrás do cão espalhando as cores dos pixels de fundo (convolução normalizada)."""
    k = (0, 0)
    num = cv2.GaussianBlur(img * peso[..., None], k, sigma)
    den = cv2.GaussianBlur(peso, k, sigma)[..., None]
    return num / np.maximum(den, 1e-4)


def frente(img, alfa, fundo):
    """Cor do cão sem a mistura do fundo: F = (I - (1-a)B) / a, e preenche o fundo com a cor vizinha."""
    a = alfa[..., None]
    F = np.clip((img - (1 - a) * fundo) / np.maximum(a, 0.05), 0, 1)
    F = np.where(a > 0.02, F, img)
    nucleo = (alfa > 0.6).astype(np.float32)
    ext = fundo_estimado(F, nucleo, 6)
    return np.where(a > 0.02, F, ext)


def birefnet(img_u8):
    import onnxruntime as ort
    from scipy.ndimage import uniform_filter, binary_dilation
    sess = ort.InferenceSession(os.environ.get("PATA_BIREFNET", f"{DIR}/birefnet.onnx"), providers=["CPUExecutionProvider"])
    H, W = img_u8.shape[:2]
    x = cv2.resize(img_u8, (1024, 1024), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
    x = ((x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).transpose(2, 0, 1)[None].astype(np.float32)
    m = 1 / (1 + np.exp(-sess.run(None, {sess.get_inputs()[0].name: x})[-1][0, 0]))
    m = cv2.resize(m.astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 1)
    I = cv2.cvtColor(img_u8, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    r, eps = 6, 1e-4
    box = lambda a: uniform_filter(a, size=2 * r + 1, mode="reflect")
    mI, mp = box(I), box(m)
    a = (box(I * m) - mI * mp) / (box(I * I) - mI * mI + eps)
    q = np.clip(box(a) * I + box(mp - a * mI), 0, 1)
    borda = binary_dilation((m > 0.02) & (m < 0.98), iterations=4)
    return limpar(np.where(borda, q, m))


def limpar(alfa, piso=0.04):
    """Zera ruído do fundo e mantém só a mancha principal (o cão)."""
    alfa = np.clip((alfa - piso) / (1 - 2 * piso), 0, 1)
    n, rot, est, _ = cv2.connectedComponentsWithStats((alfa > 0.5).astype(np.uint8))
    if n > 2:
        maior = 1 + np.argmax(est[1:, cv2.CC_STAT_AREA])
        manter = cv2.dilate((rot == maior).astype(np.uint8), np.ones((15, 15), np.uint8))
        alfa = alfa * manter
    return alfa.astype(np.float32)


def chave_verde(img):
    """Chave de cor para fundo verde. k = g - max(r,b); a = (k_fundo - k) / (k_fundo - k_cao),
    com k_cao medido no pelo vizinho (o caramelo tem k negativo; supor zero deixaria a borda verde)."""
    r, g, b = img[..., 0], img[..., 1], img[..., 2]
    k = g - np.maximum(r, b)
    certo = (k > 0.18).astype(np.float32)
    B = fundo_estimado(img, cv2.erode(certo, np.ones((9, 9), np.uint8)), 41)
    kB = np.maximum(B[..., 1] - np.maximum(B[..., 0], B[..., 2]), 0.08)
    a0 = 1 - np.clip(k / kB, 0, 1)
    dentro = cv2.erode((a0 > 0.98).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32)
    kF = np.minimum(cv2.GaussianBlur(k * dentro, (0, 0), 5) / np.maximum(cv2.GaussianBlur(dentro, (0, 0), 5), 1e-4), 0)
    alfa = np.clip((kB - k) / np.maximum(kB - kF, 0.05), 0, 1)
    alfa = limpar(alfa, 0.02)
    F = frente(img, alfa, B)
    # tira o reflexo verde: na borda, verde até a média de vermelho e azul; no meio do pelo, um limite mais solto
    media, maximo = (F[..., 0] + F[..., 2]) / 2, np.maximum(F[..., 0], F[..., 2])
    limite = media * (1 - alfa) + (0.6 * media + 0.4 * maximo) * alfa
    F[..., 1] = np.minimum(F[..., 1], limite)
    # borda: o vídeo traz um contorno de luz no pelo (vira halo claro sobre o ameixa).
    # Nos 7 px junto ao fundo, a cor não pode ficar mais clara que o pelo logo para dentro.
    d = cv2.distanceTransform((alfa > 0.05).astype(np.uint8), cv2.DIST_L2, 3)
    nucleo = (d > 6).astype(np.float32)
    den = cv2.GaussianBlur(nucleo, (0, 0), 5)
    cor = cv2.GaussianBlur(F * nucleo[..., None], (0, 0), 5) / np.maximum(den, 1e-3)[..., None]
    peso = (np.clip((7 - d) / 4, 0, 1) * (den > 0.01))[..., None]
    F = F * (1 - peso) + np.minimum(F, cor) * peso
    alfa = np.clip((alfa - 0.06) / 0.94, 0, 1)
    return alfa, F


def cmd_verde(ultimo):
    img = np.asarray(Image.open(ultimo).convert("RGB").resize(Q, Image.LANCZOS))
    alfa = birefnet(img)
    f = img.astype(np.float32) / 255
    B = fundo_estimado(f, (alfa < 0.02).astype(np.float32), 25)
    F = frente(f, alfa, B)
    a = alfa[..., None]
    verde = F * a + VERDE * (1 - a)
    Image.fromarray((verde * 255).round().astype(np.uint8)).save(f"{DIR}/verde.png")
    Image.fromarray((alfa * 255).round().astype(np.uint8)).save(f"{DIR}/alfa.png")
    rgba = np.dstack([(F * 255).round(), (alfa * 255).round()]).astype(np.uint8)
    Image.fromarray(rgba, "RGBA").save(f"{DIR}/cao.png")
    ys, xs = np.where(alfa > 0.5)
    y0, y1 = int(ys.min()), int(ys.max())
    corpo = [int(xs.min()), y0, int(xs.max() - xs.min()), y1 - y0]
    # patas: meio das patas (faixa de baixo do corpo), não da caixa toda, que inclui o rabo
    bx = np.where((alfa[y1 - max(8, (y1 - y0) // 16): y1 + 1] > 0.5).any(0))[0]
    patas = [int((bx.min() + bx.max()) / 2), y1]
    print("corpo", corpo, "patas", patas)
    json.dump({"corpo": corpo, "patas": patas}, open(f"{DIR}/pose.json", "w"))
    cmd_foto()


def cmd_foto():
    """foto parada do mascote (movimento reduzido / sem WebGL): o cão recortado, justo no corpo, 360 px de altura."""
    cao = Image.open(f"{DIR}/cao.png")
    x0, y0, x1, y1 = cao.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    m = 6
    cao = cao.crop((max(x0 - m, 0), max(y0 - m, 0), min(x1 + m, cao.width), min(y1 + m, cao.height)))
    cao = cao.resize((round(cao.width * 360 / cao.height), 360), Image.LANCZOS)
    cao.save(f"{SITE}/img/pacoca.webp", quality=86, method=6)
    print("pacoca.webp", cao.size)


def cmd_entrada(video, alfa_ultimo):
    q, fps = ler_video(video, Q)
    gravar("entrada", list(q), fps, False)
    Image.fromarray(q[0]).save(f"{SITE}/img/topo.webp", quality=82, method=6)
    Image.fromarray(q[-1]).save(f"{SITE}/img/topo-perto.webp", quality=82, method=6)
    # quintal vazio: último quadro sem o cão, com o fundo do 1º quadro (a câmera é parada; ver placa.py)
    import placa
    Image.fromarray(q[0]).save(f"{DIR}/primeiro.png")
    Image.fromarray(q[-1]).save(f"{DIR}/ultimo.png")
    placa.fazer(f"{DIR}/primeiro.png", f"{DIR}/ultimo.png", alfa_ultimo, f"{DIR}/quintal.png")
    Image.open(f"{DIR}/quintal.png").save(f"{SITE}/img/quintal.webp", quality=82, method=6)
    atualizar({"entrada": {"dur": round(len(q) / fps, 2)}})


def suave(n, ate_um):
    t = np.arange(1, n + 1) / (n if ate_um else n + 1)
    return (t * t * (3 - 2 * t))[:, None, None, None]


def cmd_clipe(video, nome, corte, loop, larg, emenda=0, volta=0):
    """emenda N: funde os N últimos quadros nos N primeiros (loop sem corte).
    volta N: os N últimos quadros voltam para o primeiro (a cena termina na pose em que começou)."""
    x0, y0, x1, y1 = corte
    alt = round(larg * (y1 - y0) / (x1 - x0) / 16) * 16
    q, fps = ler_video(video, (larg, alt))
    q = q.astype(np.float32)
    if emenda:
        n, w = len(q), suave(emenda, False)
        q = np.concatenate([q[emenda:n - emenda], q[n - emenda:] * (1 - w) + q[:emenda] * w])
    if volta:
        w = suave(volta, True)
        q[-volta:] = q[-volta:] * (1 - w) + q[0] * w
    q = q.round().astype(np.uint8)
    pilha = []
    for quadro in q:
        alfa, F = chave_verde(quadro.astype(np.float32) / 255)
        cor = (F * 255).round().astype(np.uint8)
        a = np.repeat((alfa * 255).round().astype(np.uint8)[..., None], 3, 2)
        pilha.append(np.vstack([cor, a]))
    gravar(nome, pilha, fps, True)
    Image.fromarray(pilha[0]).save(f"{DIR}/conf-{nome}.png")
    atualizar({"clipes": {nome: {"dur": round(len(q) / fps, 2), "corte": [x0, y0, x1, y1], **({"loop": True} if loop else {})}}})


def cmd_aparar(nome, k1, k2, n=5):
    """Corta um trecho do clipe já codificado e emenda as pontas, misturando cor e transparência pré-multiplicadas."""
    origem = f"{SITE}/video/{nome}.hevc.mp4"
    q, fps = ler_video(origem)
    q = q.astype(np.float32) / 255
    h = q.shape[1] // 2
    F, A = q[:, :h], q[:, h:, :, :1]
    # a pose depois do corte fica um pouco deslocada: os quadros antes da emenda andam até ela
    a, b = A[k1, ..., 0] > 0.5, A[k2, ..., 0] > 0.5
    def iou(dx, dy):
        c = np.roll(np.roll(b, dy, 0), dx, 1)
        return (a & c).sum() / max((a | c).sum(), 1)
    _, dx, dy = max((iou(dx, dy), dx, dy) for dy in range(-30, 31, 2) for dx in range(-30, 31, 2))
    ini, larg = max(0, k1 - n + 1 - 10), F.shape[2]
    for j, i in enumerate(range(ini, k1 + 1)):
        u = (j + 1) / (k1 + 1 - ini); u = u * u * (3 - 2 * u)
        M = np.float32([[1, 0, -dx * u], [0, 1, -dy * u]])
        F[i] = cv2.warpAffine(F[i], M, (larg, h), borderMode=cv2.BORDER_REPLICATE)
        A[i] = cv2.warpAffine(A[i], M, (larg, h), borderMode=cv2.BORDER_CONSTANT)[..., None]
    w = suave(n, False)
    a1, a2 = A[k1 - n + 1:k1 + 1], A[k2 - n + 1:k2 + 1]
    am = a1 * (1 - w) + a2 * w
    fm = (F[k1 - n + 1:k1 + 1] * a1 * (1 - w) + F[k2 - n + 1:k2 + 1] * a2 * w) / np.maximum(am, 1e-3)
    fm = np.where(am > 1e-3, fm, F[k1 - n + 1:k1 + 1] * (1 - w) + F[k2 - n + 1:k2 + 1] * w)
    F = np.concatenate([F[:k1 - n + 1], fm, F[k2 + 1:]])
    A = np.concatenate([A[:k1 - n + 1], am, A[k2 + 1:]])
    pilha = [np.vstack([(f * 255).round().astype(np.uint8), np.repeat((a * 255).round().astype(np.uint8), 3, 2)]) for f, a in zip(F, A)]
    gravar(nome, pilha, fps, True)
    Image.fromarray(pilha[len(pilha) // 2]).save(f"{DIR}/conf-{nome}.png")
    info = json.load(open(f"{SITE}/video/mascote.json"))["clipes"][nome]
    atualizar({"clipes": {nome: {**info, "dur": round(len(pilha) / fps, 2)}}})


def atualizar(parte):
    caminho = f"{SITE}/video/mascote.json"
    m = json.load(open(caminho))
    if os.path.exists(f"{DIR}/pose.json"): m.update(json.load(open(f"{DIR}/pose.json")))
    m["formatos"] = ["av1", "hevc"]
    for k, v in parte.items():
        if isinstance(v, dict) and isinstance(m.get(k), dict): m[k].update(v)
        else: m[k] = v
    json.dump(m, open(caminho, "w"), indent=1, ensure_ascii=False)


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[0] == "verde": cmd_verde(a[1])
    elif a[0] == "foto": cmd_foto()
    elif a[0] == "entrada": cmd_entrada(a[1], a[2])
    elif a[0] == "clipe":
        larg = int(a[a.index("--larg") + 1]) if "--larg" in a else 432
        num = lambda k: int(a[a.index(k) + 1]) if k in a else 0
        cmd_clipe(a[1], a[2], [int(v) for v in a[3].split(",")], "--loop" in a, larg, num("--emenda"), num("--volta"))
    elif a[0] == "aparar": cmd_aparar(a[1], int(a[2]), int(a[3]), int(a[a.index("--n") + 1]) if "--n" in a else 5)
