# sons.py : rejoue le mixage V2 (son_v2.py, sans rien reecrire de ses sorties) et sort un evenement par bruitage -> sons.json + WAV mono. A lancer depuis pov-armes.
import sys,os,re,json,shutil,collections
sys.argv=['x','50']; H='vegas_detaille/'; OUT='../../../trailer/A REGARDER/POV armes V2/Vegas/medias/sons_detail/'
b=open('son_v2_base.py',encoding='utf8').read(); s=open('son_v2.py',encoding='utf8').read(); s=s[s.index('DB={'):]
def rep(t,a,c,n=1): assert t.count(a)==n,(a,t.count(a)); return t.replace(a,c)
META={}; SRC={}; NAP={}; REC=[]
b=rep(b,"        garde[j]=[t,k,db,q,len(y)/SR]\n","        REC.append(dict(n=j+1,t=t,k=k,db=db,q=q,y=y,pan=pan,r=rv,lieu=lieu,m=m,y0=META[id(garde[j])].pop('y0'),**META[id(garde[j])])); garde[j]=[t,k,db,q,len(y)/SR]\n")
b=rep(b,"    while i<m: q=L[e%8]","    while i<len(o)-SR: q=L[e%8]"); b=rep(b,"L=[brut(f'mc:ambient/weather/rain{i}') for i in range(1,9)]; m=int((t1-t0)*SR); o=np.zeros(m+8*SR)","L=[brut(f'mc:ambient/weather/rain{i}') for i in range(1,9)]; m=int((t1-t0)*SR); o=np.zeros(m+20*SR)")
b=rep(b,"o[i:i+len(q)]+=q*np.sin(np.linspace(0,np.pi,len(q)))","o[i:i+len(q)]+=(q*np.sin(np.linspace(0,np.pi,len(q))))[:len(o)-i]"); b=rep(b,"t0,t1,db,quoi,x=o[:m])","t0,t1,db,quoi,x=o[:m]); META[id(EV[-1])]['brut']=o[:m+8*SR]/rms(o[:m],SR//2)")
b=rep(b,"o=np.zeros(m+L); i=0","o=np.zeros(m+L+9*SR); i=0"); b=rep(b,"        while i<m: o[i:i+L]+=y*w; i+=L-c\n    o=o[:m]","        while i<m+8*SR: o[i:i+L]+=(y*w)[:len(o)-i]; i+=L-c\n    long_=o[:m+8*SR].copy(); o=o[:m]"); b=rep(b,"'rue',lp,x=o)","'rue',lp,x=o); META[id(EV[-1])]['brut']=long_")
s=rep(s,"R_.append((y/rms(y),os.path.basename(p)))","yy=y/rms(y); SRC[id(yy)]=max(0,i-480),h,h; R_.append((yy,os.path.basename(p)))"); s=rep(s,"v,.06,li,x=y/rms(y))","v,.06,li,x=y/rms(y)); META[id(EV[-1])]['src']=(max(0,c-480),480,1440)")
s=rep(s,"db,quoi,0,1,0,x=o)","db,quoi,0,1,0,x=o); META[id(EV[-1])]['stems']=stems(f0,f1,dedans,tm,gain,dop)")
s=rep(s,"finir(SOUF)","")
BASE_=b; exec(compile(b,'base','exec')); ev0=ev
def ev(t,k,db,quoi,pan=0.,v=1.,r=.15,lieu='rue',lp=None,duree=None,x=None,fin=.03):
    n_=len(EV); ev0(t,k,db,quoi,pan,v,r,lieu,lp,duree,x,fin)
    if len(EV)>n_: META[id(EV[-1])]=dict(v=float(v),lp=lp,duree=duree,fin=fin,y0=EV[-1][5]); (id(x) in SRC) and META[id(EV[-1])].update(src=SRC[id(x)])
def stems(f0,f1,dedans,tm,gain,dop):
    suf='_inside' if dedans else ''; f2=f1+(60 if dop is None else 0); m=int((tm(f2)-tm(f0))*SR); ff=np.interp(np.arange(m)/SR+tm(f0),[tm(f) for f in range(f0,f2+1)],range(f0,f2+1)); r=np.interp(ff,[x[0] for x in RPM],[x[1] for x in RPM]); o={}
    for nom,base,lo,hi in(('enginecamaro_idle',900,-999,1500),('enginecamaro_1500-ish',1500,1000,2300),('enginecamaro_2000-ish',2200,1700,3900),('enginecamaro_high1',5200,3200,9999)):
        y=brut('oa:camaro/'+nom+suf); y=y/rms(y,SR//4); L=len(y); c=min(4800,L//4); bo=y[:L-c].copy(); bo[:c]=bo[:c]*np.sqrt(np.linspace(0,1,c))+y[L-c:]*np.sqrt(np.linspace(1,0,c)); ph=np.cumsum(np.clip(r/base,.7,1.5)*(dop if dop is not None else 1))%(len(bo)-1)
        z=np.interp(ph,np.arange(len(bo)),bo)*np.sqrt(np.clip((r-lo)/400,0,1)*np.clip((hi-r)/600,0,1))*10**(np.interp(r,[900,2000,5900],[-7,-3,0])/20)*(gain if gain is not None else 1)
        if np.abs(z).max()>1e-4: o[nom+suf]=z
    return o
exec(compile(s,'son','exec')); poser(); H='vegas_detaille/'
fi=BASE_[BASE_.index('    mix=(SEC+conv'):BASE_.index("; print(f'{V} s : sonie")]; exec(compile('if 1:\n'+fi,'fin','exec'))
ref=np.fromfile('sortie/son50_v2.f32',np.float32).reshape(-1,2); assert len(REC)==257,len(REC); print('rejeu : ecart max avec le mixage livre',np.abs(x-ref).max(),' gain %.1f dB'%(20*math.log10(g)),'limiteur',round(h,2))
mg=mix*g; num=(np.abs(mg)).max(1); LIM=np.where(num>1e-6,np.abs(x).max(1)/np.maximum(num,1e-9),1.); sec=np.zeros_like(mg)
LIM_=np.r_[LIM,np.full(9*SR,LIM[-1])]
# ---- evenements Vegas ----
if os.path.exists(OUT): shutil.rmtree(OUT)                # dossier fabrique par ce script seulement
CATS=[('AK','TIRS AK-47'),('GLOCK','TIRS GLOCK'),('M249','TIRS M249'),('DOUILLES','DOUILLES'),('MECA','RECHARGES ET MECANISMES'),('ZOMBIES','ZOMBIES VOIX'),('SOUFFLE','JOUEUR SOUFFLE'),('PAS','JOUEUR PAS'),('EAU',"JOUEUR PAS DANS L'EAU"),('PARKOUR','JOUEUR PARKOUR'),('IMPACTS','IMPACTS ET CORPS'),('MOTEUR','VOITURE MOTEUR'),('VMECA','VOITURE BRUITS'),('VCHOCS','VOITURE CHOCS ET VITRES'),('PLUIE','PLUIE'),('TONNERRE','TONNERRE'),('COEUR','COEUR'),('SIRENE','SIRENE')]
def cat(q):
    for c,m_ in(('AK','tir ak47'),('GLOCK','tir glock'),('M249','tir m249'),('DOUILLES','douille'),('MECA',r' : reload|clic|Glock sorti'),('SOUFFLE','souffl|effort'),('PLUIE','^pluie'),('TONNERRE','tonnerre'),('MOTEUR','^moteur'),('VMECA','démarre|pneus|essuie'),('EAU','éclabou|^eau '),('PAS','^pas du joueur'),('VCHOCS','main qui frappe|coups sur la voiture|percuté par la voiture|^corps percuté'),('ZOMBIES',VOIX),('IMPACTS','coup reçu|balle|corps qui tombe|le joueur tombe'),('PARKOUR','.')):
        if re.search(m_,q): return c
def joli(q): return q.replace('tir ak47','tir AK-47').replace('tir glock_17','tir Glock').replace('tir m249','tir M249').replace('ak47 : reload empty ','recharge AK : ')
F={}; PIC={}
def media(cle,c,nom,arr):                                 # WAV mono, crete a -0,3 dB ; rend (chemin, crete d'origine)
    if cle in F: return F[cle]
    nom=re.sub(r'[^\w .+-]','_',nom); d=OUT+c+'/'; os.makedirs(d,exist_ok=True); p=float(np.abs(arr).max()); q=(arr/p*.966*(2**23-1)).astype('<i4').reshape(-1,1).view(np.uint8).reshape(-1,4)[:,:3].tobytes(); f=d+nom+'.wav'; assert not os.path.exists(f),f
    w=wave.open(f,'wb'); w.setnchannels(1); w.setsampwidth(3); w.setframerate(SR); w.writeframes(q); w.close(); F[cle]=(c+'/'+nom+'.wav',p/.966,len(arr)); return F[cle]
E_=[]
def pose(c,nom,n_,t,med,off,L,gain,pan,fi,fo,cfo,y=None):  # off et L en echantillons ; gain lineaire hors normalisation du WAV
    f,p,tot=med; i=round(t*SR); L=min(L,tot-off); yy=np.abs(y[:L]) if y is not None else None
    if c not in('COEUR','SIRENE'):
        z=LIM_[i:i+L]; w_=(yy**2)[:len(z)] if yy is not None else np.ones(len(z)); gain=gain*g*float(np.sqrt((w_*z[:len(w_)]**2).sum()/w_.sum()))
    k_=next(k for k in range(len(CUT)) if T0[k]/60<=t+1e-6<T0[k+1]/60); E_.append(dict(c=c,nom=f'n{n_} {nom} - plan {k_+1}',n=str(n_),plan=k_+1,t=t,f=f,off=off/SR,L=L/SR,g=gain*p,pan=float(pan),fi=fi/SR,fo=min(fo,L)/SR,cfo=cfo))
court=lambda k:k.split(':',1)[1].split('/')[-1].replace('.wav','')
orig=set(); vu=False
for e in REC:
    c=cat(e['q']); gain=10**(e['db']/20); q=joli(e['q']); k=e['k']; y=e['y']; n_=e['n']; v=e['v']; m=e['m']
    coupe=m and len(e['y0'])>m*SR
    if coupe: L=len(y); fo=int(m*SR*.45)*1.17; cfo='Fast'     # (1-u)^1.5 du mixage ~ courbe Fast un peu plus longue
    elif e['duree'] and len(y)>=int(e['duree']*SR)-2: L=len(y); fo=min(L,int(e['fin']*SR)); cfo='Linear'
    else: L=len(y); fo=480/v; cfo='Linear'
    if e.get('stems'):
        o=e['stems']; noms={'idle':'ralenti','1500-ish':'bas régime','2000-ish':'moyen régime','high1':'haut régime'}; qq='moteur, vue de la rue : ' if len(o)==1 else "moteur dans l'habitacle : "
        for j,(nom,z) in enumerate(o.items()):
            on=np.flatnonzero(np.abs(z)>1e-3); a0=0 if on[0]<1200 else on[0]; z1=min(len(y),on[-1]+1); lab=next(w_ for u_,w_ in noms.items() if u_ in nom)
            pose(c,qq+lab,f"{n_}{'abcd'[j] if len(o)>1 else ''}",e['t']+a0/SR,media((n_,nom),c,f'n{n_} {nom}',z),a0,z1-a0,gain,0,1200 if a0==0 else 0,1200 if z1==len(y) else 240,'Linear',z[a0:z1])
        orig|={'oa:camaro/'+u_ for u_ in o}; continue
    if 'brut' in e:
        if c=='PLUIE' and e['db']==-39 and e['t']>40: vu=gain; continue     # deux pluies identiques superposees : un seul evenement, gains additionnes
        if vu and c=='PLUIE' and e['db']==-38 and e['t']>40: gain+=vu; n_='248+249'
        pose(c,q,n_,e['t'],media(('n',n_),c,f'n{n_} '+('pluie rue' if c=='PLUIE' and 'toit' not in q else 'pluie sur le toit'),e['brut']),0,len(y),gain,0,.12*SR,.12*SR,'Linear',y); orig|={k} if 'rain_inside' in k else {f'mc:ambient/weather/rain{i_}' for i_ in range(1,9)}; continue
    orig.add(k)
    if 'src' in e:                                        # souffle : extrait du vrai enregistrement, 1,5 s de marge de chaque cote
        o0,fa,fb=e['src']; X=brut(k if '/' in k else 'lib:souffle_1103/'+k.split(':')[1]); mg0=min(int(1.5*SR/v),int(o0/v)); tot=min(mg0+int(len(y)+1.5*SR),int((len(X)-2-o0)/v)+mg0); z=np.interp(o0+(np.arange(tot)-mg0)*v,np.arange(len(X)),X)
        yb=X[o0:o0+int(round(len(e['y0'])*v))].copy(); h1=len(yb); yb[:fa]*=np.linspace(0,1,fa); yb[-fb:]*=np.linspace(1,0,fb); nrm=rms(yb); orig.discard(k); orig.add('lib:souffle_1103/breathless_man_1103.wav')
        pose(c,q,n_,e['t'],media(('n',n_),c,f'n{n_} souffle',z/nrm),mg0,len(y),gain,e['pan'],fa/v,(fb/v if not coupe else fo),'Linear' if not coupe else 'Fast',y); continue
    X=brut(k); i0=max(0,int(np.argmax(np.abs(X)>.04*np.abs(X).max()))-48); nrm=rms(X[i0:]); av=int(i0/v); tot=av+int(np.ceil((len(X)-i0)/v)); z=np.interp(i0+(np.arange(tot)-av)*v,np.arange(len(X)),X) if v!=1 else X
    if v==1: av=i0
    if e['lp']: z=pb(z,e['lp'])
    nom=court(k)+(f' vitesse {v:.3f}' if v!=1 else '')+(f" etouffe {e['lp']}Hz" if e['lp'] else ''); cle=(c,k,round(v,9),e['lp'])
    if cle not in F and os.path.exists(OUT+c+'/'+re.sub(r'[^\w .+-]','_',nom)+'.wav'): nom=f'n{n_} '+nom
    pose(c,q,n_,e['t'],media(cle,c,nom,z/nrm),av,L,gain,e['pan'],0,fo,cfo,y)
# ---- coeur et sirene (option, muets comme dans la version livree) ----
fb=2756/60; t=.3; q=0
while t<fb-.2: y=pb(brut(f'mc:mob/warden/heartbeat_{q%4+1}'),170); nr=rms(y); dt=max(.36,.80-.022*t); Lb=min(len(y),int((2*max(.36,.80-.022*(t+dt))-.02)*SR)); pose('COEUR',f'battement {q+1}',f'C{q+1}',t,media(('c',q%4),'COEUR',f'heartbeat_{q%4+1} etouffe 170Hz',y/nr),0,Lb,10**(-22/20)*math.sqrt(2),0,0,int(.15*SR),'Linear'); t+=dt; q+=1
orig|={f'mc:mob/warden/heartbeat_{i_}' for i_ in range(1,5)}
fs=T0[5]/60; tt=np.arange(n)/SR; al=np.sin(2*np.pi*np.cumsum(430+110*np.sin(2*np.pi*tt/1.15))/SR); al=pb(np.tanh(al*2),1300); pose('SIRENE',"sirène d'alarme (synthèse)",'S1',0,media('sir','SIRENE','sirene synthese',al/rms(al)),0,int(fs*SR),10**(-36/20)*math.sqrt(2),0,3*SR,.3*SR,'Linear')
# ---- sons d'origine, intacts ----
d=OUT+'_ORIGINAUX/'; os.makedirs(d,exist_ok=True)
for k in sorted(orig):
    z=brut(k); w=wave.open(d+k.split(':')[0]+' '+k.split(':',1)[1].replace('/','_').replace('.wav','')+'.wav','wb'); w.setnchannels(1); w.setsampwidth(3); w.setframerate(SR); w.writeframes((np.clip(z,-1,1)*(2**23-1)).astype('<i4').reshape(-1,1).view(np.uint8).reshape(-1,4)[:,:3].tobytes()); w.close()
# ---- une piste par couche : deux sons d'une meme piste ne se touchent jamais (sinon Vegas les fond) ----
PI=[]
for c,nom in CATS:
    L_=[]
    for e in sorted((e for e in E_ if e['c']==c),key=lambda e:e['t']):
        for p in L_:
            if p[-1]['t']+p[-1]['L']+.002<=e['t']: p.append(e); break
        else: L_.append([e])
    PI+=[dict(c=c,nom=nom+(f' {i_+1}' if len(L_)>1 else ''),ev=p) for i_,p in enumerate(L_)]; print(f'{nom:26s} {sum(map(len,L_)):4d} sons, {len(L_)} pistes, gain max {20*math.log10(max(e["g"] for p in L_ for e in p)):+.1f} dB')
json.dump(PI,open(H+'sons.json','w',encoding='utf8'),ensure_ascii=False,indent=0); print(len(E_),'evenements,',len(PI),'pistes,',len(F),'WAV,',sum(os.path.getsize(os.path.join(a,f_)) for a,_,fs_ in os.walk(OUT) for f_ in fs_)>>20,'Mo')
# ---- somme modele (sans reverb) contre partie seche du mixage livre ----
sys.path.insert(0,H); from lire import lire; sec=np.zeros((n+9*SR,2)); C2={}
for p in PI:
    if p['c'] in('COEUR','SIRENE'): continue
    for e in p['ev']:
        if e['f'] not in C2: C2[e['f']]=lire(OUT+e['f'])[0][:,0]
        a0=round(e['off']*SR); L=round(e['L']*SR); z=C2[e['f']][a0:a0+L]*e['g']; L=len(z); fi=int(e['fi']*SR); fo=int(e['fo']*SR); z=z.copy()
        if fi: z[:fi]*=np.linspace(0,1,fi)
        if fo: u=np.linspace(1,0,fo); z[-fo:]*=u**2 if e['cfo']=='Fast' else u
        i=round(e['t']*SR); sec[i:i+L]+=np.stack([z*math.sqrt((1-e['pan'])/2),z*math.sqrt((1+e['pan'])/2)],1)
vrai=SEC[:n]*g*LIM[:,None]; dif=sec[:n]-vrai; print('partie seche : ecart %.1f dB sous le signal, crete modele %.2f'%(10*np.log10((dif**2).sum()/(vrai**2).sum()),np.abs(sec).max())); sec[:n].astype(np.float32).tofile(H+'modele_sec.f32')
