import json
L=lambda s:dict(cle=[((-1.9*s,-3.4,2.5),270,.7)],rim=[((2.0*s,1.6,2.3),420,.5),((-1.8*s,1.9,2.0),300,.4)],bas=[((0,-1.8,-.1),110,1.6)])
H=dict(
 Yad=dict(eq=('gilet:beta7_slate','epaules:beta7_shoulderpads_slate'),prise='mp5_b2',lacet=-6,pose=dict(pied_D=(-4,3,0),pied_G=(3.4,-3.4,0),flex=1.5,buste=(10,5,0),tete=(3,-13,4)),
   cam=dict(asp=.9,lens=21,shift=-.16,loc=(.12,-1.78,1.12),cib=(-.02,0,1.42),roll=9),lum=L(1)),
 Wah=dict(eq=('gilet:ratnik_variant','casque:ratnik_variant','sac:ratnik_backpack'),prise='ak_poit',lacet=-35,pose=dict(pied_D=(-4,3.8,0),pied_G=(3.4,-3.8,0),flex=1.5,buste=(8,0,0),tete=(3,11,32)),
   cam=dict(asp=1.05,lens=20,shift=-.16,loc=(.12,-1.62,1.18),cib=(.04,0,1.44),roll=-5),lum=L(-1)),
 Kav=dict(eq=('gilet:insurgency_commander','casque:insurgency_commander','epaules:insurgency_commander_shoulderpads'),prise='lmg_bas',lacet=-18,pose=dict(pied_D=(-4,3,0),pied_G=(3.4,-3,0),flex=2,buste=(8,-4,0),tete=(0,10,18)),
   cam=dict(asp=.9,lens=21,shift=-.16,loc=(.30,-1.9,1.05),cib=(.10,0,1.40),roll=-9),lum=L(1)))
json.dump(H,open('h.json','w'),indent=1)
# etape 2 (30/12) : Wah relumiere (cle laterale dure, contre-jours forts) ; Kav en 16:9 tourne vers la camera (variantes)
import copy
W=copy.deepcopy(H['Wah']); W['lum']=dict(cle=[((-2.2,-3.0,2.3),400,.5)],rim=[((2.1,1.5,2.4),650,.4),((-2.0,1.7,2.2),520,.35)],bas=[((1.9,-2.6,1.5),330,.6)])
json.dump(dict(Wah=W),open('w2.json','w'),indent=1)
for k in(26,32,38):
    q=copy.deepcopy(H['Kav']); q['lacet']=-k; q['pose']['tete']=(0,10,k); json.dump(dict(Kav=q),open(f'k{k}.json','w'),indent=1)

