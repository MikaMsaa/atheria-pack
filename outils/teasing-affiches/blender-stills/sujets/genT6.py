import json
exec(open('genT.py').read().split('T=[')[0])
T=[V('A','16x9',[-24,21],-115,13,[-15.5,8,7.5],[0,0,0],52,4,vise_tete=[-.6,0,-.7]),
 V('A','9x16',[-24,21],-115,13,[-15.5,8,7.5],[0,0,0],46,4,vise_tete=[.5,0,-.2]),
 V('B','16x9',[-24,23],-135,16,[-18.3,12.2,1.4],[0,0,0],22,8,vise_tete=[-1.0,0,-1.1]),
 V('B','9x16',[-24,23],-135,16,[-18.3,12.2,1.4],[0,0,0],26,8,vise_tete=[-.4,0,-.3])
]
json.dump(T,open('trex6.json','w'),indent=1)
B=json.load(open('gele1.json'))[0]; B['ancre']=[-76,-522]; B['ech']=24
def G(id,fm,rel,vise,l,f,plus,**k):
    d=dict(B); d.update(id=f'{id}_{fm}',rx=F[fm][0],ry=F[fm][1],rel=rel,vise=vise,lens=l,dof={'f':f}); d['plus']=dict(B['plus'],**plus); d['neige']=[700,.011,4]; d.update(k); return d
bA={'ArmRight':[-25,0,-30]}; bA2={'ArmRight':[-25,0,38],'ArmLeft':[-30,0,-34]}
bB={'ArmRight':[-60,0,30],'ArmRightSeg2':[-30,0,0],'TorsoTop':[14,0,0]}
T=[G('A','16x9',[3,13,1.1],[0,0,2.45],80,2,bA2),G('A','9x16',[3,13,1.1],[0,0,2.15],84,2,bA2),
 G('B','16x9',[2.44,2.91,.5],[0,0,2.45],24,2.8,bB,cap=-62,neige=[500,.008,2]),G('B','9x16',[2.44,2.91,.5],[0,0,2.2],24,2.8,bB,cap=-62,neige=[500,.008,2])]
json.dump(T,open('gele6.json','w'),indent=1)
