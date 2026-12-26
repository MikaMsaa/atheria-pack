# Klaxons et sons des nouveaux deux-roues, synthétisés. Usage : klaxons.py <dossier sounds>
import sys, os, numpy as np, soundfile as sf
sys.argv, out = [sys.argv[0], sys.argv[1]], sys.argv[1]
import moto_sons as M                      # réécrit aussi les sons de la moto tout-terrain, identiques (graine fixe)
S = 44100
def ecrire(n, y): sf.write(f'{out}/{n}.ogg', 0.75 * y / np.abs(y).max(), S)
def ton(fs, dur, harm):                    # boucle : fréquences arrondies à un nombre entier de cycles
    n = int(S * dur); t = np.arange(n) / S; y = 0
    for f in fs:
        f = round(f * dur) / dur
        for k, a in enumerate(harm, 1): y = y + a * np.sin(2 * np.pi * f * k * t)
    return np.tanh(1.4 * y / np.abs(y).max())
ecrire('klaxon_voiture', ton((415, 520), 0.5, (1, .7, .55, .4, .3, .2)))
ecrire('klaxon_moto', ton((610,), 0.5, (1, .8, .6, .5, .35, .25, .2)))
# sonnette : deux coups de timbre
t = np.arange(int(S * 0.9)) / S; y = np.zeros_like(t)
for t0 in (0.0, 0.16):
    u = np.clip(t - t0, 0, None); y += (t >= t0) * sum(a * np.sin(2 * np.pi * f * u) * np.exp(-u * d) for f, a, d in ((2350, 1, 5), (2362, .7, 5), (5120, .5, 9), (7900, .25, 16)))
ecrire('sonnette_velo', y)
# bicylindre : deux explosions par cycle, un peu décalées, plus graves
for n, hz, cyc, grave, dur, br, irr, mec in (('route_ralenti', 17.0, 34, 62, 0.032, .28, .08, .02), ('route_charge', 62.0, 124, 118, 0.010, .26, .05, .06)):
    y = M.boucle(hz, cyc, grave, dur, br, irr, mec); d = int(S / hz * 0.46); ecrire(n, y + 0.7 * np.roll(y, d))
# scooter : monocylindre plus aigu et plus sec
ecrire('scooter_ralenti', M.boucle(14.0, 28, 118, 0.018, .30, .12, .05)); ecrire('scooter_charge', M.boucle(46.0, 92, 165, 0.009, .34, .07, .10))
# vélo : cliquetis de la roue libre
n = int(S * 0.8); y = np.zeros(n); r = np.random.default_rng(3)
for k in range(16):
    i = int(k * n / 16); c = np.sin(2 * np.pi * 3400 * np.arange(400) / S) * np.exp(-np.arange(400) / 45) + .4 * r.standard_normal(400) * np.exp(-np.arange(400) / 25); np.add.at(y, (i + np.arange(400)) % n, c * r.uniform(.7, 1))
ecrire('velo_chaine', y)
