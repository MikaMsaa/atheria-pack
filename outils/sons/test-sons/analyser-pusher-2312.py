# Analyse du test Pusher 23/12 : calage commandes (client.log, epoch) / enregistrement (son.wav + .debut.txt),
# enveloppe RMS par 10 ms autour de chaque changement de morceau, chute attendue 114 s apres siege_repit.
# Usage : py -I analyser-pusher-2312.py <dossier_logs> <dossier_son>
import sys, re, wave, os, datetime
import numpy as np
L, S = sys.argv[1], sys.argv[2]
log = open(os.path.join(L, 'client.log'), encoding='utf-8', errors='replace').read().splitlines()
w = wave.open(os.path.join(S, 'son.wav'))
sr, ch = w.getframerate(), w.getnchannels()
x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32).reshape(-1, ch).mean(1) / 32768
t0 = float(open(os.path.join(S, 'son.wav.debut.txt')).read())
hop = sr // 100
n = len(x) // hop
rms = np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1) + 1e-12)
db = 20 * np.log10(rms)
def a(t):  # epoch -> index 10 ms
    return int(round((t - t0) * 100))
out = []
def p(s): out.append(s); print(s)
p('enregistrement : %.1f s, %d Hz, %d canaux, debut epoch %.3f' % (len(x) / sr, sr, ch, t0))
# commandes
cmds = []
for l in log:
    m = re.search(r'COMMANDE epoch (\d+) /(atheria_musique \S+)', l)
    if m: cmds.append((int(m.group(1)) / 1000, m.group(2)))
c0 = cmds[0][0] if cmds else t0
p('\n== commandes (t relatif a siege_debut) ==')
for e, c in cmds: p('  t=%7.2f s  (wav %.2f s)  /%s' % (e - c0, e - t0, c))
# lignes Atheria sons (heure seconde du log -> epoch via la date du jour, fuseau local du PC)
p('\n== lignes [Atheria sons] attaque de Longoni / musique du moment ==')
ref = None
for l in log:
    m = re.search(r'COMMANDE epoch (\d+)', l); h = re.match(r'\[(\d\d):(\d\d):(\d\d)', l)
    if m and h and ref is None:
        ref = int(m.group(1)) / 1000 - (int(h.group(1)) * 3600 + int(h.group(2)) * 60 + int(h.group(3)))
evts = []
for l in log:
    if 'Atheria sons' in l and ('attaque de Longoni' in l or 'musique du moment' in l):
        h = re.match(r'\[(\d\d):(\d\d):(\d\d)', l)
        e = (ref + int(h.group(1)) * 3600 + int(h.group(2)) * 60 + int(h.group(3))) if (h and ref) else None
        p('  t=%s  %s' % ('%6.0f' % (e - c0) if e else '   ?', l.strip()[:160]))
        mm = re.search(r'attaque de Longoni : (\w+)$', l.strip())
        if mm and e: evts.append((e, mm.group(1)))
# changements : saut de niveau le plus fort dans [-1.5 s, +3 s] autour de chaque ligne de changement
p('\n== raccords : enveloppe RMS 10 ms, fenetre +-1 s autour du changement ==')
def zone(i0, i1):
    i0, i1 = max(i0, 1), min(i1, n - 1)
    d = np.abs(np.diff(db[i0:i1]))
    return i0 + int(np.argmax(d)) if len(d) else i0
for e, nom in evts:
    i = zone(a(e) - 150, a(e) + 300)
    seg = db[max(0, i - 100):i + 100]
    trou = (seg < -60).sum() * 10
    avant, apres = db[max(0, i - 100):i].mean(), db[i:i + 100].mean()
    pic = seg.max()
    p('  %-9s change vers t=%.2f s : avant %.1f dB, apres %.1f dB, max %.1f dB, silence (<-60 dB) %d ms'
      % (nom, i / 100 + t0 - c0, avant, apres, pic, trou))
    # creux / double : creux = >=30 ms sous -45 dB alors que les deux cotes sont au-dessus de -35 ; double = pic > 3 dB au-dessus des deux cotes
    p('            creux %s, double %s' % ('OUI' if ((seg < -45).sum() >= 3 and avant > -35 and apres > -35) else 'non',
                                          'OUI' if pic > max(np.percentile(db[max(0,i-100):i], 95), np.percentile(db[i:i+100], 95)) + 3 else 'non'))
    p('            env. (dB, pas 50 ms) : ' + ' '.join('%.0f' % v for v in db[max(0, i - 100):i + 100:5]))
# chute de la montee : saut montant le plus fort entre repit+100 s et repit+125 s
rep = [e for e, c in cmds if c.endswith('siege_repit')]
if rep:
    r = rep[0]; i0, i1 = a(r + 100), a(r + 125)
    lis = np.convolve(db, np.ones(5) / 5, 'same')
    d = lis[i0 + 50:i1] - lis[i0:i1 - 50]
    j = i0 + 50 + int(np.argmax(d))
    p('\n== chute de la montee : plus forte hausse sur 0,5 s a t=%.2f s, soit %.2f s apres /siege_repit (attendu 114 s, t=%.2f) ==' % (j / 100 + t0 - c0, j / 100 + t0 - r, r + 114 - c0))
# niveau par tranche de 5 s (pour reperer musique de fond qui reviendrait)
p('\n== niveau moyen par 5 s (t relatif) ==')
for k in range(int((c0 - t0) // 5) * 5 - 20, int(len(x) / sr + t0 - c0), 5):
    i = a(c0 + k)
    if 0 <= i < n - 500: p('  t=%4d s : %.1f dB' % (k, db[i:i + 500].mean()))
open(os.path.join(L, 'analyse.txt'), 'w', encoding='utf-8').write('\n'.join(out))
