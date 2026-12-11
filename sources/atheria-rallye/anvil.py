# Lecture rapide des regions Minecraft 1.21 (blocs uniquement), sans dependance hors numpy.
import struct, zlib, numpy as np

def _skip(b, p, t):
    if t == 1: return p + 1
    if t == 2: return p + 2
    if t == 3: return p + 4
    if t == 4: return p + 8
    if t == 5: return p + 4
    if t == 6: return p + 8
    if t == 7: return p + 4 + struct.unpack_from('>i', b, p)[0]
    if t == 8: return p + 2 + struct.unpack_from('>H', b, p)[0]
    if t == 9:
        et = b[p]; n = struct.unpack_from('>i', b, p + 1)[0]; p += 5
        if et in (1, 2, 3, 4, 5, 6):
            return p + n * (0, 1, 2, 4, 8, 4, 8)[et]
        for _ in range(n): p = _skip(b, p, et)
        return p
    if t == 10:
        while True:
            tt = b[p]; p += 1
            if tt == 0: return p
            p += 2 + struct.unpack_from('>H', b, p)[0]
            p = _skip(b, p, tt)
    if t == 11: return p + 4 + 4 * struct.unpack_from('>i', b, p)[0]
    if t == 12: return p + 4 + 8 * struct.unpack_from('>i', b, p)[0]
    raise ValueError(t)

def _val(b, p, t):
    if t == 1: return struct.unpack_from('>b', b, p)[0], p + 1
    if t == 2: return struct.unpack_from('>h', b, p)[0], p + 2
    if t == 3: return struct.unpack_from('>i', b, p)[0], p + 4
    if t == 4: return struct.unpack_from('>q', b, p)[0], p + 8
    if t == 5: return struct.unpack_from('>f', b, p)[0], p + 4
    if t == 6: return struct.unpack_from('>d', b, p)[0], p + 8
    if t == 7:
        n = struct.unpack_from('>i', b, p)[0]; return bytes(b[p + 4:p + 4 + n]), p + 4 + n
    if t == 8:
        n = struct.unpack_from('>H', b, p)[0]; return b[p + 2:p + 2 + n].decode('utf8', 'replace'), p + 2 + n
    if t == 9:
        et = b[p]; n = struct.unpack_from('>i', b, p + 1)[0]; p += 5; out = []
        for _ in range(n):
            v, p = _val(b, p, et); out.append(v)
        return out, p
    if t == 10:
        d = {}
        while True:
            tt = b[p]; p += 1
            if tt == 0: return d, p
            n = struct.unpack_from('>H', b, p)[0]; k = b[p + 2:p + 2 + n].decode('utf8', 'replace'); p += 2 + n
            v, p = _val(b, p, tt); d[k] = v
    if t == 11:
        n = struct.unpack_from('>i', b, p)[0]; return np.frombuffer(b, '>i4', n, p + 4), p + 4 + 4 * n
    if t == 12:
        n = struct.unpack_from('>i', b, p)[0]; return np.frombuffer(b, '>i8', n, p + 4), p + 4 + 8 * n
    raise ValueError(t)

def racine(b, garder=None):
    """Lit le compose racine ; garder = ensemble de cles de premier niveau a lire (les autres sont sautees)."""
    p = 0
    assert b[0] == 10
    n = struct.unpack_from('>H', b, 1)[0]; p = 3 + n
    d = {}
    while True:
        tt = b[p]; p += 1
        if tt == 0: return d
        n = struct.unpack_from('>H', b, p)[0]; k = b[p + 2:p + 2 + n].decode('utf8', 'replace'); p += 2 + n
        if garder is None or k in garder:
            v, p = _val(b, p, tt); d[k] = v
        else:
            p = _skip(b, p, tt)

def chunks(chemin, garder=None):
    with open(chemin, 'rb') as f: data = f.read()
    if len(data) < 8192: return
    loc = struct.unpack('>1024I', data[:4096])
    for i, l in enumerate(loc):
        off = (l >> 8) * 4096
        if off == 0: continue
        ln = struct.unpack_from('>I', data, off)[0]; comp = data[off + 4]
        raw = data[off + 5:off + 4 + ln]
        try:
            b = zlib.decompress(raw) if comp == 2 else (raw if comp == 3 else __import__('gzip').decompress(raw))
        except Exception:
            continue
        yield i % 32, i // 32, racine(b, garder)

def section_ids(sec):
    """Renvoie (palette de noms, tableau 16x16x16 [y,z,x] d'indices) ou None."""
    bs = sec.get('block_states')
    if not bs: return None
    pal = bs['palette']
    noms = [e['Name'] for e in pal]
    if len(pal) == 1 or 'data' not in bs:
        return noms, np.zeros((16, 16, 16), np.uint16), pal
    data = bs['data'].astype(np.uint64)
    bits = max(4, (len(pal) - 1).bit_length())
    par = 64 // bits
    masque = np.uint64((1 << bits) - 1)
    decal = (np.arange(par, dtype=np.uint64) * np.uint64(bits))
    vals = ((data[:, None] >> decal[None, :]) & masque).reshape(-1)[:4096]
    return noms, vals.astype(np.uint16).reshape(16, 16, 16), pal
