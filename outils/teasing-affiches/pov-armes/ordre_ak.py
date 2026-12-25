import json,sys
idf,S,N=sys.argv[1],int(sys.argv[2]),340
lum=int(sys.argv[3]) if len(sys.argv)>3 else 6
Z=[(2895.6,-1259.2),(2894.4,-1258.2),(2893.2,-1259.3),(2892.0,-1258.4),(2890.8,-1259.0),(2889.4,-1258.2),(2888.0,-1259.4),(2886.5,-1258.7)]
cm=['clear @moi','gamerule doMobLoot false','execute as @e[type=experience_orb] run kill @s','kill @e[tag=aff]','kill @e[type=item,distance=..60]','effect clear @moi','effect give @moi resistance 600 4 true',
 'item replace entity @moi weapon.mainhand with tacz:modern_kinetic_gun[custom_data={GunId:"tacz:ak47",GunCurrentAmmoCount:3,GunFireMode:"AUTO",HasBulletInBarrel:0b}]','give @moi tacz:ammo[custom_data={AmmoId:"tacz:762x39"}] 60',
 'setblock 2898 75 -1259 mcwlights:white_ceiling_light[lit=false,part=base,powered=false]','setblock 2910 75 -1259 mcwlights:white_ceiling_light[lit=false,part=base,powered=false]',
 f'setblock 2905 74 -1260 light[level={lum}]']+['summon minecraft:zombie %.1f 72 %.1f {Tags:["aff"],PersistenceRequired:1b,NoAI:1b,Rotation:[-90f,0f]}'%z for z in Z]
L2='mcwlights:white_ceiling_light[lit=%s,part=base,powered=false]'
# la lampe du milieu gresille : chaque eclair montre la horde plus pres
F=[(1,1),(14,0),(19,1),(23,0),(68,1),(80,0),(86,1),(112,0),(140,1),(146,0),(151,1),(176,0),(206,1),(211,0),(217,1),(250,0),(256,1),(262,0),(290,1),(330,0)]
A=[dict(i=k,f='cmd',c='setblock 2898 75 -1259 '+L2%('true' if v else 'false')) for k,v in F]+[dict(i=2,f='cmd',c='kill @e[type=item,distance=..60]'),dict(i=1,f='cmd',c='execute as @e[tag=aff] run data merge entity @s {NoAI:0b}')]+[dict(i=k,f='shoot') for k in range(24,64)]+[dict(i=75,f='reload')]+[dict(i=k,f='shoot') for k in range(264,300)]
o=dict(id=idf,x=2903.5,y=72,z=-1258.6,yaw=90,pitch=3,fov=70,temps=18000,meteo='clear',attente=160,gui='pov',mode='survival',cmds=cm,
 trajet=dict(de=[2903.5,72,-1258.6,90,3],a=[2904.4,72,-1258.45,88,4],images=N,sous=S,obturateur=0.5,lissage=0.6,monde='horloge',souffle=2.2,actions=A))
c={k:v for k,v in o.items() if k!='trajet'}; c['id']='ctrl_'+idf; json.dump([c,o],open('tmp.o','w'))
