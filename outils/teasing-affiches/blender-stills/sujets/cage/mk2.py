import json,sys
V=json.load(open('A.json'))
V['grober'].update(lacet=14,tete=[-0.62,0.62,1.86],paupiere=-6.9,yeux=5.0,cacher=['LeftArm','Petal_r12','Petal_r15','Petal_r16','Petal_r17','Petal_r18','PetalCrown2'])
V['grober']['pose']={"Torso":[0.25,0,0],"Head":[-0.1,0,0.14],"MainLowerJaw":[0.28,0,0],"SmallLowerJaw":[0.2,0,0],"Nose_r1":[0,-2.0,1.6,-0.15,-0.02,-0.09]}
for k in('poing','coude','coude_k'): V['grober'].pop(k)
# Nose : pose complete (6 valeurs) = pose d origine relevee de 2 px et enfoncee de 1.2 px
V['grober']['pose']['Nose_r1']=[0.04,-6.9,-6.3,-0.15,-0.02,-0.09]
V['poing']=dict(pos=[1.0,0.5,1.98],angle=-102)
V['joueur']=dict(skin='skins_test/MikaMsaa.png',pos=[0.36,-0.1,0.0],incl=[7,5,4],tete_pos=[0,1.0,-1.0],tete_rot=[0.02,0.06,0.09],epaule_y=1.6,coude=[2.6,1.6,-4.6],main=[0.1,-3.4,-1.6],
 gouttes=[[-3.6,-6.6,-4.62,1.0],[3.7,-7.3,-4.62,0.8],[3.5,-5.6,-4.62,1.1],[5.6,-9.2,-2,1.1],[-5.4,-9.4,-2,0.9]])
V['cage'].update(barres_fond=[[-1.55,2.1],[-0.1,2.1],[0.62,2.1],[1.4,2.1]],barres_ep=0.13,traverses=[2.75]); V['cage'].pop('grille_pres')
V['lumieres']=dict(
 cle=dict(loc=[0.7,-2.0,2.3],vise=[0.42,-0.3,1.75],w=16,taille=0.6,cone=40,col=[0.74,0.87,1.0]),
 face_grober=dict(type='SPOT',loc=[-2.0,-1.1,2.0],vise=[-0.62,0.6,1.8],w=110,taille=0.25,cone=42,flou=0.8,col=[1,0.68,0.4]),
 lisere=dict(type='SPOT',loc=[-0.9,2.0,3.3],vise=[-0.6,0.8,1.9],w=260,taille=0.2,cone=50,col=[0.6,0.78,1.0]),
 ombre=dict(type='SPOT',loc=[-1.7,2.0,2.9],vise=[0.3,-0.1,1.5],w=120,taille=0.1,cone=30,col=[1,0.7,0.45]),
 fond=dict(type='SPOT',loc=[0.3,0.9,3.6],vise=[0.2,2.1,1.9],w=150,taille=0.3,cone=80,col=[0.75,0.85,1.0]),
 poing=dict(type='SPOT',loc=[1.9,-1.2,2.4],vise=[1.0,0.4,1.95],w=70,taille=0.2,cone=26,col=[1,0.75,0.5]))
V['souffle']=None
V['camera']=dict(loc=[0.05,-2.45,1.74],vise=[0.05,0,1.74],net=[0.2,-0.2,1.7],lens=41,f=5.0)
V['expo']=0.0
json.dump(V,open('C.json','w'),indent=1)
V['joueur'].update(pos=[0.4,0.0,-0.02],incl=[5,5,3],epaule_y=1.2,coude=[3.4,4.2,-2.2],main=[0.0,-2.6,-1.0],sueur_em=0.03,
 gouttes=[[-3.7,-6.3,-4.62,0.8],[3.6,-7.2,-4.62,0.6],[3.75,-5.5,-4.62,0.85],[5.7,-9.0,-3,0.8],[-5.3,-9.6,-3,0.7]])
V['camera'].update(loc=[0.08,-2.45,1.72],vise=[0.08,0,1.72],lens=37)
V['grober'].update(tete=[-0.68,0.55,1.86]); V['grober']['cacher']+=['PetalCrown1']
V['poing']['pos']=[1.02,0.5,2.0]
L=V['lumieres']; L['lisere']['w']=170; L['cle'].update(w=24,loc=[0.9,-2.0,2.2],vise=[0.4,-0.2,1.7],cone=60)
L['face_grober'].update(w=170,cone=30,vise=[-0.68,0.5,1.88])
L['contre_joueur']=dict(type='SPOT',loc=[1.3,1.5,2.9],vise=[0.45,0,1.5],w=130,taille=0.2,cone=40,col=[0.7,0.85,1])
json.dump(V,open('C.json','w'),indent=1)
L['ombre']['w']=60; L['face_grober'].update(cone=23,w=230,flou=0.6,vise=[-0.7,0.5,1.93],col=[1,0.62,0.33]); L['lisere'].update(w=120,cone=34,vise=[-0.65,0.7,2.2])
L['cle'].update(loc=[1.2,-1.9,2.2],cone=42,w=27)
L['corps_joueur']=dict(type='SPOT',loc=[1.0,-2.2,1.2],vise=[0.42,0,1.25],w=75,taille=0.4,cone=30,flou=1,col=[0.74,0.87,1])
V['joueur'].update(tete_rot=[0.03,0.08,0.13],main=[-0.1,-3.2,-1.4],sueur_em=0.0,coude=[3.0,3.8,-2.6])
json.dump(V,open('C.json','w'),indent=1)
L['cle']['w']=21; L['face_grober']['w']=290; V['grober']['yeux']=2.2
import copy
for n in('eniydeal','M4hmoud7','MikaMsaa'):
    W=copy.deepcopy(V); W['joueur']['skin']='skins_test/%s.png'%n; json.dump(W,open('C_%s.json'%n,'w'))
    W['joueur']['rangees']=[0.75,0.75,0.8,0.95,1.75,0.95,1.45,1.0]; json.dump(W,open('D_%s.json'%n,'w'))
