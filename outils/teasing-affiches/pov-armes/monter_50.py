# monter_30.py img <k> | look <k> <pas> | son | fin : version de 30 s. Images lues dans masters/<prise>.mp4 ; lumiere posee en post ; sons du jeu + souffle synthetise.
import sys,os,json,subprocess,math,glob,numpy as np
from PIL import Image
SR=48000; W,H=1920,1080; B='../../ffmpeg/bin/'; FF=B+'ffmpeg.exe'; mode=sys.argv[1]
exec('def cl(K,t):'+open('ordres_t2.py').read().split('def cl(K,t):')[1].split('def saut(')[0])
TR={p['id']:p['trajet'] for p in json.load(open('tournage_t2.json'))+json.load(open('tournage_30.json'))+(json.load(open('tournage_31.json')) if os.path.exists('tournage_31.json') else [])}; TR['r30_entree']=TR.get('r30_entree') or TR['r30b_entree']
TIRS=json.load(open('tirs_30.json'))
#        prise          debut fin  sous j  lieu      arme
RUE1,RUE2=open('prises_m249.txt').read().split()          # 19/12 : rue refilmee, visee reelle cible par cible
MORTS=json.load(open('morts_m249.json')) if os.path.exists('morts_m249.json') else {}
NP,NV=json.load(open('sortie/suites_50.json'))          # longueurs des deux prises longues (monter_suite.py)
CUT=[('r30_entree',   16,150,1,0,'hopital','ak47'),
     ('t2b_rafale3',  10,118,2,0,'hopital','ak47'),
     ('t2b_recharge', 22,150,2,0,'hopital','ak47'),
     ('r30b_glock',    2,152,1,0,'hopital','glock_17'),
     ('r30b_chute',   20,232,1,0,'hopital','glock_17'),
     ('SUITE_parkour', 0, NP,1,0,'suite',''),
     (RUE1,            8,149,1,0,'rue','m249'),
     (RUE2,            4,226,1,0,'rue','m249'),
     ('SUITE_voiture', 0, NV,1,0,'suite',''),
     ('VIDE',          0, 26,1,0,'noir',''),
     ('r30e_fin',      2,136,1,0,'rue','m870'),
     ('VIDE',          0, 30,1,0,'noir','')]
OTE={'r30b_chute':(108,118)}      # images [debut, fin[ retirees : le zombie y tenait la pose
T0=[]; n=0
for c in CUT: T0.append(n); n+=c[2]-c[1]-(OTE[c[0]][1]-OTE[c[0]][0] if c[0] in OTE else 0)
D=n/60; print('duree %.2f s'%D, [round(t/60,2) for t in T0])
yy,xx=np.mgrid[0:H:4,0:W:4].astype(np.float32)
def grand(a,m=1.): return np.asarray(Image.fromarray((np.clip(a/m,0,1)*255).astype(np.uint8)).resize((W,H),Image.BILINEAR),np.float32)[...,None]/255*m
def lampe(t): v=math.sin(t*9.1)+math.sin(t*23.7+1)+.8*math.sin(t*41.3+2); return 1.0 if v>.55 else (.35 if v>.15 else .0)
ECLAIRS=[(6,30),(6,36),(7,120),(7,126),(10,70)]      # orage : (plan, image)
def segment(k,pas=0):
    pl,a,b,S,j0,lieu,arme=CUT[k]; N=b-a; bruit=np.random.default_rng(100+k); vign=[]
    out=f'sortie/seg50_{k:02d}.mp4'; pr=None if pas else subprocess.Popen([FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','60','-i','-','-c:v','libx264','-preset','medium','-crf','14','-pix_fmt','yuv420p','-threads','3',out+'.part.mp4'],stdin=subprocess.PIPE)
    if pl=='VIDE':
        for f in range(N): pr and pr.stdin.write(np.clip(bruit.normal(1.2,1.6,(H//2,W//2,1)).repeat(2,0).repeat(2,1).repeat(3,2),0,255).astype(np.uint8).tobytes())
    elif pl[:5]=='SUITE':
        rd=subprocess.Popen([FF,'-v','error','-i',f'suite_{pl[6:]}.mp4','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
        for f in range(N):
            raw=rd.stdout.read(W*H*3); assert len(raw)==W*H*3,(pl,f)
            if pr: pr.stdin.write(raw)
            elif f%pas==0: vign.append(Image.frombytes('RGB',(W,H),raw).resize((480,270)))
        rd.stdout.close(); rd.wait()
    else:
        rd=subprocess.Popen([FF,'-v','error','-i',f'masters/{pl}.mp4','-vf',f"select='between(n\\,{a*S+j0}\\,{(b-1)*S+j0})*not(mod(n-{a*S+j0}\\,{S}))',scale=in_color_matrix=bt709:in_range=tv",'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
        K=TR[pl]['cles']; tirs=TIRS.get(pl,[]); ch=TR[pl].get('chocs') or []; bx=by=vx=vy=0.
        Fl=grand(.25+.75*np.exp(-(np.hypot(xx-W*.52,yy-H*.56)/(H*.55))**2)); Vg=grand(np.clip(np.hypot((xx-W/2)/W,(yy-H/2)/H)*1.5,0,1))
        for f in range(a,b):
            raw=rd.stdout.read(W*H*3); assert len(raw)==W*H*3,(pl,f)
            q0,q1=cl(K,f-1),cl(K,f+1); dy=(q1[3]-q0[3])/2; dp=(q1[4]-q0[4])/2                       # la torche traine derriere la tete puis rattrape
            vx+=(-dy*34-bx*.10)-vx*.32; vy+=(-dp*34-by*.10)-vy*.32; bx=max(-520,min(520,bx+vx)); by=max(-300,min(300,by+vy)); s=f/60+a
            if pl in OTE and OTE[pl][0]<=f<OTE[pl][1]: continue
            if pas and (f-a)%pas: continue
            im=np.frombuffer(raw,np.uint8).reshape(H,W,3).astype(np.float32)/255; g=T0[k]+f-a
            cx=W*.5+bx+26*math.sin(s*5.1)+14*math.sin(s*11.3); cy=H*.50+by+22*abs(math.sin(s*7.7)); r=np.sqrt((xx-cx)**2+((yy-cy)*1.06)**2)/(H*.56); tor=1.05/(1+(r/.80)**4.2)+.10*np.exp(-(r*.6)**2)
            lam=lampe(g/60); rg=(.5+.5*math.sin(2*math.pi*(g/60)/1.15))**3; ecl=0.
            P=(1.25,.75,.40,.16) if arme in('m870',) or lieu=='noir' else (.75,.48,.15)
            for t in tirs:
                if 0<=f-t-1<len(P): ecl=max(ecl,P[f-t-1]*(.7 if arme=='m249' else 1))
            if lieu=='hopital': amb=.95*tor+.30*lam+.05; gain,gm,red=1.45,1.12,1.
            elif lieu=='noir': amb=.10*tor+.012; gain,gm,red=1.55,1.12,.10; ecl*=1.15
            elif lieu=='cuisine': amb=1.0*tor+.10*lam+.13; gain,gm,red=1.75,1.08,0.
            else: amb=.62*tor+.62; gain,gm,red=1.55,1.02,.22; ecl*=.8
            if pl=='r30b_chute' and f>=204: u=(f-204)/28; amb=amb*(0. if math.sin(f*2.1)+math.sin(f*1.3)>.4+1.2*(1-u) else 1-.6*u)            # la lampe lache
            if pl=='r30_entree' and f<a+24: gain*=(f-a)/24
            L=grand(amb+0*xx,1.7); lum=im.mean(2,keepdims=True); x=im**gm*(L+ecl*Fl*np.array([1.,.86,.66],np.float32))*gain
            for kk,fe in ECLAIRS:
                u=f-a-fe
                if kk==k and 0<=u<9: x+=im**.85*np.array([.75,.9,1.15],np.float32)*1.1*math.exp(-u/2.6)
            x+=lum**1.2*np.array([.42,.035,.02],np.float32)*rg*red*(1.1-np.clip(L,0,1) if lieu!='rue' else 1.)
            for c in ch:
                u=(f-c[0])/60
                if 0<=u<.5: m=math.exp(-u/.16)*c[1]; x=x*(1-.45*m)+np.array([.55,.0,.0],np.float32)*m*(.25+Vg)
            x=np.clip(x,0,1.6); x=x*(1+x/2.2)/(1+x*.78); gr=bruit.normal(0,.013,(H//2,W//2)).astype(np.float32).repeat(2,0).repeat(2,1)[...,None]; x=np.clip(x+gr*(.4+.6*(1-lum)),0,1); o=(x*255).astype(np.uint8)
            if pas: vign.append(Image.fromarray(o).resize((480,270)))
            else: pr.stdin.write(o.tobytes())
        rd.stdout.close(); rd.wait()
    if pas:
        w=Image.new('RGB',(1920,270*((len(vign)+3)//4)))
        for i,v in enumerate(vign): w.paste(v,(i%4*480,i//4*270))
        w.save(f'sortie/look50_{k:02d}.jpg',quality=88); return
    pr.stdin.close(); assert pr.wait()==0; os.replace(out+'.part.mp4',out); print('segment',k,pl,N)
if mode=='img': [segment(int(k)) for k in sys.argv[2:]]
elif mode=='look': [segment(int(k),int(sys.argv[2])) for k in sys.argv[3:]]
elif mode=='son':
    G='../../../instances/Atheria-test-accueil/minecraft/tacz/tacz_default_gun/assets/tacz/'; A=os.environ['APPDATA']+'/PrismLauncher/assets'; O=json.load(open(A+'/indexes/17.json'))['objects']; C={}
    def lire(p):
        if p not in C: C[p]=np.frombuffer(subprocess.run([FF,'-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).copy()
        return C[p]
    mc=lambda q:lire(f"{A}/objects/{O['minecraft/sounds/'+q]['hash'][:2]}/{O['minecraft/sounds/'+q]['hash']}"); tz=lambda q:lire(G+'tacz_sounds/'+q+'.ogg')
    n=int(D*SR); sec=np.zeros((n,2)); rev=np.zeros((n,2)); rng=np.random.default_rng(4)
    def pose(x,t,g=1,pan=0,r=.25,v=1.0):
        if t<0 or t>=D: return
        if v!=1: x=np.interp(np.arange(0,len(x),v),np.arange(len(x)),x)
        i=int(t*SR); x=x[:max(0,n-i)]*g; s=np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],1); sec[i:i+len(x)]+=s; rev[i:i+len(x)]+=s*r
    def pb(x,fc): f=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(f/(1+(q/fc)**4),len(x))
    T=lambda k,f:(T0[k]+f-CUT[k][1]-(max(0,min(f,OTE[CUT[k][0]][1])-OTE[CUT[k][0]][0]) if CUT[k][0] in OTE else 0))/60; AN=lambda a:json.load(open(G+f'animations/{a}.animation.json',encoding='utf-8'))['animations']
    def anim(a,nom,t,g=1.):
        for q,e in (AN(a)[nom].get('sound_effects') or {}).items():
            for z in (e if isinstance(e,list) else [e]):
                p=G+'tacz_sounds/'+z['effect'].split(':')[-1]+'.ogg'
                if os.path.exists(p): pose(lire(p),t+float(q),g,.1,.2)
    son={a:tz(f'{a}/{a}_shoot') for a in('ak47','m870','m249')}; son['glock_17']=tz('glock_17/glock17_shoot')
    for k,(pl,a,b,S,j0,lieu,ar) in enumerate(CUT):
        if pl=='VIDE': continue
        if pl[:5]=='SUITE':
            x=np.fromfile(f'sortie/son_{pl[6:]}.f32',np.float32).reshape(-1,2)*(1.5 if 'park' in pl else .8); q=int(T0[k]/60*SR); sec[q:q+len(x)]+=x[:n-q]; continue
        rr=.2 if lieu=='rue' else .5
        for f in TIRS.get(pl,[]):
            if a<=f<b: x='ak47' if pl=='r30b_glock' and f<10 else ar; pose(son[x],T(k,f),{'m870':1.0,'m249':.5,'ak47':.62,'glock_17':.62}[x],r=rr+.1,v=1+rng.uniform(-.02,.02))
        Z=TR[pl].get('zombies') or []; K=TR[pl]['cles']; pasz=1 if len(Z)<8 else 2
        for j,z in enumerate(Z):
            t=a+(40 if pl=='r30_entree' else 0)+7*j+rng.integers(0,8)
            while t<b:
                p,c=cl(z['cles'],t),cl(K,t); dx,dz=p[0]-c[0],p[2]-c[2]; d=math.hypot(dx,dz); La=math.radians(c[3]); cote=(dx*-math.cos(La)+dz*-math.sin(La))/max(d,.5)
                pose(mc(f"mob/zombie/{['say1','say2','say3','hurt1','hurt2'][(j*2+int(t))%5]}.ogg"),T(k,t),min(1.1,1.9/(1+d*.75))*(.8 if pasz>1 else 1),max(-.8,min(.8,cote)),rr,.68+.06*(j%4)+rng.uniform(-.03,.03)); t+=int(rng.integers(48,80)*pasz)
            if j%pasz==0:
                for s in range(a+j*3,b,14): p,c=cl(z['cles'],s),cl(K,s); d=math.hypot(p[0]-c[0],p[2]-c[2]); pose(mc(f'mob/zombie/step{(s+j)%5+1}.ogg'),T(k,s),.5/(1+d*.6),rng.uniform(-.5,.5),rr,.9)
        di=0; av=cl(K,a); pas=0
        for f in range(a,b):
            c=cl(K,f); di+=math.hypot(c[0]-av[0],c[2]-av[2]); av=c
            if int(di/1.55)>pas: pas=int(di/1.55); pose(mc(f'step/stone{pas%6+1}.ogg'),T(k,f),.34,0,rr,.95)
        for c in TR[pl].get('chocs') or []: pose(mc('damage/hit1.ogg'),T(k,c[0]),1.3,0,.3,.8); pose(mc('mob/zombie/hurt2.ogg'),T(k,c[0])-.05,1.2,0,.4,.62); pose(pb(rng.normal(size=9000)*np.exp(-np.arange(9000)/1600),220),T(k,c[0]),2.2)
    ix={c[0]:i for i,c in enumerate(CUT) if c[0]!='VIDE'}
    for pl in (RUE1,RUE2):
        k=ix[pl]; a,b=CUT[k][1:3]
        for q,f in enumerate(TIRS.get(pl,[])):
            if a<=f<b-2: pose(mc('mob/slime/small%d.ogg'%(q%5+1)),T(k,f+2),.42,rng.uniform(-.2,.2),.1,.8); pose(pb(rng.normal(size=3000)*np.exp(-np.arange(3000)/420),900),T(k,f+2),.5,0,.1)
        for f in MORTS.get(pl,[]):
            if a<=f<b-4: pose(mc('mob/zombie/death.ogg'),T(k,f+1),.8,rng.uniform(-.4,.4),.3,.72+rng.uniform(-.06,.06)); pose(pb(rng.normal(size=9000)*np.exp(-np.arange(9000)/1500),260),T(k,f+24),.8,0,.2)
    for t,e in AN('ak47')['reload_empty']['sound_effects'].items(): pose(tz(e['effect'].split(':')[-1]),T(ix['t2b_recharge'],4)+float(t),1.0,.1,.2)
    k=ix['r30b_glock']; pose(tz('dry_fire'),T(k,10),1.0); anim('glock_17','draw',T(k,14))
    k=ix[RUE2]; [pose(tz('dry_fire'),T(k,f),1.0) for f in(217,222)]
    k=ix['r30e_fin']; pose(tz('m870/m870_draw'),T(k,6),1.0); anim('m870','bolt',T(k,90),1.1)
    for pl,f in(('r30b_chute',119),('r30e_fin',77)): pose(mc('mob/zombie/hurt1.ogg'),T(ix[pl],f),1.1,0,.5,.7); pose(mc('mob/slime/attack1.ogg'),T(ix[pl],f),.9,0,.3,.8)
    pose(pb(rng.normal(size=14000)*np.exp(-np.arange(14000)/2600),160),T(ix['r30b_chute'],92),2.0)                                     # le corps touche le sol
    kr=ix[RUE1]; tr0=T0[kr]/60; tr1=T0[ix['r30e_fin']]/60+(CUT[ix['r30e_fin']][2]-CUT[ix['r30e_fin']][1])/60; tc=tr0; tt=np.arange(n)/SR
    pluie=np.zeros((n,2)); i=int(tc*SR); e=0
    while i<int(tr1*SR): q=mc(f'ambient/weather/rain{e%8+1}.ogg'); m=min(len(q),n-i); w=np.minimum(1,np.minimum(np.arange(m),np.arange(m)[::-1])/2400); pluie[i:i+m]+=(q[:m]*w)[:,None]; i+=max(2400,int(len(q)*.5)); e+=1
    niv=.42*(tt>=tc)*(tt<tr1)*~((tt>=T0[8]/60)&(tt<T0[10]/60)); sec+=pluie/max(1e-9,np.abs(pluie).max())*niv[:,None]
    for kk,fe in((6,30),(7,120),(10,70)): pose(mc(f'ambient/weather/thunder{kk%3+1}.ogg'),(T0[kk]+fe)/60+.12,.8,rng.uniform(-.4,.4),.2)
    cal=lambda t:1. if T0[8]/60<t<T0[9]/60 else .55+.45*min(1,t/16)
    bonus=np.zeros((n,2))
    def bat(x,t,g): i=int(t*SR); x=x[:max(0,n-i)]*g; bonus[i:i+len(x)]+=x[:,None]
    t=.3; k=0
    while t<tr1-.1: bat(pb(mc(f'mob/warden/heartbeat_{k%4+1}.ogg'),170),t,1.5*cal(t)); t+=max(.36,.80-.022*t); k+=1
    ph=np.cumsum((.75+.045*np.minimum(tt,22))/SR); env=np.maximum(0,np.sin(2*np.pi*ph))**1.3+.8*np.maximum(0,-np.sin(2*np.pi*ph))**1.3; b_=rng.normal(size=n); sf=(pb(b_,2300)-pb(b_,520))*env; sec+=(sf/np.abs(sf).max()*(.10+.06*tt/D)*(tt<tr1))[:,None]
    d=pb(rng.normal(size=n),75)          # nappe grave : retiree (Mika pose sa musique)
    al=np.sin(2*np.pi*np.cumsum(430+110*np.sin(2*np.pi*tt/1.15))/SR); bonus+=(pb(np.tanh(al*2),1300)*.028*(tt<T0[5]/60)*np.minimum(1,tt/3))[:,None]
    ir=rng.normal(size=(int(1.3*SR),2))*np.exp(-np.arange(int(1.3*SR))/(.26*SR))[:,None]; m=n+len(ir); w=np.stack([np.fft.irfft(np.fft.rfft(rev[:,c],m)*np.fft.rfft(ir[:,c],m),m)[:n] for c in(0,1)],1); w*=.5*np.abs(rev).max()/max(1e-9,np.abs(w).max())
    x=np.tanh((sec+w)*1.05); x*=.89/np.abs(x).max(); x[-6000:]*=np.linspace(1,0,6000)[:,None]; x.astype(np.float32).tofile('sortie/son50.f32'); print('son ok')
    import wave
    for nom,y in (('son50_bruitages.wav',x),('son50_bonus_coeur_sirene.wav',bonus/max(1e-9,np.abs(bonus).max())*.7)):
        q=(np.clip(y,-1,1)*(2**23-1)).astype(np.int32); by=q.astype('<i4').reshape(-1,1).view(np.uint8).reshape(-1,4)[:,:3].tobytes(); w_=wave.open(nom,'wb'); w_.setnchannels(2); w_.setsampwidth(3); w_.setframerate(SR); w_.writeframes(by); w_.close()
elif mode=='fin':
    open('sortie/seg50.txt','w').write(''.join(f"file 'seg50_{k:02d}.mp4'\n" for k in range(len(CUT)))); au=['-f','f32le','-ar',str(SR),'-ac','2','-i','sortie/son50.f32']; base=[FF,'-y','-v','error','-f','concat','-safe','0','-i','sortie/seg50.txt']+au
    c=['-c:v','libx264','-preset','slow','-pix_fmt','yuv420p','-r','60','-c:a','aac','-b:a','192k','-movflags','+faststart','-t','%.3f'%D]
    V=['-vf',f"crop=608:1080:'(iw-608)/2+if(gte(t,{T0[5]/60:.3f})*lt(t,{T0[6]/60-.004:.3f}),-85,10)':0,scale=1080:1920:flags=lanczos"]; muet=lambda a:[x for x in a]
    subprocess.run(base+['-crf','16']+c+['pov50_16x9.mp4'],check=True); subprocess.run(base+V+['-crf','16']+c+['pov50_9x16.mp4'],check=True)
    for v in('16x9','9x16'):
        subprocess.run([FF,'-y','-v','error','-i',f'pov50_{v}.mp4','-an','-c:v','copy','-movflags','+faststart',f'pov50_{v}_muet.mp4'],check=True)
        subprocess.run([FF,'-y','-v','error','-i',f'pov50_{v}.mp4','-c:v','libx264','-preset','slow','-crf','21','-maxrate','7400k','-bufsize','14M','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',f'page/pov50-{v}.mp4'],check=True)
    print('fin ok')
