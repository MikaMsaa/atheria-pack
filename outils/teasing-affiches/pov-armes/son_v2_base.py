# son_v2_base.py : outils des bruitages V2 (lecture des sons du jeu, pose calee a l'image, mixage). Execute par son_v2.py.
import sys,os,re,json,math,glob,zipfile,subprocess,wave,numpy as np
V=sys.argv[1]; SR=48000; FF='../../ffmpeg/bin/ffmpeg.exe'; I='../../../instances/Atheria-test-accueil/minecraft/'; G=I+'tacz/tacz_default_gun/assets/tacz/'; A=os.environ['APPDATA']+'/PrismLauncher/assets'; O=json.load(open(A+'/indexes/17.json'))['objects']
exec('def cl(K,t):'+open('ordres_t2.py').read().split('def cl(K,t):')[1].split('def saut(')[0])
TR={p['id']:p['trajet'] for f in('tournage_t2.json','tournage_30.json','tournage_31.json') for p in json.load(open(f))}; TR['r30_entree']=TR.get('r30_entree') or TR['r30b_entree']
TIRS=json.load(open('tirs_30.json')); MORTS=json.load(open('morts_m249.json')); R1,R2=open('prises_m249.txt').read().split()
M=json.load(open('montage_v2.json',encoding='utf8'))[V]; CUT=M['cut']; NOMS=M['noms']; OTE=(108,118)
long=lambda c:c[2]-c[1]-(10 if c[0]=='r30b_chute' else 0)-(3 if c[0]=='SUITE_voiture' else 0)
T0=[0]
for c in CUT: T0.append(T0[-1]+long(c))
NF=T0[-1]; n=round(NF/60*SR); rng=np.random.default_rng(19)
def T(k,f):
    c=CUT[k]; o=0
    if c[0]=='r30b_chute': o=max(0,min(f,OTE[1])-OTE[0])
    if c[0]=='SUITE_voiture': o=min(max(f,638),641)-638
    return (T0[k]+f-c[1]-o)/60
IX={c[0]:i for i,c in enumerate(CUT)}; ici=IX.get; seg=lambda k:(T0[k]/60,T0[k+1]/60)
C={}; Z={}
JAR={'oa':'OAmP','pc':'ParCool','mts':'MTS Official','pf':'PresenceFootsteps','sp':'spore_','za':'zombieawareness'}
def zj(m):
    if m not in Z: Z[m]=zipfile.ZipFile(next(j for j in glob.glob(I+'mods/*.jar') if m.lower() in j.lower()))
    return Z[m]
def brut(k):
    if k in C: return C[k]
    s,q=k.split(':',1)
    if s=='mc': h=O['minecraft/sounds/'+q+'.ogg']['hash']; d=open(f'{A}/objects/{h[:2]}/{h}','rb').read()
    elif s=='tz': d=open(G+'tacz_sounds/'+q+'.ogg','rb').read()
    elif s=='lib': d=open('../../../trailer/son/libres/'+q,'rb').read()
    else: z=zj(JAR[s]); d=z.read(next(f for f in z.namelist() if f.endswith('/'+q+'.ogg')))
    C[k]=np.frombuffer(subprocess.run([FF,'-v','error','-i','-','-f','f32le','-ac','1','-ar',str(SR),'-'],input=d,capture_output=True,check=True).stdout,np.float32).astype(float); return C[k]
def rms(x,w=1440):
    c=np.cumsum(np.r_[0,x**2]); w=min(w,len(x)); return math.sqrt(max(1e-12,((c[w:]-c[:-w])/w).max()))
def prete(k):                                             # silence de tete coupe : le son commence sur l'image voulue ; niveau ramene a 0 dB efficace
    if ('p',k) in C: return C['p',k]
    x=brut(k); i=int(np.argmax(np.abs(x)>.04*np.abs(x).max())); x=x[max(0,i-48):].copy(); x/=rms(x); e=max(1,min(480,len(x)//4)); x[-e:]*=np.linspace(1,0,e); C['p',k]=x; return x
def pb(x,fc): f=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(f/np.sqrt(1+(q/fc)**4),len(x))
SEC=np.zeros((n+3*SR,2)); REV={'salle':np.zeros((n+3*SR,2)),'rue':np.zeros((n+3*SR,2))}; EV=[]
RET=set(int(l.split()[0]) for l in open(f'retirer_{V}.txt') if l.strip()) if os.path.exists(f'retirer_{V}.txt') else set()
def ev(t,k,db,quoi,pan=0.,v=1.,r=.15,lieu='rue',lp=None,duree=None,x=None,fin=.03):
    if t<0 or t>=NF/60-.02: return
    EV.append([t,k,db,quoi,0.]); num=len(EV); y=prete(k) if x is None else x
    if v!=1: y=np.interp(np.arange(0,len(y),v),np.arange(len(y)),y)
    if duree: y=y[:int(duree*SR)].copy(); e=min(len(y),int(fin*SR)); y[-e:]*=np.linspace(1,0,e)
    if lp: y=pb(y,lp)
    EV[-1]+=[y,pan,r,lieu]
# ---- allegement : un ou deux sons utiles a la fois ; l'ordre de passage donne la priorite ----
VOIX=r'zombie|grognement|horde|^cri|râle'
def poser():
    tirs=sorted(e[0] for e in EV if e[3].startswith('tir ')); raf=[t for t in tirs if any(0<abs(t-u)<.2 for u in tirs)]; garde=[]; pris={}
    def prio(e):
        q=e[3]; m=re.match(r'zombie à (\d+) m',q); return 0 if 'se jette' in q else 1 if 'tué' in q or 'percuté' in q else 2+int(m[1])/40 if m else 2.5
    def classe(q):
        if q.startswith(('tir ','souffle','pluie','moteur')) or ' : reload' in q: return None
        if 'corps percuté' in q: return None
        if re.search(VOIX,q): return 'voix',1.15
        if 'douille' in q: return 'douille',.55
        if 'balle dans la chair' in q: return 'chair',.4
        if 'corps qui tombe' in q: return 'chute',.6
        if 'main qui frappe' in q or 'coups sur la voiture' in q: return 'main',.42
        if 'éclaboussure' in q: return 'eau',.5
    for e in sorted(EV,key=lambda e:(9 if 'douille' in e[3] or 'éclabou' in e[3] else 8 if 'balle dans la chair' in e[3] else prio(e),e[0])):
        q=e[3]; t=e[0]
        if q.startswith('pas du joueur') and any(abs(t-u)<.15 for u in raf): continue     # couvert par la rafale
        c=classe(q)
        if c:
            L=pris.setdefault(c[0],[])
            if any(abs(t-u)<c[1] for u in L): continue
            if c[0] in('douille','chair','eau','chute') and sum(abs(t-g[0])<.16 for g in garde)>=2+(c[0]=='chute'): continue
            L.append(t)
        garde.append(e)
    garde.sort(key=lambda e:e[0]); der={}; g2=[]; auto=[seg(k) for k,c in enumerate(CUT) if c[0]=='SUITE_voiture']
    for e in garde:                                       # jamais deux fois le meme son de suite dans une famille ; pas de douille dans la voiture
        c=classe(e[3]); c=c and c[0]
        if c=='douille' and any(a<=e[0]<b for a,b in auto): continue
        if c and der.get(c)==e[1]: continue
        if c: der[c]=e[1]
        g2.append(e)
    garde=g2; vt=[e[0] for e in garde if (classe(e[3]) or ' ')[0]=='voix']; tir=[e for e in garde if e[3].startswith('tir ')]
    for j,(t,k,db,q,_,y,pan,rv,lieu) in enumerate(garde):
        m=None
        if q.startswith('tir '): nx=min([u[0]-t for u in tir if u[0]>t+.01] or [9]); m=.45 if nx<.2 else 1.3
        elif (classe(q) or ' ')[0]=='voix': m=max(.95,min(2.,min([u-t for u in vt if u>t+.01] or [2.])))
        elif not q.startswith(('pluie','moteur','souffle','essouffl')): m=(.5 if not ' : reload' in q else .7) if not re.search('tonnerre|démarre|pneus|glissade',q) else 3.
        if m and len(y)>m*SR: y=y[:int(m*SR)].copy(); f=int(m*SR*.45); y[-f:]*=np.linspace(1,0,f)**1.5
        garde[j]=[t,k,db,q,len(y)/SR]
        if j+1 in RET: continue
        i=round(t*SR); y=y[:len(SEC)-i]*10**(db/20); s=np.stack([y*math.sqrt((1-pan)/2),y*math.sqrt((1+pan)/2)],1); SEC[i:i+len(y)]+=s; REV[lieu][i:i+len(y)]+=s*rv
    EV[:]=garde
VU=[]
def tire(L,garde=6):                                      # jamais le meme echantillon deux fois de suite, ni dans les derniers entendus
    c=[k for k in L if k not in VU[-garde:]] or [k for k in L if k!=VU[-1]]; k=c[int(rng.integers(len(c)))]; VU.append(k); return k
S=lambda p,a,b:[f'{p}{i}' for i in range(a,b+1)]
GROGNE=S('mc:mob/zombie/say',1,3)+S('mc:mob/husk/idle',1,3)+S('mc:mob/zombie_villager/say',1,3)+S('mc:mob/drowned/idle',1,5)+S('sp:villager_ambient',1,3)+S('sp:husk_ambient',1,3)+S('sp:plagued_ambient',1,3)+S('za:investigate/zombie_investigate_',1,3)+['sp:infected_villager_ambient']
CRI=['za:target/zombie_target_1']+S('mc:mob/zoglin/angry',1,3)+S('mc:mob/zombie/hurt',1,2)+S('mc:mob/husk/hurt',1,2)+S('mc:mob/drowned/hurt',1,3)+['sp:infected_villager_hurt']
MORT=['mc:mob/zombie/death','mc:mob/husk/death1','mc:mob/husk/death2','mc:mob/drowned/death1','mc:mob/drowned/death2','mc:mob/zombie_villager/death','sp:infected_villager_death']
CHAIR=['tz:flesh_hit']+S('mts:bullethit_tissue',0,6); CORPS=['mc:damage/fallbig','mc:damage/fallsmall']+S('mc:damage/hit',1,3); TOLE=S('mc:mob/zombie/metal',1,3)
DOUILLE=S('mts:casing762_',0,3); EAU=S('mts:casing37_water',0,3)
_l=set(x.split('/sounds/')[-1] for x in zj('PresenceFootsteps').namelist()); PAS={g:[f'pf:{g}{i}' for i in range(1,40) if f'{g}{i}.ogg' in _l] for g in('marble/marble_run','marble/marble_walk','concrete/concrete_run','concrete/concrete_walk','metalbox/metalbox_run','water/water_through')}
SOL={'marble':'carrelage','concrete':'béton','metalbox':'toit de conteneur'}
def pas(t,g,db,lieu,mouille=False):
    ev(t,tire(PAS[g],4),db,'pas du joueur ('+SOL[g.split('/')[0]]+')',rng.uniform(-.12,.12),rng.uniform(.95,1.05),.2,lieu)
    if mouille: ev(t,tire(PAS['water/water_through'],4),db-7,'éclaboussure du pas',0,rng.uniform(.95,1.1),.05,lieu)
def nappe(k,t0,t1,db,quoi,lp=None,fin=.12,deb=.12,x=None):
    y=brut(k) if x is None else x; y=y/rms(y,SR//2); m=int((t1-t0)*SR); L=len(y); c=max(1,min(9600,L//4)); o=np.zeros(m+L); i=0; w=np.sqrt(np.minimum(1,np.minimum(np.arange(L),np.arange(L)[::-1])/c))
    if x is not None: o[:min(m,L)]=y[:min(m,L)]
    else:
        while i<m: o[i:i+L]+=y*w; i+=L-c
    o=o[:m]; e=int(deb*SR); o[:e]*=np.linspace(0,1,e); e=int(fin*SR); o[-e:]*=np.linspace(1,0,e); ev(t0,k,db,quoi,0,1,0,'rue',lp,x=o)
def pluie(t0,t1,db,quoi='pluie'):
    L=[brut(f'mc:ambient/weather/rain{i}') for i in range(1,9)]; m=int((t1-t0)*SR); o=np.zeros(m+8*SR); i=0; e=0
    while i<m: q=L[e%8]/rms(L[e%8],SR//4); o[i:i+len(q)]+=q*np.sin(np.linspace(0,np.pi,len(q))); i+=len(q)//2; e+=1
    nappe('mc:ambient/weather/rain1 a rain8',t0,t1,db,quoi,x=o[:m])
def anim(a,nom,t,db,lieu):
    for q,e in json.load(open(G+f'animations/{a}.animation.json',encoding='utf8'))['animations'][nom]['sound_effects'].items():
        for z in (e if isinstance(e,list) else [e]):
            f=z['effect'].split(':')[-1]; g='m870/m870_reload_loop_shellin_0%d'%(1+len(EV)%3) if 'shellin' in f else f
            if os.path.exists(G+'tacz_sounds/'+g+'.ogg'): ev(t+float(q),'tz:'+g,db-(7 if re.search('mvt|cloth|up$|raise|shoulder|turnover',g) else 0),f'{a} : '+g.split('/')[-1].replace(a+'_','').replace('_',' '),.1,1,.15,lieu)
# ---- mixage ----
def conv(x,d,ret):
    ir=np.random.default_rng(3).normal(size=(int(d*3*SR),2))*np.exp(-np.arange(int(d*3*SR))/(d*SR/2.2))[:,None]; ir[:int(ret*SR)]=0; ir/=np.sqrt((ir**2).sum(0)); m=len(x)+len(ir)
    return np.stack([np.fft.irfft(np.fft.rfft(x[:,c],m)*np.fft.rfft(ir[:,c],m),m)[:len(x)] for c in(0,1)],1)
def limite(x,haut=10**(-3.6/20)):
    p=np.abs(x).max(1); g=np.minimum(1,haut/np.maximum(p,1e-9)); w=240; N_=len(g)//w+2; gp=np.pad(g,(0,N_*w-len(g)),constant_values=1).reshape(-1,w).min(1); gp=np.minimum(gp,np.minimum(np.r_[gp[1:],1],np.r_[1,gp[:-1]]))
    for i in range(1,len(gp)): gp[i]=min(gp[i],gp[i-1]+(1-gp[i-1])*.06)
    return x*np.minimum(np.interp(np.arange(len(g)),np.arange(len(gp))*w+w/2,gp),g)[:,None]
def mesure(x):
    r=subprocess.run([FF,'-hide_banner','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','ebur128=peak=true','-f','null','-'],input=x.astype(np.float32).tobytes(),capture_output=True).stderr.decode('utf8','ignore'); r=r[r.rfind('Summary'):]
    return float(re.search(r'I:\s+(-?[\d.]+)',r)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',r)[1])
def wav(nom,y):
    q=(np.clip(y,-1,1)*(2**23-1)).astype(np.int32); by=q.astype('<i4').reshape(-1,1).view(np.uint8).reshape(-1,4)[:,:3].tobytes(); w=wave.open(nom,'wb'); w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR); w.writeframes(by); w.close()
def finir(souf):
    poser()
    mix=(SEC+conv(REV['salle'],.35,.012)+conv(REV['rue'],.5,.03))[:n]; e=int(.02*SR); mix[-e:]*=np.linspace(1,0,e)[:,None]; g=1.
    h=-3.6
    for _ in range(6):                                    # niveau -17,5 LUFS et crete vraie sous -3 dBTP
        i,p=mesure(limite(mix*g,10**(h/20))); g*=10**((-17.5-i)/20); h-=max(0,p+3.1)
    for _ in range(8):                                    # la crete d'abord, a niveau fixe
        i,p=mesure(limite(mix*g,10**(h/20)))
        if p<=-3.05: break
        h-=max(.1,p+3.1)
    x=limite(mix*g,10**(h/20)); i,p=mesure(x); print(f'{V} s : sonie {i} LUFS, crete vraie {p} dBTP, {len(EV)} sons, souffle {souf}, gain {20*math.log10(g):.1f} dB'); x.astype(np.float32).tofile(f'sortie/son{V}_v2.f32')
    noirs=[k for k,c in enumerate(CUT) if c[0] in('VIDE','TITRE')]; fb=T0[min(k for k in noirs if all(j in noirs for j in range(k,len(CUT))))]/60; bon=np.zeros((n,2)); t=.3; q=0
    while t<fb-.2: y=pb(brut(f'mc:mob/warden/heartbeat_{q%4+1}'),170); y=y/rms(y); i=int(t*SR); y=y[:n-i]*10**(-22/20); bon[i:i+len(y)]+=y[:,None]; t+=max(.36,.80-.022*t); q+=1
    tt=np.arange(n)/SR; fs=T0[5 if V=='50' else 6]/60; al=np.sin(2*np.pi*np.cumsum(430+110*np.sin(2*np.pi*tt/1.15))/SR); al=pb(np.tanh(al*2),1300); bon+=(al/rms(al)*10**(-36/20)*(tt<fs)*np.minimum(1,tt/3)*np.clip((fs-tt)/.3,0,1))[:,None]
    wav(f'son{V}_bruitages_V2.wav',x); wav(f'son{V}_bonus_coeur_sirene_V2.wav',limite(bon))
    tc=lambda t:'%02d:%05.2f'%(int(t//60),t%60); o=[f'Vidéo POV, version 2 ({NF/60:.1f} s) : liste des sons, plan par plan','Pour en retirer un, donne son numéro. Temps en minutes:secondes.centièmes depuis le début de la vidéo.']
    for k,c in enumerate(CUT):
        u0,u1=seg(k); o+=['',f'PLAN {k+1} : {NOMS[k]} ({tc(u0)} à {tc(u1)})']; q=sorted((e_[0],i_+1) for i_,e_ in enumerate(EV) if u0-1e-6<=e_[0]<u1-1e-6)
        for t,i_ in q: e_=EV[i_-1]; o.append(f'  n° {i_:<4} {tc(t)} à {tc(min(NF/60,t+e_[4]))}  {e_[3]}  [{e_[1]}]'+('  RETIRÉ' if i_ in RET else ''))
        if not q: o.append('  aucun nouveau son')
    open(f'LISTE-SONS-{V}s-V2.txt','w',encoding='utf-8-sig',newline='').write('\r\n'.join(o)); json.dump([[round(e_[0]*60,1)]+e_[1:4] for e_ in EV],open(f'sortie/ev{V}_v2.json','w',encoding='utf8'),ensure_ascii=False)
