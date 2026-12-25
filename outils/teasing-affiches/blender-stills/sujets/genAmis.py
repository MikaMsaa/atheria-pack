import json,sys
F={'16x9':(1280,720),'9x16':(720,1280)}; X,Y=.8,16.4
def e(id,fm,loc,cib,lens,f,lum,net=(0,-.2,1.45)):
    return dict(id=f'{id}_{fm}',f=90,loc=[X+loc[0],Y+loc[1],loc[2]],cible=[X+cib[0],Y+cib[1],cib[2]],lens=lens,rx=F[fm][0],ry=F[fm][1],ech=24,dof={'cible':[X+net[0],Y+net[1],net[2]],'f':f},places={'coupeur_chef':[X,Y,.03,0]},lum=lum)
LA=[[-3.2,-3.6,2.2,420,[1,.74,.5],1.2],[3.4,-3,3,160,[.8,.88,1],2],[-3.6,.6,2.8,260,[1,.82,.62],1.5]]; LB=[[-1.5,-2.6,2.5,90,[1,.8,.6],1],[1.8,-2.4,2.3,45,[.8,.88,1],1]]
T=[dict(e('A','16x9',(-1.1,-9,1.35),(-.3,0,1.5),58,2.8,LA,(-.25,-.6,1.5)),groupe='eniyA'),dict(e('A','9x16',(-.2,-9,1.9),(-.04,0,1.42),67,2.8,LA,(-.2,-.65,1.5)),groupe='eniyA_v'),
 dict(e('B','16x9',(-.35,-3.3,1.4),(.0,0,1.45),26,2.8,LB),groupe='eniyB'),dict(e('B','9x16',(0,-3.5,1.8),(0,0,1.5),26.5,2.8,LB),groupe='eniyB_v')]
json.dump(T,open(f'{sys.argv[1]}.json','w'),indent=1)
