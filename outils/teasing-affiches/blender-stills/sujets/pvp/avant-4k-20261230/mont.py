import json
mx=dict(cle=1.0,rim=.9,bas=.55,amb=.20); T=(.66,.93,.92); N=(1,1.01,0)
W2=dict(pre='essais/e2w',mix2=1,fond=.80,propre=dict(part=.56,local=1.45,gamma=.92,satur=2.0,gain=(1.12,.98,1.05),arme=1,arme_l=1.2,ombre=.5)); K2=dict(pre='essais/e2k')
P=lambda c,poly,tete,ech,titre=T,**k:dict(coul=c,poly=poly,tete=tete,ech=ech,teinte=.5,mix=mx,titre=titre,**k)
G=dict(fond=.80,propre=dict(part=.56,local=1.45,gamma=.92,satur=2.0,gain=(1.12,.98,1.05),arme=1,arme_l=1.2,ombre=.5))
K=dict(fond=.92,propre=dict(part=.12,local=1.15,gamma=.95,satur=1.2,arme=1,arme_l=1.12,arme_t=(.55,1.,.66),ombre=.5))
import sys; X=sys.argv[1]
json.dump(dict(
 h=dict(ratio=9/16,base=1920,panneaux=dict(
  Yad=P('bleu',[(0,0),(.318,0),(.334,1),(0,1)],(.210,.245),.96,(.80,1.0,.8)),
  Wah=P('rose',[(.330,0),(.690,0),(.655,1),(.346,1)],(.519,.232),.81,(.88,1.04,.7),**G),
  Kav=P('vert',[(.702,0),(1,0),(1,1),(.667,1)],(.855,.27),1.0,(.90,1.05,.5),**K))),
 v=dict(ratio=16/9,base=1080,panneaux=dict(
  Yad=P('bleu',[(0,0),(1,0),(1,.255),(0,.292)],(.50,.120),.55,N,halo=1.5),
  Wah=P('rose',[(0,.306),(1,.269),(1,.622),(0,.590)],(.622,.378),.375,N,halo=1.5,**dict(G,pre=X+'v')),
  Kav=P('vert',[(0,.604),(1,.636),(1,1),(0,1)],(.50,.722),.405,(.94,1.02,.6),halo=1.5,**K)))),open('mont.json','w'),indent=1)
