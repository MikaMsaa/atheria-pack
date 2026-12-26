# Sons du monocylindre Atheria, synthétisés (aucun enregistrement repris). Boucles sans clic : durée = nombre entier de cycles.
import sys, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
S = 44100; rg = np.random.default_rng(7)


def coup(n, grave, dur, bruit):
    """Une explosion à l'échappement : bouffée grave + souffle."""
    t = np.arange(n) / S
    x = np.sin(2 * np.pi * grave * t * (1 + 0.5 * np.exp(-t * 60))) * np.exp(-t / dur)
    x += 0.45 * np.sin(2 * np.pi * grave * 2.7 * t) * np.exp(-t / (dur * 0.5))
    b = sosfilt(butter(2, [180, 2600], 'band', fs=S, output='sos'), rg.standard_normal(n))
    return x + bruit * b * np.exp(-t / (dur * 0.6))


def boucle(hz, cycles, grave, dur, bruit, irreg, meca):
    n = int(round(S / hz)) * cycles; y = np.zeros(n)
    for k in range(cycles):
        c = coup(min(n, int(S * 0.16)), grave * rg.uniform(1 - irreg / 3, 1 + irreg / 3), dur, bruit) * rg.uniform(1 - irreg, 1)
        i = int((k + rg.uniform(-irreg, irreg) * 0.12) * n / cycles)
        np.add.at(y, (i + np.arange(len(c))) % n, c)
    t = np.arange(n) / S                                      # distribution et chaîne
    h = round(hz * 9) * 1.0; h = round(h * n / S) * S / n
    y += meca * np.sin(2 * np.pi * h * t) * (0.6 + 0.4 * np.sin(2 * np.pi * hz * t))
    y = np.tanh(1.6 * y / np.abs(y).max()); return 0.8 * y / np.abs(y).max()


out = sys.argv[1]; os.makedirs(out, exist_ok=True)
sf.write(f'{out}/moto_ralenti.ogg', boucle(11.0, 22, 72, 0.030, 0.35, 0.16, 0.02), S)          # 1 320 tr/min
sf.write(f'{out}/moto_charge.ogg', boucle(36.0, 72, 96, 0.014, 0.30, 0.10, 0.05), S)           # 4 320 tr/min
# démarrage au kick : deux coups à vide puis le moteur prend
y = np.zeros(int(S * 1.5))
for t0 in (0.05, 0.42):
    n = int(S * 0.22); t = np.arange(n) / S
    y[int(t0 * S):int(t0 * S) + n] += 0.35 * sosfilt(butter(2, [300, 1800], 'band', fs=S, output='sos'), rg.standard_normal(n)) * np.sin(np.pi * t / 0.22) ** 2 * (1 + np.sin(2 * np.pi * 26 * t))
for k in range(8):
    c = coup(int(S * 0.15), 75, 0.030, 0.4) * (0.5 + 0.07 * k); i = int((0.72 + k * 0.085) * S); c = c[:len(y) - i]; y[i:i + len(c)] += c
sf.write(f'{out}/moto_demarre.ogg', 0.8 * y / np.abs(y).max(), S)
y = np.zeros(int(S * 0.9)); i = 0.0
for k in range(5):
    c = coup(int(S * 0.15), 70 - 5 * k, 0.034, 0.3) * (1 - 0.17 * k); j = int(i * S); c = c[:len(y) - j]; y[j:j + len(c)] += c; i += 0.10 + 0.025 * k
sf.write(f'{out}/moto_arret.ogg', 0.8 * y / np.abs(y).max(), S)
