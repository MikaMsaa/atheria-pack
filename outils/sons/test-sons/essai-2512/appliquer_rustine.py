# Applique une rustine « @@ debut fin somme_ancien somme_nouveau » (lignes debut..fin du fichier de depart remplacees
# par les lignes qui suivent, jusqu'au prochain « @@ ») et verifie chaque morceau.
# Usage : python appliquer_rustine.py <fichier de depart> <rustine> <fichier de sortie> <md5 attendu>
import sys, hashlib
src, rus, out, att = sys.argv[1:5]
lire = lambda p: open(p, 'rb').read().decode('utf-8-sig').replace('\r\n', '\n').split('\n')
h = lambda L: hashlib.md5('\n'.join(L).encode('utf-8')).hexdigest()[:8]
a, r = lire(src), lire(rus)
morceaux, cur, ok = [], None, True
for l in r:
    if l.startswith('@@ '):
        if cur: morceaux.append(cur)
        cur = None if l.strip() == '@@ FIN' else [l.split(), []]
    elif cur: cur[1].append(l)
for (e, neuf) in morceaux:
    d, f = int(e[1]), int(e[2])
    if h(a[d - 1:f]) != e[3]: ok = False; print('DEPART DIFFERENT lignes', d, f)
    if h(neuf) != e[4]: ok = False; print('MORCEAU FAUX (lignes de depart', d, 'a', f, ') :', len(neuf), 'lignes recues, somme', h(neuf), 'attendue', e[4])
if not ok: sys.exit('rustine refusee, rien ecrit')
for (e, neuf) in sorted(morceaux, key=lambda m: -int(m[0][1])): a[int(e[1]) - 1:int(e[2])] = neuf
t = '\n'.join(a)
open(out, 'wb').write(t.encode('utf-8'))
m = hashlib.md5(t.encode('utf-8')).hexdigest()
print(len(morceaux), 'morceaux appliques ; md5', m, 'JUSTE' if m == att else 'FAUX (attendu ' + att + ')')
