# parcours de parkour dans la rue de l'hopital (z -1244..-1236, sol y 67), course vers l'est, zombies en raison de chaque geste. python ordres_parkour.py <id> [images]
import json,sys,random
ID=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 810
X0,Z0=2856.5,-1239.5; R=random.Random(3)
F=lambda a,b,c,d,e,f,n:f'fill {X0-.5+a:.0f} {b} {c} {X0-.5+d:.0f} {e} {f} {n}'
C='createdeco:%s_shipping_container'
cmds=['clear @moi','gamerule doMobLoot false','team add aff','team modify aff collisionRule never','kill @e[tag=aff]','effect clear @moi','effect give @moi instant_health 1 4 true','effect give @moi resistance 600 4 true','effect give @moi saturation 600 4 true',
 'fill 2858 67 -1243 2905 74 -1236 air','fill 2906 67 -1243 2951 74 -1236 air',
 F(10,67,-1242,10,67,-1237,'minecraft:smooth_stone'),                                                                     # muret
 F(17,68,-1243,18,69,-1236,'minecraft:light_gray_concrete'),F(17,67,-1243,18,67,-1242,'minecraft:stone_bricks'),F(17,67,-1237,18,67,-1236,'minecraft:stone_bricks'),   # dalle effondree
 F(31,67,-1243,39,70,-1241,C%'blue'),                                                                                     # course murale
 F(48,67,-1243,55,69,-1236,C%'red'),F(60,67,-1243,67,69,-1236,C%'green')]                                                  # montee, saut au-dessus de la horde
cmds+=[f'setblock {x} 73 {z} light[level=14]' for x in range(2858,2950,7) for z in(-1236,-1242)]
Z=[]
def zom(x,y,z,vers=None,t0=0,v=.028):
    k=len(Z); K=[[0,round(x,2),y,round(z,2)]]; X,Y=x,z
    for t in range(30,N+30,30):
        if vers and t>t0:
            dx,dz=vers[0]-X,vers[1]-Y; d=(dx*dx+dz*dz)**.5
            if d>.5: X+=dx/d*min(d,v*30); Y+=dz/d*min(d,v*30)
        K.append([t,round(X+R.uniform(-.05,.05),2),y,round(Y+R.uniform(-.05,.05),2)])
    Z.append(dict(cles=K)); cmds.append(f'summon minecraft:zombie {x:.2f} {y} {z:.2f} '+'{Tags:["aff","z%d"],PersistenceRequired:1b,NoAI:1b,HandItems:[{},{}],Silent:1b,IsBaby:0b,Health:20f}'%k)
S=lambda s:X0+s
for s,z,vs,vz,t0 in ((-5,-1241.5,14,-1240,0),(-6,-1238.2,14,-1239,0),(-7,-1240,14,-1239.6,0),(6.5,-1242.6,7.6,-1241.2,20),(7.5,-1236.6,8.4,-1237.9,30)): zom(S(s),67,z,(S(vs),vz),t0,.07)   # poursuivants
for s,z in ((20.5,-1242.6),(21.5,-1236.8)): zom(S(s),67,z,(S(s),Z0+(-1.7 if z<Z0 else 1.5)),90)
for i in range(16): zom(S(30.5+(i%9)*1.05),67,-1237.9+R.uniform(-.4,.4)+(1.2 if i>8 else 0),(S(31.5+(i%9)*1.0),-1238.35+(1.1 if i>8 else 0)),150,.02)       # la rue est pleine : il passe par le mur
for i in range(24): zom(S(56.1+(i%4)*1.0+R.uniform(-.15,.15)),67,-1242.4+(i//4)*1.1+R.uniform(-.2,.2),None)                        # la horde entre les conteneurs
cmds.append('team join aff @e[tag=aff]')
T=[]
def t(n,dur=3,**k): T.append(dict(n=n,dur=dur,**k)); return len(T)-1
t('w',9999,i=1); t('sprint',9999,i=1); t('fast_move',9999,i=2)
t('crawl',10,s=14.6)                                                                  # glissade
t('jump',2,s=22.6,sol=True,salto=38)                                                  # salto
t('jump',3,s=30.2,sol=True); m=t('horizontal_wall_run',12,s=30.8); t('jump',3,s=35.6,sol=False)      # course murale, saut de mur
t('jump',6,s=45.6,sol=True); h=t('hang',40,s=46.6); t('jump',3,delai=10,apres=h)      # accroche, montee
t('jump',3,s=54.75,sol=True)                                                           # saut au-dessus de la horde
t('jump',2,s=66.4,sol=True); t('breakfall',40,s=68.2); t('x',1,s=69,sol=True,salto=30)   # chute, roulade
V=[[0,-90,6,0],[7,-90,12,0],[11,-90,6,0],[15,-90,8,0],[19,-90,2,0],[22,-90,-2,0],[28,-94,0,0],[31,-88,2,0],[35,-84,4,0],[38,-90,2,0],[42,-90,-10,0],[47,-90,-16,0],[49,-90,6,0],[53,-90,16,0],[57,-90,24,0],[61,-90,8,0],[65,-90,18,0],[69,-90,20,0],[74,-90,2,0],[90,-90,0,0]]
p=dict(id=ID,x=X0,y=67,z=Z0,yaw=-90,pitch=4,fov=85,temps=18000,meteo='rain',attente=240,gui='pov',mode='survival',cmds=cmds,
 trajet=dict(de=[X0,67,Z0,-90,4],a=[X0,67,Z0,-90,4],images=N,sous=1,obturateur=.5,monde='horloge',tension=1.0,phys=dict(axe=[1,0],vue=V,touches=T),zombies=Z))
pre=dict(p,id=ID+'_prep',cmds=['kill @e[tag=aff]'],trajet=dict(de=p['trajet']['de'],a=p['trajet']['a'],images=10,sous=1,obturateur=.5,monde='horloge',tension=1.0,actions=[dict(i=1,f='mts',op='vider')]))   # retire ma voiture d'essai
json.dump([pre,p],open(ID+'.json','w')); print(len(T),'touches',len(Z),'zombies')
