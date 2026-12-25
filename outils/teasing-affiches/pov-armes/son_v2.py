# son_v2.py 50|30 : bruitages V2 (19/12). Chaque son = un evenement numerote, cale sur une image. Numeros a retirer : retirer_<v>.txt
exec(compile(open('son_v2_base.py',encoding='utf8').read(),'son_v2_base.py','exec'))
DB={'ak47':-15.5,'glock_17':-16.5,'m249':-16.5,'m870':-12.5}; FICH={'ak47':'tz:ak47/ak47_shoot','glock_17':'tz:glock_17/glock17_shoot','m249':'tz:m249/m249_shoot','m870':'tz:m870/m870_shoot'}
def tir(k,f,ar,lieu,q):                                   # la flamme se voit 2 images apres la detente (mesure sur les images brutes)
    t=T(k,f+2); ev(t,FICH[ar],DB[ar]+rng.uniform(-1,1),f'tir {ar}',0,(.97,1.02,.99,1.035,1.)[q%5],.28 if lieu=='salle' else .16,lieu)
    if ar in('ak47','m249') and q%4==1: ev(t+.42+rng.uniform(0,.08),tire(DOUILLE if lieu=='salle' else DOUILLE+EAU,2),-36,'douille qui tombe',rng.uniform(.2,.6),1,.2,lieu)
    if ar=='glock_17': ev(t+.45,tire(DOUILLE,2),-36,'douille qui tombe',.4,1.15,.3,lieu)
for k,(pl,a,b,s_,j0,lieu_,ar) in enumerate(CUT):
    if pl in('VIDE','TITRE','EXT') or pl[:5]=='SUITE': continue
    li='rue' if lieu_=='rue' else 'salle'; K=TR[pl]['cles']; ZZ=TR[pl].get('zombies') or []; tirs=[f for f in TIRS.get(pl,[]) if a<=f<b-1]
    for q,f in enumerate(tirs): tir(k,f,'ak47' if pl=='r30b_glock' and f<10 else ar,li,q)
    di=0; av=cl(K,0); p_=0                                # le pied touche quand le balancement de la camera est au plus bas (tous les 1,55 bloc)
    for f in range(1,b):
        c=cl(K,f); d=math.hypot(c[0]-av[0],c[2]-av[2]); di+=d; av=c
        if int(di/1.55)>p_:
            p_=int(di/1.55); vite=d*60
            if f>=a and vite>1.2 and not(pl=='r30b_chute' and 80<f<180): pas(T(k,f),('marble/marble_' if li=='salle' else 'concrete/concrete_')+('run' if vite>3.6 else 'walk'),-33 if vite>3.6 else -36,li,li=='rue' and p_%2==0)
    def ou(j,f): p,c=cl(ZZ[j]['cles'],f),cl(K,f); dx,dz=p[0]-c[0],p[2]-c[2]; d=math.hypot(dx,dz); La=math.radians(c[3]); return d,max(-.75,min(.75,(dx*-math.cos(La)+dz*-math.sin(La))/max(d,.5)))
    occ=[]; jet={}
    for j in range(len(ZZ)):
        for f in range(a+1,b):
            if ou(j,f)[0]<2.3<=ou(j,f-1)[0]: jet[f]=j; break
    last=-99
    for f in sorted(jet):                                 # cri quand il se jette
        if f-last<40: continue
        last=f; d,p=ou(jet[f],f); ev(T(k,max(a,f-4)),tire(CRI),-21,'zombie qui se jette : cri',p,rng.uniform(.82,.95),.3,li); occ.append(f)
    f=a+(22 if pl=='r30_entree' else 16)
    while f<b-12 and ZZ:                                  # une voix a la fois, celle d'un des plus proches
        if all(abs(f-o)>30 for o in occ):
            d,j=min((ou(j,f)[0]*rng.uniform(.8,1.5),j) for j in range(len(ZZ))); d,p=ou(j,f)
            if d<(30 if pl=='r30_entree' else 14): ev(T(k,f),tire(GROGNE),-25-min(9,d*.75),f'zombie à {d:.0f} m : grognement',p,rng.uniform(.8,.96),.3,li)
        f+=int(rng.integers(52,84))
    for c in TR[pl].get('chocs') or []:
        t=T(k,c[0]); ev(t,tire(S('mc:entity/player/attack/strong',1,6)),-19,'coup reçu',0,.85,.2,li); ev(t,'mc:damage/fallbig',-20,'coup reçu : choc sourd',0,.8,.1,li,lp=700)
    for f in MORTS.get(pl,[]):
        if a<=f<b-4:
            p=rng.uniform(-.3,.3); ev(T(k,f+3),tire(MORT),-25,'zombie tué : râle',p,rng.uniform(.82,.95),.25,li)
            if f+40<b: ev(T(k,f+40),tire(CORPS),-30,'corps qui tombe au sol',p,.8,.15,li)
    if pl in(R1,R2):
        for q,f in enumerate(tirs):
            if q%3==0: ev(T(k,f+4),tire(CHAIR,3),-28,'balle dans la chair',rng.uniform(-.2,.2),rng.uniform(.9,1.05),.05,li)
k=ici('t2b_recharge'); anim('ak47','reload_empty',T(k,4) if T(k,4)>0 else 0,-25,'salle')
k=ici('r30b_glock'); ev(T(k,10),'tz:dry_fire',-26,'AK vide : clic',0,1,.2,'salle'); ev(T(k,14),'tz:glock_17/glock17_draw',-28,'Glock sorti',.1,1,.2,'salle')
k=ici(R2); [ev(T(k,f),'tz:dry_fire',-25,'M249 vide : clic',0,1.+.03*i,.1) for i,f in enumerate((217,222))]
for pl,f in(('r30b_chute',118),('r30b_noir',70),('r30e_cuisine',186),('r30e_fin',76)):
    k=ici(pl)
    if k is not None: li='rue' if pl=='r30e_fin' else 'salle'; ev(T(k,f+3),'tz:head_hit',-22,'balle dans la tête',0,.95,.1,li); ev(T(k,f+6),tire(MORT),-26,'zombie tué : râle',0,.85,.3,li)
k=ici('r30b_chute'); ev(T(k,92),'mc:damage/fallbig',-20,'le joueur tombe au sol',0,.75,.2,'salle')
k=ici('r30e_cuisine')
if k is not None: anim('m870','reload_intro',T(k,4),-26,'salle'); [anim('m870','reload_loop',T(k,4)+.467+.7*i,-25,'salle') for i in range(3)]; anim('m870','reload_end',T(k,4)+2.567,-27,'salle'); anim('m870','bolt',T(k,198),-24,'salle')
k=ici('r30e_fin')
if k is not None: ev(T(k,6),'tz:m870/m870_draw',-27,'fusil à pompe sorti',.1); anim('m870','bolt',T(k,90),-23,'rue')
for k,c in enumerate(CUT):                                # pluie seulement dehors
    if c[5]=='rue' and not(k and CUT[k-1][5]=='rue'):
        e=k
        while e+1<len(CUT) and CUT[e+1][5]=='rue': e+=1
        pluie(T0[k]/60,T0[e+1]/60,-39)
for i,(pl,f) in enumerate(((R1,30),(R2,120))): ev(T(ici(pl),f)+.15,'mc:ambient/weather/thunder%d'%(1+2*i),-27,"tonnerre (éclair à l'image)",rng.uniform(-.3,.3),1,0)
if V=='50':
    # ---- parkour : images lues dans la prise p90 et le journal du jeu ----
    k=ici('SUITE_parkour'); t0,t1=seg(k); pluie(t0,t1,-38); P=lambda f:T(k,f); BR,MR='concrete/concrete_run','metalbox/metalbox_run'
    for i,f in enumerate((47,61,75,128,199,213,227,241,255,269,373,383,396,409,734,748,761)): pas(P(f),BR,-31,'rue',i%2==0)
    for f in(500,514,528,542,630,644,657): pas(P(f),MR,-29,'rue')
    ev(P(83),'pc:action/vault',-25,'saut par-dessus la voiture : mains sur le capot'); ev(P(84),'mc:mob/zombie/metal2',-32,'tôle du capot',0,1.1); ev(P(121),'mc:damage/fallsmall',-28,'réception',0,.95)
    ev(P(143),'pc:action/slide.loop',-27,'glissade sous la grille',0,1,.1,duree=.62,fin=.2); ev(P(144),tire(PAS['water/water_through']),-33,'eau de la glissade')
    for f in(290,304,318): ev(P(f),tire(PAS[MR],3),-27,'course au mur : pied sur le conteneur',-.4,rng.uniform(.95,1.05),.2)
    ev(P(372),'mc:damage/fallbig',-27,'réception après le mur',0,1.05)
    ev(P(422),'pc:action/grabbing',-24,'mains qui attrapent le bord'); ev(P(423),'mc:mob/zombie/metal1',-28,'corps contre le conteneur',0,.95); ev(P(452),'pc:action/grabbing',-28,'il se hisse',0,.9); ev(P(486),tire(PAS[MR]),-27,'pied sur le toit du conteneur')
    ev(P(592),'mc:damage/fallsmall',-28,'réception sur le deuxième conteneur'); ev(P(592),'mc:mob/zombie/metal3',-28,'tôle du conteneur',0,.9); ev(P(602),'pc:action/vault',-28,'roulé sur le toit')
    ev(P(710),'mc:damage/fallbig',-22,'chute de trois blocs : réception',0,.9); ev(P(712),'pc:action/breakfall',-25,'roulade au sol'); ev(P(713),tire(PAS['water/water_through']),-31,'eau de la roulade')
    Zp=json.load(open('p90_parkour.json')); Zp=[p for p in Zp if p['id']=='p90_parkour'][0]['trajet']['zombies']
    L=[l for l in open('sortie/log_90.log',encoding='utf8',errors='ignore') if '[CAPT]' in l]; i=max(i for i,l in enumerate(L) if re.search('film debut p90_parkour( |$)',l.strip())); pp=[(int(m[1]),float(m[2])) for l in L[i:] for m in [re.search(r'pas (\d+) s (\S+) y',l)] if m]
    sx=lambda f:2856.5+float(np.interp(f,[p[0] for p in pp],[p[1] for p in pp])); f=44
    while f<756:
        d,j=min((math.hypot(cl(z['cles'],f)[0]-sx(f),cl(z['cles'],f)[2]+1239.5)*rng.uniform(.8,1.6),j) for j,z in enumerate(Zp)); q=cl(Zp[j]['cles'],f); dz=q[2]+1239.5; d=math.hypot(q[0]-sx(f),dz)
        if d<11 and all(abs(f-q)>10 for q in(83,121,143,372,422,592,710)): ev(P(f),tire(CRI if d<3 and rng.random()<.5 else GROGNE),-25-min(9,d*.8),f'zombie à {d:.0f} m',max(-.7,min(.7,dz/max(d,.6))),rng.uniform(.8,.96),.25)
        f+=int(rng.integers(46,80))
    # ---- voiture, vue conducteur : images lues dans la prise v84 et le journal ----
    k=ici('SUITE_voiture'); a,b=CUT[k][1:3]; t0,t1=seg(k); P=lambda f,k=k:T(k,f)
    nappe('mts:rain_inside1',t0,t1,-41,"pluie sur le toit, entendue de l'intérieur")
    v84=json.load(open(glob.glob('ordres-faits-*v84*')[0])); v84=(v84 if isinstance(v84,list) else [v84])[0]['trajet']['zombies']; arr=sorted((z['capot'][0]-4,z['capot'][1]) for z in v84 if 'capot' in z); last=-99; q=0
    def etouffe(f,p): ev(P(f),tire(GROGNE),-28,'grognement étouffé derrière la vitre',p,rng.uniform(.8,.95),.05,lp=850)
    for f,lx in arr:                                      # chaque main qui arrive sur la carrosserie ou la vitre
        if f-last<26 or f>545 or f<a: continue
        last=f; vit=abs(lx)<1; q+=1; p=max(-.6,min(.6,-lx*.4)); ev(P(f),tire(S('mts:bullethit_glass',0,3) if vit else TOLE+S('mc:damage/hit',1,3),2),-33 if vit else -29,'main qui frappe '+('le pare-brise' if vit else 'la portière'),p,rng.uniform(.75,1.05),.08,lp=3500)
        if q%2==0: etouffe(f+14,p)
    f=last+30
    while f<545:
        ev(P(f),tire(TOLE+S('mc:damage/hit',1,3)+['mc:mob/zombie/wood1'],3),-29,'coups sur la voiture',rng.uniform(-.6,.6),rng.uniform(.75,1.),.08,lp=3000)
        if f<520: etouffe(f+16,rng.uniform(-.5,.5))
        f+=int(rng.integers(26,44))
    ev(P(510),'oa:camaro/enginecamaro_cranking',-25,'démarreur',duree=.5); ev(P(524),'oa:camaro/enginecamaro_starting',-21,'le moteur démarre',duree=1.0,fin=.5)
    RPM=[(540,1000),(550,1100),(562,2600),(580,1900),(640,3709),(700,5923),(790,5614),(880,5769),(1030,5800)]
    def moteur(f0,f1,db,dedans,tm,gain=None,dop=None,quoi='moteur'):
        s='_inside' if dedans else ''; m=int((tm(f1)-tm(f0))*SR); ff=np.interp(np.arange(m)/SR+tm(f0),[tm(f) for f in range(f0,f1+1)],range(f0,f1+1)); r=np.interp(ff,[x[0] for x in RPM],[x[1] for x in RPM]); o=np.zeros(m)
        for nom,base,lo,hi in(('enginecamaro_idle',900,-999,1500),('enginecamaro_1500-ish',1500,1000,2300),('enginecamaro_2000-ish',2200,1700,3900),('enginecamaro_high1',5200,3200,9999)):
            y=brut('oa:camaro/'+nom+s); y=y/rms(y,SR//4); L=len(y); c=min(4800,L//4); bo=y[:L-c].copy(); bo[:c]=bo[:c]*np.sqrt(np.linspace(0,1,c))+y[L-c:]*np.sqrt(np.linspace(1,0,c)); ph=np.cumsum(np.clip(r/base,.7,1.5)*(dop if dop is not None else 1))%(len(bo)-1)
            o+=np.interp(ph,np.arange(len(bo)),bo)*np.sqrt(np.clip((r-lo)/400,0,1)*np.clip((hi-r)/600,0,1))
        o*=10**(np.interp(r,[900,2000,5900],[-7,-3,0])/20)*(gain if gain is not None else 1); e=1200; o[:e]*=np.linspace(0,1,e); o[-e:]*=np.linspace(1,0,e); ev(tm(f0),'oa:camaro/enginecamaro (idle, 1500, 2000, high)',db,quoi,0,1,0,x=o)
    moteur(540,b,-25,True,P,quoi="moteur dans l'habitacle : suit le compte-tours du jeu")
    ev(P(551),'mts:wheel_skidding_inside',-27,'pneus qui patinent au départ',duree=.7,fin=.35)
    L=[l for l in open('sortie/log_80.log',encoding='utf8',errors='ignore') if '[CAPT]' in l]; i=next(i for i,l in enumerate(L) if 'film debut v84_voiture' in l); H=[int(m[1]) for l in L[i:] for m in [re.search(r'percute \d+ image (\d+)',l)] if m]; last=-99; q=0
    for f in H:
        if f-last<(17 if f<650 else 21) or f>=b: continue
        last=f; q+=1; g=min(7,H.count(f)*1.5); p=rng.uniform(-.45,.45)
        ev(P(f),tire(CORPS+S('mts:bullethit_inside',1,8)+TOLE,5),-25+g*.5,'corps percuté par la voiture',p,rng.uniform(.6,.85),.06,lp=2600)
        if q%4==2: ev(P(f+3),tire(CRI+MORT),-30,'cri étouffé du zombie percuté',p,rng.uniform(.8,.95),.08,lp=1100)
    for f,s in((652,'up'),(682,'down'),(866,'up'),(902,'down')):
        if f<b: ev(P(f),'mts:wiper_'+s,-31,'essuie-glace',0,1,0)
    k=ici('EXT')                                          # ---- voiture, vue exterieure ----
    if k is not None:
        a,b=CUT[k][1:3]; P=lambda f,k=k:T(k,f); t0,t1=seg(k); Lx=[l for l in open(M['log_ext'],encoding='utf8',errors='ignore') if '[CAPT]' in l]; Lx=Lx[max(i for i,l in enumerate(Lx) if 'film debut '+M['id_ext'] in l):]; img=0; po=[]
        for l in Lx:
            m=re.search(r'action mts image (\d+)',l); img=int(m[1]) if m else img; m=re.search(r'etat pos (\S+) ',l)
            if m and img>540: po.append((img,float(m[1])))
        vf=(po[-1][1]-po[-2][1])/max(1,po[-1][0]-po[-2][0]); po.append((1600,po[-1][1]+vf*(1600-po[-1][0]))); X=lambda f:np.interp(f,[p[0] for p in po],[p[1] for p in po]); xc=M['cam_ext']
        fin=b+46; m=int((P(fin)-P(a))*SR); ff=np.interp(np.arange(m)/SR,[0,(fin-a)/60],[a,fin]); d=np.hypot(X(ff)+1-xc,2.4); vr=np.gradient(d,1/SR); g=np.minimum(1.,3.2/d)**.75; ib=int((P(b)-P(a))*SR); g[ib:]=g[ib-1]*np.exp(-(ff[ib:]-b)/15.)
        pluie(t0,t1,-38); moteur(a,fin,-19,False,P,g,1/(1+vr/343),"moteur : la voiture passe, s'éloigne, et s'éteint sur le noir")
        Hx=[int(m_[1]) for l in Lx for m_ in [re.search(r'percute \d+ image (\d+)',l)] if m_]; last=-99
        for f in Hx:
            if a<=f<b and f-last>=9: last=f; d_=abs(X(f)+3-xc); ev(P(f),tire(CORPS+TOLE),-22-min(12,d_*.35),'corps percuté',0,rng.uniform(.65,.85),.25); nc=globals().get('nc',0)+1; ev(P(f+3),tire(MORT),-28-min(10,d_*.3),'cri du zombie percuté',0,.88,.3,duree=1.1,fin=.3) if nc%2 else None
        f=a+24
        while f<b-20: ev(P(f),tire(GROGNE),-31,'horde laissée derrière',rng.uniform(-.6,.6),rng.uniform(.8,.95),.3,duree=min(1.2,P(b)-P(f)+.3),fin=.3); f+=int(rng.integers(34,56))
# ---- vrai souffle humain (CC0) : course, effort, apres le coup ; jamais dans la voiture ----
B=sorted(glob.glob('../../../trailer/son/libres/souffle_*/*.wav')); SOUF=False
if B:
    SOUF=True; R_=[]; DEB=[]; pris=[]
    for p in B:
        x=brut('lib:'+'/'.join(p.replace('\\','/').split('/')[-2:])); e=np.sqrt(np.convolve(x**2,np.ones(960)/960,'same')); on=e>np.percentile(e,97)*.22; i=0
        while i<len(x):
            if on[i]:
                j=i
                while j<len(x) and on[j:j+2400].any(): j+=240
                if .12*SR<j-i<1.1*SR: y=x[max(0,i-480):j+480].copy(); h=min(480,len(y)//4); y[:h]*=np.linspace(0,1,h); y[-h:]*=np.linspace(1,0,h); R_.append((y/rms(y),os.path.basename(p))); DEB.append((i,j))
                i=j
            i+=240
    R_.sort(key=lambda q:len(q[0])); print('souffles isoles',len(R_),[round(len(q[0])/SR,2) for q in R_]); cour=R_[:max(3,len(R_)//3)]; dern=[]
    def souffle(t,db,quoi,court=False,li='rue'):
        L=[q for q in(cour if court else R_) if id(q[0]) not in dern[-5:]] or R_; q=L[int(rng.integers(len(L)))]; dern.append(id(q[0])); ev(t,'lib:'+q[1],db,quoi,0,rng.uniform(.97,1.04),.06,li,x=q[0]); return len(q[0])/SR
    def serie(t,t1,db,quoi,li='rue'):
        # morceau continu du vrai enregistrement (rythme naturel), coupe entre deux souffles, jamais deux fois le meme passage
        v=1.12; d=int((t1-t)*SR*v); C_=[i for i,_ in DEB if i+d<len(x)-960] or [0]; c=max(C_,key=lambda i:(min([abs(i-q) for q in pris] or [9e9]),rng.random())); pris.append(c); f=min([j for _,j in DEB if c<j<=c+d] or [c+d],key=lambda j:c+d-j)+480
        y=x[max(0,c-480):f].copy(); y[:480]*=np.linspace(0,1,480); y[-1440:]*=np.linspace(1,0,1440); ev(t,'lib:'+os.path.basename(B[0]),db,quoi,0,v,.06,li,x=y/rms(y))
    k=ici('r30b_chute'); souffle(T(k,46),-25,'coup reçu : souffle coupé',True,'salle'); souffle(T(k,76),-25,'coup reçu : souffle coupé',True,'salle'); souffle(T(k,94),-24,'il tombe : souffle coupé',True,'salle'); serie(T(k,150),T(k,231),-28,'essoufflé, après le coup','salle')
    if V=='50':
        k=ici('SUITE_parkour'); P=lambda f:T(k,f)
        for f,q in((80,'saut'),(122,'réception'),(275,'saut au mur'),(326,'saut du mur'),(373,'réception'),(424,"il s'accroche"),(453,'il se hisse'),(557,'saut'),(593,'réception'),(659,'saut'),(711,'réception')): souffle(P(f),-27,'effort : '+q,True)
        for f0,f1 in((45,74),(184,268),(384,412),(495,550),(625,654),(730,762)): serie(P(f0),P(f1),-30,'souffle de course')
    elif ici('t2b_fuite') is not None: serie(*seg(ici('t2b_fuite')),-29,'souffle de course','salle')
finir(SOUF)
