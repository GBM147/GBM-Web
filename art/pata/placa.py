"""Quintal vazio (a cena do cartão depois que o Paçoca pula para fora): o último quadro sem o cão.
Muro e vasos: LaMa (Apache-2.0, modelo ONNX em PATA_LAMA). Gramado: colcha de retalhos de grama de verdade da
mesma faixa de profundidade, com a luz do entorno (o LaMa deixava uma mancha escura no lugar do cão).

uso: python3 placa.py ULTIMO.png ALFA.png SAIDA.png
"""
import os, sys
import numpy as np, cv2
from PIL import Image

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


def mascara(alfa, W, H):
    a = np.asarray(Image.open(alfa).convert("L").resize((W, H)), np.float32) / 255
    m = cv2.dilate((a > 0.03).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61)))
    cv2.ellipse(m, (int(W * 504 / 1024), int(H * 1355 / 1536)), (320, 85), 0, 0, 360, 1, -1)  # sombra sob as patas
    return m


def lama(u, m):
    import onnxruntime as ort
    H, W = u.shape[:2]
    ys, xs = np.where(m > 0)
    L = 1180
    cy, cx = (ys.min() + ys.max()) // 2, (xs.min() + xs.max()) // 2
    y0, x0 = int(np.clip(cy - L // 2, 0, H - L)), cx - L // 2
    pad = max(0, -x0, x0 + L - W)
    up = cv2.copyMakeBorder(u, 0, 0, pad, pad, cv2.BORDER_REFLECT)
    mp = cv2.copyMakeBorder(m, 0, 0, pad, pad, cv2.BORDER_CONSTANT, value=0)
    crop, mc = up[y0:y0 + L, x0 + pad:x0 + pad + L], mp[y0:y0 + L, x0 + pad:x0 + pad + L]
    img = cv2.resize(crop, (512, 512), interpolation=cv2.INTER_AREA)
    mk = (cv2.resize(mc.astype(np.float32), (512, 512), interpolation=cv2.INTER_AREA) > 0.01).astype(np.float32)
    s = ort.InferenceSession(LAMA, providers=["CPUExecutionProvider"])
    out = s.run(None, {"image": (img * (1 - mk[..., None])).transpose(2, 0, 1)[None].astype(np.float32),
                       "mask": mk[None, None]})[0][0].transpose(1, 2, 0) / 255
    grande = cv2.resize(out, (L, L), interpolation=cv2.INTER_CUBIC)
    r = u.copy()
    gx0, gx1 = max(x0, 0), min(x0 + L, W)
    r[y0:y0 + L, gx0:gx1] = grande[:, gx0 - x0:gx1 - x0]
    return r


def fazer(ultimo, alfa, saida):
    u = np.asarray(Image.open(ultimo).convert("RGB"), np.float32) / 255
    H, W = u.shape[:2]
    m = mascara(alfa, W, H)
    lm = lama(u, m)
    GRAMA = 600                       # abaixo daqui é gramado
    rng = np.random.default_rng(147)
    B, P = 40, 30                     # retalho e passo (sobreposição de 10)
    livre = (m == 0)
    integ = np.pad(m.astype(np.int64).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    def limpo(x, y): return integ[y + B, x + B] - integ[y, x + B] - integ[y + B, x] + integ[y, x] == 0
    col = u.copy()
    feito = livre.copy()
    ys, xs = np.where(m[GRAMA:] > 0); ys = ys + GRAMA
    for by in range(max(GRAMA, ys.min() - P), min(H - B, ys.max()) + 1, P):
        for bx in range(max(0, xs.min() - P), min(W - B, xs.max()) + 1, P):
            buraco = m[by:by + B, bx:bx + B] > 0
            if not buraco.any(): continue
            conhecido = feito[by:by + B, bx:bx + B]
            alvo = col[by:by + B, bx:bx + B]
            cands = []
            for _ in range(400):
                sy = int(np.clip(by + rng.integers(-45, 46), GRAMA, H - B)); sx = int(rng.integers(0, W - B))
                if limpo(sx, sy): cands.append((sx, sy))
                if len(cands) >= 120: break
            blocos = np.stack([u[sy:sy + B, sx:sx + B] for sx, sy in cands])
            k = conhecido[None, ..., None].astype(np.float32)
            ssd = (((blocos - alvo[None]) ** 2) * k).sum((1, 2, 3)) / max(k.sum(), 1)
            melhor = blocos[rng.choice(np.argsort(ssd)[:4])]
            # costura suave: onde já havia pixel, mistura com rampa; onde era buraco vazio, cola direto
            rampa = np.minimum.outer(np.minimum(np.arange(B), np.arange(B)[::-1]), np.minimum(np.arange(B), np.arange(B)[::-1]))
            w = np.clip(rampa / 6, 0, 1)[..., None]
            novo = np.where(conhecido[..., None], alvo * (1 - w) + melhor * w, melhor)
            col[by:by + B, bx:bx + B] = np.where(buraco[..., None], novo, alvo)
            feito[by:by + B, bx:bx + B] |= buraco
    # luz: a baixa frequência do gramado vem do entorno de verdade (sem manchas)
    base = cv2.GaussianBlur(preencher(u, livre.astype(np.float32)), (0, 0), 25)
    col = col - cv2.GaussianBlur(col, (0, 0), 25) + base
    wy = np.clip((np.arange(H) - GRAMA) / 60, 0, 1)[:, None, None]
    fill = lm * (1 - wy) + col * wy
    mf = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 5)[..., None]
    out = u * (1 - mf) + fill * mf
    Image.fromarray((np.clip(out, 0, 1) * 255).round().astype(np.uint8)).save(saida)
    print("ok", saida)


if __name__ == "__main__":
    fazer(*sys.argv[1:4])
