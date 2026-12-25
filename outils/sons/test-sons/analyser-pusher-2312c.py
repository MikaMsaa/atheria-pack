# Analyse des raccords du test Pusher 23/12 par spectre (insensible a la phase) : pour chaque trame de 40 ms (pas 10 ms),
# le spectre de puissance de l'enregistrement (40 bandes) est explique comme a*ancien + b*nouveau + c*ambiance (moindres
# carres positifs), ancien/nouveau = le fichier source a la meme position (departs trouves par intercorrelation, affines a
# 5 ms pres sur le spectre). a et b sont ramenes a leur niveau de reference (mediane sur 8 s de jeu normal).
# Usage : py -I analyser-pusher-2312c.py <dossier_logs> <dossier_son> <dossier_ogg> <ffmpeg.exe>
import sys, os, re, subprocess, json
import numpy as np
L, S, O, FF = sys.argv[1:5]
SR = 16000; N = 640; H = 160  # 40 ms / 10 ms
def lire(f):
    r = subprocess.run([FF, '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64)
win = np.hanning(N)
f = np.fft.rfftfreq(N, 1 / SR)
edges = np.geomspace(60, 7500, 41)
bands = [(f >= edges[i]) & (f < edges[i + 1]) for i in range(40)]
def spec(x, i0, n):  # n trames a partir de l'echantillon i0
    out = np.zeros((n, 40))
    for k in range(n):
        i = i0 + k * H
        if i < 0 or i + N > len(x): continue
        P = np.abs(np.fft.rfft(x[i:i + N] * win)) ** 2
        out[k] = [P[b].sum() for b in bands]
    return out
rec = lire(os.path.join(S, 'son.wav'))
t0 = float(open(os.path.join(S, 'son.wav.debut.txt')).read())
src = {n: lire(os.path.join(O, 'siege_%s.ogg' % n)) for n in ['debut', 'repit', 'action', 'victoire', 'defaite']}
log = open(os.path.join(L, 'client.log'), encoding='utf-8', errors='replace').read().splitlines()
cmds = [(int(m.group(1)) / 1000 - t0, m.group(2)) for l in log for m in [re.search(r'COMMANDE epoch (\d+) /atheria_musique (\S+)', l)] if m]
c0 = cmds[0][0]
fine = json.load(open(os.path.join(L, 'analyse-fine.json')))
dep = {k: v + c0 for k, v in fine['departs'].items()}
out = []
def p(s=''): out.append(s); print(s)
# ambiance : profil moyen entre la fin de victoire et le depart d'action (que de l'ambiance)
amb = spec(rec, int((dep['action'] - 9) * SR), 600).mean(0)
def lg(M): return np.log10(M + 1e-12)
# affinage du depart : correlation des log-spectres sur 6 s, decalage +-60 ms par pas de 5 ms
p('== departs affines sur le spectre (t relatif a /siege_debut) ==')
for n in dep:
    best = None
    for d in range(-12, 13):
        td = dep[n] + d * 0.005
        A = lg(spec(rec, int(td * SR) + SR, 600)); B = lg(spec(src[n], SR, 600))
        r = np.corrcoef(A.ravel(), B.ravel())[0, 1]
        if best is None or r > best[1]: best = (td, r)
    p('  %-8s %.3f s -> %.3f s (correlation spectrale %.2f)' % (n, dep[n] - c0, best[0] - c0, best[1]))
    dep[n] = best[0]
def nnls3(M, y):  # moindres carres positifs, 3 colonnes, par elimination
    best = None
    for mask in range(1, 8):
        cols = [j for j in range(3) if mask >> j & 1]
        x, *_ = np.linalg.lstsq(M[:, cols], y, rcond=None)
        if (x < 0).any(): continue
        full = np.zeros(3); full[cols] = x
        e = ((M @ full - y) ** 2).sum()
        if best is None or e < best[1]: best = (full, e)
    return best[0] if best else np.zeros(3)
def gains(a, n, tc, k0, k1):  # trames k0..k1 autour de tc
    R = spec(rec, int(tc * SR) + k0 * H, k1 - k0)
    A = spec(src[a], int((tc - dep[a]) * SR) + k0 * H, k1 - k0) if a else np.zeros_like(R)
    B = spec(src[n], int((tc - dep[n]) * SR) + k0 * H, k1 - k0) if n else np.zeros_like(R)
    g = []
    for k in range(k1 - k0):
        sc = R[k].sum() + 1e-12   # mise a l'echelle de chaque trame
        g.append(nnls3(np.stack([A[k], B[k], amb], 1) / sc, R[k] / sc))
    return np.array(g)
ref = {}
for n in dep:
    g = gains(None, n, dep[n] + 1.0, 0, 800)
    ref[n] = np.median(g[:, 1][g[:, 1] > 0]) if (g[:, 1] > 0).any() else 1
p('\n== niveau de reference de chaque morceau (memes reglages : doivent etre proches) ==')
for n in dep: p('  %-8s %.3f' % (n, ref[n]))
p('\n== raccords : part de l ancien (A) et du nouveau (N), en %% de leur niveau normal, trames 40 ms tous les 10 ms ==')
rac = [('debut', 'repit'), ('repit', 'victoire'), ('victoire', 'action'), ('action', 'defaite')]
res = {}
for a, n in rac:
    tc = dep[n]
    g = gains(a, n, tc, -100, 100)
    A = 100 * g[:, 0] / ref[a]; B = 100 * g[:, 1] / ref[n]
    ms = (np.arange(-100, 100)) * 10
    lisA = np.convolve(A, np.ones(5) / 5, 'same'); lisB = np.convolve(B, np.ones(5) / 5, 'same')
    finA = ms[lisA > 30].max() if (lisA > 30).any() else None
    debN = ms[lisB > 30].min() if (lisB > 30).any() else None
    both = int(((lisA > 30) & (lisB > 30)).sum() * 10)
    none = int(((lisA < 15) & (lisB < 15) & (ms > -300) & (ms < 300)).sum() * 10)
    res[a + '>' + n] = dict(t=tc - c0, fin_ancien_ms=None if finA is None else int(finA), debut_nouveau_ms=None if debN is None else int(debN), double_ms=both, trou_ms_sur_600=none)
    p('  %s -> %s a t=%.3f s : ancien jusqu a %s ms ; nouveau des %s ms ; les deux > 30 %% : %d ms ; aucun des deux (< 15 %%, +-300 ms) : %d ms'
      % (a, n, tc - c0, finA, debN, both, none))
    p('     ms : ' + ' '.join('%5d' % v for v in ms[60:140:4]))
    p('     A %: ' + ' '.join('%5.0f' % v for v in lisA[60:140:4]))
    p('     N %: ' + ' '.join('%5.0f' % v for v in lisB[60:140:4]))
trep = [t for t, c in cmds if c == 'siege_repit'][0]
tch = dep['repit'] + (548 - 341) * 0.5292312
gr = gains(None, 'repit', tch - 2, 0, 400)[:, 1] / ref['repit']
p('\n== chute de la montee : t=%.2f s, %.2f s apres /siege_repit (attendu 114 s) ; repit present autour (mediane %.0f %%) ==' % (tch - c0, tch - trep, 100 * np.median(gr)))
# niveau du morceau victoire jusqu'a sa fin
fv = dep['victoire'] + len(src['victoire']) / SR
gv = gains(None, 'victoire', fv - 4, 0, 400)[:, 1] / ref['victoire']
p('victoire : fin du fichier a t=%.2f s ; present sur ses 4 dernieres s : mediane %.0f %%' % (fv - c0, 100 * np.median(gv[gv > 0]) if (gv > 0).any() else 0))
json.dump(dict(departs={k: v - c0 for k, v in dep.items()}, raccords=res, chute_apres_repit=tch - trep, ref=ref), open(os.path.join(L, 'analyse-spectre.json'), 'w'), indent=1)
open(os.path.join(L, 'analyse-spectre.txt'), 'w', encoding='utf-8').write('\n'.join(out))
