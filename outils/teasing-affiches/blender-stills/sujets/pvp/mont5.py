import json
mx=dict(cle=1.0,rim=.9,bas=.55,amb=.20); T=(.66,.93,.92); N=(1,1.01,0)
W2=dict(pre='essais/e2w',mix2=1,fond=.80,propre=dict(part=.56,local=1.45,gamma=.92,satur=2.0,gain=(1.12,.98,1.05),arme=1,arme_l=1.2,ombre=.5)); K2=dict(pre='essais/e2k')
P=lambda c,poly,tete,ech,titre=T,**k:dict(coul=c,poly=poly,tete=tete,ech=ech,teinte=.5,mix=mx,titre=titre,**k)
G=dict(fond=.80,grenade=dict(part=.86,lum=.62,lisere=.55,satur=2.6),propre=dict(part=.56,local=1.45,gamma=.92,satur=2.0,gain=(1.12,.98,1.05),arme=1,arme_l=1.2,ombre=.5))
K=dict(fond=.92,propre=dict(part=.12,local=1.15,gamma=.95,satur=1.2,arme=1,arme_l=1.12,arme_t=(.55,1.,.66),ombre=.5),pre='essais/f1')
import sys; X=sys.argv[1]
json.dump(dict(
 h=dict(ratio=9/16,base=1920,panneaux=dict(
  Yad=P('bleu',[(0,0),(.3,0),(.338,1),(0,1)],(.2025,.435),1.15,(.88,1.02,.22),pre='essais/c_mp5_b2'),   # pose, angle et cadrage de l'etape 1
  Wah=P('rose',[(.312,0),(.690,0),(.655,1),(.350,1)],(.521,.398),1.32,(.88,1.02,.22),**G),
  Kav=P('vert',[(.702,0),(1,0),(1,1),(.667,1)],(.893,.545),1.32,(.88,1.02,.22),**K))),
 v=dict(ratio=16/9,base=1080,panneaux=dict(
  Yad=P('bleu',[(0,0),(1,0),(1,.262),(0,.305)],(.47,.115),.56,N,halo=1.5,pre='essais/c_mp5_b2'),
  Wah=P('rose',[(0,.319),(1,.276),(1,.622),(0,.590)],(.60,.404),.48,N,halo=1.5,**dict(G,pre=X+'v')),
  Kav=P('vert',[(0,.604),(1,.636),(1,1),(0,1)],(.50,.776),.68,(.975,1.01,.1),halo=1.5,**K)))),open('mont.json','w'),indent=1)
