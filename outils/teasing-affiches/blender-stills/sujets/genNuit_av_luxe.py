# genNuit.py <fichier> [px] [ech] : nuit = porte de Longoni (B) et brasero (A) ; rallye = ligne de depart (A, B)
import json,sys
PX=int(sys.argv[2]) if len(sys.argv)>2 else 800; EC=int(sys.argv[3]) if len(sys.argv)>3 else 16
NX,NY=.8,17; RX,RY=2.4,-13
CARS=[dict(mod='pickup',coul='rouge',x=RX-2.4,y=RY,cap=-90,phares=260),dict(mod='berline',coul='bleu',x=RX+2.6,y=RY+.85,cap=-90,phares=260),dict(mod='berline',coul='jaune',x=RX-2.4,y=RY+6.2,cap=-90,phares=160),dict(mod='fourgon',coul='vert',x=RX+2.6,y=RY+7.2,cap=-90,phares=160)]
def e(id,fm,loc,cib,lens,f,net,**k):
    w,h=(PX,PX*9//16) if fm=='16x9' else (PX*9//16,PX); return dict(id=f'{id}_{fm}',f=90,loc=loc,cible=cib,lens=lens,rx=w,ry=h,ech=EC,dof={'cible':net,'f':f},**k)
n=lambda x,y,z:[NX+x,NY+y,z]; r=lambda x,y,z:[RX+x,RY+y,z]; C=lambda X,Y:{'places':{'coupeur_chef':[X,Y,.03,0]}}
PB=[[-4.5,-7,6.5,800,[1,.62,.3],.5],[8.5,-7,6.5,800,[1,.62,.3],.5],[2,-.5,3.7,420,[1,.6,.28],.3],[2.2,2.6,7.5,260,[1,.62,.3],.3],[-9,-16,7,300,[.55,.7,1],1]]; AB=[dict(mod='pickup',coul='beige',x=0,y=-9.4,cap=90,phares=900)]
LR=[[-5.5,-8,4.6,650,[.72,.84,1],3],[4.5,-8,3.6,700,[1,.74,.46],2],[0,7,5.2,600,[1,.6,.3],2]]; G=[[-4.5,-6,6.2,800,[1,.6,.28],.5],[9,-6,6.2,800,[1,.6,.28],.5],[2,-.5,3.7,500,[1,.58,.26],.3],[RX-7,RY-.5,4.2,160,[1,.62,.3],.3],[RX+7.2,RY-.5,4.2,160,[1,.62,.3],.3]]
R=dict(groupe='rallye',autos=CARS,lum=LR,lampes=G,**C(RX,RY)); LF=[[-4,-5,3.5,70,[.6,.75,1],2]]
T=[e('nuitA','16x9',n(-.4,-7.2,1.25),n(0,0,1.5),44,2.8,n(0,.3,1.3),groupe='nuitA',lum=LF,**C(NX,NY)),e('nuitA','9x16',n(-.2,-7.2,1.5),n(0,0,1.45),50,2.8,n(0,.3,1.3),groupe='nuitA_v',lum=LF,**C(NX,NY)),
 e('rallyeA','16x9',r(-5.0,-9.0,.6),r(-.7,0,1.6),30,4,r(-2.4,-2.5,1),**R),e('rallyeA','9x16',r(-4.2,-8.8,.6),r(-.45,0,1.75),31,4,r(-2.4,-2.5,1),**R),
 e('rallyeB','16x9',r(2.2,-8.0,1.0),r(-.1,0,1.5),30,2.8,r(0,-2,1.2),**R),e('rallyeB','9x16',r(1.2,-8.8,1.0),r(.1,0,1.75),33,2.8,r(0,-2,1.2),**R),
 e('nuitB','16x9',[2.6,-19.5,3.6],[1.5,2,3.5],27,5.6,[0,0,4],autos=AB,lampes=PB,groupe='nuitB',lum=[[-1,-8,4.5,420,[1,.82,.6],3]],**C(2.4,-7)),e('nuitB','9x16',[1.7,-20,3.6],[1.5,2,3.7],32,5.6,[0,0,4],autos=AB,lampes=PB,groupe='nuitB',lum=[[-1,-8,4.5,420,[1,.82,.6],3]],**C(2.4,-7))]
T=[t for t in T if len(sys.argv)<5 or t['id'] in sys.argv[4].split(',')]; T[0]['relire']=1; json.dump(T,open(sys.argv[1],'w'))
