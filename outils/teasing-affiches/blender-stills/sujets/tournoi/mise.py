# mise en scene (metres, x droite, y profondeur ; camera du cote y<0) ; 'toit' = pose sur la ligne des toits vue a l'abscisse d'image donnee
_F=dict(prise='court_ak',pose=dict(pied_D=(-3,.5,0),pied_G=(3,-1,0),buste=(6,0,-14),tete=(2,0,8)))
_T=dict(pose=dict(pied_D=(-3.8,3.8,0),pied_G=(3.4,-3.8,0),flex=1.5,buste=(6,0,-30),tete=(2,0,8)))
_A=[(-4.6,-1.6,2.6,-2.4,2.,1.3,150,1.8,(1,.86,.7)),(2.6,-2.6,2.0,2.0,.6,1.45,45,1.4,(1,.86,.7))]
_C=dict(appoints=_A,lieu=(-86.5,-6.5,20.,46),ville_dz=12,image=7,lumiere=dict(dist=36,elev=31,vers=(-6.5,-6.5),ambiant=.34,soleil=1.35,expo=1.12,env=dict(ECL_CIEL_MUL='.36,.52,.80',ECL_NUAGES_SEUIL=.55,ECL_NUAGES_BORD=.12,ECL_NUAGES_BLANC=.6,ECL_NUAGES_CLAIR=1.0,ECL_NUAGES_OPA=.85)))
H=dict(_C,persos=dict(Angellow=(-.6,0,4),Mika=(-2.6,1.9,8),Eniy=(2.2,.3,-22),Foundi=(1.3,1.9,-6,.86,_F),KC=(-6.75,8.2,30),Yannir=('toit',.79,-10,None,_T),Void=('toit',.475,14,None,_T)),
  supports=[(1.3,1.95,.9,.8,.86)],mur=(-1.05,1.05,-7,3.7,2.35,.8),caisses=[(-2.05,-.35,12,dict(arme='ak47',s=(1.52,.6,.36)))],munitions=[(1.75,-1.75,-12),(2.25,-1.55,10),(2.0,-1.2,-4),(-1.25,-1.15,24)],
  largage=dict(pos=(10.5,42,21.4),r=2.6,e=.52,fumee=0),paras=[],
  helico=dict(p=((22,38,17.0),1.,62,10,-12)),avion=dict(p=((-3,90,40),1.35,70,4,-10)),
  cam=dict(loc=(0.15,-4.6,.8),cib=(.15,0,1.32),lens=27),explosions=[(-6.0,17,1.05,.6)])
V=dict(_C,persos=dict(Angellow=(-.3,-.1,-10),Mika=(-1.86,2.1,-16),Eniy=(1.72,1.0,-24),Foundi=(.86,2.6,-8,1.4,_F),Yannir=('toit',.9,-10,None,_T),Void=('toit',.42,10,None,_T)),
  supports=[(.86,2.65,.9,.8,1.4)],mur=(-.8,1.75,-7,3.1,2.5,1.2),caisses=[(-1.05,-1.15,50,dict(arme='ak47',s=(1.52,.6,.45)))],munitions=[(.95,-1.7,-12),(1.25,-1.4,10),(-.55,-1.75,25)],
  largage=dict(pos=(4.2,25,17.5),r=2.6,e=.52,fumee=0),paras=[(-1,60,40,2.2,('light_blue_wool','white_wool'),None)],
  helico=dict(p=((-8.5,44,23),1.,62,10,-12)),avion=None,fauche=11,
  cam=dict(loc=(0,-5.0,.85),cib=(0,0,1.98),lens=27),explosions=[(-4.3,17,.9,.8)])
MISE=dict(h=H,v=V)
