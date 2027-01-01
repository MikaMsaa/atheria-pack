# montage des panneaux : python monter.py <format h|v|v3> <prefixe rendu> <sortie.png> <largeur>
import sys,json,cv2,numpy as np
FMT,PRE,OUT,W=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]); CF=json.load(open('mont.json',encoding='utf8'))[FMT]; H=int(round(W*CF['ratio'])); S=W/CF['base']; SS=lambda v:max(1,int(round(v*S)))
PX={n:p.get('pre',PRE) for n,p in CF['panneaux'].items()}; INFO={n:json.load(open(q+'_info.json'))[n] for n,q in PX.items()}; rg=np.random.default_rng(CF.get('graine',11)); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); U,V=xx/W,yy/H
lum=lambda a:a@np.array([.0722,.7152,.2126],np.float32)          # BGR
RAMPE=dict(   # BGR lineaire-ish (sRGB 0..1) : noir teinte, sombre, vif, clair, blanc teinte
 bleu=[(.07,.02,.005),(.36,.13,.02),(.95,.52,.03),(1.,.90,.42),(1.,1.,.93)],
 rose=[(.07,.01,.035),(.34,.03,.20),(.80,.12,.80),(.98,.60,1.),(1.,.96,1.)],
 vert=[(.015,.045,.005),(.06,.22,.02),(.13,.80,.20),(.45,1.,.70),(.92,1.,.97)])
POS=[0,.22,.52,.80,1.]
def rampe(c,l):
    R=np.array(RAMPE[c],np.float32); return np.stack([np.interp(l,POS,R[:,i]) for i in range(3)],-1).astype(np.float32)
flou=lambda a,s:cv2.GaussianBlur(a,(0,0),max(.3,s*S))
def lire(n,g): im=cv2.imread(f'{PX[n]}_{n}_{g}.png',-1).astype(np.float32)/65535; return im[...,:3]**2.2,im[...,3]
f_ech=lambda l:l.shape[0]/1080
def perso(n,p):
    c=p['coul']; k=p['mix']; x=None
    for g in('cle','rim','bas','amb'):
        im,a=lire(n,g); R=np.array(RAMPE[c],np.float32)
        t={'cle':R[4]*.55+.45,'rim':R[3]**1.0,'bas':R[2],'amb':R[2]*.6+.4}[g]; q=im*t*k[g]; x=q if x is None else x+q
        if g=='rim': li=lum(im)
    x=x/(1+x*.35)*1.35; s=np.clip(x,0,1)**(1/2.2); l=np.clip(lum(s),0,1); l=np.clip((l-.04)/.92,0,1); l=l*l*(3-2*l)*.55+l*.45
    m=rampe(c,l); sat=s*(np.array(RAMPE[c][2],np.float32)*.55+.45); f=p.get('teinte',.62); o=m*f+np.clip(sat*1.15,0,1)*(1-f)
    o+=rampe(c,np.full_like(l,.85))*np.clip(li*k['rim']*.45-.10,0,.75)[...,None]        # lisere
    # les tissus noirs gardent leur volume : ombrage doux tire des normales (pas de noir bouche)
    t,_=lire(n,'trait'); t=np.clip(t,0,1)**(1/2.2); N=(np.clip(t**2.2,0,1)-.5)/.4; N=N[...,::-1]; D_=np.array(p.get('jour',(-.45,-.45,.77)),np.float32); fs=np.clip((N@D_)*.5+.5,0,1); o=1-(1-o)*(1-rampe(c,.10+.34*fs**2)*(np.clip((.30-lum(o))/.30,0,1)*.40)[...,None])
    # aretes interieures : trait clair sur les zones sombres, sombre sur les zones claires
    e=np.zeros(l.shape,np.float32)
    for ax in(0,1): d=np.abs(np.roll(t,-1,ax)-np.roll(t,1,ax)).max(-1); e=np.maximum(e,d)
    e=np.clip((e-.10)*4,0,1)*(cv2.erode(a,np.ones((5,5)))>.98); e=cv2.GaussianBlur(e,(0,0),.6*f_ech(l)); lg=lum(cv2.GaussianBlur(o,(0,0),6*f_ech(l)))
    cl=np.clip((.34-lg)/.22,0,1); o=o+(rampe(c,np.full_like(l,.66))-o)*(e*cl*.62)[...,None]; o=o*(1-(e*np.clip((lg-.42)/.3,0,1)*.55)[...,None])
    if p.get('propre'):   # etape 2 : contraste local, couleur propre du tissu, arme detachee
        q=p['propre']; h=f_ech(l); lo=lum(o); lf=cv2.GaussianBlur(lo*a,(0,0),45*h)/np.maximum(cv2.GaussianBlur(a,(0,0),45*h),.05)
        al_=lire(n,'amb')[0]**(1/2.2); ln=np.clip(lf+(lo-lf)*q.get('local',1.35),0,1); ln=ln**q.get('gamma',1.12); dt=np.clip(np.clip(lum(al_),0,1)-.62,-.4,.4); ln=np.where(ln>.55,.55+(ln-.55)*.62+dt*.55*np.clip((ln-.55)/.2,0,1),ln+.05*(1-ln))
        mo=rampe(c,ln); g=np.array(q.get('gain',(1.,1.,1.)),np.float32)
        al=lire(n,'amb')[0]**(1/2.2); mat=al/np.maximum(lum(al),.03)[...,None]; mat=np.clip(mat,.2,2.2)**q.get('satur',1.3)*g; mat=np.clip(mat/np.maximum(lum(mat),.05)[...,None]*(ln*.80+.02)[...,None],0,1)
        k_=q.get('part',.4); o=mo*(1-k_)+mat*k_
        if q.get('arme'):
            z=cv2.imread(f'{PX[n]}_{n}_masque.png',-1).astype(np.float32)/65535; z=np.clip(z[...,1],0,1)*a; z3=z[...,None]
            la=np.clip(ln*q.get('arme_l',1.35)+.05,0,1); ac=rampe(c,la)*.45+(la[...,None]*np.array(q.get('arme_t',(1.,.95,.98)),np.float32))*.55; ac=ac*.65+mat*1.25*.35
            om=np.clip(cv2.GaussianBlur(z,(0,0),9*h)*1.5,0,1)*(1-z); o=o*(1-om*q.get('ombre',.55))[...,None]; o=o*(1-z3)+np.clip(ac,0,1)*z3
    return np.clip(o,0,1),a
def fond(c,m):
    """traits verticaux en colonnes de pixels, plus denses et lumineux vers le bas"""
    u=SS(3); nc=W//u+2; nl=H//u+2; b=np.full((nl,nc),0,np.float32); v=np.linspace(0,1,nl)
    base=.17+.16*np.exp(-((v-.62)/.33)**2); b+=base[:,None]; b*=(.75+.5*rg.random(nc))[None]
    for q,(dens,lo,hi,am) in enumerate(((1.6,.10,.55,.13),(1.0,.2,.9,.22),(.38,.15,.7,.40),(.11,.1,.5,.65))):
        for _ in range(int(nc*dens)):
            i=rg.integers(nc); y0=rg.uniform(-.3,.95); L=rg.uniform(lo,hi); w=1 if q else rg.integers(1,4); a,z=max(0,int(y0*nl)),min(nl,int((y0+L)*nl))
            if z>a: t=np.linspace(0,1,z-a); b[a:z,i:i+w]+=(am*rg.uniform(.4,1)*np.minimum(1,np.minimum(t*5,(1-t)*2.2)))[:,None]
    for _ in range(int(nc*.42)):   # traits noirs
        i=rg.integers(nc); y0=rg.uniform(-.3,.9); L=rg.uniform(.15,.9); b[max(0,int(y0*nl)):max(0,int((y0+L)*nl)),i:i+rg.integers(1,3)]*=rg.uniform(.15,.5)
    b=cv2.resize(b,(nc*u,nl*u),interpolation=cv2.INTER_NEAREST)[:H,:W]; return b
def pixels(n,tmin,tmax,ymin=0,ymax=1,trait=0):
    """etincelles carrees"""
    a=np.zeros((H,W),np.float32)
    for _ in range(n):
        t=max(1,int(rg.uniform(tmin,tmax)*S)); x=rg.integers(0,W); y=int(rg.uniform(ymin,ymax)*H); h=t*(1 if rg.random()>trait else rg.integers(4,14)); a[y:y+h,x:x+t]=np.maximum(a[y:y+h,x:x+t],rg.uniform(.35,1))
    return a
def cote(p,q,amp,ep):
    """distance signee (px) au bord p->q, dechiree en marches de pixels"""
    (x0,y0),(x1,y1)=[(a*W,b*H) for a,b in(p,q)]; d=np.hypot(x1-x0,y1-y0); s=((xx-x0)*(x1-x0)+(yy-y0)*(y1-y0))/d; e=((xx-x0)*(y1-y0)-(yy-y0)*(x1-x0))/d
    n=int(d/(ep*S))+3; r=rg.random(n); b=np.where(r<.62,0,np.where(r<.9,rg.random(n)*.5,rg.random(n)))*amp*S; b=np.convolve(b,[.2,.6,.2],'same'); return e-b[np.clip((s/(ep*S)).astype(int)+1,0,n-1)]
im=np.zeros((H,W,3),np.float32); im[:]=(.018,.010,.012); u=SS(6)
for n,p in CF['panneaux'].items():
    P=p['poly']; m=np.full((H,W),1e9,np.float32)
    for i in range(len(P)):
        a,b=P[i],P[(i+1)%len(P)]
        if (a[0]==b[0] and a[0] in(0,1)) or (a[1]==b[1] and a[1] in(0,1)): continue
        m=np.minimum(m,-cote(a,b,CF.get('dechire',16),5))      # polygones en sens horaire (y vers le bas) : interieur positif
    M=np.clip(m+.5,0,1); c=p['coul']; xs=[a[0] for a in P]; ys=[a[1] for a in P]; cx,cy=p['tete']; b=fond(c,M)
    dx,dy=(U-cx)*W/(.34*W*p.get('halo',1)),(V-cy-.10)*H/(.52*H*p.get('halo',1)); b=b*(.62+.85*np.exp(-(dx*dx+dy*dy)*1.3)); b=b*p.get('fond',1.); pf=rampe(c,np.clip(b,0,.97))
    # flammes de pixels au pied
    q=SS(9); nn=cv2.resize(rg.random((H//(q*9)+3,W//(q*5)+3)).astype(np.float32),(W//q+2,H//q+2),interpolation=cv2.INTER_CUBIC)+.35*cv2.resize(rg.random((H//(q*3)+3,W//(q*2)+3)).astype(np.float32),(W//q+2,H//q+2),interpolation=cv2.INTER_CUBIC)
    vv=np.linspace(0,1,nn.shape[0])[:,None]; y1=max(ys); fl=nn-(y1-vv)/(.36*(max(ys)-min(ys)))*1.0; fl=np.where(fl>.72,1.,np.where(fl>.52,.62,np.where(fl>.36,.34,0.))).astype(np.float32); fl=cv2.resize(fl,(fl.shape[1]*q,fl.shape[0]*q),interpolation=cv2.INTER_NEAREST)[:H,:W]
    pf=np.where((fl>0)[...,None],np.maximum(pf,rampe(c,.30+.42*fl)),pf)
    # combattant
    f,a=perso(n,p); I=INFO[n]; k=p['ech']*H/f.shape[0]; f=cv2.resize(f*a[...,None],None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC); a=cv2.resize(a,(f.shape[1],f.shape[0]),interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC)
    ox,oy=int(cx*W-I['tete'][0]*f.shape[1]),int(cy*H-(I['tete'][1]+I['cou'][1])/2*f.shape[0]); F=np.zeros((H,W,3),np.float32); AA=np.zeros((H,W),np.float32)
    X0,Y0,X1,Y1=max(0,ox),max(0,oy),min(W,ox+f.shape[1]),min(H,oy+f.shape[0]); F[Y0:Y1,X0:X1]=f[Y0-oy:Y1-oy,X0-ox:X1-ox]; AA[Y0:Y1,X0:X1]=np.clip(a[Y0-oy:Y1-oy,X0-ox:X1-ox],0,1); print(n,'rendu x%.2f'%k,'bords',ox/W,(ox+f.shape[1])/W,oy/H,(oy+f.shape[0])/H)
    lueur=flou(AA,34); pf=pf*(1-np.clip(flou(AA,9)*.55,0,.55)[...,None]); pf=1-(1-pf)*(1-rampe(c,np.full((H,W),.62))*(np.clip(lueur*1.0-AA,0,1)*.40)[...,None])
    e=SS(2.6); D=cv2.dilate(AA,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*e+1,)*2)); pf=pf*(1-D[...,None])+rampe(c,np.full((H,W),.93))*D[...,None]     # contour clair
    pf=pf*(1-AA[...,None])+F
    if p.get('cache'):   # flammes de pixels devant les hanches : aucune jambe visible
        rf=np.random.default_rng(p.get('gr',5)); n1=cv2.resize(rf.random((H//(q*7)+3,W//(q*5)+3)).astype(np.float32),(W//q+2,H//q+2),interpolation=cv2.INTER_CUBIC)*.7+.3*cv2.resize(rf.random((H//(q*2)+3,W//(q*2)+3)).astype(np.float32),(W//q+2,H//q+2),interpolation=cv2.INTER_CUBIC)
        vq=(np.arange(n1.shape[0])*q/H)[:,None]; ht=max(ys)-min(ys); g_=(vq-p['cache'])/(.10*ht)+(n1-.5)*1.5
        lv=np.where(g_>1.1,.10,np.where(g_>.62,.20,np.where(g_>.25,.36,np.where(g_>0,.60,0)))).astype(np.float32); lv=cv2.resize(lv,(lv.shape[1]*q,lv.shape[0]*q),interpolation=cv2.INTER_NEAREST)[:H,:W]; pf=np.where((lv>0)[...,None],rampe(c,lv),pf); AA=AA*(lv==0)
    # pluie devant + etincelles
    pl=np.zeros((H,W),np.float32)
    for _ in range(int(CF.get('pluie',95)*(max(xs)-min(xs))*3)): t=max(1,int(rg.choice([1,1,2,3])*S)); x=rg.integers(0,W); y=int(rg.uniform(-.2,.95)*H); h=int(rg.uniform(.05,.32)*H); g=rg.uniform(.10,.42); y0=max(0,y); pl[y0:max(0,y+h),x:x+t]=g
    pf=1-(1-pf)*(1-rampe(c,np.full((H,W),.86))*pl[...,None]*.75); s1=pixels(CF.get('etinc',260),2,6,.25,1,.12); s1=np.maximum(s1,pixels(26,7,13,.4,1)); s1*=(1-.75*AA); pf=np.maximum(pf,rampe(c,np.full((H,W),.95))*s1[...,None])
    # assombri en bas (place du titre) et sur les bords hauts
    t=np.clip((V-p['titre'][0])/(p['titre'][1]-p['titre'][0]),0,1); t=t*t*(3-2*t)*p['titre'][2]; pf=pf*(1-t[...,None])+rampe(c,np.full((H,W),.06))*t[...,None]
    im=im*(1-M[...,None])+pf*M[...,None]; bd=np.clip(1-np.abs(m-SS(2.2))/SS(1.3),0,1)*(cv2.resize(rg.random((H//SS(26)+2,W//SS(26)+2)).astype(np.float32),(W,H),interpolation=cv2.INTER_NEAREST)>.35); im=np.maximum(im,rampe(c,np.full((H,W),.80))*bd[...,None]*.85)
l=lum(im); hb=im*np.clip((l-.62)/.3,0,1)[...,None]; im=1-(1-im)*(1-(flou(hb,7)*.35+flou(hb,30)*.40)); im*=1-.30*np.clip(np.hypot((U-.5)*1.25,(V-.48)*1.25)-.45,0,1)[...,None]
im=np.clip(im+rg.normal(0,.008,(H,W,1)).astype(np.float32),0,1); cv2.imwrite(OUT,(im*65535+.5).astype(np.uint16)); cv2.imwrite(OUT[:-4]+'.jpg',(im*255+.5).astype(np.uint8),[1,93]); print('MONTE',OUT,W,H)
