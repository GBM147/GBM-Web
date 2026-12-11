"""Quintal vazio (a cena do cartão depois que o Paçoca pula para fora): o último quadro sem o cão.

A câmera da entrada é parada, então o fundo que o cão esconde no fim vem do 1º quadro, quando o filhote ainda está
longe e pequeno (ele sai com o LaMa, Apache-2.0, num recorte quase 1:1). O 1º quadro tem mais profundidade de
campo: cada linha recebe o desfoque que iguala a energia de detalhe do último quadro, e a luz é corrigida pela
luz medida em volta do cão. Assim não sobra sombra nem borrão onde ele estava sentado.

uso: python3 placa.py PRIMEIRO.png ULTIMO.png ALFA_ULTIMO.png SAIDA.png [MASCARA_LONGE.png]
     (sem a máscara do cão de longe, ela sai do BiRefNet, como em recorte.py)
"""
import os, sys
import numpy as np, cv2
from PIL import Image

GRAMA = 645  # no quadro 1024x1536, a linha onde o muro encontra o gramado
LAMA = os.environ.get("PATA_LAMA", os.path.join(os.environ.get("PATA_TRABALHO", "/tmp/pata-trabalho"), "lama_fp32.onnx"))


def preencher(img, w):
    """push-pull: completa onde w=0 com a média suave do entorno (pirâmide)."""
    niveis, I, P = [], img * w[..., None], w.copy()
    while P.min() <= 1e-6 and min(P.shape) > 2:
        niveis.append((I, P))
        h, l = P.shape
        I = cv2.resize(I, (l // 2, h // 2), interpolation=cv2.INTER_AREA)
        P = cv2.resize(P, (l // 2, h // 2), interpolation=cv2.INTER_AREA)
    est = I / np.maximum(P, 1e-6)[..., None]
    est[P <= 1e-6] = I.sum((0, 1)) / max(P.sum(), 1e-6)
    for I, P in reversed(niveis):
        h, l = P.shape
        cima = cv2.resize(est, (l, h), interpolation=cv2.INTER_LINEAR)
        aqui = I / np.maximum(P, 1e-6)[..., None]
        k = np.clip(P * 4, 0, 1)[..., None]
        est = aqui * k + cima * (1 - k)
    return est


def preencher_linhas(img, w):
    """completa onde w=0 ligando, em cada linha, o último valor conhecido à esquerda e o primeiro à direita.
    No gramado a luz muda com a distância (a altura na imagem); o push-pull em 2D puxava o muro escuro para o meio."""
    out, xs = img.copy(), np.arange(w.shape[1])
    for y in range(w.shape[0]):
        ok = w[y] > 0.5
        if ok.all() or not ok.any(): continue
        for c in range(img.shape[2]):
            out[y, ~ok, c] = np.interp(xs[~ok], xs[ok], img[y, ok, c])
    return out


def mascara(alfa, W, H):
    """onde o cão do último quadro está (com folga), mais a sombra sob as patas e os vãos do corpo."""
    a = np.asarray(Image.open(alfa).convert("L").resize((W, H)), np.float32) / 255
    m = cv2.dilate((a > 0.03).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61)))
    cv2.ellipse(m, (int(W * 504 / 1024), int(H * 1360 / 1536)), (350, 100), 0, 0, 360, 1, -1)
    # fecha os vãos (entre as patas, sob o rabo): ali o gramado do último quadro está na sombra do cão
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (121, 121)))
    fundo = m.copy()
    cv2.floodFill(fundo, None, (0, 0), 2)
    m[fundo == 0] = 1
    return m


def com_sombra(R, u, p, ml):
    """junta à área do cão a sombra que ele faz no gramado: onde o último quadro está bem mais escuro que o 1º
    (mesma vista, sem o cão perto), descontada a mudança geral de luz, e colado ao cão."""
    lum = lambda x: cv2.GaussianBlur(x @ np.float32([0.299, 0.587, 0.114]), (0, 0), 12)
    r = lum(u) / np.maximum(lum(p), 1e-3)
    base = (R == 0) & (ml == 0); base[: R.shape[0] * 2 // 3] = False
    cand = (r / np.median(r[base]) < 0.75) & (R == 0)
    _, rot = cv2.connectedComponents((cand | (R > 0)).astype(np.uint8))
    s = np.isin(rot, np.unique(rot[R > 0])) & cand
    s = cv2.dilate(s.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (51, 51)))
    return cv2.morphologyEx(np.maximum(R, s), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61)))


def lama_local(img, m):
    """LaMa só em volta do buraco, num recorte de ~512 px (quase sem reduzir a imagem)."""
    import onnxruntime as ort
    H, W = m.shape
    ys, xs = np.where(m > 0)
    lado = int(min(max(512, 1.7 * max(np.ptp(ys), np.ptp(xs))), H, W))
    y0 = int(np.clip((ys.min() + ys.max()) // 2 - lado // 2, 0, H - lado))
    x0 = int(np.clip((xs.min() + xs.max()) // 2 - lado // 2, 0, W - lado))
    rec, mr = img[y0:y0 + lado, x0:x0 + lado], m[y0:y0 + lado, x0:x0 + lado].astype(np.float32)
    x = cv2.resize(rec, (512, 512), interpolation=cv2.INTER_AREA)
    mk = (cv2.resize(mr, (512, 512), interpolation=cv2.INTER_AREA) > 0.01).astype(np.float32)
    s = ort.InferenceSession(LAMA, providers=["CPUExecutionProvider"])
    out = s.run(None, {"image": (x * (1 - mk[..., None])).transpose(2, 0, 1)[None].astype(np.float32),
                       "mask": mk[None, None]})[0][0].transpose(1, 2, 0) / 255
    out = cv2.resize(np.clip(out, 0, 1).astype(np.float32), (lado, lado), interpolation=cv2.INTER_CUBIC)
    w = cv2.GaussianBlur(mr, (0, 0), 3)[..., None]
    r = img.copy()
    r[y0:y0 + lado, x0:x0 + lado] = rec * (1 - w) + out * w
    return r


def clonar(img, m, y0):
    """troca o buraco (abaixo de y0, no gramado) por grama de verdade das mesmas linhas, deslocada para o lado:
    mesma distância da câmera, então mesmo desfoque e mesma perspectiva (o LaMa ali deixava uma faixa lisa)."""
    H, W = m.shape
    alvo = m.copy(); alvo[:y0] = 0
    if not alvo.any(): return img
    anel = (cv2.dilate(alvo, np.ones((31, 31), np.uint8)) - alvo) > 0
    xs = np.where(alvo.any(0))[0]
    melhor, dxm = None, None
    for dx in list(range(-420, -239, 15)) + list(range(240, 421, 15)):
        if xs.min() + dx < 0 or xs.max() + dx >= W: continue
        if (np.roll(m, -dx, axis=1)[alvo > 0] > 0).any(): continue
        d = ((np.roll(img, -dx, axis=1) - img) ** 2).sum(2)[anel].mean()
        if melhor is None or d < melhor: melhor, dxm = d, dx
    if dxm is None: return img
    w = cv2.GaussianBlur(alvo.astype(np.float32), (0, 0), 5)[..., None]
    return img * (1 - w) + np.roll(img, -dxm, axis=1) * w


def desfocar_como(p, u, fora):
    """dá a cada linha de p o desfoque que iguala a energia de detalhe de u (medida onde fora=1).
    Num quintal visto de frente, a distância (e o desfoque) muda com a altura na imagem."""
    sig = np.array([0, 0.6, 1.2, 1.8, 2.5, 3.3, 4.2, 5.2, 6.5, 8, 10, 12.5, 15.5])
    k = np.exp(-0.5 * (np.arange(-36, 37) / 12) ** 2); k /= k.sum()
    w = fora.astype(np.float32)

    def perfil(x):
        l = x @ np.float32([0.299, 0.587, 0.114])
        d = l - cv2.GaussianBlur(l, (0, 0), 4)
        num, den = np.convolve((d * d * w).sum(1), k, "same"), np.convolve(w.sum(1), k, "same")
        return num / np.maximum(den, 1)

    pilha = [p if s == 0 else cv2.GaussianBlur(p, (0, 0), s) for s in sig]
    eu, ep = perfil(u), np.stack([perfil(q) for q in pilha])
    H, n = p.shape[0], len(sig)
    idx = np.zeros(H)
    for y in range(H):
        e = np.minimum.accumulate(ep[:, y])
        if eu[y] >= e[0]: continue
        if eu[y] <= e[-1]: idx[y] = n - 1; continue
        j = min(int(np.where(e >= eu[y])[0].max()), n - 2)
        idx[y] = j + np.clip((e[j] - eu[y]) / max(e[j] - e[j + 1], 1e-12), 0, 1)
    idx = np.convolve(np.pad(idx, 40, mode="edge"), k, "same")[40:-40]
    i0 = np.floor(idx).astype(int); i1 = np.minimum(i0 + 1, n - 1); f = (idx - i0)[:, None]
    out = np.empty_like(p)
    for y in range(H):
        out[y] = pilha[i0[y]][y] * (1 - f[y]) + pilha[i1[y]][y] * f[y]
    return out, np.interp(idx, np.arange(n), sig)


def fazer(primeiro, ultimo, alfa, saida, longe=None):
    p = np.asarray(Image.open(primeiro).convert("RGB"), np.float32) / 255
    u = np.asarray(Image.open(ultimo).convert("RGB"), np.float32) / 255
    H, W = u.shape[:2]
    if longe:
        ml = np.asarray(Image.open(longe).convert("L").resize((W, H)), np.float32) / 255 > 0.05
    else:
        import recorte
        ml = recorte.birefnet((p * 255).round().astype(np.uint8)) > 0.05
    # o filhote de longe e a sombra dele (um pouco abaixo das patas)
    ml = cv2.dilate(ml.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
    ml = np.maximum.reduce([ml, np.roll(ml, 18, axis=0), np.roll(ml, 36, axis=0)])
    # gramado: grama de verdade das mesmas linhas; muro e base do muro: LaMa, já com o gramado limpo embaixo
    p = clonar(p, ml, GRAMA)
    mm = ml.copy(); mm[GRAMA:] = 0
    if mm.any(): p = lama_local(p, mm)

    R = com_sombra(mascara(alfa, W, H), u, p, ml)
    fora = (R == 0) & (ml == 0)
    pb, sig = desfocar_como(p, u, fora)

    w = fora.astype(np.float32)
    def media(x, s):
        return cv2.GaussianBlur(x * w[..., None], (0, 0), s) / np.maximum(cv2.GaussianBlur(w, (0, 0), s), 1e-4)[..., None]
    def confia(s): return (cv2.GaussianBlur(w, (0, 0), s) > 0.35).astype(np.float32)
    # muro e vasos: só a razão de luz medida em volta (a forma das coisas fica como no 1º quadro)
    razao = cv2.GaussianBlur(preencher(media(u, 40) / np.maximum(media(pb, 40), 1e-3), confia(40)), (0, 0), 24)
    muro = pb * razao
    # gramado: a luz de dentro vira a do entorno, então nenhuma mancha escura (sombra, moita) fica onde ele sentou
    alvo = cv2.GaussianBlur(preencher_linhas(media(u, 28), confia(28)), (0, 0), sigmaX=14, sigmaY=20)
    grama = pb * alvo / np.maximum(cv2.GaussianBlur(pb, (0, 0), 28), 1e-3)
    wy = np.clip((np.arange(H) - 700) / 90, 0, 1)[:, None, None]
    dentro = np.clip(muro * (1 - wy) + grama * wy, 0, 1)

    mf = cv2.GaussianBlur(R.astype(np.float32), (0, 0), 7)[..., None]
    out = u * (1 - mf) + dentro * mf
    Image.fromarray((np.clip(out, 0, 1) * 255).round().astype(np.uint8)).save(saida)
    print("ok", saida, "desfoque por linha:", " ".join(f"{y}:{sig[y]:.1f}" for y in range(0, H, 128)))
    return out


if __name__ == "__main__":
    fazer(*sys.argv[1:6])
