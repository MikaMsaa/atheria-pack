import json
exec(open('genT.py').read().split('T=[')[0])
T=[V('a1','16x9',[-24,21],-115,13,[-15.5,8,7.5],[0,0,0],52,4,vise_tete=[-.6,0,-.7]),
 V('a1','9x16',[-24,21],-115,13,[-15.5,8,7.5],[0,0,0],50,4,vise_tete=[.1,0,-1.2]),
 V('b1','16x9',[-25,21],-75,13,[-7,7,13.6],[0,0,0],32,5.6,vise_tete=[2,0,.6]),
 V('b2','16x9',[-25,21],-85,16,[-5.5,11,13.4],[0,0,0],30,5.6,vise_tete=[2,0,1]),
 V('b3','16x9',[-24,23],-135,16,[-19,9.5,.8],[0,0,0],24,8,vise_tete=[-.5,0,-1]),
 V('b4','16x9',[-25,21],-120,14,[-19,10,.8],[0,0,0],22,8,vise_tete=[.8,0,-1.2])]
json.dump(T,open('trexT3.json','w'),indent=1)
B=json.load(open('gele1.json'))[0]; B['ancre']=[-76,-522]; B['ech']=24
def G(id,fm,rel,vise,l,f,plus,**k):
    d=dict(B); d.update(id=f'{id}_{fm}',rx=F[fm][0],ry=F[fm][1],rel=rel,vise=vise,lens=l,dof={'f':f}); d['plus']=dict(B['plus'],**plus); d['neige']=[700,.011,4]; d.update(k); return d
bras={'ArmRight':[-60,0,30],'ArmLeft':[-35,0,-35],'ArmRightSeg2':[-30,0,0],'ArmLeftSeg2':[-40,0,0]}
T=[G('a1','16x9',[3,13,1.1],[0,0,2.3],75,2,{}),G('a2','16x9',[3,13,1.1],[0,0,2.3],75,2,dict(bras,TorsoTop=[14,0,0])),
 G('a3','16x9',[3,13,1.1],[0,0,2.3],75,2,dict(bras,TorsoTop=[-14,0,0],Head=[-14,0,-8])),
 G('b1','16x9',[-1.2,3.6,.5],[0,0,2.4],24,2.8,dict(bras,TorsoTop=[14,0,0]),neige=[500,.008,2]),
 G('b2','16x9',[1.6,3.4,.5],[0,0,2.4],24,2.8,dict(bras,TorsoTop=[-14,0,0]),neige=[500,.008,2])]
json.dump(T,open('geleT2.json','w'),indent=1)
