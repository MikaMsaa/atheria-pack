# ordres_30.py <prefixe> <sous> [plans] : plans neufs de la version 30 s (les plans fuite, rafale3 et recharge du test 2 sont repris tels quels)
import json,sys,math
A=list(sys.argv); sys.argv=['x',A[1],A[2]]; src=open('ordres_t2.py').read(); exec(src[:src.index("open('tmp.o'")]); P={}
choix=A[3].split(',') if len(A)>3 else None
arme=lambda g,n:f'tacz:modern_kinetic_gun[custom_data={{GunId:"tacz:{g}",GunCurrentAmmoCount:{n},GunFireMode:"{"AUTO" if g in("ak47","m249") else "SEMI"}",HasBulletInBarrel:1b}}]'
tue=lambda k,i:dict(i=i,f='cmd',c=f'damage @e[tag=z{k},limit=1] 100 minecraft:player_attack by @moi')
tirs=lambda l,f:[dict(i=i+d,f='shoot',force=f) for i in l for d in(0,1,2)]
MUN={'ak47':'762x39','glock_17':'9mm','m870':'12g','m249':'556x45'}
def hop(p,*g):
    p['cmds'].append('give @moi tacz:ammo[custom_data={AmmoId:"tacz:%s"}] 60'%MUN[g[0]]); return p
def decor(p,avant,meteo='clear',sol=72,attente=110):
    p['cmds']+=[f'item replace entity @e[tag=aff] armor.{a} with air' for a in('head','chest','legs','feet')]
    c=[x for x in p['cmds'] if not x.startswith('setblock')]; i=next((k for k,x in enumerate(c) if x.startswith('summon')),len(c)); p['cmds']=c[:i]+avant+c[i:]; p['meteo']=meteo; p['trajet']['sol']=sol; p['attente']=attente; return p
# ---- hopital ----
N=176; P['entree']=plan('entree',N,[[0,2913.2,Y,-1258.6,97,5,0],[50,2911.2,Y,-1258.5,86,3,1],[95,2909.6,Y,-1258.6,93,2,-1],[130,2908.6,Y,-1258.5,89,1,1],[150,2908.9,Y,-1258.5,91,-1,-2],[176,2910.2,Y,-1258.6,80,4,6]],
  [course(2884.5,-1258.6,1.0,N,.1,0),course(2883.6,-1259.4,1.2,N,.1,2),course(2883.2,-1257.9,1.1,N,.1,4)],[],[('ak47',30)],.7)
N=176; cg=[[0,2896.5,Y,-1258.5,92,8,2],[14,2897.2,Y,-1258.6,90,16,-4],[40,2898.8,Y,-1258.5,91,4,2],[80,2901.4,Y,-1258.6,88,3,-2],[120,2904,Y,-1258.4,93,3,2],[150,2905.8,Y,-1258.6,89,4,-2],[176,2907.4,Y,-1258.5,91,6,2]]
P['glock']=plan('glock',N,cg,[course(2890.4,-1258.6,4.0,N,.12,0),course(2889.2,-1259.4,4.6,N,.2,2),course(2888.2,-1257.9,5.0,N,.2,4),course(2887.0,-1258.8,5.5,N,.25,1),course(2885.6,-1258.2,5.9,N,.25,3),course(2884.4,-1259.2,6.1,N,.3,5)],
  [dict(i=4,f='shoot'),dict(i=12,f='slot',n=1)]+tirs([72,86,100,114,128,142],1.3)+[tue(0,74),tue(1,88),tue(2,116),tue(3,144)],[('ak47',0),('glock_17',7)],1.5)
# coup recu : il percute, le joueur tombe, tire depuis le sol, se releve et repart
N=236; ch=[[0,2899.5,Y,-1258.5,92,4,1],[26,2901,Y,-1258.6,88,5,-2],[44,2902,Y,-1258.5,91,0,1],[56,2902.9,Y-.25,-1258.4,99,-12,14],[76,2904,Y-.85,-1258.3,84,-20,-20],[100,2904.5,Y-1.05,-1258.3,93,-17,-27],[126,2904.7,Y-1.05,-1258.4,90,-13,-20],[150,2904.9,Y-.85,-1258.5,92,2,-12],[176,2905.5,Y-.2,-1258.6,80,10,-4],[198,2906.8,Y,-1258.5,-10,9,6],[214,2908.6,Y,-1258.5,-84,5,3],[236,2911.4,Y,-1258.5,-91,4,-1]]
mo=lambda t:.95+.3*abs(math.sin(math.pi*(t-44)/30))
P['chute']=decor(plan('chute',N,ch,[saut(ch,8.5,26,44,N,.95,mo),course(2886.4,-1259.4,3.2,N,.15,2),course(2885.4,-1257.9,3.4,N,.15,4),course(2884.2,-1258.8,3.8,N,.25,1)],
  [dict(i=44,f='cmd',c='damage @moi 4 minecraft:mob_attack'),dict(i=74,f='cmd',c='damage @moi 3 minecraft:mob_attack')]+tirs([118],1.8)+[tue(0,120)]+[dict(i=180,f='course')],[('glock_17',5)],1.8,[[44,1.0],[74,.8]],False),
  [f'setblock {x} 75 {z} mcwlights:white_ceiling_light[lit=true,part=base,powered=false]' for x,z in((2886,-1260),(2898,-1259),(2910,-1259))]+[f'setblock {x} 74 -1259 light[level=9]' for x in range(2883,2914,4)])
# noir : trois tirs, trois visages de plus en plus pres
N=100; cn=[[0,2904,Y,-1258.5,90,2,1],[30,2904.5,Y,-1258.6,94,3,-2],[60,2905,Y,-1258.5,88,1,2],[100,2905.8,Y,-1258.5,91,2,-1]]
P['noir']=plan('noir',N,cn,[saut(cn,7.5,50,70,N,.95),course(2893.5,-1259.4,3.6,N,.1,2),course(2892,-1257.9,3.8,N,.1,4)],tirs([22,46,70],1.6)+[tue(0,72)],[('glock_17',4)],1.5)
# ---- cuisine de l'appartement ----
KY=87; N=230
def coude(pts): return [[i,x,KY,z] for i,x,z in pts]
ck=[[0,2706.75,KY,-1139.5,-93,10,-2],[40,2706.7,KY,-1139.5,-87,8,2],[90,2706.6,KY,-1139.45,-91,6,-2],[126,2706.55,KY,-1139.5,-89,5,1],[160,2706.45,KY,-1139.5,-90,2,-2],[186,2706.4,KY,-1139.5,-91,0,2],[230,2706.4,KY,-1139.5,-89,4,-1]]
z1=coude([(0,2711.9,-1137.35),(92,2711.6,-1137.55),(116,2710.95,-1138.7),(132,2710.05,-1139.45),(150,2708.95,-1139.5),(168,2708.1,-1139.5),(184,2707.4,-1139.5),(230,2707.3,-1139.5)])
z2=coude([(0,2712.5,-1137.4),(130,2712.2,-1137.6),(165,2711.3,-1138.6),(200,2710.3,-1139.45),(230,2709.2,-1139.5)])
MEUB=['clone 2708 87 -1140 2708 90 -1140 2708 200 -1140','fill 2708 87 -1140 2708 90 -1140 air','setblock 2711 89 -1139 light[level=7]','setblock 2706 89 -1140 light[level=6]']
P['cuisine']=hop(decor(plan('cuisine',N,ck,[z1,z2],[dict(i=4,f='reload')]+tirs([186],3.2)+[tue(0,188),dict(i=198,f='bolt')],[('m870',2)],1.5),MEUB,'rain',KY,160),'m870')
# ---- rue ----
RY=67; X=2860.5; N=0
def rue(z0,x0,v,N,g=.3,ph=0): return [[i,round(x0+g*math.sin(i/17+ph),3),RY,round(z0+v*i/60+.15*math.sin(i/13+ph),3)] for i in range(0,N+15,15)]
LUM=[f'setblock {x} 71 {z} light[level=8]' for x in(2856,2865) for z in range(-1290,-1240,6)]+[f'setblock {x} 69 {z} light[level=13]' for x in(2857,2861,2865) for z in range(-1262,-1239,4)]
def horde(z,v,N,n,ec=1.25):      # deux files de part et d'autre des camions (x 2859,8 a 2864,5 jusqu'a z -1258), qui s'ouvrent ensuite sur toute la rue
    import random; R=random.Random(7); out=[]
    for k in range(n):
        droite=k%4==2; lx=2866.4+R.uniform(-.3,.3) if droite else 2856.3+((k*37)%4)*.95+R.uniform(-.15,.15); cx=2857.2+((k*5)%9)*.9; K=rue(z-k*ec*.62,0,v+.16*(k%5)+k*.03,N,0,k*1.7)
        out.append([[i,round(lx+(cx-lx)*(lambda u:u*u*(3-2*u))(min(1,max(0,(zz+1257.5)/7)))+.25*math.sin(i/17+k),3),y,zz] for i,_,y,zz in K])
    return out
def vr(*a,**k): return hop(decor(plan(*a,**k),LUM,'rain',RY,220),'m249')
N=150; P['rue1']=vr('rue1',N,[[0,X,RY,-1256.5,4,3,2],[34,X+.2,RY,-1253.3,-5,5,-2],[58,X,RY,-1251.1,-70,4,9],[74,X-.1,RY,-1249.7,-172,3,5],[98,X,RY,-1247.9,-184,4,-2],[120,X+.1,RY,-1246.3,-179,3,2],[150,X,RY,-1244.3,-181,4,-1]],horde(-1260.2,5.5,N,12),[dict(i=2,f='course')]+[dict(i=k,f='shoot',force=1.1) for k in range(102,150,5)]+[tue(0,112),tue(2,126),tue(1,140)],[('m249',60)],1.4)
N=230; P['rue2']=vr('rue2',N,[[0,X,RY,-1255,180,4,-2],[50,X+.6,RY,-1252,172,4,2],[90,X+.2,RY,-1249.6,189,4,-3],[140,X-.4,RY,-1246.4,176,4,3],[190,X,RY,-1243.2,184,3,-2],[230,X+.2,RY,-1240.8,178,7,3]],horde(-1260.4,4.7,N,16,1.1),[dict(i=k,f='shoot',force=1.1) for k in range(8,206,5)]+[tue(k,i) for k,i in((0,24),(1,48),(3,70),(2,92),(4,116),(6,138),(5,160),(7,184))],[('m249',48)],1.6)
# fin C dans la rue
N=150; cf=[[0,X,RY,-1250.5,181,6,1],[34,X+.1,RY,-1248.4,177,5,-2],[58,X,RY,-1247.1,180.5,0,1],[80,X,RY,-1246.2,180,-1,0],[104,X,RY,-1245.1,182,4,3],[150,X,RY,-1243.4,179,3,-1]]
def sautz(cam,d0,i0,iz,N,dmin):
    global Y; y0=Y; Y=RY; c2=[[k[0],k[3],k[2],-k[1],k[4]-90,k[5],k[6]] for k in cam]; K=saut(c2,d0,i0,iz,N,dmin,None,-X); Y=y0      # repere tourne d'un quart de tour : (x,z) -> (z,-x)
    return [[t,round(-z,3),y,x] for t,x,y,z in K]
P['fin']=hop(vr('fin',N,cf,[sautz(cf,6.3,56,76,N,.95)]+horde(-1258.2,3.9,N,10),[dict(i=2,f='shoot'),dict(i=6,f='slot',n=1)]+tirs([76],3.2)+[tue(0,78),dict(i=90,f='bolt')],[('m249',0),('m870',5)],1.7),'m870')
if __name__=='__main__':
    open('tmp.o','w').write(json.dumps([P[k] for k in (choix or P)])); print([(k,P[k]['trajet']['images']) for k in (choix or P)])
    if 'fin' in P: print([tuple(k) for k in P['fin']['trajet']['zombies'][0]['cles'][12:22]])
