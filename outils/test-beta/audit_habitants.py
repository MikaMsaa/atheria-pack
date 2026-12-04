# Audit statique des habitants : pour chaque ville et chaque moment, y a-t-il plus d'habitants que de reperes dans un groupe
# (deux PNJ se retrouvent alors exactement au meme endroit), et un repere tombe-t-il sur la place d'un PNJ de quete ?
import re, glob, os, sys, json
sys.stdout.reconfigure(encoding='utf8')
R = sys.argv[1]
pnj = json.load(open(os.path.join(os.path.dirname(__file__), 'donnees.json'), encoding='utf8'))['pnj']
tot = 0
for f in sorted(glob.glob(os.path.join(R, 'kubejs/server_scripts/atheria_habitants_*.js'))):
    if f.endswith('_reseau.js') or f.endswith('_sons.js'): continue
    t = open(f, encoding='utf8').read(); ville = os.path.basename(f)[18:-3]
    rep = {m.group(1): [float(x) for x in m.group(2).split(',')[:3]] for m in re.finditer(r"^\s+([a-z0-9_]+): \[(-?[0-9., -]+)\],?", t, re.M)}
    met = {}
    for m in re.finditer(r"^\s+([a-z0-9_]+): \{([^{}]*(?:matin|journee)[^{}]*)\}", t, re.M):
        met[m.group(1)] = dict(re.findall(r"(matin|journee|soir|nuit): '([^']+)'", m.group(2)))
    hab = re.findall(r"\['([a-z0-9]+)', '([^']+)', '[^']*', '([a-z0-9_]+)'", t)
    for moment in ('matin', 'journee', 'soir', 'nuit'):
        cpt = {}
        for hid, nom, m in hab:
            c = met.get(m, {}).get(moment)
            if c: cpt.setdefault(c, []).append(nom)
        for c, noms in cpt.items():
            sorte, groupe = c.split(':')
            if sorte in ('dormir', 'ronde', 'jeu'): continue
            n = len([k for k in rep if k.startswith(groupe + '_')])
            if n and len(noms) > n:
                tot += 1; print(f'{ville} {moment} : {len(noms)} habitants pour {n} repere(s) « {groupe} » ({c}) -> superposes : {", ".join(noms[n:][:6])}')
    for k, xyz in rep.items():
        for q in pnj:
            if abs(xyz[0] + 0.5 - q['x']) < 0.9 and abs(xyz[2] + 0.5 - q['z']) < 0.9 and abs(xyz[1] - q['y']) < 2:
                tot += 1; print(f'{ville} : le repere {k} {xyz} est sur la place du PNJ de quete {q["tag"]}')
print('total', tot)
