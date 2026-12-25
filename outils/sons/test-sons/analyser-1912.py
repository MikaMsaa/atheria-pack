# Lit les journaux du test : sons par etape, lignes cles, musiques (debut/fin), avertissements KubeJS nouveaux.
import re,io,sys,collections
N=sys.argv[1]; A=sys.argv[2]
rd=lambda p: io.open(p,encoding='utf-8',errors='replace').read().splitlines()
et='(avant)'; c=collections.OrderedDict(); c[et]=collections.Counter(); cles=[]; h={}
for l in rd(N+'/client.log'):
    m=re.search(r'\[TEST SONS\] etape \d+ : (.*?) -> ',l)
    if m: et=m[1]; c.setdefault(et,collections.Counter()); cles.append('\n## '+l[:150]); continue
    m=re.search(r'\[TEST SONS\] SON (\S+)',l)
    if m:
        c[et][m[1]]+=1
        if re.search('vie.groupe|:ile|signal|musique',m[1]): cles.append('   '+l[:150])
    elif re.search(r'TEST SONS|Atheria sons',l): cles.append(' * '+l[:190])
print('\n'.join(cles)); print('\n===== COMPTES PAR ETAPE')
for k,v in c.items(): print('-',k,dict(v))
norm=lambda l: re.sub(r'-?\d+([.,]\d+)?','#',re.sub(r'^\[[\d:.]+\]\s*','',l))
for f in('startup','client','server'):
    av={norm(l) for l in rd(f'{A}/{f}.log') if re.search(r'\[(WARN|ERROR)\]',l)}
    nv=collections.OrderedDict()
    for l in rd(f'{N}/{f}.log'):
        if re.search(r'\[(WARN|ERROR)\]',l) and norm(l) not in av: nv.setdefault(norm(l),[l,0])[1]+=1
    print(f'\n===== {f} : {len(nv)} avertissements/erreurs nouveaux'); [print(f'x{n} {l[:260]}') for l,n in list(nv.values())[:40]]
