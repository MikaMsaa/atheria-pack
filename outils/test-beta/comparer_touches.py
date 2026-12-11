# Compare les touches d'un options.txt (apres un essai) avec celles du pack (config/atheria_accueil/touches.txt)
# et liste les touches en double. python -I comparer_touches.py <touches.txt> <options.txt>
import sys, collections
voulu = {}
for l in open(sys.argv[1], encoding='utf-8'):
    l = l.strip()
    if l.startswith('key_') and ':' in l:
        k, v = l.split(':', 1); voulu[k] = v
eu = {}
for l in open(sys.argv[2], encoding='utf-8', errors='replace'):
    l = l.strip()
    if l.startswith('key_') and ':' in l:
        k, v = l.split(':', 1); eu[k] = v
def norm(v): return v if ':' in v else v + ':NONE'
ecarts = [(k, voulu[k], eu.get(k)) for k in voulu if k in eu and norm(eu[k]) != norm(voulu[k])]
absents = [k for k in voulu if k not in eu]
hors = [k for k in eu if k not in voulu]
print('touches du pack : %d ; dans options.txt : %d ; identiques : %d ; ecarts : %d ; absentes du jeu : %d ; hors pack : %d' % (len(voulu), len(eu), len(voulu) - len(ecarts) - len(absents), len(ecarts), len(absents), len(hors)))
for e in ecarts[:40]: print('  ECART', e)
for k in absents[:20]: print('  ABSENTE', k, voulu[k])
for k in hors[:40]: print('  HORS PACK', k, eu[k])
par = collections.defaultdict(list)
for k, v in eu.items():
    if 'unknown' in v: continue
    par[norm(v)].append(k[4:])
d = {v: ks for v, ks in par.items() if len(ks) > 1}
print('touches partagees par plusieurs actions : %d' % len(d))
for v, ks in sorted(d.items()): print('  ', v, '->', ', '.join(ks))
