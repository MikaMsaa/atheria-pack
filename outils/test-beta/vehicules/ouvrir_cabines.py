# Ouvre les vitres des vehicules Atheria (pack MTS atheriavh) : les modeles sont des boites pleines, les vitres sont des
# plaques posees dessus. En vue interieure le conducteur ne voyait que l'interieur blanc de la caisse (test beta 04/12).
# Pour chaque vitre, on decoupe son rectangle dans la face de caisse qui est juste derriere. Rien d'autre ne change.
# Usage : python ouvrir_cabines.py dossier_objmodels_entree dossier_sortie
import sys, os, io

def lire(p):
    objs = []; V = []; T = []; N = []
    for l in io.open(p, encoding='utf-8'):
        t = l.split()
        if not t: continue
        if t[0] == 'v': V.append(tuple(map(float, t[1:4])))
        elif t[0] == 'vt': T.append(tuple(map(float, t[1:3])))
        elif t[0] == 'vn': N.append(tuple(map(float, t[1:4])))
        elif t[0] == 'o': objs.append([t[1], []])
        elif t[0] == 'f':
            ids = [x.split('/') for x in t[1:]]
            objs[-1][1].append({'v': [V[int(a[0]) - 1] for a in ids], 't': [T[int(a[1]) - 1] for a in ids], 'n': N[int(ids[0][2]) - 1]})
    return objs

def boites(faces):
    return [faces[i:i + 6] for i in range(0, len(faces), 6)]

def bornes(faces):
    vs = [v for f in faces for v in f['v']]
    return [min(v[a] for v in vs) for a in range(3)], [max(v[a] for v in vs) for a in range(3)]

def sub(a, b): return tuple(a[i] - b[i] for i in range(3))
def dot(a, b): return sum(a[i] * b[i] for i in range(3))

def decouper(face, trous):
    """face rectangulaire ; trous = [(s0,s1,t0,t1)] en coordonnees 0..1 de la face ; renvoie les morceaux restants"""
    P0, P1, P2, P3 = face['v']; e1 = sub(P1, P0); e2 = sub(P3, P0)
    T0, T1, T2, T3 = face['t']
    morceaux = [(0.0, 1.0, 0.0, 1.0)]
    for (hs0, hs1, ht0, ht1) in trous:
        suite = []
        for (s0, s1, t0, t1) in morceaux:
            a0, a1, b0, b1 = max(s0, hs0), min(s1, hs1), max(t0, ht0), min(t1, ht1)
            if a0 >= a1 - 1e-6 or b0 >= b1 - 1e-6: suite.append((s0, s1, t0, t1)); continue
            if s0 < a0 - 1e-6: suite.append((s0, a0, t0, t1))
            if a1 < s1 - 1e-6: suite.append((a1, s1, t0, t1))
            if t0 < b0 - 1e-6: suite.append((a0, a1, t0, b0))
            if b1 < t1 - 1e-6: suite.append((a0, a1, b1, t1))
        morceaux = suite
    out = []
    for (s0, s1, t0, t1) in morceaux:
        vs = []; ts = []
        for (s, t) in ((s0, t0), (s1, t0), (s1, t1), (s0, t1)):
            vs.append(tuple(P0[i] + e1[i] * s + e2[i] * t for i in range(3)))
            ts.append(tuple(T0[i] + (T1[i] - T0[i]) * s + (T3[i] - T0[i]) * t for i in range(2)))
        out.append({'v': vs, 't': ts, 'n': face['n']})
    return out

def traiter(objs):
    corps = [o for o in objs if o[0] == 'body'][0]
    vitres = [b for o in objs if o[0].startswith('window') for b in boites(o[1])]
    trous = {}   # index de face du corps -> liste de trous
    faits = 0
    for vb in vitres:
        mn, mx = bornes(vb)
        ep = [mx[a] - mn[a] for a in range(3)]; axe = ep.index(min(ep))   # axe fin de la plaque
        trouve = False
        for k, f in enumerate(corps[1]):
            n = f['n']
            if abs(abs(n[axe]) - 1) > 1e-3: continue
            plan = f['v'][0][axe]
            if not (mn[axe] - 0.03 <= plan <= mx[axe] + 0.03): continue
            P0, P1, P2, P3 = f['v']; e1 = sub(P1, P0); e2 = sub(P3, P0)
            l1 = dot(e1, e1); l2 = dot(e2, e2)
            if l1 < 1e-9 or l2 < 1e-9: continue
            coins = [(x, y, z) for x in (mn[0], mx[0]) for y in (mn[1], mx[1]) for z in (mn[2], mx[2])]
            ss = [dot(sub(c, P0), e1) / l1 for c in coins]; tt = [dot(sub(c, P0), e2) / l2 for c in coins]
            s0, s1, t0, t1 = min(ss), max(ss), min(tt), max(tt)
            if s1 <= 0.001 or s0 >= 0.999 or t1 <= 0.001 or t0 >= 0.999: continue
            trous.setdefault(k, []).append((max(0, s0), min(1, s1), max(0, t0), min(1, t1))); trouve = True
        faits += trouve
    neuf = []
    for k, f in enumerate(corps[1]):
        neuf += decouper(f, trous[k]) if k in trous else [f]
    corps[1] = neuf
    return len(vitres), faits, len(trous)

def ecrire(objs, p, nom):
    L = ['# Atheria ' + nom]; n = 0; iv = 0
    for o, faces in objs:
        L.append('o ' + o)
        for f in faces:
            for v in f['v']: L.append('v %.5f %.5f %.5f' % v)
            for t in f['t']: L.append('vt %.6f %.6f' % t)
            L.append('vn %g %g %g' % f['n']); n += 1
            k = len(f['v'])
            L.append('f ' + ' '.join('%d/%d/%d' % (iv + i + 1, iv + i + 1, n) for i in range(k))); iv += k
    io.open(p, 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n')

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(dst, exist_ok=True)
    for f in sorted(os.listdir(src)):
        if not f.endswith('.obj'): continue
        objs = lire(os.path.join(src, f))
        nv, ok, nf = traiter(objs)
        ecrire(objs, os.path.join(dst, f), f[:-4])
        print('%s : %d vitres, %d ouvertes, %d faces de caisse decoupees' % (f, nv, ok, nf))
