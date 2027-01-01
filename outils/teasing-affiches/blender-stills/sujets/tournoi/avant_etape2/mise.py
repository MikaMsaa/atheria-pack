# mise en scene (metres, x droite, y profondeur ; camera du cote y<0) ; 'toit' = pose sur la ligne des toits vue a l'abscisse d'image donnee
_F=dict(prise='court_ak',pose=dict(pied_D=(-3,.5,0),pied_G=(3,-1,0),buste=(6,0,-14),tete=(2,0,8)))
_T=dict(pose=dict(pied_D=(-3.8,3.8,0),pied_G=(3.4,-3.8,0),flex=1.5,buste=(6,0,-30),tete=(2,0,8)))
_C=dict(lieu=(-86.5,-6.5,20.,46),ville_dz=12,image=7)
H=dict(_C,persos=dict(Angellow=(-.6,0,4),Mika=(-2.6,1.9,8),Eniy=(2.2,.3,-22),Foundi=(1.25,2.0,-6,.62,_F),KC=(-6.75,8.2,30),Yannir=('toit',.79,-10,None,_T),Void=('toit',.475,14,None,_T)),
  mur=(-1.05,1.05,-7,3.7,2.35,.95),caisses=[(-2.02,-.35,12,dict(arme='ak47',s=(1.05,.55,.36)))],munitions=[(1.75,-1.75,-12),(2.25,-1.55,10),(2.0,-1.2,-4),(-1.25,-1.15,24)],
  largage=dict(pos=(8.3,32,16),r=2.6,e=.52,fumee=0),paras=[],
  helico=dict(p=((22,38,17.0),1.,62,10,-12)),avion=dict(p=((-3,90,40),1.35,70,4,-10)),
  cam=dict(loc=(0.15,-4.6,.8),cib=(.15,0,1.32),lens=27),explosions=[(-6.0,17,1.05,.6)])
V=dict(_C,persos=dict(Angellow=(-.3,-.1,-10),Mika=(-1.8,2.0,10),Eniy=(1.72,1.0,-24),Foundi=(.86,2.6,-8,1.4,_F),Yannir=('toit',.9,-10,None,_T),Void=('toit',.42,10,None,_T)),
  mur=(-.8,1.75,-7,3.1,2.5,1.2),caisses=[(-1.25,-1.5,20,dict(arme='ak47',s=(.95,.55,.45)))],munitions=[(.95,-1.7,-12),(1.25,-1.4,10),(-.55,-1.75,25)],
  largage=dict(pos=(4.2,25,17.5),r=2.6,e=.52,fumee=0),paras=[(-1,60,40,2.2,('light_blue_wool','white_wool'),None)],
  helico=dict(p=((-8.5,44,23),1.,62,10,-12)),avion=None,fauche=11,
  cam=dict(loc=(0,-5.0,.85),cib=(0,0,1.98),lens=27),explosions=[(-4.3,17,.9,.8)])
MISE=dict(h=H,v=V)
