#!/usr/bin/env python3
"""Vetoriza desenhos chapados (gerados com local.py) em SVG leve, separado por papel de cor.

Cão (vira public/pata/caes/<TIPO>.svg e a entrada do tipo em caes.json):
  python3 art/pata/vetor.py cao ENTRADA.png M-curto [--partes art/pata/partes.json] [--previa previa.png]

Cena da jornada (vira public/pata/cenas/<ID>.svg, 1000 x 1000):
  python3 art/pata/vetor.py cena ENTRADA.png banho [--previa previa.png]

O cão precisa estar sobre fundo liso de cor bem diferente da dele (o estilo pede azul-claro).
Cada forma ganha um papel (pelo, sombra, claro, língua, tinta, olho, brilho) e o site pinta
cada papel com uma variável CSS: é assim que a pelagem muda sem desenho novo.
Cabeça, orelhas, rabo, pescoço e laço vêm de art/pata/partes.json, em pixels da imagem de entrada;
sem isso, o script chuta uma cabeça pela altura dos olhos e não recorta o rabo.
"""
import argparse
import json
import math
import os
import re
import sys

import cv2
import numpy as np
import vtracer

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CAES = os.path.join(RAIZ, "public", "pata", "caes")
CENAS = os.path.join(RAIZ, "public", "pata", "cenas")
PARTES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "partes.json")

# papéis do cão: nome, cor pedida no prompt, preenchimento no site (de baixo para cima)
PAPEIS = [
    ("pelo", "#d57a2b"),
    ("sombra", "#a9581c"),
    ("cinza", "#9a9290"),
    ("claro", "#f6e6cf"),
    ("lingua", "#e0877a"),
    ("tinta", "#2a1f35"),
    ("branco", "#ffffff"),
]
PREENCHE = {
    "sombra": "var(--pelo-sombra)",
    "cinza": "var(--pelo-cinza)",
    "claro": "var(--pelo-claro)",
    "lingua": "var(--lingua)",
    "tinta": "var(--tinta)",
}
# cores das cenas (literais: a cena entra no site como <image>, sem variáveis)
CORES_CENA = ["#f2ebdf", "#f6e6cf", "#e3d6c1", "#d57a2b", "#a9581c", "#2a1f35"]


def rgb(h):
    h = h.lstrip("#")
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def lab(img_rgb):
    return cv2.cvtColor(img_rgb.astype(np.float32) / 255.0, cv2.COLOR_RGB2LAB)


def lab_cor(h):
    return lab(np.array([[rgb(h)]], np.uint8))[0, 0]


def ler(caminho):
    bgr = cv2.imread(caminho, cv2.IMREAD_COLOR)
    if bgr is None:
        sys.exit(f"não abri {caminho}")
    return cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)


def quantizar(lab_px, refs, k=10, nomes=None):
    """k-means nas cores reais da imagem; cada grupo vai para a referência mais perto.
    refs: lista de (cor, destino). A mesma saída pode ter várias cores de referência (--mapa)."""
    px = lab_px.reshape(-1, 3).astype(np.float32)
    k = min(k, len(px))
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 40, 0.3)
    cv2.setRNGSeed(147)
    _, rotulo, centros = cv2.kmeans(px, k, None, crit, 3, cv2.KMEANS_PP_CENTERS)
    ref = np.array([lab_cor(c) for c, _ in refs])
    perto = np.argmin(np.linalg.norm(centros[:, None, :] - ref[None, :, :], axis=2), axis=1)
    destino = np.array([refs[i][1] for i in perto])
    if nomes:
        conta = np.bincount(rotulo.ravel(), minlength=k)
        for c, d, n in sorted(zip(centros, destino, conta), key=lambda t: -t[2]):
            r, g, b = (cv2.cvtColor(np.array([[c]], np.float32), cv2.COLOR_LAB2RGB)[0, 0] * 255).clip(0, 255).astype(int)
            print(f"  #{r:02x}{g:02x}{b:02x} → {nomes[d]} ({n} px)")
    return destino[rotulo.ravel()]


def moda(L, n, k=3, passos=2):
    for _ in range(passos):
        votos = np.stack([cv2.blur((L == i).astype(np.float32), (k, k)) for i in range(n)], -1)
        L = votos.argmax(-1).astype(np.uint8)
    return L


def limpar(L, n, minimo, protege=()):
    """Some com manchinhas: cada pedaço pequeno vira a cor que mais o cerca."""
    for i in range(n):
        lim = 10 if i in protege else minimo
        num, comp, est, _ = cv2.connectedComponentsWithStats((L == i).astype(np.uint8), connectivity=4)
        for c in range(1, num):
            x, y, w, h, a = est[c]
            if a >= lim:
                continue
            y0, y1, x0, x1 = max(y - 2, 0), min(y + h + 2, L.shape[0]), max(x - 2, 0), min(x + w + 2, L.shape[1])
            m = comp[y0:y1, x0:x1] == c
            anel = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & ~m
            viz = L[y0:y1, x0:x1][anel]
            viz = viz[viz != i]
            if viz.size:
                L[y0:y1, x0:x1][m] = np.bincount(viz).argmax()
    return L


def encher(m):
    """Preenche os buracos de uma máscara."""
    m8 = m.astype(np.uint8)
    cont, _ = cv2.findContours(m8, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cheio = np.zeros_like(m8)
    cv2.drawContours(cheio, cont, -1, 1, -1)
    return cheio.astype(bool)


def encher_acima(m, acima):
    """Preenche só os buracos ocupados por camadas de cima (o nariz dentro do focinho, por exemplo)."""
    buracos = encher(m) & ~m
    num, comp = cv2.connectedComponents(buracos.astype(np.uint8), connectivity=4)
    saida = m.copy()
    for c in range(1, num):
        b = comp == c
        if acima[b].mean() > 0.9:
            saida |= b
    return saida


def tracar(m, folga=1):
    """Máscara → caminho SVG (vtracer, modo spline)."""
    if folga:
        m = cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * folga + 1, 2 * folga + 1))).astype(bool)
    if not m.any():
        return ""
    img = np.where(m, 0, 255).astype(np.uint8)
    img = cv2.copyMakeBorder(img, 2, 2, 2, 2, cv2.BORDER_CONSTANT, value=255)
    ok, buf = cv2.imencode(".png", img)
    c = vtracer.Config.bw()
    c.mode = "spline"
    c.path_precision = 1
    c.filter_speckle = 4
    c.corner_threshold = 60
    c.length_threshold = 4.0
    c.splice_threshold = 45
    svg = c.convert_bytes(buf.tobytes())
    partes = []
    for d, t in re.findall(r'<path d="([^"]+)"[^>]*?(?:transform="translate\(([^)]*)\)")?[^>]*/>', svg):
        dx, dy = (float(v) for v in re.split(r"[ ,]+", t.strip())) if t else (0.0, 0.0)
        partes.append(mover(d, dx - 2, dy - 2))
    return "".join(partes)


def mover(d, dx, dy):
    """Desloca os comandos absolutos de um caminho (os relativos não mudam)."""
    if not dx and not dy:
        return d
    saida, cmd, nums = [], None, []

    def fecha():
        if cmd is None:
            return
        v = nums[:]
        if cmd in "MLCSQT":
            v = [x + (dx if i % 2 == 0 else dy) for i, x in enumerate(v)]
        elif cmd == "H":
            v = [x + dx for x in v]
        elif cmd == "V":
            v = [x + dy for x in v]
        elif cmd == "A":
            v = [x + (dx if i % 7 == 5 else dy if i % 7 == 6 else 0) for i, x in enumerate(v)]
        saida.append(cmd + ",".join(f"{x:.1f}".rstrip("0").rstrip(".") for x in v))

    for tok in re.findall(r"[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?", d):
        if tok.isalpha():
            fecha()
            cmd, nums = tok, []
        else:
            nums.append(float(tok))
    fecha()
    return "".join(saida)


def suave(pts):
    """Pontos de um contorno fechado → curva suave (Catmull-Rom em Bézier)."""
    n = len(pts)
    d = f"M{pts[0][0]:.0f} {pts[0][1]:.0f}"
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f"C{c1[0]:.0f} {c1[1]:.0f} {c2[0]:.0f} {c2[1]:.0f} {p2[0]:.0f} {p2[1]:.0f}"
    return d + "Z"


def mancha(cx, cy, r, rng, achata=0.85):
    ang = np.linspace(0, 2 * math.pi, 9, endpoint=False) + rng.uniform(0, 0.7)
    raio = r * rng.uniform(0.72, 1.12, len(ang))
    return suave([(cx + R * math.cos(a), cy + R * math.sin(a) * achata) for a, R in zip(ang, raio)])


def olhos_de(L, idx, caixa):
    """Os dois olhos: pedaços de tinta parecidos, lado a lado, na metade de cima."""
    x0, y0, W, H = caixa
    area = W * H
    tinta = L == idx["tinta"]
    num, comp, est, cen = cv2.connectedComponentsWithStats(tinta.astype(np.uint8), connectivity=8)
    cands, brilhos = [], {}
    fundo = L == 0
    for c in range(1, num):
        x, y, w, h, a = est[c]
        if not (area * 0.0004 < a < area * 0.03):
            continue
        if not (0.4 < h / w < 2.4) or a / (w * h) < 0.45:
            continue
        if (cen[c][1] - y0) / H > 0.5:
            continue
        sub = (slice(max(y - 3, 0), y + h + 3), slice(max(x - 3, 0), x + w + 3))
        m = comp[sub] == c
        borda = cv2.dilate(m.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
        if (borda & fundo[sub]).any():
            continue  # encosta no fundo: é orelha ou contorno, não olho
        brilhos[c] = int((encher(m) & ~m).sum())  # o pontinho de brilho é um furo dentro do olho
        cands.append(c)
    com_brilho = [c for c in cands if brilhos[c]]
    if len(com_brilho) >= 2:
        cands = com_brilho  # olho de verdade tem o pontinho de brilho (às vezes um deles some na redução de cores)
    melhor, nota = None, 1e9
    for i in cands:
        for j in cands:
            if j <= i:
                continue
            ai, aj = est[i][4], est[j][4]
            dx = abs(cen[i][0] - cen[j][0])
            if dx < W * 0.06 or dx > W * 0.6:
                continue
            n = abs(ai - aj) / max(ai, aj) + 4 * abs(cen[i][1] - cen[j][1]) / H
            if n < nota:
                melhor, nota = (i, j), n
    if not melhor or nota > 0.9:
        return []
    saida = []
    for c in sorted(melhor, key=lambda c: cen[c][0]):
        m = encher(comp == c)
        saida.append({"mascara": m, "centro": cen[c].tolist(), "raio": math.sqrt(est[c][4] / math.pi)})
    return saida


def poligono(pts, ox, oy):
    return "M" + "L".join(f"{x - ox:.0f} {y - oy:.0f}" for x, y in pts) + "Z"


def cao(args):
    img = ler(args.entrada)
    Lb = lab(img)
    borda = np.concatenate([Lb[:10].reshape(-1, 3), Lb[-10:].reshape(-1, 3), Lb[:, :10].reshape(-1, 3), Lb[:, -10:].reshape(-1, 3)])
    fundo = np.median(borda, axis=0)
    frente = np.linalg.norm(Lb - fundo, axis=2) > args.limiar
    frente = cv2.morphologyEx(frente.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    num, comp, est, _ = cv2.connectedComponentsWithStats(frente, connectivity=8)
    if num < 2:
        sys.exit("não achei o cão: fundo e desenho parecidos demais")
    maior = est[1:, 4].max()
    frente = np.isin(comp, [c for c in range(1, num) if est[c][4] > maior * 0.02])

    nomes = [p for p, _ in PAPEIS]
    idx = {p: i + 1 for i, p in enumerate(nomes)}
    L = np.zeros(frente.shape, np.uint8)
    refs = [(c, i) for i, (_, c) in enumerate(PAPEIS)]
    # cores extras por papel: as guardadas em partes.json ("mapa") e as do --mapa
    partes = json.load(open(args.partes)).get(args.tipo, {}) if os.path.exists(args.partes) else {}
    for par in filter(None, ",".join(filter(None, [partes.get("mapa"), args.mapa])).split(",")):
        cor, papel = par.split("=")
        refs.append((cor.strip(), nomes.index(papel.strip())))
    L[frente] = quantizar(Lb[frente], refs, nomes=nomes) + 1
    n = len(nomes) + 1
    L = moda(L, n)
    ys, xs = np.nonzero(L)
    caixa = (xs.min(), ys.min(), xs.max() - xs.min() + 1, ys.max() - ys.min() + 1)
    area = int((L > 0).sum())
    L = limpar(L, n, max(30, int(area * 0.00012)), protege=(idx["branco"],))

    # retoques à mão para defeitos da IA (partes.json → "pintar": papel "fundo" apaga;
    # os outros papéis só repintam o que já é cão, a não ser com "cobrir": true, que também cobre o fundo;
    # com "de", só repintam o que hoje é daquele papel)
    for retoque in partes.get("pintar", []):
        m = np.zeros(L.shape, np.uint8)
        cv2.fillPoly(m, [np.array(retoque["poligono"], np.int32)], 1)
        m = m.astype(bool)
        if retoque["papel"] != "fundo" and not retoque.get("cobrir"):
            m &= L > 0
        if retoque.get("de"):  # só troca o que hoje é deste papel, ex.: "de": "tinta"
            m &= L == idx[retoque["de"]]
        L[m] = 0 if retoque["papel"] == "fundo" else idx[retoque["papel"]]
    if partes.get("pintar"):
        L = moda(L, n, passos=1)

    silhueta = L > 0
    # os buracos pequenos dentro do cão são sujeira; os grandes (entre as patas) ficam
    buracos = encher(silhueta) & ~silhueta
    nb, cb, eb, _ = cv2.connectedComponentsWithStats(buracos.astype(np.uint8), connectivity=4)
    for c in range(1, nb):
        if eb[c][4] < area * 0.002:
            silhueta[cb == c] = True
            L[cb == c] = idx["pelo"]

    olhos = olhos_de(L, idx, caixa)
    if partes.get("olhos"):  # olhos marcados à mão, [[x, y, raio], ...]: para olho que encosta em outra mancha escura
        olhos = []
        for x, y, r in partes["olhos"]:
            disco = np.zeros(L.shape, np.uint8)
            cv2.circle(disco, (round(x), round(y)), round(r), 1, -1)
            olhos.append({"mascara": encher(disco.astype(bool) & (L == idx["tinta"])), "centro": [x, y], "raio": r})
    # olho sem brilho ganha o do outro, na mesma posição relativa ao centro
    if len(olhos) == 2:
        furos = [o["mascara"] & (L != idx["tinta"]) for o in olhos]
        for de, para in ((0, 1), (1, 0)):
            if furos[de].any() and not furos[para].any():
                dx = round(olhos[para]["centro"][0] - olhos[de]["centro"][0])
                dy = round(olhos[para]["centro"][1] - olhos[de]["centro"][1])
                copia = np.roll(np.roll(furos[de], dy, axis=0), dx, axis=1) & olhos[para]["mascara"]
                L[copia] = idx["branco"]
    no_olho = np.zeros_like(silhueta)
    for o in olhos:
        no_olho |= o["mascara"]
    branco = L == idx["branco"]
    brilho = no_olho & (L != idx["tinta"])
    L[branco & ~no_olho] = idx["claro"]

    # embaixo de cada olho vai a cor que o cerca, para a piscada não abrir buraco
    for o in olhos:
        anel = cv2.dilate(o["mascara"].astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool) & ~o["mascara"]
        viz = L[anel]
        viz = viz[(viz != idx["tinta"]) & (viz != 0) & (viz != idx["branco"])]
        o["baixo"] = int(np.bincount(viz).argmax()) if viz.size else idx["pelo"]

    # recorte: margem em volta do cão
    mg = 24
    ox, oy = max(caixa[0] - mg, 0), max(caixa[1] - mg, 0)
    fx, fy = min(caixa[0] + caixa[2] + mg, L.shape[1]), min(caixa[1] + caixa[3] + mg, L.shape[0])
    corta = lambda m: m[oy:fy, ox:fx]
    W, H = fx - ox, fy - oy

    camadas = ["sombra", "cinza", "claro", "lingua", "tinta"]
    mascaras = {}
    for k, p in enumerate(camadas):
        m = L == idx[p]
        for o in olhos:
            if o["baixo"] == idx[p]:
                m |= o["mascara"]
            if p == "tinta":
                m &= ~o["mascara"]
        acima = np.isin(L, [idx[q] for q in camadas[k + 1:]] + [idx["branco"]]) | no_olho
        mascaras[p] = encher_acima(m, acima)

    base = tracar(corta(silhueta), folga=0)
    linhas = [f'<path id="cao-base" class="r-base" d="{base}" style="fill:var(--pelo);stroke:var(--contorno);stroke-width:6;stroke-linejoin:round"/>',
              '<g class="r-recorte" clip-path="url(#cao-silhueta)">']
    for p in camadas:
        d = tracar(corta(mascaras[p]), folga=1)
        if d:
            linhas.append(f'<path class="r-{p}" d="{d}" style="fill:{PREENCHE[p]}" fill-rule="evenodd"/>')
    for o in olhos:
        d = tracar(corta(o["mascara"] & ~brilho), folga=1)
        b = tracar(corta(brilho & o["mascara"]), folga=0)
        dentro = f'<path class="r-brilho" d="{b}" style="fill:var(--papel-3)"/>' if b else ""
        linhas.append(f'<g class="r-olho" style="fill:var(--tinta)"><path d="{d}" fill-rule="evenodd"/>{dentro}</g>')
    linhas.append("</g>")
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">' + "".join(linhas) + "</svg>\n"
    os.makedirs(CAES, exist_ok=True)
    destino = os.path.join(CAES, f"{args.tipo}.svg")
    open(destino, "w").write(svg)

    # partes que se mexem
    cx_olhos = np.mean([o["centro"][0] for o in olhos]) if olhos else caixa[0] + caixa[2] / 2
    cy_olhos = np.mean([o["centro"][1] for o in olhos]) if olhos else caixa[1] + caixa[3] * 0.25
    vao = abs(olhos[1]["centro"][0] - olhos[0]["centro"][0]) if len(olhos) == 2 else caixa[2] * 0.2
    pescoco_y = partes.get("pivo_cabeca", [0, cy_olhos + vao * 1.5])[1]
    cabeca = partes.get("cabeca") or [[ox - 40, oy - 40], [fx + 40, oy - 40], [fx + 40, pescoco_y], [ox - 40, pescoco_y]]
    pivo = partes.get("pivo_cabeca") or [cx_olhos, pescoco_y]
    meta = {
        "viewBox": [0, 0, W, H],
        "cabeca": {"poligono": poligono(cabeca, ox, oy), "pivo": [round(pivo[0] - ox), round(pivo[1] - oy)]},
    }
    if partes.get("rabo"):
        pr = partes["pivo_rabo"]
        meta["rabo"] = {"poligono": poligono(partes["rabo"], ox, oy), "pivo": [round(pr[0] - ox), round(pr[1] - oy)]}
        # giro do abano em graus [mín, máx]; base: elipse de pelo atrás da emenda, para o rabo não descolar
        if partes.get("giro_rabo"):
            meta["rabo"]["giro"] = partes["giro_rabo"]
        if partes.get("base_rabo"):
            cx, cy, rx, ry, *papel = partes["base_rabo"]
            meta["rabo"]["base"] = [round(cx - ox), round(cy - oy), rx, ry] + papel
        # dobra: o meio do rabo, onde a ponta se solta e segue a base com atraso (mola)
        if partes.get("dobra_rabo"):
            meta["rabo"]["dobra"] = [round(partes["dobra_rabo"][0] - ox), round(partes["dobra_rabo"][1] - oy)]
    # orelhas: [esquerda, direita], cada uma com polígono, pivô na raiz e "base" (o pelo que aparece embaixo
    # quando ela mexe); "caida" escolhe a mola (orelha caída balança mais; em pé, só treme)
    if partes.get("orelhas"):
        meta["orelhas"] = [{
            "poligono": poligono(o["poligono"], ox, oy),
            "pivo": [round(o["pivo"][0] - ox), round(o["pivo"][1] - oy)],
            "base": poligono(o["base"], ox, oy),
            "papel": o.get("papel", "sombra"),
            "caida": bool(o.get("caida", True)),
        } for o in partes["orelhas"]]
    # patas da frente: [esquerda, direita], do cotovelo ao chão; pivô no meio do corte de cima e "pe" no meio do pulso
    # (ali o pé se separa do antebraço: quando a pata vem para a frente, o antebraço encurta e o pé fica do tamanho dele)
    if partes.get("patas"):
        meta["patas"] = [{
            "poligono": poligono(p["poligono"], ox, oy),
            "pivo": [round(p["pivo"][0] - ox), round(p["pivo"][1] - oy)],
            "pe": [round(p["pe"][0] - ox), round(p["pe"][1] - oy)],
        } for p in partes["patas"]]
    if partes.get("pescoco"):
        cx, cy, rx, ry, *papel = partes["pescoco"]
        meta["pescoco"] = [round(cx - ox), round(cy - oy), rx, ry] + papel
    else:
        linha = silhueta[int(pivo[1])]
        xs_l = np.nonzero(linha)[0]
        largura = (xs_l.max() - xs_l.min()) if xs_l.size else caixa[2] * 0.3
        meta["pescoco"] = [round(pivo[0] - ox), round(pivo[1] - oy), round(largura * 0.32), round(vao * 0.35)]
    lx, ly, lr, le = partes.get("laco", [pivo[0], pivo[1] + vao * 0.25, 0, round(vao / 60, 2)])
    meta["laco"] = [round(lx - ox), round(ly - oy), lr, le]
    rng = np.random.default_rng(147)
    manchas = []
    if olhos:
        o = olhos[0]
        manchas.append(mancha(o["centro"][0] - ox - o["raio"] * 0.4, o["centro"][1] - oy - o["raio"] * 0.3, o["raio"] * 2.6, rng))
    manchas.append(mancha(caixa[0] + caixa[2] * 0.72 - ox, caixa[1] + caixa[3] * 0.66 - oy, caixa[2] * 0.17, rng))
    manchas.append(mancha(caixa[0] + caixa[2] * 0.3 - ox, caixa[1] + caixa[3] * 0.86 - oy, caixa[2] * 0.11, rng, 0.7))
    meta["manchas"] = manchas
    meta["olhos"] = len(olhos)

    jpath = os.path.join(CAES, "caes.json")
    dados = json.load(open(jpath)) if os.path.exists(jpath) else {"portes": {"P": 0.7, "M": 0.86, "G": 1}, "tipos": {}, "cenas": []}
    dados["tipos"][args.tipo] = meta
    gravar_json(jpath, dados)
    print(f"{destino}: {os.path.getsize(destino) // 1024} KB, {len(olhos)} olhos, {W}x{H}")

    if args.previa:
        cores = np.array([[0xa9, 0xd3, 0xea]] + [rgb(c) for _, c in PAPEIS], np.uint8)
        prev = cores[L].copy()
        prev[brilho] = (255, 0, 255)
        prev = cv2.cvtColor(prev, cv2.COLOR_RGB2BGR)
        cv2.polylines(prev, [np.array(cabeca, np.int32)], True, (0, 0, 255), 2)
        if partes.get("rabo"):
            cv2.polylines(prev, [np.array(partes["rabo"], np.int32)], True, (255, 0, 0), 2)
        for o in partes.get("orelhas", []):
            cv2.polylines(prev, [np.array(o["poligono"], np.int32)], True, (0, 160, 0), 2)
            cv2.circle(prev, (int(o["pivo"][0]), int(o["pivo"][1])), 5, (0, 160, 0), -1)
        cv2.circle(prev, (int(pivo[0]), int(pivo[1])), 6, (0, 0, 255), -1)
        cx, cy, rx, ry = meta["pescoco"][:4]
        cv2.ellipse(prev, (int(cx + ox), int(cy + oy)), (int(rx), int(ry)), 0, 0, 360, (0, 160, 0), 2)
        for o in olhos:
            cv2.circle(prev, (int(o["centro"][0]), int(o["centro"][1])), int(o["raio"] * 1.6), (0, 200, 0), 2)
        cv2.imwrite(args.previa, prev)


def cena(args):
    img = ler(args.entrada)
    img = cv2.resize(img, (1000, 1000), interpolation=cv2.INTER_AREA)
    Lb = lab(img)
    L = quantizar(Lb, CORES_CENA, k=12).reshape(1000, 1000).astype(np.uint8)
    n = len(CORES_CENA)
    L = moda(L, n)
    L = limpar(L, n, 40)
    # de baixo para cima: o papel é o fundo inteiro; depois do mais claro para o mais escuro
    ordem = sorted(range(1, n), key=lambda i: -lab_cor(CORES_CENA[i])[0])
    linhas = [f'<rect width="1000" height="1000" fill="{CORES_CENA[0]}"/>']
    for k, i in enumerate(ordem):
        m = L == i
        acima = np.isin(L, ordem[k + 1:])
        d = tracar(encher_acima(m, acima), folga=1)
        if d:
            linhas.append(f'<path d="{d}" fill="{CORES_CENA[i]}" fill-rule="evenodd"/>')
    svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">' + "".join(linhas) + "</svg>\n"
    os.makedirs(CENAS, exist_ok=True)
    destino = os.path.join(CENAS, f"{args.tipo}.svg")
    open(destino, "w").write(svg)
    print(f"{destino}: {os.path.getsize(destino) // 1024} KB")
    if args.previa:
        cores = np.array([rgb(c) for c in CORES_CENA], np.uint8)
        cv2.imwrite(args.previa, cv2.cvtColor(cores[L], cv2.COLOR_RGB2BGR))


def gravar_json(caminho, dados):
    texto = json.dumps(dados, ensure_ascii=False, separators=(",", ":"), default=lambda o: o.item())
    open(caminho, "w").write(texto + "\n")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("modo", choices=["cao", "cena"])
    ap.add_argument("entrada")
    ap.add_argument("tipo", help="M-curto, G-longo... ou o id da cena")
    ap.add_argument("--partes", default=PARTES)
    ap.add_argument("--previa")
    ap.add_argument("--limiar", type=float, default=16, help="distância de cor (Lab) para separar o cão do fundo")
    ap.add_argument("--mapa", help='cores extras por papel, ex.: "#6b3a2a=sombra,#4a2a3c=tinta"')
    args = ap.parse_args()
    (cao if args.modo == "cao" else cena)(args)


if __name__ == "__main__":
    main()
