"""Som do filme do Pata Club: encaixa a voz, acerta os tempos do roteiro e sintetiza trilha e efeitos.

Uso: python3 video/pata/som.py [pasta-das-falas]   (padrão: video/pata/voz)
  Um arquivo por frase: celular-1, celular-2, perto-1... (o id da cena no roteiro.json e o número da frase), em wav, mp3 ou m4a.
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


def trilha(fim):
    """batida leve e marota: pizzicato no grave, marimba no contratempo, estalo de dedos. Fecha redonda, para o vídeo repetir"""
    compassos = round(fim / 2.5)
    c = fim / compassos
    m, tempo = Mesa(fim), c / 4
    acordes = [("C2", "G2", ("E4", "G4", "A4")), ("A1", "E2", ("C#4", "G4", "A4")), ("D2", "A2", ("C4", "F4", "A4")), ("G1", "D2", ("B3", "F4", "G4"))]
    frase = [("E5", 0), ("G5", 0.75), ("A5", 1.5), ("G5", 2.5), ("E5", 3)], [("C#5", 0), ("E5", 1), ("G5", 1.5), ("A5", 3)], [("F5", 0), ("A5", 0.75), ("D5", 1.5), ("F5", 3)], [("D5", 0), ("B4", 1), ("G4", 1.5), ("B4", 2.5), ("D5", 3.25)]
    for k in range(compassos):
        t0, (g1, g2, alto) = k * c, acordes[k % 4]
        m.poe(corda(hz(g1) * 2, 0.8, 0.35), t0, 0.5)
        m.poe(corda(hz(g2) * 2, 0.7, 0.3), t0 + 2 * tempo, 0.42)
        for b in (0.5, 1.5, 2.5, 3.5):
            for i, nt in enumerate(alto):
                m.poe(marimba(hz(nt), 0.35), t0 + b * tempo + i * 0.006, 0.085, -0.3 + 0.3 * i)
        for b in (1, 3):
            m.poe(estalo(), t0 + b * tempo, 0.34, 0.25)
        for b in range(8):
            m.poe(chocalho(), t0 + b * tempo / 2, 0.05 if b % 2 else 0.03, -0.35)
        if k % 8 >= 4:
            for nt, b in frase[k % 4]:
                m.poe(corda(hz(nt), 0.5, 0.8), t0 + b * tempo, 0.13, 0.2)
    return sala(m.x, 0.2)


def main():
    arq = AQUI / "roteiro.json"
    R = json.loads(arq.read_text())
    pasta = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else AQUI / "voz"
    # ---------- voz e tempos ----------
    t, tempos, voz_em = 0.35, [], []
    for c in R["cenas"]:
        partes = []
        for k in range(len(c["falas"])):
            x = aparar(ler(achar(pasta, f"{c['id']}-{k + 1}")))
            partes.append(x * 0.12 / np.sqrt((x[np.abs(x) > 0.01] ** 2).mean()))
        cena = []
        for k, p in enumerate(partes):
            voz_em.append((p, t))
            cena.append([round(t, 3), round(t + len(p) / SR, 3)])
            # a pausa antes da resposta é o que faz a graça
            t += len(p) / SR + (0.42 if k == 0 and len(partes) > 1 else 0)
        tempos.append(cena)
        t += c.get("mergulho", 0)
    fim = round(tempos[-1][-1][1] + 0.7, 3)
    R["tempos"], R["fim"] = tempos, fim
    linhas = json.dumps({k: v for k, v in R.items() if k not in ("cenas", "tempos")}, ensure_ascii=False)[1:-1]
    arq.write_text("{\n  " + linhas + ',\n  "cenas": [\n    ' + ",\n    ".join(json.dumps(c, ensure_ascii=False) for c in R["cenas"]) + '\n  ],\n  "tempos": [\n    ' + ",\n    ".join(json.dumps(c) for c in tempos) + "\n  ]\n}\n")

    voz, fx = Mesa(fim), Mesa(fim)
    for p, em in voz_em:
        voz.poe(p, em)
    # ---------- efeitos ----------
    ids = [c["id"] for c in R["cenas"]]
    ini = {n: tempos[i][0][0] for i, n in enumerate(ids)}
    graca = {n: tempos[i][1][0] for i, n in enumerate(ids) if len(tempos[i]) > 1}
    saida = {n: tempos[i][-1][1] for i, n in enumerate(ids)}
    for a, b in zip(ids, ids[1:]):
        if b == "de-novo":
            continue
        de, ate = saida[a] + 0.1, ini[b] - 0.1
        forte = 0.45 if b == "perto" else 1
        fx.poe(varrida(ate - de + 0.25, 260, 2600), de, 0.2 * forte)
        fx.poe(baque(), ate - 0.04, 0.3 * forte)
    for n, q in graca.items():
        fx.poe(estouro(430, 0.07), q - 0.1, 0.13)
    # banho: borbulhas, e uma espuma por vez subindo o moicano
    for _ in range(46):
        fx.poe(estouro(rng.uniform(420, 1200), rng.uniform(0.03, 0.07), 1.5), rng.uniform(ini["banho"] - 0.6, saida["banho"] + 0.3), rng.uniform(0.02, 0.055), rng.uniform(-0.7, 0.7))
    for i, nt in enumerate(["C5", "D5", "E5", "G5", "A5", "C6", "E6"]):
        fx.poe(estouro(hz(nt), 0.09, 1.25), graca["banho"] - 0.12 + i * 0.05, 0.16)
    # secador: motor e ar; na graça, o "puf" de quem virou nuvem
    d = saida["secagem"] + 0.7 - (ini["secagem"] - 0.7)
    n = int(SR * d)
    ar = filtro(rng.normal(0, 1, n), 350, 2400) + 0.5 * np.sin(2 * np.pi * 118 * np.arange(n) / SR)
    fx.poe(ar / np.abs(ar).max() * np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / (0.45 * SR)), ini["secagem"] - 0.7, 0.1, 0.35)
    n = int(SR * 0.42)
    fx.poe(filtro(rng.normal(0, 1, n), 120, 1500) * env(n, 0.012, 0.1) / 1.2, graca["secagem"] - 0.1, 0.3)
    # espelho e casa: brilhos; a chave e a porta
    for base, lista in ((ini["espelho"] + 0.1, ("E6", "G6", "C7", "E7", "G6")), (ini["casa"] + 0.2, ("C6", "E6", "G6"))):
        for i, nt in enumerate(lista):
            fx.poe(sino(hz(nt)), base + i * 0.13, 0.05, -0.4 + 0.2 * i)
    porta = ini["casa"] - 0.12 - 1.25
    for dt, gan in ((0.55, 0.16), (0.68, 0.22)):
        n = int(SR * 0.03)
        fx.poe(filtro(rng.normal(0, 1, n), 900, 5000) * env(n, 0.0005, 0.005), porta + dt, gan)
    # "Peraí": duas notas de dúvida
    for i, nt in enumerate(("G4", "C#5")):
        fx.poe(corda(hz(nt), 0.4, 0.9), ini["de-novo"] - 0.34 + i * 0.13, 0.2)
    # ---------- mistura: a trilha abaixa quando ele fala ----------
    v = suave((suave(np.abs(voz.x).max(1), 0.03) > 0.012).astype(float), 0.34)
    total = int(fim * SR)
    musica = trilha(fim)
    # o rabo da trilha volta para o começo, para o vídeo repetir sem degrau
    rabo = musica[total: total + SR]
    musica = musica[:total].copy()
    musica[: len(rabo)] += rabo
    tudo = sala(voz.x, 0.05)[:total] * 1.0 + sala(fx.x, 0.14)[:total] * 0.9 + musica * (0.62 - 0.36 * v[:total])[:, None]
    tudo = np.tanh(tudo * 1.15) / 1.15
    SAIDA.mkdir(parents=True, exist_ok=True)
    bruto = (np.clip(tudo, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=I=-15:TP=-1.2:LRA=9", "-ar", str(SR), str(SAIDA / "som.wav")], input=bruto, check=True)
    print(f"filme de {fim} s |", " | ".join(f"{n} {c[0][0]:.1f}" for n, c in zip(ids, tempos)))


main()
