# plans.py : plans avec toutes les images disponibles avant/apres (marges). Le milieu est identique a la version livree ; les fondus ne sont plus cuits dans l'image. A lancer depuis pov-armes.
import sys,os,json,subprocess
from concurrent.futures import ProcessPoolExecutor
s=open('monter_50.py',encoding='utf8').read(); s=s[:s.index("if mode=='img'")]
def rep(t,a,c): assert t.count(a)==1,(a,t.count(a)); return t.replace(a,c)
O='../../../trailer/A REGARDER/POV armes V2/Vegas/medias/plans_marges/'; FF='../../ffmpeg/bin/ffmpeg.exe'
T="-vf,format=yuv420p,setsar=1,fps=60,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709".split(',',1); X='-an -r 60 -c:v libx264 -profile:v high -preset medium -crf 11 -g 1 -threads 3 -movflags +faststart'.split()
s=rep(s,"def segment(k,pas=0):\n    pl,a,b,S,j0,lieu,arme=CUT[k]; N=b-a;","def segment(k,h0,h1,out,pas=0):\n    pl,a,b,S,j0,lieu,arme=CUT[k]; N=b-a; br2=np.random.default_rng(900+k); a0=a-h0; b0=b+h1;")
s=rep(s,"out=f'sortie/seg50_{k:02d}.mp4'; pr=","pr="); s=rep(s,"'-c:v','libx264','-preset','medium','-crf','14','-pix_fmt','yuv420p','-threads','3',out+'.part.mp4']","*T,*X,out]"); s=rep(s,"; os.replace(out+'.part.mp4',out); print('segment',k,pl,N)","; print('segment',k,pl,h0,N,h1,flush=True)")
s=rep(s,r"between(n\\,{a*S+j0}\\,{(b-1)*S+j0})*not(mod(n-{a*S+j0}\\,{S}))",r"between(n\\,{a0*S+j0}\\,{(b0-1)*S+j0})*not(mod(n-{a0*S+j0}\\,{S}))")
s=rep(s,"        for f in range(a,b):\n            raw=rd.stdout.read(W*H*3); assert len(raw)==W*H*3,(pl,f)\n            q0","        for f in range(a0,b0):\n            raw=rd.stdout.read(W*H*3); assert len(raw)==W*H*3,(pl,f)\n            if f==a: bx=by=vx=vy=0.\n            q0")
s=rep(s,"cx=W*.5+bx+","md=min(1,(a-f)/20) if f<a else 1; cx=W*.5+bx*md+"); s=rep(s,"cy=H*.50+by+","cy=H*.50+by*md+")
s=rep(s,"            if pl=='r30_entree' and f<a+24: gain*=(f-a)/24\n",""); s=rep(s,"gr=bruit.normal(","gr=(bruit if a<=f<b else br2).normal(")
exec(compile('import sys; sys.argv=["x","rien"]\n'+s,'m50','exec'))
G="curves=master='0/0 0.05/0.075 0.15/0.24 0.35/0.52 0.7/0.84 1/1',eq=saturation=1.1,"
# nom, libelle, marge avant, images utiles, marge apres, quoi
P=[('01_hopital_entree','Hôpital 1 - il entre',16,134,26,0),('02_hopital_rafale_ak','Hôpital 2 - rafale AK',10,108,14,1),('03_hopital_recharge_ak','Hôpital 3 - recharge AK',22,128,46,2),('04_hopital_glock','Hôpital 4 - Glock',2,150,24,3),('05_hopital_chute','Hôpital 5 - chute',20,202,4,4),
 ('06_parkour','Parkour',38,726,56,('p90_parkour',"trim=start_frame=0:end_frame=820,")),('07_rue_m249_a','M249 1',8,141,1,6),('08_rue_m249_b','M249 2',4,222,6,7),
 ('09_voiture_conducteur','Voiture 1 - conducteur',120,793,64,('v84_voiture',"select='between(n\\,10\\,989)*not(between(n\\,638\\,640))',setpts=N/60/TB,")),('10_voiture_exterieur','Voiture 2 - vue de la rue',120,152,120,('x94_sortie',"trim=start_frame=580:end_frame=972,")),('11_noir','Noir',0,45,120,None),('12_logo_date','Logo et date',0,240,120,'T')]
def faire(p):
    f=O+p[0]+'.mp4'; q=p[5]
    if isinstance(q,int): segment(q,p[2],p[4],f); return
    i=['-f','lavfi','-i','color=black:s=1920x1080:r=60,trim=end_frame=165'] if q is None else ['-framerate','60','-i','sortie/carton_large/f_%04d.png'] if q=='T' else ['-i',f'masters/{q[0]}.mp4']
    v='' if q is None else 'trim=end_frame=240,tpad=stop_mode=clone:stop=120,' if q=='T' else q[1]+('' if 'setpts' in q[1] else 'setpts=PTS-STARTPTS,')+G
    subprocess.run([FF,'-nostdin','-y','-v','error']+i+[T[0],v+T[1]]+X+[f],check=True,stdin=subprocess.DEVNULL); print(p[0],os.path.getsize(f)>>20,'Mo',flush=True)
if __name__=='__main__':
    os.makedirs(O,exist_ok=True); t=0; E=[]
    for p in P: E.append([p[0],p[1],p[2],p[3],t,p[4]]); t+=p[3]
    assert t==3041; json.dump(E,open('vegas_detaille/plans.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
    with ProcessPoolExecutor(4) as x: list(x.map(faire,P))
    print('FINI')
