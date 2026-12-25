# parcours de parkour dans la rue de l'hopital (z -1244..-1236, sol y 67), course vers l'est, zombies en raison de chaque geste. python ordres_parkour.py <id> [images]
import json,sys,random
ID=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 810
X0,Z0=2856.5,-1239.5; R=random.Random(3)
F=lambda a,b,c,d,e,f,n:f'fill {X0-.5+a:.0f} {b} {c} {X0-.5+d:.0f} {e} {f} {n}'
C='createdeco:%s_shipping_container'
cmds=['clear @moi','gamerule doMobLoot false','team add aff','team modify aff collisionRule never','kill @e[tag=aff]','effect clear @moi','effect give @moi instant_health 1 4 true','effect give @moi resistance 600 4 true','effect give @moi saturation 600 4 true',
 'fill 2858 67 -1243 2905 74 -1236 air','fill 2906 67 -1243 2951 74 -1236 air',
 F(10,67,-1240,10,67,-1238,'minecraft:barrier'),                                                                          # sous l'epave : le capot qu'il franchit
 F(17,67,-1243,17,70,-1236,'minecraft:iron_bars'),F(17,70,-1243,17,70,-1236,'minecraft:gray_concrete'),F(17,67,-1242,17,69,-1242,'minecraft:gray_concrete'),F(17,67,-1238,17,69,-1238,'minecraft:gray_concrete'),F(17,67,-1241,17,67,-1239,'air'),   # grille a demi baissee
 F(31,67,-1243,39,70,-1241,C%'blue'),                                                                                     # course murale
 F(48,67,-1243,55,69,-1236,C%'red'),F(60,67,-1243,67,69,-1236,C%'green')]                                                  # montee, saut au-dessus de la horde
cmds+=[f'setblock {x} {y} {z} light[level=15]' for x in range(2857,2950,5) for z,y in((-1236,71),(-1243,73))]+[f'setblock {x} 73 -1240 light[level=14]' for x in range(2860,2950,6)]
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
for s,z,vs,vz,v in ((-2.2,-1240.6,8.7,-1239.9,.088),(-2.9,-1238.6,8.6,-1238.6,.086),(-3.8,-1239.7,8.0,-1239.2,.084),(-4.6,-1241.6,8.5,-1240.9,.085),(-5.2,-1237.4,8.3,-1237.5,.083),(-6.2,-1240.2,7.4,-1240.3,.08),(-7,-1238.8,7.2,-1238.4,.08)): zom(S(s),67,z,(S(vs),vz),0,v)   # poursuivants, arretes par l'epave
for s,z,vs,vz,t0,v in ((12.6,-1242.7,16.1,-1240.75,92,.058),(13.0,-1236.2,16.2,-1238.3,96,.056),(11.9,-1236.6,15.7,-1237.6,104,.05),(12.2,-1242.9,15.6,-1241.5,110,.05),(13.8,-1236.1,16.2,-1239.3,128,.06)): zom(S(s),67,z,(S(vs),vz),t0,v)   # ils se jettent sur lui devant la grille
for i in range(16): zom(S(30.5+(i%9)*1.05),67,-1237.9+R.uniform(-.4,.4)+(1.2 if i>8 else 0),(S(31.5+(i%9)*1.0),-1238.35+(1.1 if i>8 else 0)),150,.02)       # la rue est pleine : il passe par le mur
for i in range(24): zom(S(56.1+(i%4)*1.0+R.uniform(-.15,.15)),67,-1242.4+(i//4)*1.1+R.uniform(-.2,.2),None)                        # la horde entre les conteneurs
cmds.append('team join aff @e[tag=aff]')
T=[]
def t(n,dur=3,**k): T.append(dict(n=n,dur=dur,**k)); return len(T)-1
t('w',9999,i=1); t('sprint',9999,i=1); t('fast_move',9999,i=2)
t('crawl',10,s=14.6)                                                                  # glissade
t('jump',3,s=30.2,sol=True); m=t('horizontal_wall_run',12,s=30.8); t('jump',3,s=35.6,sol=False)      # course murale, saut de mur
t('jump',6,s=45.6,sol=True); h=t('hang',60,s=46.6); h=t('x',1,s=46.6,act='HANG_ON'); t('jump',3,delai=8,apres=h)      # accroche, montee
t('jump',3,s=54.75,sol=True)                                                           # saut au-dessus de la horde
t('jump',2,s=66.4,sol=True); t('breakfall',40,s=68.2); t('x',1,s=69,sol=True)   # chute, roulade
V=[[0,-90,6,0],[7,-90,12,0],[11,-90,6,0],[15,-90,8,0],[19,-90,2,0],[22,-90,-2,0],[28,-94,0,0],[31,-88,2,0],[35,-84,4,0],[38,-90,2,0],[42,-90,-10,0],[47,-90,-16,0],[49,-90,6,0],[53,-90,16,0],[57,-90,24,0],[61,-90,8,0],[65,-90,18,0],[69,-90,20,0],[74,-90,2,0],[90,-90,0,0]]
CAM=[[0,2.7,.75,.35,0,8],[8,2.7,.8,.45,0,10],[11,2.6,.75,.6,2,12],[15,2.5,.45,.1,0,6],[19,2.4,.45,.0,0,2],[24,2.8,.8,.35,0,7],[28.5,3.0,.9,1.0,-3,14],[31,2.8,.9,1.4,-6,19],[37,2.9,.9,1.45,-7,19],[41,3.0,.9,1.2,-3,14],[45,2.9,.8,.1,0,-4],[48,3.0,.85,.5,0,6],[53,2.9,.8,.75,0,14],[58,3.1,.9,1.0,0,20],[62,2.8,.8,.6,0,12],[67,2.9,.85,.7,0,16],[71,3.0,.85,.5,0,8],[90,3.0,.85,.4,0,6]]   # s, recul, droite, haut, lacet, tangage
CAM=[[c[0],round(c[1]*.82,2)]+c[2:] for c in CAM]
p=dict(id=ID,x=X0,y=67,z=Z0,yaw=-90,pitch=4,fov=72,tiers='dos',temps=18000,meteo='rain',attente=240,gui='pov',mode='survival',cmds=cmds,
 trajet=dict(de=[X0,67,Z0,-90,4],a=[X0,67,Z0,-90,4],images=N,sous=1,obturateur=.5,monde='horloge',tension=.8,regarde=11,phys=dict(axe=[1,0],vue=V,touches=T,cam=CAM,bas=[[16.2,18.2,67.6]],voie=[[0,29.6,-1239.6],[30.9,35.7,-1239.95],[38,46.5,-1239.4],[48,66,-1239.4]],bob='false'),zombies=Z))
ep=lambda q:f'item replace entity @moi weapon.mainhand with mts:atheriavh.berline_{q}'
A=[dict(i=1,f='mts',op='vider'),dict(i=3,f='cmd',c='thirst enable @p false'),dict(i=4,f='cmd',c='thirst set @p 20 20'),dict(i=2,f='mts',op='viderdecor'),dict(i=8,f='mts',op='spawn',x=2866,y=66,z=-1238,yaw=90),dict(i=12,f='mts',op='lacher'),dict(i=14,f='cmd',c=ep('brulee')),dict(i=24,f='mts',op='spawn',x=2867,y=66,z=-1242,yaw=12),dict(i=28,f='mts',op='lacher')]
pre=dict(p,id=ID+'_prep',attente=100,cmds=['kill @e[tag=aff]','fill 2858 67 -1243 2905 74 -1236 air','fill 2906 67 -1243 2951 74 -1236 air','clear @moi','fill 2864 66 -1241 2869 66 -1236 mud','fill 2864 66 -1243 2869 66 -1242 mud',ep('rouille')],trajet=dict(de=p['trajet']['de'],a=p['trajet']['a'],images=60,sous=1,obturateur=.5,monde='horloge',tension=1.0,actions=A,phys=dict(par='temps',vue=[[0,-90,4,0],[60,-90,4,0]],fixe=[[0,2861,69,-1237,-120,12],[60,2861,69,-1237,-120,12]])))
json.dump([pre,p],open(ID+'.json','w')); print(len(T),'touches',len(Z),'zombies')
