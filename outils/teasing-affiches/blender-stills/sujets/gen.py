import json
def E(id,f,fmt,**k):
    rx,ry={'16x9':(1280,720),'9x16':(720,1280)}[fmt]; return dict(id=f'{id}_{fmt}',f=f,loc=[0,0,0],cible=[0,0,1],rx=rx,ry=ry,ech=24,**k)
GUEULE={'Head':[0,0,0]}
A=dict(ancre=[-24,14],cap=-95,pose=13,haut=8,nette='tete')
B=dict(ancre=[-26,17],cap=-135,pose=13,haut=8,nette='tete')
T=[E('trex_A',41,'16x9',rel=[25,-10,12.6],vise=[6,0,8.6],lens=48,dof={'f':4},**A),
   E('trex_A',41,'9x16',rel=[25,-10,12.6],vise=[7,0,8.0],lens=48,dof={'f':4},**A),
   E('trex_B',41,'16x9',rel=[5,-15,1.2],vise=[2.5,-3,5.2],lens=26,dof={'f':5.6},**B),
   E('trex_B',41,'9x16',rel=[5,-15,1.2],vise=[2.6,-3,5.6],lens=26,dof={'f':5.6},**B)]
json.dump(T,open('trex1.json','w'),indent=1)
G0=dict(ancre=[-40,-530],cap=0,pose=1,nette='tete',plus={'ArmRight':[-35,0,18],'ArmLeft':[-25,0,-18],'Head':[14,0,6],'ArmRightSeg2':[-25,0,0],'ArmLeftSeg2':[-30,0,0]},neige=[500,.012],
 lum=[[-5,-4,4.5,900,[.62,.78,1],1.5],[3,5,2,220,[.75,.85,1],2]])
G=[E('gele_A',100,'16x9',rel=[1.2,13,1.1],vise=[0,0,2.2],lens=85,dof={'f':2.0},**G0),
   E('gele_A',100,'9x16',rel=[1.2,13,1.1],vise=[0,0,1.95],lens=85,dof={'f':2.0},**G0),
   E('gele_B',100,'16x9',rel=[-1.0,3.6,.7],vise=[0,0,2.35],lens=26,dof={'f':2.8},**G0),
   E('gele_B',100,'9x16',rel=[-1.0,3.6,.7],vise=[0,0,2.1],lens=26,dof={'f':2.8},**G0)]
json.dump(G,open('gele1.json','w'),indent=1)
