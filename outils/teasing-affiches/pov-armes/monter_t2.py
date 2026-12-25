# monter_t2.py <prefixe> <fin_a|fin_g|fin_m> : montage du test 2. Lumiere finale (torche, rouge de secours, eclair des tirs) posee en post sur les images du jeu ; sons du jeu + souffle synthetise.
import sys,os,json,subprocess,math,re,numpy as np
from PIL import Image
pre,fin=sys.argv[1:3]; S=2; SR=48000; W,H=1920,1080; FF='../../ffmpeg/bin/ffmpeg.exe'
PL={p['id'][len(pre)+1:]:p['trajet'] for p in json.load(open('tournage_t2.json'))}
TIRS=json.load(open('tirs_t2.json'))          # {plan:[images des tirs reussis]} lu dans le journal du jeu
exec(open('ordres_t2.py').read().split('def cl(K,t):')[1].join(['def cl(K,t):','']).split('def saut(')[0])
G='../../../instances/Atheria-test-accueil/minecraft/tacz/tacz_default_gun/assets/tacz/'; A=os.environ['APPDATA']+'/PrismLauncher/assets'
O=json.load(open(A+'/indexes/17.json'))['objects']
def lire(p):
    b=subprocess.run([FF,'-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout; return np.frombuffer(b,np.float32).copy()
mc=lambda n:lire(f"{A}/objects/{O['minecraft/sounds/'+n]['hash'][:2]}/{O['minecraft/sounds/'+n]['hash']}")
tz=lambda n:lire(G+'tacz_sounds/'+n+'.ogg')
F={'fin_a':(20,150),'fin_g':(14,132),'fin_m':(14,132)}[fin]
CUT=[('fuite',8,134),('rafale3',10,118),('recharge',22,150),(fin,)+F]            # (plan, debut, fin) en images
T0=[]; n=0
for c in CUT: T0.append(n); n+=c[2]-c[1]
D=n/60; print(fin,'duree',round(D,2),'s')
# ---------- image
yy,xx=np.mgrid[0:H:4,0:W:4].astype(np.float32); bruit=np.random.default_rng(3)
def lampe(t):      # lampes du plafond qui lachent : 0..1
    v=math.sin(t*9.1)+math.sin(t*23.7+1)+.8*math.sin(t*41.3+2); return 1.0 if v>.55 else (.35 if v>.15 else .0)
out=f'test2_{fin}.mp4'
ESSAI=os.environ.get('ESSAI'); vign=[]
pr=subprocess.Popen([FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','60','-i','-','-c:v','libx264','-preset','slow','-crf','18','-pix_fmt','yuv420p',out+'.v.mp4'],stdin=subprocess.PIPE)
bx,by,vx,vy=0.,0.,0.,0.; img=0
Fl=np.asarray(Image.fromarray((np.clip(.25+.75*np.exp(-(np.hypot(xx-W*.52,yy-H*.56)/(H*.55))**2),0,1)*255).astype(np.uint8)).resize((W,H),Image.BILINEAR),np.float32)[...,None]/255      # l'eclair part du canon
for (pl,a,b) in CUT:
    K=PL[pl]['cles']; tirs=TIRS.get(pl,[]); ch=PL[pl].get('chocs',[]); bx=by=vx=vy=0.
    for f in range(a,b):
        calc=not ESSAI or img%int(ESSAI)==0
        im=sum(np.asarray(Image.open(f'sortie/vid_{pre}_{pl}_%05d.png'%(f*S+j)).convert('RGB'),np.float32) for j in ((1,) if pl=='fin_m' else (0,)))/255          # une sous-image sur deux est decalee a chaque tick du jeu : on ne garde que la bonne (voir sauts.py)
        q0,q1=cl(K,f-1),cl(K,f+1); dy=(q1[3]-q0[3])/2; dp=(q1[4]-q0[4])/2                # la torche traine derriere la tete puis rattrape
        vx+=(-dy*34-bx*.10)-vx*.32; vy+=(-dp*34-by*.10)-vy*.32; bx=max(-520,min(520,bx+vx)); by=max(-300,min(300,by+vy)); s=f/60+a
        cx=W*.5+bx+26*math.sin(s*5.1)+14*math.sin(s*11.3); cy=H*.50+by+22*abs(math.sin(s*7.7))
        r=np.sqrt((xx-cx)**2+((yy-cy)*1.06)**2)/(H*.56); tor=1.05/(1+(r/.80)**4.2)+.10*np.exp(-(r*.6)**2)
        if not calc: img+=1; continue
        lam=lampe(T0[CUT.index((pl,a,b))]/60+(f-a)/60); rg=.5+.5*math.sin(2*math.pi*(img/60)/1.15); rg=rg**3
        ecl=0.
        for t in tirs:
            if 0<=f-t<3: ecl=max(ecl,(1.25 if 'm' in fin[-1] and pl==fin else .75)*(1,.65,.2)[f-t])
        L=np.asarray(Image.fromarray((np.clip(.95*tor+.30*lam+.05,0,1.2)/1.2*255).astype(np.uint8)).resize((W,H),Image.BILINEAR),np.float32)[...,None]/255*1.2
        lum=im.mean(2,keepdims=True); x=im**1.12*(L+ecl*Fl*np.array([1.,.86,.66],np.float32))*1.45
        x+=lum**1.2*np.array([.42,.035,.02],np.float32)*rg*(1.1-np.clip(L,0,1))                      # gyrophare de secours
        for c in ch:
            u=(f-c[0])/60
            if 0<=u<.5: m=math.exp(-u/.16)*c[1]; v=np.clip(np.asarray(Image.fromarray((np.clip(np.hypot((xx-W/2)/W,(yy-H/2)/H)*1.5,0,1)*255).astype(np.uint8)).resize((W,H)),np.float32)[...,None]/255,0,1); x=x*(1-.45*m)+np.array([.55,.0,.0],np.float32)*m*(.25+v)
        x=np.clip(x,0,1.6); x=x*(1+x/2.2)/(1+x*.78); g=bruit.normal(0,.016,(H//2,W//2)).astype(np.float32).repeat(2,0).repeat(2,1)[...,None]; x=np.clip(x+g*(.4+.6*(1-lum)),0,1)
        if pl==fin and f>=b-10 and fin=='fin_a': x*=max(0,(b-1-f)/10)
        if ESSAI and img%int(ESSAI)==0: vign.append(Image.fromarray((x*255).astype(np.uint8)).resize((480,270)))
        pr.stdin.write((x*255).astype(np.uint8).tobytes()); img+=1
pr.stdin.close(); pr.wait()
if ESSAI:
    w=Image.new('RGB',(480*4,270*((len(vign)+3)//4)))
    for k,v in enumerate(vign): w.paste(v,((k%4)*480,(k//4)*270))
    w.save(f'sortie/look_{fin}.jpg',quality=90); sys.exit()
# ---------- son
n=int(D*SR); sec=np.zeros((n,2)); rev=np.zeros((n,2)); rng=np.random.default_rng(4)
def pose(x,t,g=1,pan=0,r=.25,v=1.0):
    if t<0 or t>=D: return
    if v!=1: x=np.interp(np.arange(0,len(x),v),np.arange(len(x)),x)
    i=int(t*SR); x=x[:max(0,n-i)]*g; s=np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],1); sec[i:i+len(x)]+=s; rev[i:i+len(x)]+=s*r
def pb(x,fc):
    f=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(f/(1+(q/fc)**4),len(x))
T=lambda k,f:(T0[k]+f-CUT[k][1])/60
son={'ak47':tz('ak47/ak47_shoot')}
for a,d in(('glock_17','glock_17'),('m870','m870')):
    import glob
    c=[p for p in glob.glob(G+f'tacz_sounds/{d}/*shoot*.ogg')+glob.glob(G+f'tacz_sounds/{d}/*fire*.ogg') if '3p' not in p and 'sil' not in p]; son[a]=lire(sorted(c)[0]); print(a,os.path.basename(sorted(c)[0]))
AN=lambda a:json.load(open(G+f'animations/{a}.animation.json',encoding='utf-8'))['animations']
def anim(a,nom,t,g=1.):
    for k,e in (AN(a)[nom].get('sound_effects') or {}).items():
        for z in (e if isinstance(e,list) else [e]):
            p=G+'tacz_sounds/'+z['effect'].split(':')[-1]+'.ogg'
            if os.path.exists(p): pose(lire(p),t+float(k),g,.1,.2)
for k,(pl,a,b) in enumerate(CUT):
    ar='ak47' if not pl.startswith('fin_') or pl=='fin_a' else ('glock_17' if pl=='fin_g' else 'm870')
    for f in TIRS.get(pl,[]):
        if a<=f<b: pose(son[ar],T(k,f),.95 if ar=='m870' else .62,r=.5,v=1+rng.uniform(-.02,.02))
    Z=PL[pl]['zombies']; K=PL[pl]['cles']                                             # un grognement propre a chaque zombie, plus fort s'il est pres, place a gauche ou a droite
    for j,z in enumerate(Z):
        t=a+7*j+rng.integers(0,8)
        while t<b:
            p,c=cl(z['cles'],t),cl(K,t); dx,dz=p[0]-c[0],p[2]-c[2]; d=math.hypot(dx,dz); L=math.radians(c[3]); cote=(dx*-math.cos(L)+dz*-math.sin(L))/max(d,.5)
            pose(mc(f"mob/zombie/{['say1','say2','say3','hurt1','hurt2'][(j*2+int(t))%5]}.ogg"),T(k,t),min(1.1,1.9/(1+d*.75)),max(-.8,min(.8,cote)),.5,.68+.06*(j%4)+rng.uniform(-.03,.03)); t+=int(rng.integers(48,80))
        for s in range(a+j*3,b,14):
            p,c=cl(z['cles'],s),cl(K,s); d=math.hypot(p[0]-c[0],p[2]-c[2]); pose(mc(f'mob/zombie/step{(s+j)%5+1}.ogg'),T(k,s),.5/(1+d*.6),rng.uniform(-.5,.5),.5,.9)
    di=0; av=cl(K,a); pas=int(0)
    for f in range(a,b):                                                                 # pas du joueur
        c=cl(K,f); di+=math.hypot(c[0]-av[0],c[2]-av[2]); av=c
        if int(di/1.55)>pas: pas=int(di/1.55); pose(mc(f'step/stone{pas%6+1}.ogg'),T(k,f),.34,0,.4,.95)
for k in [i for i,c in enumerate(CUT) if c[0]=='recharge']: anim('ak47','reload_empty',T(k,4) if T(k,4)>=0 else 0,.0)
kr=2
for t,e in AN('ak47')['reload_empty']['sound_effects'].items(): pose(tz(e['effect'].split(':')[-1]),T(kr,4)+float(t),1.0,.1,.2)
if fin!='fin_a':
    anim({'fin_g':'glock_17','fin_m':'m870'}[fin],'draw' if fin=='fin_g' else 'bolt',T(3,24) if fin=='fin_g' else T(3,88),1.0)
    i=76; pose(mc('mob/zombie/hurt1.ogg'),T(3,i+1),1.1,0,.6,.7); pose(mc('mob/slime/attack1.ogg') if 'minecraft/sounds/mob/slime/attack1.ogg' in O else mc('mob/zombie/hurt2.ogg'),T(3,i+1),.9,0,.4,.8)
else:
    for f in(62,89,116): pose(mc('damage/hit1.ogg'),T(3,f),1.3,0,.3,.8); pose(mc('mob/zombie/hurt2.ogg'),T(3,f)-.05,1.2,0,.4,.62); pose(pb(rng.normal(size=9000)*np.exp(-np.arange(9000)/1600),220),T(3,f),2.2)
t=.05; k=0
while t<D-.15: pose(pb(mc(f'mob/warden/heartbeat_{k%4+1}.ogg'),170),t,1.1+.10*t,0,0); t+=max(.34,.58-.028*t); k+=1
tt=np.arange(n)/SR; ph=np.cumsum((1.25+.09*tt)/SR); env=np.maximum(0,np.sin(2*np.pi*ph))**1.3+.8*np.maximum(0,-np.sin(2*np.pi*ph))**1.3      # halètement
b=rng.normal(size=n); sf=(pb(b,2300)-pb(b,520))*env; sec+=(sf/np.abs(sf).max()*.15)[:,None]
d=pb(rng.normal(size=n),75); sec+=(d/np.abs(d).max()*(.10+.22*tt/D))[:,None]
al=np.sin(2*np.pi*np.cumsum(430+110*np.sin(2*np.pi*tt/1.15))/SR); sec+=(pb(np.tanh(al*2),1300)*.028)[:,None]                                  # alarme lointaine
ir=rng.normal(size=(int(1.3*SR),2))*np.exp(-np.arange(int(1.3*SR))/(.26*SR))[:,None]; m=n+len(ir)
w=np.stack([np.fft.irfft(np.fft.rfft(rev[:,c],m)*np.fft.rfft(ir[:,c],m),m)[:n] for c in(0,1)],1); w*=.5*np.abs(rev).max()/max(1e-9,np.abs(w).max())
x=np.tanh((sec+w)*1.05); x*=.89/np.abs(x).max(); x[-3000:]*=np.linspace(1,0,3000)[:,None]; x.astype(np.float32).tofile(f'sortie/son_{fin}.f32')
subprocess.run([FF,'-y','-v','error','-i',out+'.v.mp4','-f','f32le','-ar',str(SR),'-ac','2','-i',f'sortie/son_{fin}.f32','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',out],check=True); print(out)
