# ordres_m249.py <prefixe> <plans> : rue au M249, visee reelle. La visee suit un ressort (depart vif, leger depassement, calage), le tir ne part que sur la cible.
import sys,json,math,random
ARG=list(sys.argv); sys.argv=['x',ARG[1],'1']; exec(open('ordres_30.py',encoding='utf8').read().split("if __name__=='__main__'")[0]); PP={}
ATT=ARG[3] if len(ARG)>3 else 'sight_552'
def mitr(n):
    s=arme('m249',n); return s if ATT=='fer' else s[:-1].replace('HasBulletInBarrel:1b}','HasBulletInBarrel:1b,AttachmentSCOPE:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:%s"}}}}'%ATT)+']'
def lisse(u): u=max(0,min(1,u)); return u*u*(3-2*u)
def monter(nom,N,pos,avant,t_vise,fin_tir,Z,graine,balles,premiere=None,fin=None,tension=1.5):
    """pos : cles camera (x,y,z) ; avant : cles (i,lacet,tangage,roulis) jusqu'a t_vise ; Z : trajets des zombies, modifies par les impacts."""
    R=random.Random(graine); Z=[ [list(k) for k in z] for z in Z]; D=[[cl(z,i) for i in range(N+60)] for z in Z]; C=[cl(pos,i) for i in range(N+1)]
    y,p=avant[0][1],avant[0][2]; vy=vp=0.; sub=4; tir=[]; act=[]; cles=[]; mort={}; cible=None; but=None; n_tir=0; prochain=0; suite=0; journal=[]; calage=0; climb=0.; dern=-99; roul=0.; cote=1
    def ang(i,k,h):
        x,yy,z=C[min(i,N)]; a=D[k][i]; dx,dz=a[0]-x,a[2]-z; d=math.hypot(dx,dz); return math.degrees(math.atan2(-dx,dz)),math.degrees(math.atan2(yy+1.62-(a[1]+h),d)),d
    ec=lambda a,b:(a-b+540)%360-180
    for i in range(N+1):
        if i<t_vise:
            v=cl([[a[0]]+a[1:] for a in avant],i); vy,vp=(v[0]-y)*60,(v[1]-p)*60; y,p,roul=v
        else:
            if cible is None and i<=fin_tir:
                best=None
                for k in range(len(Z)):
                    if k in mort: continue
                    ya,_,d=ang(i+14,k,1.2); e=abs(ec(ya,y))
                    if d<2.2 or d>12 or D[k][i+14][2]<-1257.6: continue
                    libre=min([abs(ec(ang(i+q,m,1.2)[0],ang(i+q,k,1.2)[0]))*math.radians(1)*ang(i+q,m,1.2)[2] for m in range(len(Z)) if m!=k and m not in mort for q in (14,26,38) if ang(i+q,m,1.2)[2]<ang(i+q,k,1.2)[2]] or [9])
                    sc=abs(d-5.2)*1.1+(3 if d<3 else 0)+(9 if libre<.8 else 3 if libre<1.1 else 0)+(5 if e<9 else 0)+max(0,e-34)*.35+(2.0 if ec(ya,y)*cote<0 else 0)          # alterne gauche / droite
                    if best is None or sc<best[0]: best=(sc,k,ec(ya,y),d,libre)
                if best: cible=best[1]; n_tir=0; suite=R.choice([3,4,4,5]); cote=-1 if best[2]>0 else 1; calage=0; journal.append((i,cible,round(best[2],1),round(best[3],1),round(best[4],2)))
            vya=vpa=0.
            if cible is not None: ya,pa,d=ang(i,cible,1.18+.09*n_tir); y2,p2,_=ang(i+3,cible,1.18+.09*n_tir); vya,vpa=max(-60,min(60,ec(y2,ya)*20)),max(-40,min(40,(p2-pa)*20))
            else: ya,pa=y+ec(fin[0],y),fin[1]
            for _ in range(sub):          # ressort : raideur et amorti differents en lacet et tangage -> courbe, depassement, calage
                h=1/60/sub; wy,wp=(17.,14.) if cible is not None else (7.,6.); vy+=h*(wy*wy*ec(ya,y)-2*.62*wy*(vy-vya)); vp+=h*(wp*wp*(pa-p)-2*.70*wp*(vp-vpa)); vmax=420; vy=max(-vmax,min(vmax,vy)); y+=vy*h; p+=vp*h
            roul+=((-vy*.018)-roul)*.16
            if cible is not None:
                err=math.hypot(ec(ya,y)*math.cos(math.radians(p)),pa-p)*math.radians(1)*d; calage=calage+1 if err<.20 else 0
                if calage>=3 and i>=prochain and i<=fin_tir+30:
                    tir.append((i,cible)); n_tir+=1; prochain=i+5; a=D[cible][i]
                    act+=[dict(i=i+q,f='shoot',force=.42+.05*min(n_tir,5),z=cible) for q in (0,1)]
                    x,yy,z=C[i]; dx,dz=a[0]-x,a[2]-z; dd=math.hypot(dx,dz); b=D[cible][i+2]; hh=b[1]+1.18+.09*n_tir; px,pz=b[0]-dx/dd*.34,b[2]-dz/dd*.34
                    act+=[dict(i=i+1,f='cmd',c=f'particle minecraft:block{{block_state:"minecraft:redstone_block"}} {px:.2f} {hh:.2f} {pz:.2f} 0.1 0.12 0.1 0.12 {14 if n_tir<suite else 26} force'),dict(i=i+1,f='cmd',c=f'particle minecraft:dust{{color:[0.35,0.0,0.0],scale:1.5}} {px:.2f} {hh:.2f} {pz:.2f} 0.14 0.16 0.14 0.02 {10 if n_tir<suite else 22} force')]
                    if n_tir==1: act.append(dict(i=i+1,f='cmd',c=f'damage @e[tag=z{cible},limit=1] 1 minecraft:player_attack by @moi'))
                    # le corps encaisse : recul et epaule qui part, la course est cassee
                    s=R.choice([-1,1]); ux,uz=dx/dd,dz/dd
                    for j in range(i+1,N+60):
                        u=j-i; e=min(1,u/4); q=D[cible][j]; av=[q[c]-D[cible][j-1][c] for c in (0,2)] if u==1 else None
                        q[0]+=ux*.15*e-uz*s*.10*math.exp(-u/9)*e; q[2]+=uz*.15*e+ux*s*.10*math.exp(-u/9)*e
                    base=D[cible][i]          # freine : 45 % de la vitesse pendant la rafale
                    ori=[list(q) for q in D[cible]]
                    for j in range(i+1,N+60):
                        g=.55*min(j-i,5)/5 if j-i<=5 else .55; kf=min(j-i,5); dl=[ori[i+kf][c]-ori[i][c] for c in (0,2)]
                        D[cible][j][0]=ori[j][0]-.55*dl[0]; D[cible][j][2]=ori[j][2]-.55*dl[1]
                    vp-=5.5; vy+=R.uniform(-7,7)
                    if n_tir>=suite: mort[cible]=i+1; act.append(dict(i=i+1,f='cmd',c=f'damage @e[tag=z{cible},limit=1] 500 minecraft:player_attack by @moi')); cible=None; dern=i; prochain=i+4; t_lache=i+5
        if i%2==0: cles.append([i,round(C[i][0],3),C[i][1],round(C[i][2],3),round(y,2),round(p,2),round(roul,2)])
    zs=[[[i,round(d[i][0],3),d[i][1],round(d[i][2],3)] for i in range(0,N+18,3)] for d in D]
    act+=[dict(i=t_vise-6 if t_vise>6 else 1,f='aim')]
    if premiere: act+=premiere
    q=hop(decor(plan(nom,N,cles,zs,sorted(act,key=lambda a:a['i']),[('m249',balles)],tension),LUM,'rain',RY,220),'m249')
    q['cmds']=[c.replace('Health:20f','Health:300f,attributes:[{id:"minecraft:generic.max_health",base:300.0}]') if c.startswith('summon') else (f'item replace entity @moi hotbar.0 with {mitr(balles)}' if 'hotbar.0' in c else c) for c in q['cmds']]
    q['cmds']+=[f'item replace entity @e[tag=aff] {m} with air' for m in('weapon.mainhand','weapon.offhand','armor.head','armor.chest','armor.legs','armor.feet')]
    q['trajet'].update(vise=[[max(0,t_vise-8),fin_tir+26]],recul=.16); print(nom,N,'distances',[round(min(math.hypot(D[k][i][0]-C[min(i,N)][0],D[k][i][2]-C[min(i,N)][2]) for k in range(len(D)) if mort.get(k,999)>i),1) for i in range(0,N,20)],'cibles',journal,'tirs',len(tir),'dernier',tir[-1] if tir else None,'morts',sorted(mort.items(),key=lambda a:a[1])); TIRSP[nom]=tir; return q
TIRSP={}
def paniq(H,g):          # charge desordonnee : embardees et a-coups de vitesse, jamais arretes
    R=random.Random(g); o=[]
    for z in H:
        a,b,f1,f2=R.uniform(.12,.28),R.uniform(.1,.25),R.uniform(7,11),R.uniform(9,15); u=R.uniform(0,6); o.append([[k[0],round(k[1]+a*math.sin(k[0]/f1+u),3),k[2],round(k[3]+b*math.sin(k[0]/f2+2*u),3)] for k in z])
    return o
N=150; PP['rue1']=monter('rue1',N,[[0,X,RY,-1256.5],[34,X+.2,RY,-1253.3],[58,X,RY,-1251.1],[74,X-.1,RY,-1249.5],[98,X,RY,-1247.4],[120,X+.1,RY,-1245.9],[150,X,RY,-1244.0]],
  [[0,4,3,2],[34,-5,5,-2],[56,-62,4,8],[70,-150,3,6],[80,-178,4,1]],78,136,paniq(horde(-1259.4,4.6,N,12),3),5,60,[dict(i=2,f='course'),dict(i=58,f='cmd',c='time query daytime')],(-180,4))
N=232; PP['rue2']=monter('rue2',N,[[0,X,RY,-1255],[50,X+.5,RY,-1252.3],[90,X+.2,RY,-1249.9],[140,X-.4,RY,-1246.7],[190,X,RY,-1243.4],[232,X+.2,RY,-1240.8]],
  [[0,184,5,-2],[1,184,5,-2]],2,186,paniq(horde(-1258.8,3.4,N,16,1.1),8),11,60,[dict(i=214,f='noaim')],(179,8),1.6)
if __name__=='__main__':
    for k in ARG[2].split(','):
        open(f'ordres_prets_{k}.json','w').write(json.dumps([PP[k]]))
    json.dump(TIRSP,open('tirs_prevus_m249.json','w'))
