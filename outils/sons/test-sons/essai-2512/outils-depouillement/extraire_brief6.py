import json, html, os, sys
p = r"C:\Users\El-Afdal\.claude\projects\C--Users-El-Afdal-Desktop-Atheria-Zombie-Edition-outils\973e6714-6024-4a55-857c-1f6d73c28b39.jsonl"
dest = sys.argv[1]
trouve = None
with open(p, encoding='utf-8') as f:
    for n, l in enumerate(f):
        if 'rustine sons6.rustine' not in l: continue
        try: j = json.loads(l)
        except Exception: continue
        def textes(o):
            if isinstance(o, str):
                if 'rustine sons6.rustine' in o and '@@ 233 235 f6b1607f' in o: yield o
            elif isinstance(o, dict):
                for v in o.values(): yield from textes(v)
            elif isinstance(o, list):
                for v in o: yield from textes(v)
        for t in textes(j):
            if trouve is None: trouve = (n, j.get('type'), t)
if not trouve: sys.exit('brief 6 introuvable dans la transcription')
n, ty, t = trouve
print('ligne', n, ty, len(t), 'caracteres')
open('brief_G6.txt', 'w', encoding='utf-8', newline='\n').write(t)
L = t.split('\n')
i = next(k for k, l in enumerate(L) if l.strip().startswith('===== rustine sons6.rustine'))
j = next(k for k, l in enumerate(L) if k > i and l.strip().startswith('===== fin de la rustine'))
out = []
for l in L[i + 1:j]:
    assert l.startswith('      ') or l.strip() == '', repr(l)
    out.append(html.unescape(l[6:]))
cible = os.path.join(dest, 'sons6.rustine')
if os.path.exists(cible): sys.exit('existe deja : ' + cible)
open(cible, 'w', encoding='utf-8', newline='\n').write('\n'.join(out) + '\n')
print('sons6.rustine', len(out), 'lignes ; derniere', repr(out[-1]), '; avant-derniere', repr(out[-2][:60]))
