# Compare la copie a l'index du commit teste, puis pose les reglages du test (copie seulement).
import tomllib,hashlib,os,sys,subprocess,re,io,shutil
R=sys.argv[1]; M=R+'/instances/Atheria-Test-Sons/minecraft'; C='72613d37'
show=lambda p: subprocess.run(['git','-C',R,'show',f'{C}:{p}'],capture_output=True,check=True).stdout
idx=tomllib.loads(show('index.toml').decode('utf-8'))
def h(p,a):
    d=hashlib.new(a)
    with open(p,'rb') as f:
        for b in iter(lambda:f.read(1<<20),b''): d.update(b)
    return d.hexdigest()
manq=[];diff=[];prevus=set();ok=0
for f in idx['files']:
    if f.get('metafile'):
        t=tomllib.loads(show(f['file']).decode('utf-8'))
        if t.get('side')=='server': continue
        p=os.path.join(os.path.dirname(f['file']),t['filename']).replace('\\','/')
        if t.get('option',{}).get('optional'): print('optionnel',p,os.path.exists(M+'/'+p))
        a,v=t['download']['hash-format'],t['download']['hash']
    else: p,a,v=f['file'],f.get('hash-format',idx['hash-format']),f['hash']
    prevus.add(p.lower())
    if not os.path.exists(M+'/'+p): manq.append(p); continue
    if a in hashlib.algorithms_available and h(M+'/'+p,a).lower()!=v.lower(): diff.append((p,f.get('preserve',False)))
    else: ok+=1
print('conformes',ok,'manquants',len(manq),manq[:20]); print('differents',len(diff),diff[:40])
print('mods hors index:',[x for x in os.listdir(M+'/mods') if x.endswith('.jar') and ('mods/'+x).lower() not in prevus])
for d in ('client_scripts','server_scripts','startup_scripts'):
    for x in os.listdir(f'{M}/kubejs/{d}'):
        if f'kubejs/{d}/{x}'.lower() not in prevus: print('script hors index:',d,x)
if '--regler' in sys.argv:
    p=M+'/kubejs/client_scripts/atheria_sons.js'; s=io.open(p,encoding='utf-8',newline='').read()
    a='fondSilenceMin: 2400, fondSilenceMax: 6000, fondPremier: 600'; assert s.count(a)==1
    io.open(p,'w',encoding='utf-8',newline='').write(s.replace(a,'fondSilenceMin: 100, fondSilenceMax: 200, fondPremier: 100'))
    p=M+'/options.txt'; s=io.open(p,encoding='utf-8',newline='').read()
    # la copie avait la musique a 0.0 : le moteur ne jouerait aucune piste
    for k,v in (('master','0.01'),('music','0.7')): s,n=re.subn(rf'soundCategory_{k}:[\d.]+',f'soundCategory_{k}:{v}',s); assert n==1
    io.open(p,'w',encoding='utf-8',newline='').write(s)
    shutil.copy(R+'/outils/sons/test-sons/zz_test_sons.scenario-musique-1912.js',M+'/kubejs/client_scripts/zz_test_sons.js')
    print('reglages poses ; atheria-maj.desactive',os.path.exists(M+'/atheria-maj.desactive'))
