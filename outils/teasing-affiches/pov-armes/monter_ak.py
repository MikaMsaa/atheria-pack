# monter_ak.py <id> : montage du plan test (etalonnage sombre + son de tension). Sons : TaCZ et Minecraft (jeu), souffle/bourdonnement synthetises. N'efface rien.
import sys,os,json,subprocess,glob,numpy as np
idf=sys.argv[1]; S=2; N=340; SR=48000; D=N/60; FF='../../ffmpeg/bin/ffmpeg.exe'
G='../../../instances/Atheria-test-accueil/minecraft/tacz/tacz_default_gun/assets/tacz/'; A=os.environ['APPDATA']+'/PrismLauncher/assets'
O=json.load(open(A+'/indexes/17.json'))['objects']
def lire(p):
    b=subprocess.run([FF,'-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout; return np.frombuffer(b,np.float32).copy()
mc=lambda n:lire(f"{A}/objects/{O['minecraft/sounds/'+n]['hash'][:2]}/{O['minecraft/sounds/'+n]['hash']}")
tz=lambda n:lire(G+'tacz_sounds/'+n+'.ogg')
n=int(D*SR); sec=np.zeros((n,2)); rev=np.zeros((n,2)); rng=np.random.default_rng(4)
def pose(x,t,g=1,pan=0,r=.25,v=1.0):
    if v!=1: x=np.interp(np.arange(0,len(x),v),np.arange(len(x)),x)
    i=int(t*SR); x=x[:max(0,n-i)]*g; s=np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],1); sec[i:i+len(x)]+=s; rev[i:i+len(x)]+=s*r
def pb(x,fc):
    f=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(f/(1+(q/fc)**4),len(x))
tir=tz('ak47/ak47_shoot')
TIRS=[int(x) for x in sys.argv[2].split(',')]
for f in TIRS: pose(tir,f/60,.75,r=.5,v=1+rng.uniform(-.02,.02))
ev=json.load(open(G+'animations/ak47.animation.json',encoding='utf-8'))['animations']['reload_empty']['sound_effects']
for t,e in ev.items(): pose(tz(e['effect'].split(':')[-1]),75/60+float(t),1.1,.1,.2)
for t,k,g,p,v in [(0.05,'say2',.16,-.2,.8),(.75,'hurt1',.22,.1,.8),(1.35,'say1',.28,-.3,.75),(2.15,'say3',.38,.3,.78),(2.9,'say2',.5,-.2,.72),(3.45,'say1',.6,.4,.8),(4.0,'say3',.7,.2,.7),(4.75,'hurt2',.6,-.1,.75),(5.05,'say2',1.0,.5,.66)]: pose(mc(f'mob/zombie/{k}.ogg'),t,g,p,.6,v)
for k in range(26): pose(mc(f'mob/zombie/step{k%5+1}.ogg'),.2+k*.2+rng.uniform(0,.06),.08+.012*k,rng.uniform(-.6,.6),.6,.8)
t=0.1; k=0
while t<D-.2: pose(pb(mc(f'mob/warden/heartbeat_{k%4+1}.ogg'),160),t,1.3+.25*t,0,0); t+=.82-.075*t; k+=1
T=np.arange(n)/SR                                           # souffle : bruit filtre, inspire / expire qui s'accelere
ph=np.cumsum((.75+.12*T)/SR); env=np.maximum(0,np.sin(2*np.pi*ph))**1.5+.7*np.maximum(0,-np.sin(2*np.pi*ph))**1.5
b=rng.normal(size=n); sf=(pb(b,1900)-pb(b,450))*env; sf=sf/np.abs(sf).max()*.10; sec+=sf[:,None]
F=[(1,1),(14,0),(19,1),(23,0),(68,1),(80,0),(86,1),(112,0),(140,1),(146,0),(151,1),(176,0),(206,1),(211,0),(217,1),(250,0),(256,1),(262,0),(290,1),(330,0)]
on=np.zeros(n)                                                # lampe : 100 Hz + claquement a chaque changement
for j,(f,v) in enumerate(F): on[int(f/60*SR):int((F[j+1][0] if j+1<len(F) else N)/60*SR)]=v
bz=(np.sign(np.sin(2*np.pi*100*T))*.5+np.sin(2*np.pi*200*T))*on; sec+=(pb(bz,1500)*.018)[:,None]
for f,_ in F:
    c=rng.normal(size=900)*np.exp(-np.arange(900)/120)*.10; i=int(f/60*SR); sec[i:i+900]+=c[:,None]
d=pb(rng.normal(size=n),90); sec+=(d/np.abs(d).max()*.16)[:,None]                  # grondement sourd
ir=rng.normal(size=(int(1.3*SR),2))*np.exp(-np.arange(int(1.3*SR))/(.28*SR))[:,None]; m=n+len(ir)      # reverberation du couloir
w=np.stack([np.fft.irfft(np.fft.rfft(rev[:,c],m)*np.fft.rfft(ir[:,c],m),m)[:n] for c in(0,1)],1); w*=.5*np.abs(rev).max()/max(1e-9,np.abs(w).max())
x=np.tanh((sec+w)*1.1); x*=.89/np.abs(x).max(); x[-2400:]*=np.linspace(1,0,2400)[:,None]
x.astype(np.float32).tofile('sortie/son_ak.f32')
V=f"tmix=frames={S},select='eq(mod(n\\,{S})\\,{S-1})',setpts=N/60/TB,format=gbrp,curves=all='0/0 0.05/0.045 0.12/0.135 0.25/0.27 0.5/0.52 0.78/0.82 1/1',eq=saturation=0.92:contrast=1.06,colorbalance=bs=0.03:rs=-0.02:rh=0.02,vignette=angle=0.42,noise=alls=5:allf=t"
subprocess.run([FF,'-y','-v','error','-framerate',str(60*S),'-i',f'sortie/vid_{idf}_%05d.png','-f','f32le','-ar',str(SR),'-ac','2','-i','sortie/son_ak.f32','-vf',V,'-r','60','-c:v','libx264','-preset','slow','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',f'test_{idf}.mp4'],check=True)
