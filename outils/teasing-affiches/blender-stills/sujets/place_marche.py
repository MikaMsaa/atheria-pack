# place_marche.py [secondes] : place les 20 joueurs autour de l'etal d'Eniy (recuit simule, boites simples) -> marche2_disp.json ; reperes = centre du groupe
import numpy as np,json,sys,random,time
T=float(sys.argv[1]) if len(sys.argv)>1 else 40; seul=sys.argv[2].split(',') if len(sys.argv)>2 else None
EN,FO,MI,AN,KA='EN','FO','MI','AN','KA'
B=lambda c,s:[c[0]-s[0]/2,c[0]+s[0]/2,c[1]-s[1]/2,c[1]+s[1]/2,c[2]-s[2]/2,c[2]+s[2]/2]
STA=[B((1.95,4,1.55),(3,6,3.1)),B((2.0,.1,.5),(3.1,.8,1)),B((.72,3.7,.5),(.5,5,1)),B((1.,.1,1.3),(.95,.6,.6)),B((.95,.55,2.35),(.4,.4,.6))]
PO=B((-.3,4.9,1.6),(.35,.35,3.2)); STA.append(PO)          # poteau a lanterne du decor
STB=[PO,B((-2.2,0,1.5),(.5,1.6,3)),B((2.2,0,1.5),(.5,1.6,3)),B((0,1,.5),(5,.6,1)),B((0,1.25,2.86),(5,.1,.28)),B((-2.5,-1.6,1.5),(.1,5.8,3)),B((2.5,-1.6,1.5),(.1,5.8,3)),B((-.95,.55,2.58),(.5,.5,.76)),B((.95,.55,2.58),(.5,.5,.76)),B((1.9,1,1.25),(.8,.5,.5)),B((-1.85,.95,1.2),(.5,.2,.6)),B((0,-.6,3.04),(6,3.6,.08))]
# cam, cible, focale, rapport L/H, fixes, statiques, zones (x0,x1,y0,y1,haut0,haut1)
CF=dict(
 eniyA=dict(loc=(-1.3,-10.4,3.7),cib=(-.55,.6,1.3),lens=43,ar=16/9,fix={EN:(-.1,-.6,0),FO:(-1.55,-.3,0),MI:(1.6,-.64,0),AN:(-.78,1.1,0),KA:(-2.4,1.7,0)},st=STA,z=[(-5.6,.1,-1.2,10.5,0,0),(2.5,4.3,-1.6,-.62,0,0)]),
 eniyA_v=dict(loc=(-.9,-10.6,3.9),cib=(-.62,.6,2.2),lens=45,ar=9/16,fix={EN:(-.16,-.75,0),FO:(-.98,-.2,0),MI:(.86,-.64,0),AN:(-.98,1.15,.5),KA:(-.02,1.15,.5)},st=STA,z=[(-4.,.0,1.2,10.5,.0,1.3),(-3,-1.9,-2.2,1,0,0)]),
 eniyB=dict(loc=(-.2,-3.3,1.75),cib=(.0,0,1.6),lens=25,ar=16/9,fix={EN:(0,-.1,0),FO:(-1.4,.28,0),MI:(1.4,.22,0),AN:(1.16,1.85,.3),KA:(-.88,1.9,.3)},st=STB,z=[(-4.5,4.,1.75,6.5,.2,1.5)]),
 eniyB_v=dict(loc=(0,-3.5,2.2),cib=(0,0,1.62),lens=24,ar=9/16,fix={EN:(0,-.4,0),FO:(-.86,.3,0),MI:(.86,.3,0),AN:(.66,1.75,.5),KA:(-.66,1.75,.5)},st=STB,z=[(-3.,3.,1.75,7.5,.2,1.9)]))
O_=np.array([(a,b) for a in(-.21,0,.21) for b in(-.21,-.03,.16)])
def boites(P):
    x,y,h=P[:,0],P[:,1],P[:,2]
    H=np.stack([x-.25,x+.25,y-.25,y+.25,h+1.33,h+1.86],1); C=np.stack([x-.5,x+.5,y-.2,y+.2,h,h+1.34],1); return H,C
def note(P,c,det=False):
    L=np.array(c['loc'],float); n=len(P); H,C=boites(P); S=np.concatenate([H,C,np.array(c['st'])]); ce=P+np.array([0,0,1.58]); d0=ce-L; r=np.stack([-d0[:,1],d0[:,0]],1); r/=np.linalg.norm(r,axis=1)[:,None]
    q=np.zeros((n,9,3)); q[...,0]=ce[:,None,0]+r[:,None,0]*O_[None,:,0]; q[...,1]=ce[:,None,1]+r[:,None,1]*O_[None,:,0]; q[...,2]=ce[:,None,2]+O_[None,:,1]
    d=(q-L).reshape(-1,1,3); d=np.where(abs(d)<1e-9,1e-9,d); t1=(S[None,:,0::2]-L)/d; t2=(S[None,:,1::2]-L)/d; tn=np.minimum(t1,t2).max(-1); tf=np.maximum(t1,t2).min(-1); hit=(tn<=tf)&(tf>0)&(tn<.985)
    own=np.repeat(np.arange(n),9); hit[np.arange(9*n),own]=0; hit[np.arange(9*n),own+n]=0; v=1-hit.any(1).reshape(n,9).mean(1)
    f=np.array(c['cib'],float)-L; f/=np.linalg.norm(f); ri=np.cross(f,(0,0,1)); ri/=np.linalg.norm(ri); up=np.cross(ri,f); z=d0@f; m=max(1,c['ar']); hx=.5*18*2/c['lens']*min(1,c['ar']); hy=.5*36/c['lens']/m; X=(d0@ri)/z/hx; Y=(d0@up)/z/hy
    ok=(abs(X)<(.88 if c['loc'][1]<-5 else .93))&(abs(Y)<.86); v=v*ok; px=.45/z*c['lens']/36*3840; return v,px,X,Y
def zone(p,c): return any(a<=p[0]<=b and e<=p[1]<=g and h0<=p[2]<=h1 for a,b,e,g,h0,h1 in c['z'])
def libre(P,k,c):
    d=P[:,:2]-P[k,:2]; q=np.hypot(d[:,0]/(1.02 if nom=='eniyB_v' else 1.12),d[:,1]/.88); q[k]=9
    if q.min()<1: return False
    return all(not(b[0]-.42<P[k,0]<b[1]+.42 and b[2]-.3<P[k,1]<b[3]+.3 and b[4]<1.7) for b in c['st'])
def valeur(v,px,c,P): 
    s=v; w=np.ones(len(P)); w[:5]=5; return (w*s**1.3).sum()+.35*(np.minimum(px,170)/170*(v>.6)).sum()-.12*P[5:,2].sum()*(1 if c['ar']>1 and c['loc'][1]<-5 else .5)+.8*(v[5:]>=.99).sum()
if __name__=='__main__':
    D={}
    try: D=json.load(open('marche2_disp.json'))
    except Exception: pass
    for nom,c in CF.items():
        if seul and nom not in seul: continue
        random.seed(3); bst=None
        for essai in range(3):
            P=np.array(list(c['fix'].values()),float)
            while len(P)<25:
                z=random.choices(c['z'],[(a[1]-a[0])*(a[3]-a[2]) for a in c['z']])[0]; p=[random.uniform(z[0],z[1]),random.uniform(z[2],z[3]),random.uniform(z[4],z[5])]; Q=np.vstack([P,p])
                if libre(Q,len(P),c): P=Q
            s=valeur(*note(P,c)[:2],c,P); t0=time.time()
            while (u:=(time.time()-t0)/(T/3))<1:
                k=random.randrange(5,25); Q=P.copy()
                if random.random()<.15:
                    z=random.choice(c['z']); Q[k]=[random.uniform(z[0],z[1]),random.uniform(z[2],z[3]),random.uniform(z[4],z[5])]
                else: Q[k]+=[random.gauss(0,.5*(1.1-u)),random.gauss(0,.6*(1.1-u)),random.gauss(0,.25)]
                Q[k,2]=round(min(max(Q[k,2],0),2)*4)/4
                if not zone(Q[k],c) or not libre(Q,k,c): continue
                s2=valeur(*note(Q,c)[:2],c,Q)
                if s2>=s or random.random()<np.exp((s2-s)/(.6*(1-u)**2+1e-3)): P,s=Q,s2
            if bst is None or s>bst[0]: bst=(s,P)
        s,P=bst; v,px,X,Y=note(P,c); print(nom,round(s,1),'visibles>=.65:',int((v>=.65).sum()),'/25 fixes',v[:5].round(2),'\n  autres',v[5:].round(1),'\n  px',px.round().astype(int))
        D[nom]=dict(loc=c['loc'],cib=c['cib'],lens=c['lens'],P=P.round(3).tolist())
        json.dump(D,open('marche2_disp.json','w'))
        print('\n'.join('   %5.2f %5.2f %4.2f  X%5.2f Y%5.2f v%.2f'%(*p,a,b,w) for p,a,b,w in zip(P,X,Y,v)))
