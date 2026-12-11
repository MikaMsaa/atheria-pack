# Fabrique un parcours a pied dans le reseau de marche d'une ville (noeuds + liens du pack) pour la session longue du robot.
# Usage : python -I route_reseau.py <fichier reseau.js> <x depart> <z depart> <blocs a parcourir>
import re, json, sys, collections
s = open(sys.argv[1], encoding='utf8').read()
i, j = s.find('noeuds'), s.find('liens')
N = json.loads(s[s.find('[', i):s.rfind(']', i, j) + 1])
L = json.loads(s[s.find('[', j):s.find(']', j) + 1])
V = [[(int(a.split(':')[0]), int(a.split(':')[1])) for a in l.split(',') if a] for l in L]
x0, z0, cible = float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4])
cur = min(range(len(N)), key=lambda k: (N[k][1] - x0) ** 2 + (N[k][3] - z0) ** 2)
vus, route, total = {cur}, [cur], 0
while total < cible:
    nv = [(d, k) for k, d in V[cur] if k not in vus]
    if nv:
        d, k = min(nv); total += d
    else:
        prec, file, but = {cur: None}, collections.deque([cur]), None
        while file and but is None:
            a = file.popleft()
            for k, d in V[a]:
                if k in prec: continue
                prec[k] = a
                if k not in vus: but = k; break
                file.append(k)
        if but is None: break
        ch = []
        while but != cur: ch.append(but); but = prec[but]
        for k in reversed(ch[1:]): route.append(k); total += dict(V[route[-2]]).get(k, 10)
        k = ch[0]; total += dict(V[route[-1]]).get(k, 10)
    vus.add(k); route.append(k); cur = k
print('noeuds', len(N), 'visites', len(vus), 'etapes', len(route), 'blocs', round(total), file=sys.stderr)
print('var ZL_ROUTE = ' + json.dumps([[N[k][1], N[k][3], N[k][2]] for k in route], separators=(',', ':')))
