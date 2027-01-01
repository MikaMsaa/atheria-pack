import json
mx=dict(cle=1.0,rim=.9,bas=.55,amb=.20); T=(.66,.93,.92); N=(1,1.01,0)
P=lambda c,poly,tete,ech,titre=T,**k:dict(coul=c,poly=poly,tete=tete,ech=ech,teinte=.5,mix=mx,titre=titre,**k)
json.dump(dict(
 h=dict(ratio=9/16,base=1920,panneaux=dict(
  Yad=P('bleu',[(0,0),(.300,0),(.338,1),(0,1)],(.196,.27),1.03),
  Wah=P('rose',[(.312,0),(.704,0),(.640,1),(.362,1)],(.505,.30),1.05),
  Kav=P('vert',[(.716,0),(1,0),(1,1),(.664,1)],(.835,.29),1.0))),
 v=dict(ratio=16/9,base=1080,panneaux=dict(
  Yad=P('bleu',[(0,0),(1,0),(1,.262),(0,.305)],(.47,.115),.56,N,halo=1.5),
  Wah=P('rose',[(0,.319),(1,.276),(1,.600),(0,.556)],(.47,.413),.58,N,halo=1.5),
  Kav=P('vert',[(0,.570),(1,.614),(1,1),(0,1)],(.44,.712),.57,(.80,.93,.94),halo=1.5))),
 v3=dict(ratio=16/9,base=1080,panneaux=dict(
  Yad=P('bleu',[(0,0),(.31,0),(.345,1),(0,1)],(.19,.36),.50,(.62,.85,.94),halo=1.2),
  Wah=P('rose',[(.33,0),(.69,0),(.635,1),(.37,1)],(.505,.38),.50,(.62,.85,.94),halo=1.2),
  Kav=P('vert',[(.712,0),(1,0),(1,1),(.66,1)],(.84,.37),.47,(.62,.85,.94),halo=1.2)))),open('mont.json','w'),indent=1)
