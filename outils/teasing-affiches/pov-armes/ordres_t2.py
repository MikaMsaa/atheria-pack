# ordres_t2.py <prefixe> <sous> [plans] : plans du test 2. Joueur = X croissant quand il recule (horde a l'ouest, vue lacet 90).
import json,sys
pre,S=sys.argv[1],int(sys.argv[2]); choix=sys.argv[3].split(',') if len(sys.argv)>3 else None
Y=72
def arme(g,n): return f'tacz:modern_kinetic_gun[custom_data={{GunId:"tacz:{g}",GunCurrentAmmoCount:{n},GunFireMode:"{"AUTO" if g=="ak47" else "SEMI"}",HasBulletInBarrel:1b}}]'
def plan(id,N,cles,zs,act,armes,tension=1.2,chocs=None,resist=True,pv=None):
    c=['clear @moi','gamerule doMobLoot false','kill @e[tag=aff]','kill @e[type=item,distance=..60]','effect clear @moi','effect give @moi instant_health 1 4 true']
    if resist: c.append('effect give @moi resistance 600 4 true')
    c+=[f'item replace entity @moi hotbar.{i} with {arme(*a)}' for i,a in enumerate(armes)]+['give @moi tacz:ammo[custom_data={AmmoId:"tacz:762x39"}] 60']
    c+=[f'setblock {x} 75 {z} mcwlights:white_ceiling_light[lit=true,part=base,powered=false]' for x,z in((2886,-1260),(2898,-1259),(2910,-1259))]
    c+=[f'setblock {x} 74 -1259 light[level=9]' for x in range(2883,2914,4)]+['setblock 2905 74 -1260 air']
    for k,z in enumerate(zs):
        q=z[0]; c.append(f'summon minecraft:zombie {q[1]} {q[2]} {q[3]} {{Tags:["aff","z{k}"],PersistenceRequired:1b,NoAI:1b,HandItems:[{{}},{{}}],Silent:1b,IsBaby:0b,Health:{(pv or {}).get(k,20)}f,Rotation:[-90f,0f]}}')
    k0=cles[0]; return dict(id=f'{pre}_{id}',x=k0[1],y=k0[2],z=k0[3],yaw=k0[4],pitch=k0[5],fov=80,temps=18000,meteo='clear',attente=110,gui='pov',mode='survival',cmds=c,
      trajet=dict(de=k0[1:6],a=k0[1:6],cles=cles,images=N,sous=S,obturateur=0.5,monde='horloge',actions=act,zombies=[dict(cles=z) for z in zs],tension=tension,chocs=chocs or []))
def course(x0,z0,v,N,zig=.3,ph=0,pas=15):      # course droite, vitesse jamais nulle, leger zigzag
    import math
    return [[i,round(x0+v*i/60+.15*math.sin(i/13+ph),3),Y,round(z0+zig*math.sin(i/17+ph),3)] for i in range(0,N+pas,pas)]
P={}
# 1. fuite, regard en arriere : la horde est a 3 blocs
N=138; P['fuite']=plan('fuite',N,[[0,2887,Y,-1258.5,-92,4,0],[40,2890.8,Y,-1258.7,-86,5,-2],[58,2892.6,Y,-1258.8,-190,3,9],[68,2893.6,Y,-1258.7,-262,2,5],[88,2895.5,Y,-1258.5,-266,4,-3],[104,2897.2,Y,-1258.4,-170,7,-10],[118,2898.8,Y,-1258.5,-94,5,-2],[138,2901.2,Y,-1258.6,-90,6,1]],
 [course(2883.4,-1259.2,6.1,N,.25,0),course(2882.6,-1258.0,6.3,N,.2,2),course(2881.9,-1258.9,6.2,N,.3,4),course(2880.6,-1258.2,6.4,N,.25,1),course(2879.6,-1259.0,6.5,N,.2,3),course(2878.3,-1258.4,6.5,N,.3,5)],
 [dict(i=2,f='course')],[('ak47',30)],1.4)
# 2. face a eux, on recule en tirant, chargeur vide
N=132; tir=[dict(i=k,f='shoot',force=1.25) for k in range(22,112)]
P['rafale']=plan('rafale',N,[[0,2896.5,Y,-1258.4,60,8,-6],[14,2897,Y,-1258.5,91,3,2],[50,2899,Y,-1258.6,93,2,-1],[85,2901.1,Y,-1258.3,87,3,2],[112,2902.8,Y,-1258.5,92,3,-1],[132,2904.2,Y,-1258.6,90,9,3]],
 [course(2889.6,-1258.6,4.6,N,.15,0),course(2888.4,-1259.4,5.2,N,.2,2),course(2887.4,-1257.9,5.6,N,.2,4),course(2886.4,-1258.9,6.1,N,.3,1),course(2885.2,-1258.2,6.5,N,.25,3),course(2884.0,-1259.2,6.8,N,.3,5),course(2882.8,-1258.4,7.0,N,.3,0)],
 tir,[('ak47',13)],1.3,pv={0:2,1:3,2:3,3:14})
# 2 bis. visee compensee du recul, horde plus proche, quatre morts calees sur les tirs
P['rafale2']=plan('rafale2',N,[[0,2896.5,Y,-1258.4,60,8,-6],[14,2897,Y,-1258.5,91,4,2],[30,2897.9,Y,-1258.55,92,8,0],[50,2899,Y,-1258.6,93,8.5,-1],[85,2901.1,Y,-1258.3,87,8,2],[110,2902.7,Y,-1258.5,92,7,-1],[132,2904.2,Y,-1258.6,90,9,3]],
 [course(x+2.3,z,v-.25,N,g,h) for x,z,v,g,h in((2889.6,-1258.6,4.6,.15,0),(2888.4,-1259.4,5.2,.2,2),(2887.4,-1257.9,5.6,.2,4),(2886.4,-1258.9,6.1,.3,1),(2885.2,-1258.2,6.5,.25,3),(2884.0,-1259.2,6.8,.3,5),(2882.8,-1258.4,7.0,.3,0))],
 tir+[dict(i=i+1,f='cmd',c=f'damage @e[tag=z{k},limit=1] 100 minecraft:player_attack by @moi') for k,i in((0,34),(1,54),(2,78),(3,98))],[('ak47',13)],1.3)
# 3. recharge en reculant, ils gagnent du terrain
N=196
P['recharge']=plan('recharge',N,[[0,2896.6,Y,-1258.5,91,6,2],[30,2898.3,Y,-1258.7,86,14,-3],[62,2900.3,Y,-1258.4,95,5,3],[95,2902.6,Y,-1258.7,88,15,-2],[128,2904.6,Y,-1258.3,93,4,3],[160,2907.2,Y,-1258.6,89,7,-3],[196,2910,Y,-1258.5,91,3,1]],
 [course(2889.2,-1258.9,5.45,N,.2,0),course(2888.2,-1258.0,5.5,N,.15,2),course(2887.2,-1259.3,5.6,N,.2,4),course(2886.0,-1258.4,5.7,N,.3,1),course(2884.6,-1259.0,5.8,N,.3,3),course(2883.2,-1258.2,5.9,N,.3,5)],
 [dict(i=4,f='reload')],[('ak47',0)],1.6)
# 4. fins : un zombie saute sur la camera
def cl(K,t):      # meme Hermite que le script du jeu
    n=len(K); D=len(K[0])-1
    if t<=K[0][0]: return K[0][1:]
    if t>=K[-1][0]: return K[-1][1:]
    k=0
    while k<n-2 and t>=K[k+1][0]: k+=1
    t0,t1=K[k][0],K[k+1][0]; h=t1-t0; u=(t-t0)/h; o=[]
    for e in range(1,D+1):
        p0,p1=K[k][e],K[k+1][e]; m0=(p1-K[k-1][e])/(t1-K[k-1][0]) if k>0 else (p1-p0)/h; m1=(K[k+2][e]-p0)/(K[k+2][0]-t0) if k<n-2 else (p1-p0)/h
        o.append((2*u**3-3*u*u+1)*p0+(u**3-2*u*u+u)*h*m0+(3*u*u-2*u**3)*p1+(u**3-u*u)*h*m1)
    return o
def saut(cam,d0,i0,iz,N,dmin=.95,apres=None,z=-1258.6):
    """distance a la camera : d0 au depart, 3.2 au debut du bond (i0), dmin au contact (iz), puis apres(t) ; jamais de retour en arriere avant le contact"""
    import math; K=[]
    for t in range(0,N+4,4):
        c=cl(cam,t); L=math.radians(c[3]); fx,fz=-math.sin(L),math.cos(L); eye=c[1]+1.62
        if t<i0: d=d0+(3.2-d0)*(t/i0)**1.15
        elif t<=iz: u=(t-i0)/(iz-i0); d=3.2+(dmin-3.2)*u**1.4
        else: d=apres(t) if apres else dmin
        ap=max(0,min(1,(t-i0)/(iz-i0))); f=min(1,max(0,(t-i0+14)/14)); y=Y+.42*math.sin(math.pi*min(1,ap*.8))
        if t>=iz: yv=eye+d*math.tan(math.radians(-c[4]))-1.72; y=max(Y-.35,yv)
        elif ap>.6: yv=eye+dmin*math.tan(math.radians(-c[4]))-1.72; w=(ap-.6)/.4; y=y*(1-w)+max(Y-.35,yv)*w
        K.append([t,round(c[0]+(fx*d),3),round(y,3),round((c[2]+fz*d)*f+z*(1-f),3)])
    return K
autres=lambda N:[course(2889.6,-1259.4,4.4,N,.15,2),course(2888.4,-1257.9,4.6,N,.15,4),course(2886.4,-1258.8,5.2,N,.25,1),course(2884.6,-1258.2,5.8,N,.3,3)]
# a) attaque : il percute, mord deux fois, la camera est projetee contre le sol
N=150; ca=[[0,2899.5,Y,-1258.5,92,4,1],[40,2901.6,Y,-1258.6,88,5,-2],[62,2902.8,Y,-1258.5,91,0,1],[72,2903.7,Y-.1,-1258.4,98,-14,14],[90,2904.9,Y-.5,-1258.3,82,-24,-22],[112,2905.4,Y-.7,-1258.2,96,-30,-34],[150,2905.7,Y-.8,-1258.2,88,-26,-42]]
import math
mord=lambda t:.95+.35*abs(math.sin(math.pi*(t-62)/27))*(1 if t<118 else .4)
P['fin_a']=plan('fin_a',N,ca,[saut(ca,9.5,42,62,N,.95,mord)]+autres(N),[dict(i=i,f='cmd',c=f'damage @moi {d} minecraft:mob_attack') for i,d in((62,4),(89,3),(116,3))],[('ak47',0)],1.8,[[62,1.0],[89,.8],[116,.8]],False)
cam=[[0,2899.5,Y,-1258.5,92,4,1],[34,2901.4,Y,-1258.6,88,5,-2],[58,2902.6,Y,-1258.5,90.5,0,1],[80,2903.5,Y,-1258.5,90,-1,0],[104,2904.6,Y,-1258.4,92,4,3],[138,2906,Y,-1258.5,89,3,-1]]
tue=[dict(i=78,f='cmd',c='damage @e[tag=z0,limit=1] 100 minecraft:player_attack by @moi')]
# b) Glock : bascule rapide sur le pistolet, balle dans la tete en plein saut
P['fin_g']=plan('fin_g',138,cam,[saut(cam,9,56,76,138)]+autres(138),[dict(i=6,f='slot',n=1)]+tue+[dict(i=k,f='shoot',force=1.6) for k in(76,77,78,79)]+[dict(i=k,f='shoot',force=1.4) for k in(98,99,114,115)],[('ak47',0),('glock_17',12)],1.7)
# c) M870 : une cartouche a bout portant
P['fin_m']=plan('fin_m',138,cam,[saut(cam,9,56,76,138)]+autres(138),[dict(i=6,f='slot',n=1)]+tue+[dict(i=k,f='shoot',force=3.2) for k in(76,77,78,79)]+[dict(i=88,f='bolt')],[('ak47',0),('m870',5)],1.7)
open('tmp.o','w').write(json.dumps([P[k] for k in (choix or P)])); print([ (k,P[k]['trajet']['images']) for k in (choix or P)])
