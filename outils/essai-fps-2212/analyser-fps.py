# Analyse d'un passage FPS : python -I analyser-fps.py <latest.log> [nom]
# Phases A/B/C bornees par les lignes [FPS] du script serveur ; lignes [FPSL] du client (une par seconde),
# les 8 premieres secondes de chaque phase ignorees. FPS moyen, median, minimum ; particules medianes.
import re, sys, statistics

def sec(l):
    m = re.search(r'(\d\d):(\d\d):(\d\d)\.(\d+)\]', l)
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + int(m.group(3)) + int(m.group(4)) / 10 ** len(m.group(4)) if m else None

bornes, mesures = [], []
for l in open(sys.argv[1], encoding='utf-8', errors='replace'):
    t = sec(l)
    if t is None:
        continue
    m = re.search(r'\[FPS\] (phase [ABC]|fin)', l)
    if m:
        bornes.append((t, m.group(1)[-1] if m.group(1) != 'fin' else 'fin'))
    m = re.search(r'\[FPSL\] fps=(\d+) part=(\d+) pluie=([\d.]+) ent=(\d+)', l)
    if m:
        mesures.append((t, int(m.group(1)), int(m.group(2)), float(m.group(3)), int(m.group(4))))
nom = sys.argv[2] if len(sys.argv) > 2 else ''
print(f'passage {nom} : {len(mesures)} mesures, bornes {[(b[1], round(b[0])) for b in bornes]}')
for i, (t0, ph) in enumerate(bornes):
    if ph == 'fin':
        continue
    t1 = bornes[i + 1][0] if i + 1 < len(bornes) else t0 + 120
    v = [x for x in mesures if t0 + 8 <= x[0] < t1]
    if not v:
        print(f'  phase {ph} : aucune mesure'); continue
    f = [x[1] for x in v]; p = [x[2] for x in v]
    print(f'  phase {ph} ({round(t1 - t0)} s, {len(v)} mesures) : moyenne {statistics.mean(f):.1f}, mediane {statistics.median(f):.0f}, minimum {min(f)} i/s ; particules mediane {statistics.median(p):.0f} ; pluie {v[len(v)//2][3]} ; entites {v[len(v)//2][4]}')
