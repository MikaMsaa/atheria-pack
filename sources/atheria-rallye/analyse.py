# analyse.py TRACE.json [rayon] : virages serrés, sorties d'asphalte, passages étroits du tracé
import json, sys, math
t = json.load(open(sys.argv[1])); r = sys.argv[2] if len(sys.argv) > 2 else '2'
pts = [p for tr in t['rayon_' + r] for p in tr['points']]
print('points', len(pts))
def cap(i, j):
    return math.atan2(pts[j][0] - pts[i][0], pts[j][2] - pts[i][2])
N = 10
serres = []
for i in range(N, len(pts) - N):
    d = abs((cap(i, i + N) - cap(i - N, i) + math.pi) % (2 * math.pi) - math.pi) * 180 / math.pi
    if d >= 55: serres.append((i, d))
# regroupe
grp = []
for i, d in serres:
    if grp and i - grp[-1][1] <= 25: grp[-1][1] = i; grp[-1][2] = max(grp[-1][2], d)
    else: grp.append([i, i, d])
print('virages >= 55 degres sur 20 cases :', len(grp))
for a, b, d in grp: print('  idx %d..%d  (%d, %d) -> (%d, %d)  max %.0f deg, largeur mini %d' % (a, b, pts[a][0], pts[a][2], pts[b][0], pts[b][2], d, min(2 * p[3] + 1 for p in pts[a:b + 1])))
hors = [i for i, p in enumerate(pts) if 'concrete' not in p[5]]
g2 = []
for i in hors:
    if g2 and i - g2[-1][1] <= 6: g2[-1][1] = i
    else: g2.append([i, i])
print('passages hors asphalte :', len(g2))
for a, b in g2: print('  idx %d..%d  (%d, %d) -> (%d, %d)  %s' % (a, b, pts[a][0], pts[a][2], pts[b][0], pts[b][2], sorted(set(p[5].split(':')[1] for p in pts[a:b + 1]))))
et = [i for i, p in enumerate(pts) if p[3] < 3]
g3 = []
for i in et:
    if g3 and i - g3[-1][1] <= 6: g3[-1][1] = i
    else: g3.append([i, i])
print('passages de moins de 7 de large :', len(g3), 'cases', len(et))
for a, b in g3: print('  idx %d..%d  (%d, %d) -> (%d, %d)' % (a, b, pts[a][0], pts[a][2], pts[b][0], pts[b][2]))
