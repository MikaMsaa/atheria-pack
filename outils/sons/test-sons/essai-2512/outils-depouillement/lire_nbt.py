# Lecture seule d'un fichier NBT (gzip) : affiche les effets, la vie et la position du joueur.
import gzip, struct, sys, io
def lire(f):
    def u(fmt, n): return struct.unpack(fmt, f.read(n))[0]
    def chaine(): return f.read(u('>H', 2)).decode('utf-8', 'replace')
    def charge(t):
        if t == 1: return u('>b', 1)
        if t == 2: return u('>h', 2)
        if t == 3: return u('>i', 4)
        if t == 4: return u('>q', 8)
        if t == 5: return u('>f', 4)
        if t == 6: return u('>d', 8)
        if t == 7: return f.read(u('>i', 4))
        if t == 8: return chaine()
        if t == 9:
            tt = u('>b', 1); n = u('>i', 4); return [charge(tt) for _ in range(n)]
        if t == 10:
            d = {}
            while True:
                t2 = u('>b', 1)
                if t2 == 0: return d
                k = chaine(); d[k] = charge(t2)
        if t == 11: n = u('>i', 4); return [u('>i', 4) for _ in range(n)]
        if t == 12: n = u('>i', 4); return [u('>q', 8) for _ in range(n)]
        raise ValueError(t)
    t = u('>b', 1); chaine(); return charge(t)
for p in sys.argv[1:]:
    d = lire(io.BytesIO(gzip.open(p).read()))
    j = d.get('Data', {}).get('Player') if 'Data' in d else d
    if j is None: print(p, ': pas de joueur'); continue
    print(p.split('/')[-1], '| vie', j.get('Health'), '| pos', [round(x, 1) for x in j.get('Pos', [])], '| dim', j.get('Dimension'), '| effets', [(e.get('id'), 'niveau', e.get('amplifier', 0) + 1, 'reste', round(e.get('duration', 0) / 20), 's') for e in j.get('active_effects', [])])
