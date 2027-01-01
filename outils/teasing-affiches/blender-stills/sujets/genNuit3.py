# genNuit3.py <fichier> <px> <ech> [ids] : rallye v3 ; cadres et places des voitures = essais/ra3/opti.json
import json,sys,rallye3 as r3
PX,EC=int(sys.argv[2]),int(sys.argv[3]); ids=sys.argv[4].split(',') if len(sys.argv)>4 else None; RX,RY=.2,-13
C=json.load(open('essais/ra3/opti.json')); json.dump({c['id']:{'voitures':{'pas':5.4,'dy0':.5,'dm':-.1,'xs':c['xs']}} for c in C},open('rallye3_disp.json','w')); r=lambda x,y,z:[RX+x,RY+y,z]
LR=[[-5.5,-8,4.6,700,[.8,.88,1],3],[4.5,-8,3.6,1000,[1,.76,.5],2],[0,10.5,6.8,900,[1,.7,.45],2]]
G=[[-4.5,-6,6.2,800,[1,.6,.28],.5],[9,-6,6.2,800,[1,.6,.28],.5],[2,-.5,3.7,500,[1,.58,.26],.3],[RX-6.5,RY-.5,4.2,160,[1,.62,.3],.3],[RX+9.4,RY-.5,4.2,160,[1,.62,.3],.3],[-3.5,7,5.6,420,[1,.66,.36],.4],[4,12,5.6,420,[1,.66,.36],.4]]
T=[]
for c in C:
    h=c['rx']>c['ry']; n='rallye3%s_%s'%(c['id'][1],'16x9' if h else '9x16')
    if ids and n not in ids: continue
    A=[dict(luxe=1,ox=RX,oy=RY,**a) for a in r3.voitures(pas=5.4,dy0=.5,dm=-.1,xs=c['xs'])]
    T.append(dict(id=n,f=90,loc=c['loc'],cible=c['cible'] if h else c['cible'][:2]+[2.7],lens=c['lens'],rx=PX if h else PX*9//16,ry=PX*9//16 if h else PX,ech=EC,dof={'cible':r(.1,-1.5,1.2),'f':11},groupe='rallye3_'+c['id'],autos=A,lum=LR,lampes=G,places={'coupeur_chef':[RX,RY,.03,0]}))
    if PX>2000: T[-1]['bits']=16
T[0]['relire']=1
if 'attend' in sys.argv: T.append(dict(T[-1],id='attend0'))
if T[-1].get('relire') and T[-1]['id']=='attend0': T[-1].pop('relire')
json.dump(T,open(sys.argv[1],'w'))
