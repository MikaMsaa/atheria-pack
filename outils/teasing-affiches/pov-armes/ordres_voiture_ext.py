# voiture dans la horde. python ordres_voiture.py <id> <nb> [images] [voiture]
import json,sys,math,random
ID,NB=sys.argv[1],int(sys.argv[2]); N=int(sys.argv[3]) if len(sys.argv)>3 else 900; VO=sys.argv[4] if len(sys.argv)>4 else 'atheriavh.pickup_gris'
CAM='camaro' in VO; O=1.55 if CAM else 0.; XV,ZV=2866,-1240; cx,cz=XV+.5,ZV+.5; GO=int(sys.argv[5]) if len(sys.argv)>5 else 420
R=random.Random(7); Z=[]; cm=[]
def zom(cles,capot=None):
    k=len(Z); Z.append(dict(cles=cles,**({'capot':capot} if capot else {}))); c=cles[0]
    cm.append(f'summon minecraft:zombie {c[1]:.2f} {c[2]} {c[3]:.2f} '+'{Tags:["aff","z%d"],PersistenceRequired:1b,NoAI:1b,HandItems:[{},{}],Silent:1b,IsBaby:0b,Health:20f,Rotation:[0f,0f]}'%k)
# 1) colles aux vitres : repere voiture (lx = gauche +, ly, lz = avant +) ; l'avant est vers +x, la gauche vers -z
def monde(lx,lz): return cx+lz,cz-lx
def vient(lx,ly,lz,t1,dep=11):
    lz+=O
    x,z=monde(lx,lz); a=math.atan2(z-cz,x-cx)+R.uniform(-.35,.35); d=dep+R.uniform(0,5); xs=cx+d*math.cos(a); zs=max(-1243.4,min(-1235.6,cz+d*math.sin(a)))
    K=[[0,round(xs,2),67,round(zs,2)],[max(5,t1-int(d*14)),round(xs,2),67,round(zs,2)],[t1-14,round(x+(xs-x)*.12,2),67,round(z+(zs-z)*.12,2)],[t1,round(x,2),67+(ly if ly else 0),round(z,2)]]
    for j in range(1,9): K.append([t1+j*11+R.randint(-3,3),round(x+R.uniform(-.06,.06),3),67+ly+R.uniform(0,.04),round(z+R.uniform(-.06,.06),3)])
    zom(K,[t1+4,lx,ly,lz,R.uniform(.12,.5)])
for i,(lx,lz) in enumerate([(1.7,.5),(-1.7,.45),(1.72,1.05),(-1.72,1.0),(1.7,-.05),(-1.7,-.1),(1.74,1.6),(-1.74,1.55),(2.15,.25),(-2.15,.2),(2.15,.8),(-2.15,.75)]): vient(lx,-.3 if CAM and abs(lx)<2 else 0,lz,100+i*15)          # portieres
for i,(lx,ly,lz) in enumerate([(.45,-.2,1.42),(-.4,-.12,1.36),(.02,.05,1.6),(.95,-.1,1.15),(-.95,-.15,1.2),(.3,.75,1.75),(-.35,.8,1.8),(-.85,.45,1.75),(.85,.5,1.7)] if CAM else [(-.45,.85,1.35),(.5,.85,1.45),(0,.95,1.75),(-.75,.8,1.9),(.8,.8,1.95)]): vient(lx,ly,lz,225+i*15)     # capot, pare-brise
for i,(lx,ly,lz) in enumerate([(-.4,.6,-1.2),(.4,.6,-1.3)]): vient(lx,ly,lz,300+i*20)                                               # benne
while len(Z)<min(NB,40):                                                                                                         # deuxieme rang
    a=R.uniform(0,2*math.pi); lx,lz=2.1*math.sin(a)+R.uniform(-.2,.5),3.6*math.cos(a)+R.uniform(-.3,.6)
    if abs(lx)<2.3 and abs(lz)<2.9: continue
    vient(lx,0,lz,R.randint(190,380),14)
while len(Z)<NB:                                                                                                                 # la foule devant, sur 60 blocs
    x=cx+R.uniform(5,66); z=R.uniform(-1243,-1236.2); v=R.uniform(.010,.022); K=[[0,round(x,2),67,round(z,2)]]
    for t in range(60,N+60,60): x-=v*60*(1 if x>cx+5.5 else 0); z+=R.uniform(-.25,.25)+(cz-z)*.03; K.append([t,round(x,2),67,round(max(-1243.3,min(-1235.8,z)),2)])
    zom(K)
if 'EXT' in __import__('os').environ:
    Z.clear(); cm.clear(); XC=2899.
    for i in range(7):                                  # les derniers sur la route : percutes juste avant puis devant la camera
        x=2893+i*3.1; z=cz+R.uniform(-1.1,1.1); zom([[0,round(x,2),67,round(z,2)],[N,round(x-1,2),67,round(z,2)]])
    for i in range(30):                                 # la horde colle aux facades, puis court derriere la voiture
        c=1 if i%2 else -1; x=(2901.5 if c<0 else 2904.5)+i*.62+R.uniform(-.4,.4); z=cz+c*R.uniform(2.75,3.7); tp=GO+195+(x-2892)*4.7+R.uniform(0,14); v=R.uniform(.085,.125); K=[[0,round(x,2),67,round(z,2)],[int(tp-60),round(x,2),67,round(z,2)],[int(tp),round(x+.6,2),67,round(z-c*.4,2)]]
        for t in range(int(tp)+30,N+90,30): x+=v*30; z+=(cz+c*R.uniform(.9,2.6)-z)*.35; K.append([t,round(x+.6,2),67,round(z,2)])
        zom(K)
cmds=['clear @moi','gamerule doMobLoot false','kill @e[tag=aff]','effect clear @moi','effect give @moi instant_health 1 4 true','effect give @moi resistance 600 4 true',f'item replace entity @moi weapon.mainhand with mts:{VO}']+[f'setblock {x} 71 {z} light[level=13]' for x in range(2858,2950,7) for z in (-1236,-1243)]+cm
A=[dict(i=0,f='mts',op='etat'),*[dict(i=k,f='mts',op='asseoir') for k in(2,10,22,40,GO-60)],*[dict(i=i,f='mts',op='var',nom=k,v=v) for i,v in((3,1),(6,0)) for k in('door_l','door_r','door_hood')],dict(i=6,f='mts',op='var',nom='config_innerwindows',v=1),dict(i=GO-22,f='mts',op='var',nom='headlight',v=1)]
A+=[dict(i=GO-40,f='mts',op='moteur'),dict(i=GO-10,f='mts',op='etat'),dict(i=GO,f='mts',op='var',nom='p_brake',v=0),dict(i=GO,f='mts',op='vitesse',v=1),dict(i=GO,f='mts',op='var',nom='throttle',v=1)]+[dict(i=GO+k,f='mts',op='etat') for k in (30,90,150,240,330)]
A+=[dict(i=GO+k,f='mts',op='var',nom='brake',v=0) for k in (0,2,4,6,9,12,16,20,25,30,40,60)]+[dict(i=GO+k,f='mts',op='var',nom='throttle',v=1) for k in (15,45,90)]      # assis, le client freine tant que la vitesse est < 0,35
V=[[0,-90,2,0],[60,-112,2,0],[110,-160,0,0],[150,-168,-2,0],[185,-60,0,0],[215,-12,0,0],[250,-20,-2,0],[285,-84,0,0],[330,-96,2,0],[GO-45,-88,8,0],[GO-10,-92,4,0],[GO+20,-90,0,0],[GO+120,-91,2,0],[N,-90,1,0]]
base=dict(x=cx,y=67,z=cz-4,yaw=-90,pitch=4,fov=85,temps=18000,meteo='rain',gui='pov',mode='survival')
prep=dict(base,id=ID+'_prep',attente=120,cmds=['kill @e[tag=aff]','fill 2858 67 -1243 2905 74 -1236 air','fill 2906 67 -1243 2951 74 -1236 air','clear @moi',f'item replace entity @moi weapon.mainhand with mts:{VO}'],trajet=dict(de=[cx,67,cz-4,-90,4],a=[cx,67,cz-4,-90,4],images=70,sous=1,monde='horloge',phys=dict(par='temps',vue=[[0,-90,4,0],[70,-90,4,0]]),
  actions=[dict(i=1,f='mts',op='vider'),dict(i=4,f='mts',op='spawn',x=XV,y=66,z=ZV,yaw=0),*([dict(i=8,f='mts',op='pieces',l=[[k,'mtsofficialpack','wheelmedium',''] for k in range(4)]+[[5,'oamp','sportseat','_gray'],[6,'oamp','sportseat','_gray'],[7,'oamp','sportseat','_gray'],[8,'oamp','sportseat','_gray']])] if CAM else []),*[dict(i=12,f='mts',op='var',nom=k,v=0) for k in('door_l','door_r','door_hood','door_trunk')],dict(i=45,f='mts',op='monter'),dict(i=62,f='mts',op='asseoir'),dict(i=66,f='mts',op='etat')]))
film={k:v for k,v in base.items() if k not in('x','y','z')}; film.update(gabarit=[-1.9,4.9,1.5] if CAM else [-2.4,2.9,1.3],id=ID,attente=300,voiture=True,**(dict(carrosserie=dict(arriere=-2.0,avant=5.0,demi=2.2,profil=[[-1.5,.8],[-.75,.95],[0,1.2],[.3,1.35],[1.6,1.35],[2.0,1.25],[2.5,1.05],[3.0,.9],[4.7,.5]])) if CAM else {}),cmds=['team add aff','team modify aff collisionRule never']+[c for c in cmds if 'clear @moi'!=c]+['team join aff @e[tag=aff]','setblock 2868 69 -1240 light[level=12]'],trajet=dict(de=[cx,67,cz,-90,4],a=[cx,67,cz,-90,4],images=N,sous=1,obturateur=.5,monde='horloge',tension=1.3,recul=.2,sol=67,phys=dict(par='temps',vue=V),zombies=Z,actions=A))
# une seule prise : voiture posee et joueur assis dans les DEC premieres images (a couper), car le siege se perd entre deux ordres
DEC=130; W=dict(vider=4,spawn=8,pieces=48,var=62,monter=84,asseoir=104,etat=108); pr=[dict(i=3,f='mts',op='viderdecor')]+[dict(x,i=W[x['op']]) for x in prep['trajet']['actions']]+[dict(i=44,f='mts',op='etat'),dict(i=80,f='mts',op='etat')]; T=film['trajet']      # les pieces attendent que le client ait le vehicule
for z in Z:
    z['cles']=[z['cles'][0]]+[[c[0]+DEC]+c[1:] for c in z['cles']]
    if 'capot' in z: z['capot'][0]+=DEC
T['images']=N+DEC; T['phys']['vue']=[[0]+V[0][1:]]+[[v[0]+DEC]+v[1:] for v in V]; T['actions']=pr+[dict(x,i=x['i']+DEC) for x in A if x['op']!='asseoir']
film.update(x=base['x'],y=67,z=base['z']); film['cmds']=['kill @e[tag=aff]','fill 2858 67 -1243 2905 74 -1236 air','fill 2906 67 -1243 2951 74 -1236 air','clear @moi']+film['cmds']; T['de']=T['a']=prep['trajet']['de']
if 'EXT' in __import__('os').environ:
    T['phys']['fixe']=[[0,XC-1.2,68.15,cz+1.9,-97,-3],[DEC+GO+200,XC-1.2,68.15,cz+1.9,-97,-3],[DEC+GO+250,XC-1.,68.3,cz+1.7,-93,-2],[DEC+N,XC+.6,68.9,cz+1.2,-91,-1]]; film.update(fov=62,tiers='dos')
    if __import__('os').environ['EXT']=='haut': T['phys']['fixe']=[[0,2889.5,70.9,cz+.4,-90,13],[DEC+GO+190,2889.5,70.9,cz+.4,-90,13],[DEC+GO+270,2892.5,70.4,cz+.3,-90,8],[DEC+N,2897,69.9,cz+.2,-90,4]]
json.dump([film],open(ID+'.json','w')); print(len(Z),'zombies')
