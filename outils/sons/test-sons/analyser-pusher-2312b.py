# Analyse fine du test Pusher 23/12 : l'enregistrement (son.wav) est recale sur les fichiers source (siege_*.ogg) par
# intercorrelation. Pour chaque morceau : instant de depart dans l'enregistrement. A chaque raccord : par fenetres de
# 20 ms sur +-1 s, part du signal expliquee par l'ancien morceau et par le nouveau (gain ajuste par moindres carres),
# pour reperer un trou (aucun des deux) ou un double (les deux a la fois).
# Usage : py -I analyser-pusher-2312b.py <dossier_logs> <dossier_son> <dossier_ogg> <ffmpeg.exe>
import sys, os, re, subprocess, json
import numpy as np
L, S, O, FF = sys.argv[1:5]
SR = 8000
def lire(f):
    r = subprocess.run([FF, '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64)
rec = lire(os.path.join(S, 'son.wav'))
t0 = float(open(os.path.join(S, 'son.wav.debut.txt')).read())
src = {n: lire(os.path.join(O, 'siege_%s.ogg' % n)) for n in ['debut', 'repit', 'action', 'victoire', 'defaite']}
log = open(os.path.join(L, 'client.log'), encoding='utf-8', errors='replace').read().splitlines()
cmds = [(int(m.group(1)) / 1000 - t0, m.group(2)) for l in log for m in [re.search(r'COMMANDE epoch (\d+) /atheria_musique (\S+)', l)] if m]
c0 = cmds[0][0]
out = []
def p(s=''): out.append(s); print(s)
def xcorr(a, b):  # position de b dans a (b plus court), correlation normalisee
    n = 1 << int(np.ceil(np.log2(len(a) + len(b))))
    c = np.fft.irfft(np.fft.rfft(a, n) * np.conj(np.fft.rfft(b, n)), n)[:len(a) - len(b) + 1]
    e = np.sqrt(np.convolve(a * a, np.ones(len(b)), 'valid') * (b @ b)) + 1e-12
    r = c / e
    k = int(np.argmax(r)); return k, r[k]
p('enregistrement %.1f s ; t relatif a la commande siege_debut (wav %.2f s)' % (len(rec) / SR, c0))
for t, c in cmds: p('  commande t=%7.2f  %s' % (t - c0, c))
# depart de chaque morceau : on cherche ses 6 premieres secondes (apres un eventuel silence de tete) dans la zone de sa commande
attendu = [('debut', 'siege_debut', 0), ('repit', 'siege_repit', 0), ('victoire', 'siege_victoire', 0), ('action', 'siege_vagues', 1), ('defaite', 'siege_defaite', 0)]
dep = {}
p('\n== depart de chaque morceau (intercorrelation avec le fichier) ==')
for nom, cmd, rang in attendu:
    tc = [t for t, c in cmds if c == cmd][rang]
    x = src[nom]; i0 = int(np.argmax(np.abs(x) > 1e-3)); seg = x[i0:i0 + 6 * SR]
    a0 = int((tc - 1) * SR); a1 = int((tc + 12) * SR)
    k, r = xcorr(rec[a0:a1], seg)
    td = (a0 + k - i0) / SR
    dep[nom] = td
    p('  %-8s commence a t=%7.3f s, %.3f s apres sa commande (correlation %.2f)' % (nom, td - c0, td - tc, r))
# suivi : pour un morceau parti a td, part expliquee sur une fenetre
def part(nom, i, w):
    j = i - int(dep[nom] * SR)
    x = src[nom]
    if j < 0 or j + w > len(x): return 0.0, 0.0
    m = x[j:j + w]; y = rec[i:i + w]
    mm = m @ m
    if mm < 1e-9: return 0.0, 0.0
    g = (y @ m) / mm
    return g, float(np.corrcoef(y, m)[0, 1]) if y.std() > 0 else 0.0
# gain de reference de chaque morceau (sur 20 s apres son depart)
gref = {}
for nom in dep:
    i = int(dep[nom] * SR) + SR // 2; w = min(20 * SR, len(src[nom]) - SR)
    gref[nom] = part(nom, i, w)[0]
p('\n== gain du jeu sur chaque morceau (doit etre le meme partout : un seul reglage de volume) ==')
for nom in dep: p('  %-8s gain %.4f' % (nom, gref[nom]))
# raccords
p('\n== raccords : fenetres 20 ms, part de l ancien (A) et du nouveau (N) morceau, en %% de son gain de reference ==')
rac = [('debut', 'repit'), ('repit', 'victoire'), ('victoire', 'action'), ('action', 'defaite')]
W = SR // 50
res = {}
for a, n in rac:
    tn = dep[n]; ic = int(tn * SR)
    lignes = []; trou = 0; double = 0; finA = None
    for k in range(-50, 50):
        i = ic + k * W
        ga = part(a, i, W)[0] / gref[a] if gref[a] else 0
        gn = part(n, i, W)[0] / gref[n] if gref[n] else 0
        lignes.append((k * 20, ga, gn))
    # fin de l ancien : derniere fenetre ou A > 30 %, debut du nouveau : premiere ou N > 30 %
    fa = max([ms for ms, ga, gn in lignes if ga > 0.3] or [None], key=lambda v: -1e9 if v is None else v)
    dn = min([ms for ms, ga, gn in lignes if gn > 0.3] or [None], key=lambda v: 1e9 if v is None else v)
    both = sum(1 for ms, ga, gn in lignes if ga > 0.3 and gn > 0.3) * 20
    none = sum(1 for ms, ga, gn in lignes if ms > (fa if fa is not None else -1e9) and ms < (dn if dn is not None else 1e9)) * 20
    res[a + '>' + n] = dict(fin_ancien_ms=fa, debut_nouveau_ms=dn, double_ms=both, trou_ms=none)
    p('  %s -> %s a t=%.3f s : ancien entendu jusqu a %s ms, nouveau a partir de %s ms ; les deux a la fois %d ms ; trou %d ms'
      % (a, n, tn - c0, fa, dn, both, none))
    p('     ms   : ' + ' '.join('%5d' % ms for ms, ga, gn in lignes[30:70:2]))
    p('     A %%  : ' + ' '.join('%5.0f' % (100 * ga) for ms, ga, gn in lignes[30:70:2]))
    p('     N %%  : ' + ' '.join('%5.0f' % (100 * gn) for ms, ga, gn in lignes[30:70:2]))
# chute de la montee dans repit : (548 - 341) temps de 529,2312 ms apres le debut du fichier
tch = dep['repit'] + (548 - 341) * 0.5292312
trep = [t for t, c in cmds if c == 'siege_repit'][0]
g1 = part('repit', int((tch - 5) * SR), 10 * SR)[0] / gref['repit']
p('\n== chute de la montee : t=%.2f s, soit %.2f s apres /siege_repit (attendu 114 s) ; le fichier repit joue encore a ce moment (gain %.0f %% du reference) ==' % (tch - c0, tch - trep, 100 * g1))
# victoire : jusqu au bout ?
fv = dep['victoire'] + len(src['victoire']) / SR
p('fin du fichier victoire a t=%.2f s ; part entendue sur ses 3 dernieres s : %.0f %%' % (fv - c0, 100 * part('victoire', int((fv - 3.2) * SR), 3 * SR)[0] / gref['victoire']))
json.dump(dict(departs={k: v - c0 for k, v in dep.items()}, raccords=res, chute_apres_repit=tch - trep), open(os.path.join(L, 'analyse-fine.json'), 'w'), indent=1)
open(os.path.join(L, 'analyse-fine.txt'), 'w', encoding='utf-8').write('\n'.join(out))
