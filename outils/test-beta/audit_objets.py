# Audit statique : chaque objet demande par une quete a-t-il une source dans le pack (recompense, dialogue, script, donnees) ?
import json, sys, glob, os, re
sys.stdout.reconfigure(encoding='utf8')
R = sys.argv[1]
d = json.load(open(os.path.join(os.path.dirname(__file__), 'donnees.json'), encoding='utf8'))
besoin = {}
for q in d['quetes']:
    for t in q['taches']:
        if t['type'] == 'item' and t.get('item'): besoin.setdefault(t['item'], []).append(q['ch'] + ' « ' + q['titre'] + ' »')
recomp = set(i for q in d['quetes'] for i in q['objets'])
def lire(motifs, sauf=None):
    s = ''
    for m in motifs:
        for f in glob.glob(os.path.join(R, m), recursive=True):
            if sauf and sauf in f.replace(os.sep, '/'): continue
            try: s += open(f, encoding='utf8', errors='ignore').read()
            except Exception: pass
    return s
scripts = lire(['kubejs/server_scripts/*.js', 'kubejs/startup_scripts/*.js'])
donnees = lire(['kubejs/data/**/*.json', 'kubejs/data/**/*.mcfunction', 'config/**/*.json', 'config/**/*.snbt', 'config/**/*.toml'], sauf='ftbquests')
dial = ''.join(c['cmd'] for c in d['commandes'] if c['src'].startswith('dialogue'))
qcmd = ''.join(c['cmd'] for c in d['commandes'] if c['src'].startswith('quete'))
sans, avec = [], []
for it, qs in sorted(besoin.items()):
    src = []
    if it in recomp: src.append('recompense')
    if it in dial: src.append('dialogue')
    if it in qcmd: src.append('commande de quete')
    if re.search(r"['\"]" + re.escape(it) + r"['\"]", scripts): src.append('script')
    if '"' + it + '"' in donnees: src.append('donnees')
    (avec if src else sans).append((it, qs, src))
print('objets demandes', len(besoin), '; sans source statique', len(sans))
print('--- sans aucune source trouvee dans le pack (a verifier en jeu : recette ou butin d un mod)')
for it, qs, _ in sans: print(' ', it, '<-', qs[0], ('(+%d)' % (len(qs) - 1) if len(qs) > 1 else ''))
print('--- objets atheria: et leur source')
for it, qs, src in avec:
    if it.startswith('atheria:'): print(' ', it, ':', ','.join(src))
json.dump([s[0] for s in sans], open(os.path.join(os.path.dirname(__file__), 'objets_a_verifier.json'), 'w'))
