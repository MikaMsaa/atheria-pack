# groupes du marche v2, relu par eniy_amis2.py (entree 'relire')
J2=dict(INozh=('paf4a','coupeur0'),Itzz=('paf4a','coupeur1'),Kenshin=('paf4a','coupeur3'),Ky0=('paf4b','coupeur0'),Yadi=('paf4c','coupeur0'),Yannir=('paf4c','coupeur1'),Yuno=('paf4c','coupeur2'),ZEST=('paf4c','coupeur3'),akh=('paf4d','coupeur0'),
 kavel=('paf4d','coupeur2'),kayssi=('paf4d','coupeur3'),M4h=('joua','coupeur0'),KC=('joua','coupeur1'),Straw=('joua','coupeur2'),RD2A=('joua','coupeur3'),Void=('joub','coupeur0'),aka=('joub','coupeur1'),geo=('joub','coupeur2'),nyd=('joub','coupeur3'),eniydeal=('rallye','coupeur_chef'))
MIKA=('paf4b','coupeur2'); FIXE={'FO':(E,FO),'AN':(E,AN),'KA':(E,KA),'EN':(E,EN),'Mika':MIKA}
NOMS={'%s.%s'%v:k for k,v in dict(J2,**FIXE).items()}
V=sg.V
sg.PO['sac_courses']=V(pied_D=(-2.4,-1.6,0),pied_G=(2.6,1.4,0),main_D=(-6.8,-1.6,12.6),main_G=(6.8,-1.8,12.6),buste=(0,0,3),tete=(2,0,0))
sg.PO['discute']=V(pied_D=(-2.8,-.6,0),pied_G=(3.0,.8,0),main_D=(-5.2,-7.2,18.4),coude_D=(-.7,.5,-1),main_G=(5.4,-1.6,13.4),coude_G=(1,.4,0),buste=(2,0,3),tete=(0,3,0))
sg.PO['regarde']=V(sg.PO['detendu'],tete=(3,0,0)) if 'detendu' in sg.PO else sg.PO['repos']
# (nom, pose, objet) du premier plan vers le fond ; les objets passent aux places les plus visibles
CAST=[('KC','sac_courses','sac_main'),('M4h','discute',None),('eniydeal','hanches',None),('Yannir','panier_bras','panier'),('Ky0','discute_m',None),('Straw','examine','item:puff_1'),('Itzz','caisse_devant','caisse'),('INozh','bras_croises',None),('Void','marchande','tomate'),('Kenshin','sac_courses','sac_main'),
 ('kavel','presente',None),('nyd','porte_pain','pain'),('Yuno','discute',None),('RD2A','hanches',None),('geo','discute_m',None),('aka','examine','item:chocolat_dubai'),('kayssi','refuse',None),('Yadi','bras_croises_m',None),('ZEST','sac_courses','sac_main'),('akh','discute',None)]
for k in('discute','bras_croises','examine','hanches'): sg.PO[k+'_m']=sg.miroir(sg.PO[k])
D2=json.load(open(_s+'marche2_disp.json')); INFO={}
def regler(pose): p=dict(sg.PO[pose]); t=p.get('tete',(0,0,0)); b=p.get('buste',(0,0,0)); return p,t,b
NUDGE={('eniyA_v','Itzz'):(.0,.28)}; SANS={('eniyA_v','Void'),('eniyB','Void')}
for nom,d in D2.items():
    old=G0[nom]; lx,ly=d['loc'][:2]; L=[]
    for f in old:
        f=dict(f); f['x'],f['y']=d['P'][[EN,FO,MI,AN,KA].index(f['fig'])][:2]; f['x']+={MI:.11,AN:-.07,KA:-.08}.get(f['fig'],0) if nom=='eniyA_v' else 0; f['pose']='repos' if nom=='eniyA_v' and f['fig']==KA else f['pose']
        if f['fig']==MI: f['don'],f['fig']=MIKA
        L.append(f)
    P=d['P'][5:]; prox=sorted(range(20),key=lambda i:math.hypot(P[i][0]-lx,P[i][1]-ly)); dec=[]
    for rg,i in enumerate(prox):
        x,y,h=P[i]; n,po,ob=CAST[rg]; q_=NUDGE.get((nom,n),(0,0)); x+=q_[0]; y+=q_[1]; ob=None if (nom,n) in SANS else ob; cam=math.degrees(math.atan2(lx-x,y-ly))          # lacet qui regarde la camera (0 = -Y ; + = vers +x)
        # petits groupes : chacun se tourne vers son voisin le plus proche, a 26 degres au plus de la camera ; la tete revient vers elle
        v=min((q for q in P if q is not P[i]),key=lambda q:math.hypot(q[0]-x,(q[1]-y)*.8)); s=1 if v[0]>x else -1; tour=s*(14+9*((i*7)%3)/2+3)
        p,t,b=regler(po); L.append(F(*J2[n],po,x,y,cam+tour,(),1.0,None if (ob or '').startswith(('item','sac_main')) else ob,haut=h,tete=(min(t[0],8),t[1]*.6,-s*8)))
        L[-1]['ob2']=ob
        if h>0: dec.append(('estrade%d'%i,(x,y,h/2),(.98,.7,h),sg.CAISSE,0))
    sg.G[nom+'2']=L; sg.DECOR[nom+'2']=[q for q in sg.DECOR[nom] if not q[0].startswith('marche')]+([('marche%d'%i,(x,1.15,.25),(.82,.82,.5),sg.CAISSE,0) for i,x in enumerate((-.98,-.02))] if nom=='eniyA_v' else [])+dec
