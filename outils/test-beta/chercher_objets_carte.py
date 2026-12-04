# Cherche dans les regions du monde (blocs-entites des troncons) les objets de quete poses sur la carte.
# Lecture brute : chaque troncon est decompresse et on cherche les identifiants en octets (pas d'analyse NBT, rapide).
# Usage : python -I chercher_objets_carte.py <dossier region> <sortie.json> id1 id2 ...
import sys, os, zlib, struct, json, glob, time
reg, sortie, ids = sys.argv[1], sys.argv[2], [s.encode() for s in sys.argv[3:]]
trouve = {i.decode(): [] for i in ids}
t0 = time.time(); n = 0
for f in sorted(glob.glob(os.path.join(reg, 'r.*.mca'))):
    try:
        rx, rz = [int(x) for x in os.path.basename(f).split('.')[1:3]]
        with open(f, 'rb') as h: data = h.read()
    except Exception: continue
    if len(data) < 8192: continue
    for k in range(1024):
        off = struct.unpack('>I', data[k * 4:k * 4 + 4])[0]
        sect, cnt = off >> 8, off & 0xFF
        if not sect: continue
        p = sect * 4096
        try:
            ln = struct.unpack('>I', data[p:p + 4])[0]; comp = data[p + 4]
            brut = data[p + 5:p + 4 + ln]
            if comp == 2: raw = zlib.decompress(brut)
            elif comp == 1: raw = zlib.decompress(brut, 31)
            else: continue
        except Exception: continue
        n += 1
        for i in ids:
            if i in raw:
                cx, cz = rx * 32 + (k % 32), rz * 32 + (k // 32)
                trouve[i.decode()].append([cx * 16 + 8, cz * 16 + 8, raw.count(i)])
json.dump(trouve, open(sortie, 'w'), indent=0)
print('troncons lus', n, 'en', round(time.time() - t0), 's')
for i, l in trouve.items(): print(i, len(l), 'troncon(s)', l[:4])
