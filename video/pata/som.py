"""Som da propaganda: encaixa a voz, acerta os tempos do roteiro e sintetiza trilha e efeitos.

Uso: python3 video/pata/som.py [pasta-das-falas]   (padrão: video/pata/voz)
     python3 video/pata/som.py --sem-voz            só trilha e efeitos, com o tempo de ler cada legenda
  Um arquivo por frase: recados-1, recados-2, site-1... (o id da cena no roteiro.json e o número da frase), em wav, mp3, m4a ou flac.
Grava os tempos em roteiro.json e o som completo em video/out/pata/som.wav.
Trilha e efeitos são feitos aqui, com matemática: nenhum som de terceiros.
"""
import json
import pathlib
import subprocess
import sys
from functools import lru_cache

import numpy as np

SR = 48000
AQUI = pathlib.Path(__file__).resolve().parent
SAIDA = AQUI.parent / "out" / "pata"
rng = np.random.default_rng(7)


def ler(arquivo):
    bruto = subprocess.run(["ffmpeg", "-v", "error", "-i", str(arquivo), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], check=True, capture_output=True).stdout
    return np.frombuffer(bruto, dtype=np.float32).copy()


def nivel(x, janela=0.02):
    n = int(SR * janela)
    k = len(x) // n
    return np.sqrt((x[: k * n].reshape(k, n) ** 2).mean(1) + 1e-12), n


def aparar(x):
    v, n = nivel(x)
    vivo = np.where(v > v.max() * 0.03)[0]
    return x[max(0, vivo[0] * n - int(0.03 * SR)): (vivo[-1] + 1) * n + int(0.06 * SR)]


def achar(pasta, nome):
    for fim in (".wav", ".mp3", ".m4a", ".flac"):
        if (pasta / f"{nome}{fim}").exists():
            return pasta / f"{nome}{fim}"
    raise SystemExit(f"falta a gravação {nome} em {pasta}")


# ---------- instrumentos ----------
def env(n, ataque, queda):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(ataque, 1e-4)) * np.exp(-t / queda)


def tamanho(n):
    """a próxima potência de dois: a transformada de Fourier fica rápida"""
    return 1 << int(np.ceil(np.log2(max(n, 2))))


def filtro(x, baixo, alto):
    n = tamanho(len(x))
    f = np.fft.rfftfreq(n, 1 / SR)
    m = 1 / (1 + (baixo / np.maximum(f, 1)) ** 4) / (1 + (f / alto) ** 4)
    return np.fft.irfft(np.fft.rfft(x, n) * m, n)[: len(x)]


def suave(x, segundos):
    """média móvel arredondada (convolução por Fourier)"""
    j = np.hanning(int(segundos * SR))
    n = tamanho(len(x) + len(j))
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(j / j.sum(), n), n)[len(j) // 2: len(j) // 2 + len(x)]


@lru_cache(None)
def corda(freq, dur, brilho=0.5):
    """pizzicato: corda dedilhada de Karplus-Strong"""
    n, p = int(SR * dur), int(SR / freq)
    b = filtro(rng.uniform(-1, 1, p * 4), 60, 1500 + 4500 * brilho)[:p]
    y = np.zeros(n)
    y[:p] = b
    for i in range(p, n, p):
        k = min(p, n - i)
        a = y[i - p: i - p + k]
        y[i: i + k] = 0.992 * (0.5 * a + 0.5 * np.roll(a, 1))
    y = y * env(n, 0.002, dur * 0.34)
    return y / (np.abs(y).max() + 1e-9)


@lru_cache(None)
def marimba(freq, dur=0.5):
    n = int(SR * dur)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.16) + 0.35 * np.sin(2 * np.pi * freq * 3.93 * t) * np.exp(-t / 0.045) + 0.1 * np.sin(2 * np.pi * freq * 9.2 * t) * np.exp(-t / 0.016)) * np.minimum(1, t / 0.0015)


def estalo():
    n = int(SR * 0.12)
    return filtro(rng.normal(0, 1, n), 1300, 3600) * env(n, 0.0008, 0.018)


def chocalho():
    n = int(SR * 0.07)
    return filtro(rng.normal(0, 1, n), 5200, 11000) * env(n, 0.008, 0.02)


def sino(freq, dur=1.1):
    n = int(SR * dur)
    t = np.arange(n) / SR
    return sum(a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t / q) for r, a, q in ((1, 1, 0.34), (2.76, 0.4, 0.17), (5.4, 0.18, 0.07))) * np.minimum(1, t / 0.002)


def varrida(dur, de, ate, sobe=0.6):
    """vento do mergulho: ruído que passa do grave para o agudo"""
    n = int(SR * dur)
    x = rng.normal(0, 1, n)
    blocos, h = np.zeros(n + 4096), 1024
    janela = np.hanning(2048)
    for i in range(0, n - 2048, h):
        c = de * (ate / de) ** (i / n)
        blocos[i: i + 2048] += filtro(x[i: i + 2048], c * 0.6, c * 1.6) * janela
    t = np.linspace(0, 1, n)
    e = np.where(t < sobe, (t / sobe) ** 2, ((1 - t) / (1 - sobe)) ** 1.4)
    y = blocos[:n] * e
    return y / (np.abs(y).max() + 1e-9)


def estouro(freq=520, dur=0.07, sobe=1.8):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = freq * (1 + (sobe - 1) * t / dur)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, dur * 0.35)


def baque(freq=95, dur=0.22):
    n = int(SR * dur)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(freq * np.exp(-t * 6) + 40) / SR) * env(n, 0.003, 0.06)


class Mesa:
    def __init__(self, dur):
        self.x = np.zeros((int(SR * dur) + SR * 3, 2))

    def poe(self, y, t, ganho=1.0, lado=0.0):
        i = int(max(0, t) * SR)
        k = min(len(y), len(self.x) - i)
        self.x[i: i + k, 0] += y[:k] * ganho * np.sqrt((1 - lado) / 2) * 1.414
        self.x[i: i + k, 1] += y[:k] * ganho * np.sqrt((1 + lado) / 2) * 1.414


def sala(x, quanto=0.16):
    """um pouco de ambiente: reverberação curta"""
    n = int(SR * 0.7)
    r = rng.normal(0, 1, (n, 2)) * np.exp(-np.arange(n) / SR / 0.16)[:, None]
    r = np.stack([filtro(r[:, c], 300, 5000) for c in (0, 1)], 1)
    r /= np.sqrt((r ** 2).sum(0))
    m = tamanho(len(x) + n)
    molhado = np.stack([np.fft.irfft(np.fft.rfft(x[:, c], m) * np.fft.rfft(r[:, c], m), m)[: len(x)] for c in (0, 1)], 1)
    return x + quanto * molhado


NOTA = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}


def hz(nome):
    return 440 * 2 ** ((NOTA[nome[:-1]] + 12 * (int(nome[-1]) + 1) - 69) / 12)


# ---------- mais instrumentos, para a batida da propaganda ----------
def bumbo():
    n = int(SR * 0.3)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(46 + 120 * np.exp(-t * 32)) / SR) * env(n, 0.0015, 0.085)


@lru_cache(None)
def palma(k=0):
    n = int(SR * 0.22)
    r = np.random.default_rng(40 + k)
    y = np.zeros(n)
    for d, a in ((0, 0.7), (0.011, 0.8), (0.023, 1)):
        q = int(d * SR)
        y[q:] += a * r.normal(0, 1, n - q) * env(n - q, 0.0006, 0.012 if d < 0.02 else 0.05)
    y = filtro(y, 950, 3400)
    return y / np.abs(y).max()


@lru_cache(None)
def baixo(freq, dur):
    n = int(SR * dur)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * freq * t) + 0.45 * np.sin(2 * np.pi * 2 * freq * t) + 0.18 * np.sin(2 * np.pi * 3 * freq * t)
    return y * np.minimum(1, t / 0.006) * np.minimum(1, (dur - t) / 0.03) * np.exp(-t / 0.5) / 1.5


@lru_cache(None)
def cama(notas, dur):
    """acorde macio, que segura a cena da noite"""
    n = int(SR * dur)
    t = np.arange(n) / SR
    y = sum(np.sin(2 * np.pi * f * d * t + i) / (1 + h) for i, f in enumerate(notas) for h, d in enumerate((1, 1.004, 2.002)))
    return y * np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 0.6) / (len(notas) * 1.6)


def tique(freq=2400, dur=0.025, forca=1.0):
    n = int(SR * dur)
    return forca * (0.6 * np.sin(2 * np.pi * freq * np.arange(n) / SR) + 0.4 * filtro(rng.normal(0, 1, n), 1500, 6000)) * env(n, 0.0004, dur * 0.22)


def recado(tom=0):
    """aviso de mensagem inventado aqui: duas notas de marimba com sino"""
    y = np.zeros(int(SR * 0.6))
    for k, (nt, em) in enumerate((("B5", 0.0), ("F#6", 0.085))):
        f = hz(nt) * 2 ** (tom / 12)
        a = marimba(f, 0.4) * 0.8 + sino(f, 0.4) * 0.35
        i = int(em * SR)
        y[i: i + len(a)] += a
    return y


def vibra(dur=0.32):
    n = int(SR * dur)
    t = np.arange(n) / SR
    return filtro(np.sign(np.sin(2 * np.pi * 152 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 27 * t)), 90, 700) * np.minimum(1, np.minimum(t, dur - t) / 0.02)


def grilos(dur):
    n = int(SR * dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for f, ritmo, fase, a in ((4300, 2.1, 0.0, 1), (4750, 1.7, 0.35, 0.7)):
        dentro = ((t * ritmo + fase) % 1) < 0.34
        y += a * np.sin(2 * np.pi * f * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 31 * t)) * dentro
    return suave(np.abs(y), 0.004) * 0 + y * np.minimum(1, np.minimum(t, dur - t) / 0.3)


def motor(dur):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 64 + 34 * np.sin(np.pi * np.minimum(1, t / dur * 1.3))
    y = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 + filtro(rng.normal(0, 1, n), 80, 700)
    y = filtro(y, 70, 900)
    return y / np.abs(y).max() * np.minimum(1, np.minimum(t / 0.12, (dur - t) / 0.35))


def buzina():
    y = np.zeros(int(SR * 0.42))
    for em, d in ((0, 0.1), (0.17, 0.17)):
        n = int(SR * d)
        t = np.arange(n) / SR
        b = filtro(sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (494, 622)), 300, 2600) * np.minimum(1, np.minimum(t, d - t) / 0.008)
        y[int(em * SR): int(em * SR) + n] += b
    return y / np.abs(y).max()


ACORDES = [("C2", ("E4", "G4", "C5")), ("G1", ("D4", "G4", "B4")), ("A1", ("E4", "A4", "C5")), ("F1", ("F4", "A4", "C5"))]


def trilha(fim, T, tempo, sem_voz=False):
    """começa quando a câmera entra no site; some na cena da noite; volta cheia na marca e na oferta"""
    m, t0 = Mesa(fim + 1), T["site"]["chega"]
    noite, volta, oferta, acaba = T["pedido"]["chega"], T["marca"]["chega"], T["oferta"]["chega"], T["oferta"]["sai"]
    # antes do site: só um pulso discreto, para o silêncio pesar a favor da pergunta
    if sem_voz:
        # sem ninguém falando, a abertura já entra com a batida leve, contada de trás para a frente a partir da virada
        for k in range(1, int(t0 / tempo) + 1):
            t, no, (grave, alto) = t0 - k * tempo, -k % 4, ACORDES[(-k // 4) % 4]
            m.poe(chocalho(), t, 0.11, -0.3)
            m.poe(chocalho(), t + tempo / 2, 0.08, -0.3)
            if no in (1, 3):
                m.poe(estalo(), t, 0.3, 0.2)
            if no in (0, 2):
                m.poe(baixo(hz(grave) * 2, tempo * 0.8), t, 0.16)
            for i, nt in enumerate(alto):
                m.poe(marimba(hz(nt), 0.4), t + tempo / 2 + i * 0.005, 0.13, -0.35 + 0.3 * i)
    else:
        for k in range(int(T["recados"]["falas"][-2][0] / tempo)):
            m.poe(chocalho(), k * tempo, 0.05, 0.3)
            m.poe(baixo(hz("A1"), 0.2), k * tempo, 0.1 if k % 2 == 0 else 0.05)
    batida = 0
    while t0 + batida * tempo < acaba - 0.05:
        t, no, (grave, alto) = t0 + batida * tempo, batida % 4, ACORDES[(batida // 4) % 4]
        escuro, cheia = noite - 0.05 <= t < volta - 0.05, t >= volta - 0.05
        if not escuro:
            m.poe(bumbo(), t, 0.4 if no in (0, 2) or cheia else 0.0)
            if no in (1, 3):
                m.poe(palma(batida % 3), t, 0.27 if cheia else 0.19, 0.12)
            for q in range(4):
                m.poe(chocalho(), t + q * tempo / 4, (0.13, 0.055, 0.1, 0.055)[q], -0.3)
            for q, v in ((0, 1.0), (0.75, 0.55)) if no % 2 == 0 else ((0.5, 0.8),):
                m.poe(baixo(hz(grave) * 2, tempo * 0.72), t + q * tempo, 0.19 * v)
            for i, nt in enumerate(alto):
                m.poe(marimba(hz(nt), 0.4), t + tempo / 2 + i * 0.005, 0.19, -0.35 + 0.3 * i)
            m.poe(corda(hz(alto[(batida * 2) % 3]) * 2, 0.5, 0.8), t, 0.2, 0.3)
            m.poe(corda(hz(alto[(batida * 2 + 1) % 3]) * 2, 0.5, 0.8), t + tempo / 2, 0.15, -0.25)
            if cheia:
                m.poe(sino(hz(alto[(batida + 1) % 3]) * 2, 0.7), t, 0.05, 0.4)
        elif no == 0 or batida == round((noite - t0) / tempo):
            m.poe(cama(tuple(hz(n) for n in alto), tempo * (4 - no) + 0.5), t, 0.2)
            m.poe(corda(hz(alto[0]), 1.2, 0.3), t, 0.16, -0.2)
        elif escuro:
            m.poe(corda(hz(alto[no % 3]), 0.9, 0.3), t, 0.1, 0.2)
        batida += 1
    # o acorde final cai no toque
    for i, nt in enumerate(("C2", "G2", "C4", "E4", "G4", "C5")):
        m.poe(corda(hz(nt) * (2 if i < 2 else 1), 1.6, 0.6), acaba + i * 0.008, 0.26 if i < 2 else 0.14, -0.4 + 0.16 * i)
    m.poe(bumbo(), acaba, 0.7)
    return sala(m.x, 0.16)


def locucao(x):
    """acabamento leve: devolve o corpo da voz (a gerada sai mais fina que a de verdade) e aproxima os volumes, sem achatar o jeito de falar"""
    n = tamanho(len(x))
    f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1)
    curva = 1 / (1 + (70 / f) ** 4) * (1 + 0.8 * np.exp(-((np.log2(f / 160) / 0.62) ** 2))) * (1 + 0.12 * np.exp(-(((f - 3600) / 1800) ** 2)))
    y = np.fft.irfft(np.fft.rfft(x, n) * curva, n)[: len(x)]
    v = suave(np.abs(y), 0.05) + 1e-5
    alvo = np.percentile(v, 82)
    return y * np.clip((v / alvo) ** -0.2, 0.7, 1.35)


# ---------- tempos: a voz manda, e as chegadas caem na batida ----------
def montar_tempos(R, vozes):
    """a voz corre direto, com as pausas de quem conversa, e a câmera acompanha: a fala seguinte começa ainda no mergulho.

    Na cena: `depois` é o toque no botão contado do fim da fala, `minimo` é o tempo parado na tela e `antecipa` é quanto
    a primeira fala pode começar antes da chegada. Na fala: `espera` é a pausa desde a anterior."""
    tempo, t, T, base, calou = 60 / R["bpm"], 0.0, {}, None, 0.0
    for c in R["cenas"]:
        chega, falas = t, []
        if c["id"] == "site":
            base = t
        for k, (f, x) in enumerate(zip(c["falas"], vozes[c["id"]])):
            de = calou + f.get("espera", 0)
            if k == 0 and "emenda" not in f:
                de = max(de, chega - c.get("antecipa", 0))
            calou = de + len(x) / SR
            falas.append([round(de, 3), round(calou, 3)])
        sai = max(calou + c["depois"], chega + c.get("minimo", 0), falas[0][1] + 1.1 if c["id"] == "site" else 0)
        T[c["id"]] = {"chega": round(chega, 3), "falas": falas, "sai": round(sai, 3)}
        t = sai + c["mergulho"]
        if base is not None and c["id"] != "oferta":
            t = base + np.ceil((t - base) / (tempo / 2) - 0.02) * tempo / 2
    r = lambda *v: [round(float(q), 3) for q in v]
    # os momentos no roteiro são frações da fala: valem para qualquer voz
    p = {c["id"]: {k: de + v * (ate - de) for f, (de, ate) in zip(c["falas"], T[c["id"]]["falas"]) for k, v in f.get("palavras", {}).items()} for c in R["cenas"]}
    f = T["recados"]["falas"]
    T["recados"].update(cartoes=r(0, f[1][0] - 0.1, f[2][0] - 0.1, f[2][0] + 0.3, f[2][0] + 0.58, f[2][0] + 0.84), recolhe=r(f[3][0] - 0.2)[0])
    f = T["site"]["falas"]
    T["site"].update(ficha=r(p["site"]["ficha"])[0], trocas=r(*(f[0][1] - 0.1 + i * 0.2 for i in range(4))), botao=r(max(f[0][1] + 0.8, T["site"]["sai"] - 0.36))[0])
    f = T["agenda"]["falas"]
    e = T["agenda"]
    e["dia"] = r(max(e["chega"] + 0.08, f[0][0] + 0.32))[0]
    e["hora"] = r(max(e["dia"] + 0.34, f[0][1] - 0.02))[0]
    e.update(leva=r(max(e["hora"] + 0.3, f[1][0] + 0.38 * (f[1][1] - f[1][0])))[0], botao=r(e["sai"] - 0.3)[0])
    e = T["preco"]
    e["conta"] = r(max(e["chega"] - 0.25, e["falas"][0][0] - 0.05))[0]
    e["valor"] = r(max(e["conta"] + 0.45, p["preco"]["hora"]))[0]
    T["pedido"].update(bolha=r(T["pedido"]["chega"] - 0.06)[0], placa=r(T["pedido"]["falas"][1][0] - 0.24)[0])
    q = p["marca"]
    T["marca"].update(nome=r(q["nome"] - 0.05)[0], cores=r(*(q["cores"] - 0.05 + i * 0.3 for i in range(3))), precos=r(q["precos"] - 0.08)[0], botao=r(T["marca"]["sai"] - 0.42)[0])
    T["oferta"].update(valor=r(p["oferta"]["valor"] - 0.06)[0], chame=r(T["oferta"]["falas"][1][0] - 0.12)[0])
    return T, round(float(t), 3)


def main():
    arq = AQUI / "roteiro.json"
    R = json.loads(arq.read_text())
    pastas = [a for a in sys.argv[1:] if not a.startswith("--")]
    pasta = pathlib.Path(pastas[0]) if pastas else AQUI / "voz"
    # enquanto as falas não estão gravadas, sai a versão sem voz
    sem_voz = "--sem-voz" in sys.argv or not (pasta.is_dir() and any(pasta.iterdir()))
    vozes = {}
    for c in R["cenas"]:
        vozes[c["id"]] = []
        for k, f in enumerate(c["falas"]):
            if sem_voz:
                vozes[c["id"]].append(np.zeros(int(SR * max(0.7, 0.2 + 0.047 * len(f["texto"])))))
                continue
            if "emenda" in f:
                x = antes[-1]
                i = int(f["emenda"] * len(x))
                antes[-1] = x[:i]
                vozes[c["id"]].append(x[i:])
                antes = vozes[c["id"]]
                continue
            x = locucao(aparar(ler(achar(pasta, f"{c['id']}-{k + 1}"))))
            antes = vozes[c["id"]]
            vozes[c["id"]].append(x * 0.125 / np.sqrt((x[np.abs(x) > 0.01] ** 2).mean()))
    T, fim = montar_tempos(R, vozes)
    R["tempos"], R["fim"] = T, fim
    linhas = json.dumps({k: v for k, v in R.items() if k not in ("cenas", "tempos")}, ensure_ascii=False)[1:-1]
    arq.write_text("{\n  " + linhas + ',\n  "cenas": [\n    ' + ",\n    ".join(json.dumps(c, ensure_ascii=False) for c in R["cenas"]) + '\n  ],\n  "tempos": {\n    ' + ",\n    ".join(f'"{k}": {json.dumps(v)}' for k, v in T.items()) + "\n  }\n}\n")

    tempo, voz, fx, clipes = 60 / R["bpm"], Mesa(fim), Mesa(fim), []
    for c in R["cenas"]:
        for k, x in enumerate(vozes[c["id"]]):
            if "emenda" in c["falas"][k] and not sem_voz:
                clipes[-1][0] = np.concatenate([clipes[-1][0], x])
            else:
                clipes.append([x, T[c["id"]]["falas"][k][0]])
    for x, t in clipes:
        voz.poe(x, t)

    # ---------- efeitos ----------
    def toque(t, sobe=True):
        fx.poe(tique(1500, 0.03), t, 0.3)
        fx.poe(baque(170, 0.09), t, 0.2)
        if sobe:
            fx.poe(estouro(300, 0.16, 2.6), t + 0.03, 0.12)

    ids = [c["id"] for c in R["cenas"]]
    for a, b in zip(ids, ids[1:] + [None]):
        de, ate = T[a]["sai"], T[b]["chega"] if b else fim
        if a != "recados" and a != "pedido":
            toque(de)
        fx.poe(varrida(ate - de + 0.22, 240, 3000), de, 0.24)
        fx.poe(baque(110), ate - 0.05, 0.34)
    e = T["recados"]
    for i, t in enumerate(e["cartoes"]):
        fx.poe(recado((0, 2, -1, 3, 0, 5)[i]), t + (0.05 if i == 0 else 0), 0.17, (-0.3, 0.3, -0.15, 0.2, -0.35, 0.35)[i])
        fx.poe(vibra(), t + 0.02, 0.07, 0.1)
    for i in range(9):
        fx.poe(tique(1900 + 90 * i, 0.02), e["recolhe"] + 0.02 + i * 0.032, 0.09, -0.3 + 0.07 * i)
    for i in range(12):
        fx.poe(tique(2600, 0.016), e["recolhe"] + 0.2 + 0.7 * (i / 12) ** 1.6, 0.05, 0.3)
    fx.poe(estouro(360, 0.1, 1.9), e["recolhe"] + 0.18, 0.2, 0.3)
    for _ in range(26):
        fx.poe(estouro(rng.uniform(420, 1100), rng.uniform(0.03, 0.07), 1.5), rng.uniform(0, e["sai"]), rng.uniform(0.012, 0.035), rng.uniform(-0.7, 0.7))
    e = T["site"]
    fx.poe(estouro(330, 0.1, 1.8), e["ficha"], 0.16)
    for i, t in enumerate(e["trocas"]):
        fx.poe(estouro(hz(("C5", "E5", "G5", "C6")[i]), 0.1, 1.3), t, 0.1, (-0.5, 0.5, -0.4, 0.3)[i])
        for k in range(3):
            fx.poe(tique(2100, 0.016), t - 0.09 + k * 0.04, 0.03, 0.5)
    fx.poe(estouro(400, 0.1, 1.7), e["botao"] + 0.04, 0.16)
    e = T["agenda"]
    toque(e["dia"], False)
    toque(e["hora"], False)
    toque(e["leva"], False)
    fx.poe(tique(900, 0.05), e["leva"] + 0.1, 0.24)
    fx.poe(motor(1.05), e["leva"], 0.13, -0.1)
    fx.poe(buzina(), e["leva"] + 0.62, 0.075, 0.1)
    e = T["preco"]
    d = e["valor"] - e["conta"]
    for i in range(18):
        fx.poe(tique(1700 + 60 * i, 0.018), e["conta"] + d * (i / 18) ** 0.8, 0.1)
    for nt, em, g in (("E6", 0, 0.16), ("B6", 0.075, 0.2)):
        fx.poe(sino(hz(nt), 1.2), e["valor"] + em, g)
    for i, nt in enumerate(("G6", "C7", "E7")):
        fx.poe(sino(hz(nt), 0.6), e["valor"] + 0.2 + i * 0.07, 0.045, -0.4 + 0.4 * i)
    e = T["pedido"]
    fx.poe(recado(0), e["bolha"] + 0.02, 0.24)
    fx.poe(vibra(0.4), e["bolha"] + 0.02, 0.1)
    fx.poe(grilos(e["sai"] - e["chega"] + 0.5), e["chega"] - 0.1, 0.022, 0.4)
    fx.poe(varrida(0.3, 900, 300, 0.8), e["placa"], 0.12)
    fx.poe(baque(140, 0.16), e["placa"] + 0.26, 0.5)
    for em in (0.3, 0.39):
        fx.poe(tique(620, 0.05), e["placa"] + em, 0.22)
    e = T["marca"]
    for i in range(12):
        fx.poe(tique(1500 + 40 * (i % 3), 0.02), e["nome"] - 0.06 + i * 0.035, 0.11, -0.2 + 0.03 * i)
    for i, t in enumerate(e["cores"]):
        fx.poe(varrida(0.34, 500, 3600, 0.5), t, 0.15, (-0.4, 0.4, 0)[i])
        fx.poe(sino(hz(("C6", "E6", "G6")[i]), 0.6), t + 0.05, 0.08, (-0.3, 0.3, 0)[i])
    fx.poe(estouro(340, 0.1, 1.8), e["precos"], 0.18)
    for i in range(10):
        fx.poe(tique(1900 + 70 * i, 0.016), e["precos"] + 0.5 + i * 0.045, 0.07)
    fx.poe(estouro(420, 0.1, 1.8), e["botao"], 0.18)
    e = T["oferta"]
    for i in range(5):
        fx.poe(estouro(300 + 60 * i, 0.09, 1.6), e["chega"] + 0.1 + i * 0.05, 0.08, -0.6 + 0.3 * i)
    fx.poe(baque(82, 0.4), e["valor"], 0.75)
    fx.poe(palma(1), e["valor"], 0.3)
    for i, nt in enumerate(("C6", "E6", "G6", "C7")):
        fx.poe(sino(hz(nt), 1.4), e["valor"] + i * 0.03, 0.085, -0.45 + 0.3 * i)
    fx.poe(estouro(380, 0.12, 1.8), e["chame"], 0.2)

    # ---------- mistura: a trilha abaixa quando alguém fala ----------
    v = suave((suave(np.abs(voz.x).max(1), 0.03) > 0.012).astype(float), 0.3)
    total = int(fim * SR)
    musica = trilha(fim, T, tempo, sem_voz)
    pronto = sala(voz.x, 0.035) + sala(fx.x, 0.12) * 0.95
    n = min(len(musica), len(pronto))
    tudo = pronto[:n] + musica[:n] * (0.8 - 0.46 * v[:n])[:, None]
    # o rabo do som volta para o começo, para o vídeo repetir sem degrau
    rabo = tudo[total: total + SR]
    tudo = tudo[:total].copy()
    tudo[: len(rabo)] += rabo
    tudo = np.tanh(tudo * 1.15) / 1.15
    SAIDA.mkdir(parents=True, exist_ok=True)
    bruto = (np.clip(tudo, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=I=-14:TP=-1.2:LRA=9", "-ar", str(SR), str(SAIDA / "som.wav")], input=bruto, check=True)
    print(f"filme de {fim} s |", " | ".join(f"{k} {q['chega']:.1f}" for k, q in T.items()))


main()
