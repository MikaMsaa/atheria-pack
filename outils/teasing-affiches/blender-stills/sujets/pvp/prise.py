# recherche de la prise en main (sans Blender) : arme placee dans le repere du buste (px), mains sur la poignee et le garde-main,
# aucune partie de l'arme dans le torse+gilet, la tete+casque ou les bras (sauf dans les deux poings). -> prises.json
import numpy as np, json, sys, math
from armes_dim import lire, EX, ch
rng=np.random.default_rng(7)
# poignee P, garde-main M (centre des poings) en px le long de l'arme (x canon, z haut, origine = os thirdperson_hand)
AR=dict(hk_mp5a5=((-.7,-3.0),(6.8,-1.7)),p90=((-.6,-1.4),(2.6,-1.6)),spas_12=((-1.2,-2.6),(9.6,-1.5)),m4a1=((-.9,-3.4),(6.0,-1.0)),hk416d=((-.8,-2.9),(5.4,-1.0)),ak47=((-1.6,-2.6),(6.4,-1.2)),m870=((-3.6,-1.4),(9.0,-1.2)),scar_l=((-1.6,-2.7),(5.2,-1.1)),ump45=((-.5,-3.2),(5.6,-1.2)),vector45=((-1.0,-1.3),(6.6,-1.4)),m249=((-.9,-1.6),(7.4,-1.4)))
def points(a):
    B,k=lire(a); g=B['thirdperson_hand']['pivot'] if 'thirdperson_hand' in B else[0,0,0]; P=[]
    for n,b in B.items():
        if any(EX.search(q) for q in ch(B,n)): continue
        for c in b.get('cubes',[]):
            if c.get('rotation'): continue
            o,s=np.array(c['origin'],float),np.array(c['size'],float); m=[np.linspace(0,1,max(2,int(abs(v)*k/1.0)+1)) for v in s]
            G=np.stack(np.meshgrid(*m,indexing='ij'),-1).reshape(-1,3)*s+o-g; G=np.stack([-G[:,2],-G[:,0],G[:,1]],1)*k; P.append(G)   # x canon, y cote, z haut
    P=np.concatenate(P); P=P[(P[:,2]>-7)&(P[:,2]<4.5)&(P[:,0]>-12)]; return np.unique(np.round(P/.4).astype(int),axis=0)*.4
nz=lambda v: v/np.linalg.norm(v)
def ik(a,c,pole,la=4.,lb=6.):
    d=c-a; n=np.linalg.norm(d); u=d/n; dc=min(max(n,2.1),9.95); A=math.acos(np.clip((la*la+dc*dc-lb*lb)/(2*la*dc),-1,1)); w=nz(pole-pole@u*u); E=a+la*(math.cos(A)*u+math.sin(A)*w); return E,a+u*dc,n
def dans(P,o,axe,L,r,ref):   # boite le long d'un axe, demi-largeur r
    y=nz(axe); x=nz(ref-ref@y*y); z=np.cross(x,y); q=P-o; return (np.abs(q@x)<r)&(np.abs(q@z)<r)&(q@y>0)&(q@y<L)
def base(d,roul=0.):
    d=nz(d); s=nz(np.cross(np.array([0,0,1.]),d)); u=np.cross(d,s); c,q=math.cos(roul),math.sin(roul); return np.stack([d,c*s+q*u,c*u-q*s],1)
def cout(a,PT,G,d,roul,pD,pG,dvise,det=False,oeil=None):
    R=base(d,roul); P,M=AR[a]; o=G; W=PT@R.T-(R@np.array([P[0],0,P[1]]))+o; g=o; m=R@np.array([M[0]-P[0],0,M[1]-P[1]])+o
    S={'D':np.array([-6,0,22.]),'G':np.array([6,0,22.])}; T={}
    E1,H1,n1=ik(S['D'],g,pD); f=nz(g-E1); E1,H1,n1=ik(S['D'],g+f*(1.9 if a=='spas_12' else 1.3),pD); E2,H2,n2=ik(S['G'],m,pG); f=nz(m-E2); E2,H2,n2=ik(S['G'],m+f*1.3,pG)
    x=np.array([1.,0,0]); L=PT[:,0]; pg=np.abs(L-P[0])<2.6; pm=np.abs(L-M[0])<2.6
    c=dict(torse=((np.abs(W[:,0])<4.6)&(W[:,1]>-4.4)&(W[:,1]<3)&(W[:,2]>11)&(W[:,2]<24)).sum(),tete=((np.abs(W[:,0])<4.7)&(np.abs(W[:,1])<4.9)&(W[:,2]>23.5)&(W[:,2]<33)).sum(),
      hD=dans(W,S['D'],E1-S['D'],4,2.05,x).sum(),bD=(dans(W,E1,H1-E1,6,2.05,x)&~pg).sum(),hG=dans(W,S['G'],E2-S['G'],4,2.05,x).sum(),bG=(dans(W,E2,H2-E2,6,2.05,x)&~pm).sum())
    # avant-bras gauche ne traverse pas le torse
    for k,(A,B) in dict(tG=(E2,H2),tD=(E1,H1)).items():
        q=A+(B-A)*np.linspace(.2,1,8)[:,None]; c[k]=4*((np.abs(q[:,0])<5.2)&(np.abs(q[:,1])<5.0)&(q[:,2]>12)&(q[:,2]<24)).sum()
    for k,(A,E,B) in dict(cD=(S['D'],E1,H1),cG=(S['G'],E2,H2)).items():   # charniere du coude du rig : pli possible dans un seul sens
        h=-np.cross(nz(E-A),nz(B-E)); c[k]=0 if np.linalg.norm(h)<.05 else 40*max(0,.25-nz(h)[0])
    r=max(0,n1-9.85)*60+max(0,n2-9.85)*60; ang=math.degrees(math.acos(np.clip(nz(d)@nz(dvise),-1,1)))
    t=sum(c.values())*1.+r+ang*.9+abs(math.degrees(roul))*.15
    if oeil is not None: t+=np.linalg.norm(o-oeil)*2.2
    if det: return t,dict({k:round(float(v),1) for k,v in c.items()},portee_D=round(n1,2),portee_G=round(n2,2),ang=round(ang,1)),(H1,H2,o,R,E1,E2)
    return t
def chercher(a,dvise,oeil=None,n=5000):
    PT=points(a); best=(1e9,None); dv=nz(np.array(dvise,float)); PT=PT[rng.permutation(len(PT))[:900]]
    for it in range(n):
        if it<n*.45 or best[1] is None: q=np.concatenate([[rng.uniform(-7,2),rng.uniform(-10,-5),rng.uniform(13,24)],dv+rng.normal(0,.25,3),[rng.normal(0,.15)],[-1,rng.uniform(-.5,1),rng.uniform(-1,.2)],[1,rng.uniform(-.8,1),rng.uniform(-1.2,.1)]])
        else: q=best[1]+rng.normal(0,1,13)*np.array([.6,.6,.6,.06,.06,.06,.04,.2,.2,.2,.2,.2,.2])*(1.1-it/n)
        c=cout(a,PT,q[:3],q[3:6],q[6],q[7:10],q[10:13],dv,oeil=oeil)
        if c<best[0]: best=(c,q)
    q=best[1]; t,c,(H1,H2,o,R,E1,E2)=cout(a,points(a),q[:3],q[3:6],q[6],q[7:10],q[10:13],dv,True,oeil); return dict(arme=a,cout=round(float(t),1),detail=c,main_D=H1.tolist(),main_G=H2.tolist(),coude_D=q[7:10].tolist(),coude_G=q[10:13].tolist(),poing=o.tolist(),R=R.tolist(),P=AR[a][0],M=AR[a][1])
if __name__=='__main__':
    J=dict(vec_bas=('vector45',(.88,-.44,.12),(-4.8,-6.2,14)),vec_plat=('vector45',(.95,-.28,.2),(-5,-6.2,15)),mp5_bas=('hk_mp5a5',(.88,-.42,.25),(-4.8,-6.2,14)),mp5_leve=('hk_mp5a5',(.82,-.42,.26),(-4.8,-6.4,12)),mp5_b2=('hk_mp5a5',(.84,-.42,.12),(-5,-6.4,11)),vec_leve=('vector45',(.72,-.45,.55),(-4,-6.4,16)),lmg_bas=('m249',(.84,-.50,-.16),(-4.8,-6.0,13.5)),lmg_mont=('m249',(.82,-.50,.28),(-4.8,-6.2,13.5)),vec_pret=('vector45',(.80,-.56,.12),(-4,-6.6,17.5)),vec_haut=('vector45',(.84,-.50,-.02),(-3.6,-6.2,21.5)),ak_vise=('ak47',(.86,-.50,-.04),(-3.9,-6,21.8)),ak_poit=('ak47',(.84,-.52,.05),(-4,-6.4,18.5)),
      lmg_hanche=('m249',(.66,-.75,-.04),(-4.6,-6.0,15)),lmg_face=('m249',(.48,-.87,-.02),(-5,-5.6,15)),lmg_poit=('m249',(.80,-.58,.06),(-4.4,-6.4,17)))
    O={}
    for k,(a,d,o) in J.items():
        if len(sys.argv)>1 and k not in sys.argv[1:]: continue
        r=min((chercher(a,d,None if o is None else np.array(o,float)) for _ in range(2)),key=lambda r:r['cout']); O[k]=r; print(k,a,r['cout'],r['detail'],np.round(r['poing'],1),np.round(np.array(r['R'])[:,0],2),flush=True)
    try: Q=json.load(open('prises.json'))
    except Exception: Q={}
    Q.update(O); json.dump(Q,open('prises.json','w'),indent=0)
