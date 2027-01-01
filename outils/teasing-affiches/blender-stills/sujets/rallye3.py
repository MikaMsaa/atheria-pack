# 27/12 : photo du vrai rallye. Grille de atheria_live_rallye.js (12 voitures, 2 par modele, case paire = gauche dans le sens de la marche = droite de l'image), equipages = les 21 joueurs connectes.
# voitures(ecart,pas,dy0) -> liste pour luxe() ; equipages : (donneur, figurant, siege) ; siege 0 = conducteur (isController), puis l'ordre du jsondef
# 12 cases : (modele, peinture). Le vrai rallye tire la grille au sort ; le 2e Range Rover est mis au dernier rang pour ne cacher personne
ORD=[('rangerover',0),('037stradale',0),('evija',0),('citadel',0),('pantera',0),('valkyrie',0),('evija',1),('037stradale',1),('pantera',1),('citadel',1),('rangerover',1),('valkyrie',1)]
MOD=['rangerover','037stradale','evija','citadel','pantera','valkyrie']
SUB={'rangerover':('ogreen','dblue'),'037stradale':('white','red'),'evija':('lblue','awhite'),'citadel':('vbull','rred'),'pantera':('fyellow','fred'),'valkyrie':('hred','iblue')}
J=dict(INozh=('paf4a','coupeur0'),Itzz=('paf4a','coupeur1'),Kenshin=('paf4a','coupeur3'),Ky0=('paf4b','coupeur0'),Mika=('paf4b','coupeur2'),Yadi=('paf4c','coupeur0'),Yannir=('paf4c','coupeur1'),Yuno=('paf4c','coupeur2'),ZEST=('paf4c','coupeur3'),
 akh=('paf4d','coupeur0'),eniy=('rallye','coupeur_chef'),kavel=('paf4d','coupeur2'),kayssi=('paf4d','coupeur3'),M4h=('joua','coupeur0'),KC=('joua','coupeur1'),Straw=('joua','coupeur2'),RD2A=('joua','coupeur3'),Void=('joub','coupeur0'),aka=('joub','coupeur1'),geo=('joub','coupeur2'),nyd=('joub','coupeur3'))
EQ=[['Mika','Yannir','kayssi','Kenshin'],['Yuno'],['Itzz','KC'],['M4h','Straw'],['ZEST'],['INozh'],['Void'],['RD2A'],['geo'],['aka'],['kavel','Ky0','akh','Yadi'],['nyd']]
assert sorted(sum(EQ,[])+['eniy'])==sorted(J) and len(J)==21   # eniydeal = le porteur du drapeau (27/12)
# taille des occupants et rehausse, par modele (seul, a deux)
TA={'rangerover':(.86,.0),'037stradale':(.66,.1),'evija':(.62,.28),'citadel':(.7,.2),'pantera':(.66,.2),'valkyrie':(.58,.33)}
RH={1:.05,7:.15,8:.05,11:.05}  # rehausse par voiture (balayage SWEEP du 27/12) : visage au-dessus du tableau de bord, tete sous le toit
def voitures(ecart=2.0,pas=6.0,dy0=.8,ta=None,dm=0.,xs=None):
    L=[]
    for k in range(12):
        m,pt=ORD[k]; e,h=dict(TA,**(ta or {}))[m]; h+=dm if m!='rangerover' else 0; h+=RH.get(k,0); r=k//2; ec=ecart[r] if isinstance(ecart,list) else ecart; x=(ec if k%2==0 else -ec) if xs is None else xs[k]
        L.append(dict(pack='svmp',mod=m,coul=SUB[m][pt],dx=x,dy=dy0+r*pas,cap=-90,phares=(200 if r<2 else 90),plaf=(75 if r==0 else 60 if r<3 else 50),ech=e,mont=h,rang=r,k=k,om=int(r<2),eq=[(*J[n],n) for n in EQ[k]]))
    return L
assert sorted(ORD)==sorted((m,i) for m in MOD for i in(0,1)) and all(len(e)==(4 if ORD[k][0]=='rangerover' else len(e)) and len(e)<=(4 if ORD[k][0]=='rangerover' else 2) for k,e in enumerate(EQ))
