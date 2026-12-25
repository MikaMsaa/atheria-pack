# monter_suite.py parkour|voiture <prise> <debut> <fin> : essais de la suite (19/12), bruitages du jeu poses sur la prise -> page/<genre>.mp4 + copie pleine qualite
import sys,os,re,json,math,subprocess,zipfile,glob,numpy as np
G,P,a,b=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); SR=48000; FF='../../ffmpeg/bin/ffmpeg.exe'; s0,s1=map(int,os.environ.get('SAUTE','0,0').split(',')); nb=b-a-(s1-s0); D=nb/60; n=int(D*SR); I='../../../instances/Atheria-test-accueil/minecraft/'
A=os.environ['APPDATA']+'/PrismLauncher/assets'; O=json.load(open(A+'/indexes/17.json'))['objects']; C={}; rng=np.random.default_rng(4)
def dec(k,**s):
    if k not in C: C[k]=np.frombuffer(subprocess.run([FF,'-v','error','-i',s.get('p','-'),'-f','f32le','-ac','1','-ar',str(SR),'-'],input=s.get('d'),capture_output=True,check=True).stdout,np.float32).copy()
    return C[k]
mc=lambda q:dec(q,p=f"{A}/objects/{O['minecraft/sounds/'+q+'.ogg']['hash'][:2]}/{O['minecraft/sounds/'+q+'.ogg']['hash']}")
ZI={k:zipfile.ZipFile(next(j for j in glob.glob(I+'mods/*.jar') if re.search(k,j))) for k in('OAmP','ParCool','MTS Official')}
def mod(k,q): z=ZI[k]; return dec(k+q,d=z.read(next(f for f in z.namelist() if f.endswith(q+'.ogg'))))
sec=np.zeros((n,2)); rev=np.zeros((n,2))
def pose(x,f,g=1,pan=0,r=.25,v=1.):
    i=int((f-a-(min(max(f,s0),s1)-s0))/60*SR)
    if i<0 or i>=n: return
    if v!=1: x=np.interp(np.arange(0,len(x),v),np.arange(len(x)),x)
    x=x[:n-i]*g; s=np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],1); sec[i:i+len(x)]+=s; rev[i:i+len(x)]+=s*r
def pb(x,fc): f=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(f/(1+(q/fc)**4),len(x))
def boucle(x,f0,f1,g,v=1.):
    x=np.interp(np.arange(0,len(x),v),np.arange(len(x)),x); m=int((f1-f0)/60*SR); L=len(x); c=min(2400,L//4); y=np.zeros(m+L); i=0; w=np.minimum(1,np.minimum(np.arange(L),np.arange(L)[::-1])/c)
    while i<m: y[i:i+L]+=x*w; i+=L-c
    y=y[:m]; e=min(4800,m//3); y[:e]*=np.linspace(0,1,e); y[-e:]*=np.linspace(1,0,e); pose(y,max(f0,a),g,0,.1)
L=[l for l in open(os.environ.get('LOG') or I+'logs/latest.log',encoding='utf8',errors='ignore') if '[CAPT]' in l]; s=next(i for i,l in enumerate(L) if f'film debut {P}' in l and '_prep' not in l); e=next(i for i in range(s,len(L)) if 'film fin' in L[i]); L=L[s:e]
TR=[p for p in json.load(open(P+'.json')) if p['id']==P][0]['trajet']
pas=[(int(m[1]),float(m[2]),m[3]=='sol') for l in L for m in[re.search(r'pas (\d+) s (\S+) y \S+ lat \S+ (sol|air)',l)] if m]; S=lambda f:float(np.interp(f,[p[0] for p in pas],[p[1] for p in pas])); X0=0 if G=='voiture' else 2856.5
for q in range(int(D/1.3)+1): pose(mc(f'ambient/weather/rain{q%8+1}'),a+q*78,.16 if G=='parkour' else .09,0,.1)
for j,z in enumerate(TR['zombies']):                      # voix : seulement les plus proches
    K=z['cles']; f=a+rng.integers(0,90)
    while f<b:
        x=np.interp(f,[k[0] for k in K],[k[1] for k in K]); zz=np.interp(f,[k[0] for k in K],[k[3] for k in K]); d=math.hypot(x-X0-S(f),zz+1239.5)
        if d<9: pose(mc('mob/zombie/'+['say1','say2','say3','hurt1','hurt2'][int(rng.integers(5))]),f,(.9 if G=='parkour' else .55)/(1+d*.6),max(-.8,min(.8,(zz+1239.5)/max(d,.6))),.35,.66+.07*(j%4))
        f+=int(rng.integers(90,200))
if G=='parkour':
    d0=0
    for f in range(a,b):
        sol=any(p[2] for p in pas if abs(p[0]-f)<=6)
        if S(f)-d0>1.75 and sol: d0=S(f); pose(mc(f'step/stone{int(rng.integers(6))+1}'),f,.55,rng.uniform(-.15,.15),.3,1.05)
    for l in L:
        m=re.search(r'(parcool|touche) (\w+) image (\d+)',l)
        if not m: continue
        k,f=m[2],int(m[3]); w={'VAULT':('vault',.9),'SLIDE':('slide.loop',.7),'HANG_ON':('grabbing',1.),'CLIMB_UP':('grabbing',.8),'HORIZONTAL_WALL_RUN':('steps_double',1.),'breakfall':None}.get(k)
        if w: pose(mod('ParCool','action/'+w[0]),f,w[1],0,.3)
        if k in('jump','CLIMB_UP'): q=rng.normal(size=14000); pose(pb(q*np.sin(np.linspace(0,np.pi,14000))**2,500),f,.35,0,.1)       # souffle d'air
    pose(mod('ParCool','action/breakfall'),float(os.environ.get('CHUTE','706')),1.2,0,.4)
else:
    GO=int(os.environ.get('GO','420')); E=lambda q:mod('OAmP','camaro/'+q)
    pose(E('enginecamaro_cranking'),GO-62,.8); pose(E('enginecamaro_starting'),GO-40,1.); boucle(E('enginecamaro_idle_inside'),GO-34,GO+8,.8); boucle(E('enginecamaro_1500-ish_inside'),GO,GO+40,.9,1.1); boucle(E('enginecamaro_2000-ish_inside'),GO+25,GO+75,.9,1.25); boucle(E('enginecamaro_high1_inside'),GO+55,b,.85,1.0)
    for f in range(GO-290,GO+20,9): pose(mc('damage/hit%d'%(1+int(rng.integers(3)))),f+int(rng.integers(6)),.25+.35*min(1,(f-GO+290)/200),rng.uniform(-.8,.8),.2,rng.uniform(.5,.75))   # coups sur la tole
    for f in range(GO-190,GO,41): pose(mod('MTS Official','bullethit_glass%d'%(f%3)),f,.22,rng.uniform(-.5,.5),.2,.8)
    last=-99
    for l in L:
        m=re.search(r'percute \d+ image (\d+)',l)
        if m and int(m[1])-last>=3: last=f=int(m[1]); q=rng.normal(size=9000)*np.exp(-np.arange(9000)/1300); pose(pb(q,170),f,1.1,rng.uniform(-.3,.3),.2); pose(mc('damage/hit1'),f,.6,rng.uniform(-.4,.4),.2,.6); pose(mc('mob/zombie/hurt%d'%(1+last%2)),f,.35,rng.uniform(-.6,.6),.4,.75)
ir=rng.normal(size=(SR,2))*np.exp(-np.arange(SR)/(.25*SR))[:,None]; m=n+SR; w=np.stack([np.fft.irfft(np.fft.rfft(rev[:,c],m)*np.fft.rfft(ir[:,c],m),m)[:n] for c in(0,1)],1); w*=.4*np.abs(rev).max()/max(1e-9,np.abs(w).max())
x=np.tanh((sec+w)*1.05); x*=.89/np.abs(x).max(); x[-9000:]*=np.linspace(1,0,9000)[:,None]; x.astype(np.float32).tofile('sortie/son_suite.f32'); x.astype(np.float32).tofile(f'sortie/son_{G}.f32')
vf=f"trim=start_frame={a}:end_frame={b},select='not(between(n\\,{s0-a}\\,{s1-a-1}))',setpts=N/60/TB,curves=master='0/0 0.05/0.075 0.15/0.24 0.35/0.52 0.7/0.84 1/1',eq=saturation=1.1,fade=out:st={D-.3}:d=0.3"
for crf,mr,o in(('16','60M',f'suite_{G}.mp4'),('21','7400k',f'page/suite-{G}.mp4')):
    subprocess.run([FF,'-y','-v','error','-i',f'masters/{P}.mp4','-f','f32le','-ar',str(SR),'-ac','2','-i','sortie/son_suite.f32','-vf',vf,'-c:v','libx264','-preset','medium','-crf',crf,'-maxrate',mr,'-bufsize','20M','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-t',f'{D:.3f}',o],check=True); print(o,os.path.getsize(o)//1000000,'Mo')
