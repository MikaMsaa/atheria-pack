import json
def L(s,cle=400,rim=520,bas=220): return dict(cle=[((-2.4*s,-3.2,2.6),cle,.5)],rim=[((2.1*s,1.6,2.4),rim,.4),((-2.0*s,1.8,2.1),rim*.75,.35)],bas=[((1.9*s,-2.8,1.0),bas,.7)])
H=dict(
 Yad=dict(eq=("gilet:beta7_slate","epaules:beta7_shoulderpads_slate"),arme="hk_mp5a5",P=(-.7,-2.6),appui=1,d=(-.46,.12,.84),h=(.85,.2,.45),lacet=20,
   pose=dict(repere_mains="buste",main_D=(-10.3,-7.0,18.3),coude_D=(-1,.1,-.8),main_G=(9.6,-4.5,13.4),coude_G=(1,.6,-.3),pied_D=(-3.6,2.5,0),pied_G=(3.8,-2.5,0),flex=.6,buste=(-7,0,0),tete=(-16,5,-22)),
   cam=dict(asp=.9,lens=26,shift=-.02,loc=(.1,-2.5,.5),cib=(0,0,1.05),roll=6),lum=L(1)),
 Wah=dict(eq=("gilet:ratnik_variant","casque:ratnik_variant","sac:ratnik_backpack"),arme="ak47",P=(-1.6,-2.2),d=(-.24,.06,-.95),h=(-.85,-.2,.4),lacet=0,
   pose=dict(repere_mains="buste",main_D=(-10.2,-3,17.2),coude_D=(-.4,1,0),main_G=(6.6,-9.7,21.0),coude_G=(1,0,-.4),pied_D=(-3.6,1.5,0),pied_G=(3.6,-1.5,0),flex=.5,buste=(6,0,-8),tete=(12,0,0)),
   cam=dict(asp=1.3,lens=16,shift=.03,loc=(.16,-1.38,1.15),cib=(.0,0,1.02),roll=-4),lum=L(-1)),
 Kav=dict(eq=("gilet:insurgency_commander","casque:insurgency_commander","epaules:insurgency_commander_shoulderpads"),arme="m249",P=(7.4,1.6),d=(0,.06,1),h=(-1,-.35,0),sol=0,socle=1,dec=(0,1.0,0),lacet=-16,
   pose=dict(repere_mains="buste",main_D=(-4.5,-8.6,19),coude_D=(-1,.2,-.6),main_G=(-.5,-6.2,18.5),coude_G=(1,-.2,-.5),pied_D=(-4.6,0,0),pied_G=(4.6,0,0),flex=.4,buste=(0,0,0),tete=(-4,0,36)),
   cam=dict(asp=1.7,lens=26,shift=0,loc=(.2,-2.7,.7),cib=(0,0,.95),roll=-3),lum=L(1)))
json.dump(H,open("h3.json","w"),indent=1)

import copy
W=copy.deepcopy(H["Wah"]); W["pose"]["main_G"]=(8,-9.4,22.3); W["d"]=(-.80,-.45,-.40); W["h"]=(-.6,0,.75); W["pose"]["main_D"]=(-11.8,-2.8,16); W["cam"].update(asp=2.2)
json.dump(dict(Wah=W),open("h3v.json","w"),indent=1)
