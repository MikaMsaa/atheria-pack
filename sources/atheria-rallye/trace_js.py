# Écrit le tracé du rallye pour le serveur : kubejs/server_scripts/atheria_rallye_trace.js
# Usage : python3 -I trace_js.py TRACE.json SORTIE.js
import json, sys
t = json.load(open(sys.argv[1]))
p = []; portes = [0]; noms = []; larg = ''
for tr in t['rayon_2']:
    noms.append(tr['de'])
    for q, c in zip(tr['points'], tr['centre']):
        p += [c[0], c[1], c[2]]; larg += str(q[3])
    portes.append(len(p) // 3 - 1)
noms.append(t['rayon_2'][-1]['a'])
s = ("// Atheria - tracé du rallye de la RN1, calculé hors jeu sur la carte gelée du 1/12 (outil sources/atheria-rallye/trace.py).\n"
     "// p : x, y des pieds, z de chaque point de la ligne de course (milieu de la largeur libre), de la porte du district de Longoni au carrefour de Coconi ; portes : rang des\n"
     "// cinq portes dans le tracé ; larg : demi-largeur libre de chaque case (2 = couloir de 5 blocs, 3 = 7 blocs ou plus).\n"
     "// Ne pas modifier à la main : relancer l'outil si la carte change sur le parcours.\n"
     "var RALLYE_TRACE = {\n  portes: %s,\n  larg: '%s',\n  p: %s\n}\n" % (json.dumps(portes), larg, json.dumps(p, separators=(',', ':'))))
open(sys.argv[2], 'w', encoding='utf8').write(s)
print(len(p) // 3, 'points', portes, noms, len(s), 'octets')
