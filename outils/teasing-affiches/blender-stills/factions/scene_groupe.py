# Groupes v2 (19/12) : chaque faction a ses propres poses, aucune arme. Repere du groupe en metres : face -Y vers la camera, origine = centre du groupe.
import bpy, math, json
from mathutils import Vector, Matrix
import persos as ps
TX=ps.T+'/assets/tex/'
_M={}
def mat(t):
    if t in _M: return _M[t]
    m=bpy.data.materials.new('GP_'+t); m.use_nodes=True; nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=.9
    if t.startswith('#'): b.inputs['Base Color'].default_value=tuple((int(t[i:i+2],16)/255)**2.2 for i in(1,3,5))+(1,)
    else:
        ns,p=t.split(':') if ':' in t else ('minecraft',t); x=nt.nodes.new('ShaderNodeTexImage'); x.image=bpy.data.images.load(TX+f'{ns}/{p}.png',check_existing=True); x.interpolation='Closest'; nt.links.new(x.outputs['Color'],b.inputs['Base Color']); nt.links.new(x.outputs['Alpha'],b.inputs['Alpha'])
    _M[t]=m; return m
def boite(nom,c,s,tex,parent=None,rot=(0,0,0),etire=True):
    """Pave centre en c (m), taille s ; tex = cote ou (cote, dessus, dessous[, face]) ; etire = une texture entiere par face, sinon 1 texture par metre."""
    if isinstance(tex,str): tex=(tex,)*3
    co,de,so=tex[:3]; fa=tex[3] if len(tex)>3 else co; x,y,z=[v/2 for v in s]
    V=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    F=[((0,1,5,4),fa,s[0],s[2]),((1,2,6,5),co,s[1],s[2]),((2,3,7,6),co,s[0],s[2]),((3,0,4,7),co,s[1],s[2]),((4,5,6,7),de,s[0],s[1]),((3,2,1,0),so,s[0],s[1])]
    me=bpy.data.meshes.new(nom); me.from_pydata(V,[],[f[0] for f in F]); uv=me.uv_layers.new(); ms=[]
    for po,f in zip(me.polygons,F):
        if f[1] not in ms: ms.append(f[1]); me.materials.append(mat(f[1]))
        po.material_index=ms.index(f[1]); a,b=(1,1) if etire else (f[2],f[3])
        for li,q in zip(po.loop_indices,((0,0),(a,0),(a,b),(0,b))): uv.data[li].uv=q
    o=bpy.data.objects.new('GP_'+nom,me); bpy.context.scene.collection.objects.link(o); o.location=c; o.rotation_euler=[math.radians(a) for a in rot]
    if parent is not None: o.parent=parent
    return o
CAISSE=('spruce_planks','spruce_planks','spruce_planks'); TONNEAU=('barrel_side','barrel_top','barrel_bottom'); RIZ=('farmersdelight:rice_bag_side','farmersdelight:rice_bag_top','farmersdelight:rice_bag_bottom')
LEG=lambda n:(f'farmersdelight:{n}_crate_side',f'farmersdelight:{n}_crate_top','farmersdelight:crate_bottom'); PAN=('farmersdelight:bamboo_basket_side','farmersdelight:bamboo_basket_top','farmersdelight:bamboo_basket_bottom'); SAC=('supplementaries:sack_front','supplementaries:sack_top','supplementaries:sack_bottom')
# ---------------------------------------------------------------- poses (px ; voir persos.py)
DOS=dict(main_D=(-1.6,4.5,14.6),main_G=(1.6,4.9,14.0),coude_D=(-1,.5,0),coude_G=(1,.5,0))
def V(*d,**k):
    o={}
    for x in d: o.update(x)
    o.update(k); return o
PO={
 # PAF : tenue militaire
 'repos':V(DOS,pied_D=(-4.0,0,0),pied_G=(4.0,0,0),buste=(-2,0,0),tete=(0,0,0)),
 'garde_a_vous':V(pied_D=(-2.05,0,0),pied_G=(2.05,0,0),main_D=(-6.2,-.2,12.1),main_G=(6.2,-.2,12.1),buste=(-3,0,0),tete=(-2,0,0)),
 'chef_avance':V(pied_D=(-2.4,-4.6,0),pied_G=(2.6,3.6,0),main_D=(-5.4,-2.2,13.6),coude_D=(-1,.6,0),main_G=(7.0,1.2,12.6),buste=(2,0,5),bassin=(0,0,8),tete=(1,0,-3)),
 'stop':V(pied_D=(-3.2,2.2,0),pied_G=(2.8,-2.6,0),main_G=(6.4,-8.2,25.2),coude_G=(.5,0,-1),main_D=(-5.4,-2.4,13.8),coude_D=(-1,.6,0),buste=(1,0,-8),tete=(1,0,4)),
 'salut':V(pied_D=(-2.1,0,0),pied_G=(2.1,0,0),main_D=(-5.9,-4.7,28.6),coude_D=(-1,.1,-.1),main_G=(6.2,-.2,12.1),buste=(-3,0,0),tete=(-1,0,0)),
 'radio':V(pied_D=(-2.6,-1.0,0),pied_G=(3.4,1.4,0),main_G=(4.0,-4.9,21.2),coude_G=(.9,0,-1),main_D=(-6.0,-1.0,13.4),coude_D=(-1,.5,0),buste=(0,0,-6),tete=(6,4,26)),
 'jumelles':V(pied_D=(-3.6,1.2,0),pied_G=(3.2,-1.6,0),main_D=(-2.9,-7.0,27.2),main_G=(2.9,-7.0,27.2),coude_D=(-1,0,-.7),coude_G=(1,0,-.7),buste=(-2,0,-18),tete=(0,0,-24)),
 'genou':V(dz=-4.2,pied_D=(-2.6,6.2,1.6),libre_D=1,genou_D=(-.1,-1,-.75),pied_G=(2.8,-5.2,0),main_G=(3.4,-5.6,13.0),main_D=(-5.4,-4.2,10.2),coude_D=(-1,.4,0),buste=(8,0,0),tete=(-2,0,16)),
 # dockers : travail
 'sac_epaule':V(pied_D=(-2.3,-3.4,0),pied_G=(2.4,3.0,0),main_D=(-12.2,-1.6,27.2),coude_D=(-1,-.2,-.6),main_G=(7.2,-2.2,13.0),buste=(3,7,0),tete=(2,8,-8)),
 'caisse_devant':V(pied_D=(-2.8,-2.2,0),pied_G=(2.8,2.6,0),main_D=(-6.6,-6.0,14.2),main_G=(6.6,-6.0,14.2),coude_D=(-.8,1,-.2),coude_G=(.8,1,-.2),buste=(-7,0,0),tete=(4,0,10)),
 'pousse':V(pied_D=(-2.4,9.4,0),pied_G=(2.5,-1.0,0),flex=.6,main_D=(-4.6,-11.4,16.6),main_G=(4.6,-11.4,16.6),coude_D=(-1,.2,-.8),coude_G=(1,.2,-.8),buste=(27,0,0),bassin=(14,0,0),tete=(8,0,14)),
 'montre':V(pied_D=(-3.2,-1.6,0),pied_G=(3.2,1.4,0),main_D=(-13.4,-5.2,24.2),coude_D=(0,0,-1),main_G=(3.6,-5.8,16.6),coude_G=(1,.4,-.6),buste=(0,0,-14),tete=(-2,0,-34)),
 'bras_croises':V(pied_D=(-3.6,.8,0),pied_G=(3.0,-1.2,0),decal=-.5,main_D=(3.0,-4.9,19.8),main_G=(-2.6,-6.3,17.2),coude_D=(-.9,.1,-1),coude_G=(.9,.1,-1),buste=(-4,-2,4),tete=(2,0,-12)),
 'assis_haut':V(dz=6.0,pied_D=(-2.8,-6.6,10.0),pied_G=(2.8,-8.6,11.0),libre_D=1,libre_G=1,main_D=(-6.8,1.4,18.6),coude_D=(-.4,1,0),main_G=(4.2,-5.2,20.6),coude_G=(1,.5,0),buste=(6,-3,6),tete=(12,0,18)),
 'assis_pensif':V(dz=6.0,pied_D=(-3.2,-7.4,10.0),pied_G=(3.2,-6.8,9.8),libre_D=1,libre_G=1,main_D=(-3.4,-6.2,18.6),main_G=(3.0,-6.4,18.6),coude_D=(-1,0,-.4),coude_G=(1,0,-.4),buste=(20,0,0),tete=(4,0,-22)),
 'adosse':V(pied_D=(-2.2,-4.0,0),pied_G=(1.0,-5.2,0),main_D=(-5.2,-2.4,13.6),main_G=(6.0,-2.6,13.4),coude_D=(-1,.6,0),coude_G=(1,.6,0),buste=(-12,0,4),bassin=(-9,0,0),tete=(6,0,-20)),
 'hanches':V(pied_D=(-3.4,.6,0),pied_G=(3.2,-1.6,0),decal=.5,main_D=(-5.6,-1.0,13.6),main_G=(5.6,-1.0,13.6),coude_D=(-1,.35,0),coude_G=(1,.35,0),buste=(-3,2,-4),tete=(-2,0,16)),
 'carnet':V(pied_D=(-2.4,1.6,0),pied_G=(3.0,-1.8,0),main_G=(2.6,-6.6,18.6),coude_G=(1,.2,-.8),main_D=(-1.0,-7.4,20.0),coude_D=(-1,.2,-.6),buste=(4,0,6),tete=(22,0,6)),
 'tire_corde':V(pied_D=(-3.4,-6.2,0),pied_G=(3.0,3.4,0),flex=.8,main_D=(-3.4,-8.0,17.6),main_G=(.6,-10.2,18.6),coude_D=(-1,.3,-.6),coude_G=(1,.3,-.6),buste=(-19,0,-6),bassin=(-8,0,0),tete=(-2,0,-6)),
 # marche : vivant
 'presente':V(pied_D=(-2.6,.4,0),pied_G=(2.8,-.6,0),main_D=(-9.4,-7.4,18.2),main_G=(8.4,-6.2,18.8),coude_D=(-.4,.6,-1),coude_G=(.4,.6,-1),buste=(5,0,0),tete=(3,-5,8)),
 'marchande':V(pied_D=(-2.6,-1.8,0),pied_G=(3.0,1.6,0),main_D=(-3.4,-10.0,20.2),coude_D=(-.6,0,-1),main_G=(5.6,-1.4,13.8),coude_G=(1,.4,0),buste=(6,0,10),tete=(2,6,-4)),
 'refuse':V(pied_D=(-2.8,1.8,0),pied_G=(2.6,-1.2,0),main_D=(-8.6,-5.0,22.6),main_G=(8.6,-5.0,22.0),coude_D=(-.4,.2,-1),coude_G=(.4,.2,-1),buste=(-7,0,0),tete=(-4,7,0)),
 'examine':V(pied_D=(-2.4,-1.6,0),pied_G=(3.0,1.6,0),main_D=(-1.8,-7.6,21.6),main_G=(2.2,-6.8,19.4),coude_D=(-1,.1,-.7),coude_G=(1,.1,-.7),buste=(5,0,0),tete=(20,0,-4)),
 'panier_tete':V(pied_D=(-2.2,-3.0,0),pied_G=(2.3,2.8,0),main_D=(-7.4,-.8,31.6),coude_D=(-1,-.3,0),main_G=(7.2,-1.6,12.8),buste=(-1,0,4),tete=(0,0,0)),
 'panier_bras':V(pied_D=(-2.2,2.6,0),pied_G=(2.4,-2.8,0),main_G=(5.8,-5.6,16.8),coude_G=(.6,1,-.4),main_D=(-6.6,-2.0,12.9),buste=(1,0,-6),tete=(3,0,-20)),
 'vieux_assis':V(dz=-4.6,pied_D=(-3.4,-6.6,0),pied_G=(3.4,-5.8,0),main_D=(-3.4,-6.4,11.4),main_G=(3.6,-6.2,11.2),coude_D=(-1,.5,.2),coude_G=(1,.5,.2),buste=(15,0,0),tete=(-4,-6,14)),
 'enfant_montre':V(pied_D=(-2.4,-1.8,0),pied_G=(2.4,2.0,0),main_D=(-7.4,-8.6,24.6),coude_D=(0,0,-1),main_G=(7.0,-.8,13.0),buste=(4,0,-8),tete=(-14,0,-14)),
 'enfant_tire':V(pied_D=(-2.4,3.4,0),pied_G=(2.6,-3.2,0),main_G=(9.4,-4.6,23.4),coude_G=(.2,.3,-1),main_D=(-7.6,2.0,13.6),buste=(5,4,8),tete=(-12,0,18)),
 'porte_pain':V(pied_D=(-2.2,-2.8,0),pied_G=(2.4,2.4,0),main_D=(-5.6,-7.2,17.2),main_G=(5.6,-7.2,17.2),coude_D=(-.8,1,-.4),coude_G=(.8,1,-.4),buste=(-4,0,0),tete=(4,0,-18)),
}
def miroir(p):
    q={}
    for k,v in p.items():
        k2=k[:-1]+{'D':'G','G':'D'}[k[-1]] if k[-2:] in('_D','_G') else k
        if isinstance(v,tuple): v=(v[0],-v[1],-v[2]) if k in('buste','tete','bassin') else (-v[0],)+v[1:]
        q[k2]=v
    return q
PO['genou_m']=miroir(PO['genou'])
VESTE='nato_sqad_leader'
def F(don,fig,pose,x,y,lacet=0,eq=(),ech=1.0,objet=None,**k): return dict(don=don,fig=fig,pose=pose,x=x,y=y,lacet=lacet,eq=eq,ech=ech,objet=objet,plus=k)
G={}
# PAF : coin symetrique de neuf, le chef un pas devant ; tenue Fracture Point (casques, gilets, jumelles de nuit)
NA=('nato_shturmovik',); SL=('beta7_slate',); NV=('beta7_nvg_slate',)
G['paf']=[F('paf','coupeur_chef','chef_avance',0,-1.15,0,('gilet:nato_sqad_leader@gilet_marine','casque:fsb_vkpo_cap@casquette_marine')),
 F('paf2','coupeur0','stop',-1.45,-.75,4,('gilet:beta7_slate','casque:beta7_slate','epaules:beta7_shoulderpads_slate')),
 F('paf2','coupeur3','radio',1.45,-.7,-4,('gilet:beta7_slate','casque:beta7_slate','sac:nato_sqad_leader_backpack')),
 F('paf','coupeur2','repos',-2.5,.35,4,('gilet:beta7_nvg_slate','casque:beta7_nvg_slate','epaules:beta7_shoulderpads_slate')),
 F('paf','coupeur0','repos',-.78,.4,0,('gilet:beta7_slate','casque:beta7_slate'),tete=(2,0,10)),
 F('paf','coupeur1','repos',.82,.4,0,('gilet:beta7_slate','casque:beta7_nvg_slate','epaules:beta7_shoulderpads_slate'),tete=(0,0,-6)),
 F('paf2','coupeur1','garde_a_vous',2.5,.35,-4,('gilet:beta7_nvg_slate','casque:beta7_slate')),
 F('paf2','coupeur_chef','genou',-2.75,-1.35,8,('gilet:beta7_slate','casque:beta7_slate')),
 F('paf2','coupeur2','genou_m',2.75,-1.35,-8,('gilet:beta7_slate','casque:beta7_slate','epaules:beta7_shoulderpads_slate'))]
DK='dockers'; D2='dockers2'
G['dock']=[F(DK,'coupeur_chef','montre',0,-1.0,6,(),objet='planchette'),
 F(DK,'coupeur2','sac_epaule',-1.75,-.75,24,(),objet='sac'),
 F(D2,'coupeur0','caisse_devant',1.5,-.35,-22,(),objet='caisse'),
 F(DK,'coupeur1','assis_haut',-3.1,1.15,14,(),siege='tonneau'),
 F(DK,'coupeur0','bras_croises',-.95,.85,0,('gilet:nato_shturmovik',)),
 F(D2,'coupeur1','carnet',.65,1.0,-10,(),objet='planchette'),
 F(D2,'coupeur_chef','pousse',3.2,.55,-62,(),objet='chariot'),
 F(D2,'coupeur3','adosse',-2.3,1.75,-8,(),appui='caisses'),
 F(D2,'coupeur2','hanches',2.45,1.85,4,('sac:sso_soldier_backpack',)),
 F(DK,'coupeur3','assis_pensif',4.6,1.95,-16,(),siege='caisse')]
M1,M2,M3='marche','marche2','marche3'
G['marche']=[F(M1,'coupeur_chef','presente',-1.05,.75,0,()),
 F(M2,'coupeur_chef','marchande',.55,.8,-4,(),objet='tomate'),
 F(M1,'coupeur1','examine',-1.85,-.95,200-360,('sac:sso_soldier_backpack',),objet='citrouille'),
 F(M2,'coupeur0','refuse',1.75,-.75,118,()),
 F(M3,'coupeur2','panier_tete',-2.9,-.55,16,(),objet='panier_tete'),
 F(M3,'coupeur0','enfant_tire',-2.28,-1.15,-30,(),.68),
 F(M3,'coupeur1','enfant_montre',.15,-.95,186,(),.66),
 F(M3,'coupeur_chef','vieux_assis',2.75,-.55,-24,(),siege='cageot'),
 F(M1,'coupeur2','panier_bras',3.2,.95,-14,('sac:nato_sqad_leader_backpack',),objet='panier'),
 F(M2,'coupeur2','porte_pain',-3.3,1.0,20,(),objet='pain'),
 F(M1,'coupeur3','hanches',2.0,1.7,-6,())]
P=ps.PX
def tenu(rig,quoi,ech):
    """Objet porte : place dans le repere du corps (rig), donc solidaire de la pose."""
    sc=bpy.context.scene; e=bpy.data.objects.new('GP_tenu',None); sc.collection.objects.link(e); e.location=rig.location; e.rotation_euler=rig.rotation_euler; k=P*ech; B=lambda n,c,s,t,**q: boite(n,[v*k for v in c],[v*k for v in s],t,e,**q); dz=rig['dz']
    if quoi=='planchette':
        bpy.context.view_layer.update(); m,_=ps.main(rig,'G'); m=e.matrix_basis.inverted()@m/k if False else (Matrix.Translation(rig.location)@rig.rotation_euler.to_matrix().to_4x4()).inverted()@m/k
        B('planchette',(m.x-.6,m.y-1.4,m.z+2.6),(6,.5,8),'spruce_planks',rot=(-38,0,0)); B('feuille',(m.x-.6,m.y-1.62,m.z+2.5),(5,.3,6.6),'#d8d2c0',rot=(-38,0,0))
    if quoi=='sac': B('sac',(-9.0,.6,27.6+dz),(7,13.5,6.6),RIZ,rot=(0,7,0))
    if quoi=='caisse': B('caisse',(0,-7.2,15.2+dz),(9.2,8,8),LEG('onion'))
    if quoi=='chariot':
        B('plateau',(0,-21,3.4),(13,18,1.2),'stripped_spruce_log')
        for x in(-5.4,5.4):
            for y in(-14,-28): B('roue',(x,y,1.4),(1.4,2.8,2.8),'#1a1a1c')
            B('montant',(x,-12.4,10.4),(1,1,14.6),'#3a3d42')
        B('barre',(0,-12.4,17.2),(12,1.2,1.2),'#3a3d42'); B('c1',(-1.2,-21.6,8.6),(9.6,9.6,9.2),CAISSE); B('c2',(2.6,-26.4,16.4),(6.4,6.4,6.4),LEG('potato')) if False else B('c2',(0,-21.8,16.2),(8,8,6),RIZ,rot=(0,0,9))
    if quoi=='tomate': B('tomate',(-3.4,-12.4,21.4),(2.6,2.6,2.6),'#a8281c')
    if quoi=='citrouille': B('citrouille',(.2,-9.6,21.2),(5,5,4.6),('pumpkin_side','pumpkin_top','pumpkin_top'))
    if quoi=='panier_tete': B('panier',(0,0,35.4+dz),(10,10,6.6),PAN); [B('fruit',(x,y,38.9+dz),(2.6,2.6,2),c) for x,y,c in((-2.4,-2,'#c8742a'),(1.4,-2.6,'#b03a20'),(2.6,1.2,'#c8742a'),(-1.2,2,'#6f8a2e'))]
    if quoi=='panier':
        B('panier',(5.4,-7.0,12.2+dz),(8,6,5.4),PAN); B('anse1',(5.4,-7.0,17.2+dz),(.8,6,.8),'stripped_spruce_log'); [B('anse',(5.4,y,15.8+dz),(.8,.8,3),'stripped_spruce_log') for y in(-9.6,-4.4)]
        B('leg',(5.0,-7.6,15.2+dz),(2.4,2.4,2),'#c8742a')
    if quoi=='pain': B('plateau',(0,-8.4,18.6+dz),(13,7,1),'spruce_planks'); [B('pain',(x,-8.4,20.2+dz),(2.8,5.6,2.2),'#b07a3c') for x in(-4.2,0,4.2)]
    return e
EX=float(__import__('os').environ.get('G2_EX','1'))          # resserre le groupe en largeur
def monter(sc,C,R,z=0.0,ox=0.0,oy=0.0,lac=0.0):
    """Place et pose tout le groupe ; renvoie {don.fig: rig}."""
    out={}; ca,sa=math.cos(math.radians(lac)),math.sin(math.radians(lac))
    W=lambda x,y,h=0.: (ox+x*ca-y*sa,oy+x*sa+y*ca,z+h)
    for f in C['figs']:
        r=R[f['don']][f['fig']]; pl=dict(f['plus']); siege=pl.pop('siege',None); ht=pl.pop('haut',0.); appui=pl.pop('appui',None); PP=V(PO[f['pose']],pl); e=f['ech']
        ps.poser(r,PP,W(f['x']*EX,f['y'],ht),lac+f['lacet'],e); L=lac+f['lacet']
        loc=lambda x,y,h: Vector(W(f['x']*EX,f['y'],ht))+Matrix.Rotation(math.radians(L),3,'Z')@Vector((x,y,0))*P*e+Vector((0,0,h*P*e))
        if siege:
            h=(12+r['dz']-2) ; t={'tonneau':TONNEAU,'caisse':CAISSE,'cageot':LEG('potato')}[siege]; s=16 if siege!='cageot' else 11
            boite('siege',loc(0,4.8 if s==16 else 1.6,h/2),(s*P,s*P,h*P*e),t,rot=(0,0,L))
        if appui: boite('appui1',loc(0,9.6,8),(.95,.95,16*P),CAISSE,rot=(0,0,L+3)); boite('appui2',loc(.6,9.8,22),(.8,.8,12*P),RIZ,rot=(0,0,L-5))
        if f['objet']: tenu(r,f['objet'],e)
        for q in f['eq']:
            t,m=q.split(':'); m,_,tx=m.partition('@'); ps.equiper(r,m,{'gilet':('bipedBody',),'casque':('bipedHead',),'epaules':('bipedRightArm','bipedLeftArm'),'sac':('bipedBody',)}[t],tex=tx or None)
        out[f['don']+'.'+f['fig']]=r; r['haut_']=ht
    for d in C.get('decor',[]): boite(d[0],W(d[1][0]*EX,*d[1][1:]),d[2],tuple(d[3]) if isinstance(d[3],(list,tuple)) else d[3],rot=(0,0,lac+d[4]),etire=d[5] if len(d)>5 else True)
    bpy.context.view_layer.update()
    for n,r in out.items(): print('GROUPE',n,'ecart sol %.3f m'%ps.sol(r,z+r['haut_']) if r['dz']<3 else 'assis',flush=True)
    return out
DECOR={'dock':[('pal1',(-3.6,2.5,.06),(1.3,1.1,.12),'spruce_planks',6),('caisse1',(-3.6,2.5,.6),(1,1,.95),CAISSE,6),('caisse2',(-3.45,2.55,1.5),(.85,.85,.8),CAISSE,-9),('riz1',(3.35,2.5,.45),(.9,.9,.9),RIZ,4),('riz2',(3.4,2.5,1.3),(.8,.8,.7),RIZ,-12),('ton1',(5.6,1.6,.5),(1,1,1),TONNEAU,12),('riz3',(-4.5,1.5,.35),(.85,.8,.7),RIZ,20)],
 'marche':[('table',(-.3,.1,.74),(3.3,.8,.08),'spruce_planks',0,False)]+[('pied%d'%i,(x,y,.35),(.1,.1,.7),'stripped_spruce_log',0) for i,(x,y) in enumerate(((-1.85,-.2),(1.25,-.2),(-1.85,.4),(1.25,.4)))]+[('et%d'%i,(x,.1,.98),(.5,.5,.4),LEG(n),a) for i,(x,n,a) in enumerate(((-1.55,'tomato',4),(-.95,'carrot',-5),(.35,'cabbage',3),(.95,'onion',-4)))]+[('melon',(-.35,.05,.94),(.32,.32,.32),('melon_side','melon_top','melon_top'),10),('sacs',(1.75,.55,.35),(.75,.7,.7),RIZ,12),('cag',(-2.35,.35,.28),(.6,.6,.55),LEG('beetroot'),-8)],
 'paf':[]}
# Verticaux 9:16 (19/12) : groupes resserres en pyramide, tout le monde entier dans le cadre
def _v(src,**ch):
    L=[]
    for f in G[src]:
        k=f['don']+'.'+f['fig']
        if k in ch_(ch): L.append(dict(f,**{a:b for a,b in ch_(ch)[k].items() if a!='plus'},plus=dict(f['plus'],**ch_(ch)[k].get('plus',{}))))
    return L
def ch_(ch): return {k.replace('__','.'):v for k,v in ch.items()}
H=lambda h,**k: dict(k,haut=h)
G['paf_v']=_v('paf',paf__coupeur_chef=dict(x=0,y=-1.2),paf2__coupeur_chef=dict(x=-1.12,y=-1.5),paf2__coupeur2=dict(x=1.12,y=-1.5),paf2__coupeur0=dict(x=-.78,y=-.45),paf2__coupeur3=dict(x=.78,y=-.45),
 paf__coupeur2=dict(x=-1.38,y=.35),paf2__coupeur1=dict(x=1.38,y=.35),paf__coupeur0=dict(x=-.46,y=1.35,plus=H(.8)),paf__coupeur1=dict(x=.46,y=1.35,plus=H(.8)))
G['dock_v']=_v('dock',dockers__coupeur_chef=dict(x=.1,y=-1.15),dockers__coupeur2=dict(x=-1.2,y=-.45),dockers2__coupeur0=dict(x=1.12,y=-.55),dockers__coupeur0=dict(x=-.5,y=.5),dockers2__coupeur1=dict(x=.55,y=.5),
 dockers2__coupeur3=dict(x=-1.45,y=.75,plus={}),dockers2__coupeur_chef=dict(x=1.45,y=.6,pose='caisse_devant',objet='caisse',lacet=-14),
 dockers__coupeur1=dict(x=-1.1,y=1.75,plus=H(.9)),dockers2__coupeur2=dict(x=.02,y=1.7,plus=H(.9)),dockers__coupeur3=dict(x=1.15,y=1.75,plus=H(.9)))
G['marche_v']=_v('marche',marche__coupeur_chef=dict(x=-.5,y=.8),marche2__coupeur_chef=dict(x=.58,y=.8),marche3__coupeur2=dict(x=-1.4,y=-.5),marche3__coupeur0=dict(x=-.98,y=-1.15),marche3__coupeur1=dict(x=.06,y=-.85),
 marche2__coupeur0=dict(x=1.42,y=.75,lacet=-10),marche3__coupeur_chef=dict(x=1.25,y=-1.0),marche__coupeur1=dict(x=-1.0,y=1.95,lacet=10,plus=H(.6)),marche__coupeur3=dict(x=.06,y=1.95,plus=H(.6)))
DECOR['paf_v']=[('bloc',(0,1.5,.4),(2.2,1.2,.8),'gray_concrete',0)]
DECOR['dock_v']=[('pf%d'%i,(x,1.95,.45),(1.1,1.1,.9),CAISSE,a) for i,(x,a) in enumerate(((-1.15,2),(0,-1),(1.15,1)))]
DECOR['marche_v']=[('table',(0,.1,.74),(2.5,.8,.08),'spruce_planks',0,False)]+[('pied%d'%i,(x,y,.35),(.1,.1,.7),'stripped_spruce_log',0) for i,(x,y) in enumerate(((-1.15,-.2),(1.15,-.2),(-1.15,.4),(1.15,.4)))]+[('et%d'%i,(x,.1,.98),(.5,.5,.4),LEG(n),a) for i,(x,n,a) in enumerate(((-.92,'tomato',4),(-.36,'carrot',-5),(.9,'onion',-4)))]+[('melon',(.3,.05,.94),(.32,.32,.32),('melon_side','melon_top','melon_top'),10)]+[('pf%d'%i,(x,2.05,.3),(1,1,.6),LEG('beetroot'),a) for i,(x,a) in enumerate(((-.95,1),(.08,-1)))]
# 21/12 PAF v3 (Mika) : Commandant Pax (tete Old Boy, tenue Hair Black) au centre un pas devant, Rayek et Kayssi a ses cotes ;
# les agents de la v2 derriere (recules), le chef v2 retire (Pax prend sa place). Trio sans equipement : visages et skins lisibles.
def _recul(L,dy,ch={}):
    o=[]
    for f in L:
        k=f['don']+'.'+f['fig']
        if k=='paf.coupeur_chef': continue
        g=dict(f,y=f['y']+dy); c=ch.get(k,{}); pl=c.get('plus')
        g.update({a:b for a,b in c.items() if a!='plus'})
        if pl is not None: g['plus']=dict(f['plus'],**pl)
        o.append(g)
    return o
TRIO=lambda xp,yp,xr,yr: [F('paf3','coupeur_chef','chef_avance',xp,yp,0,()),
 F('paf3','coupeur0','repos',-xr,yr,10,(),tete=(0,0,-4)),
 F('paf3','coupeur1','radio',xr,yr,-10,(),tete=(4,2,10))]
G['paf_pax']=TRIO(0,-1.75,1.1,-1.4)+_recul(G['paf'],.7,{'paf2.coupeur_chef':dict(x=-2.9,y=-.85),'paf2.coupeur2':dict(x=2.9,y=-.85),'paf2.coupeur0':dict(x=-1.75),'paf2.coupeur3':dict(x=1.75)})
G['paf_pax_v']=TRIO(0,-1.7,.74,-1.35)+_recul(G['paf_v'],.45,{'paf2.coupeur_chef':dict(x=-1.3,y=-1.05),'paf2.coupeur2':dict(x=1.3,y=-1.05),'paf2.coupeur0':dict(x=-1.05,y=-.2),'paf2.coupeur3':dict(x=1.05,y=-.2),
 'paf.coupeur2':dict(x=-1.26,y=1.8,plus=H(.8)),'paf2.coupeur1':dict(x=1.26,y=1.8,plus=H(.8)),'paf.coupeur0':dict(x=-.42,y=1.8),'paf.coupeur1':dict(x=.42,y=1.8)})
DECOR['paf_pax']=[]; DECOR['paf_pax_v']=[('bloc',(0,1.8,.4),(3.4,1.2,.8),'gray_concrete',0)]
# 27/12 PAF v4 (Mika) : Pax, Rayek et Kayssi inchanges (paf3b), derriere eux les 16 joueurs de l'attaque de Longoni sur des gradins. Sans arme.
PO.update({
 'detendu':V(pied_D=(-2.7,.9,0),pied_G=(2.6,-1.0,0),decal=-.4,main_D=(-6.5,-1.4,12.6),main_G=(6.3,-.4,12.3),buste=(-1,-1.5,3),bassin=(0,1,2),tete=(1,1,-3)),
 'fier':V(pied_D=(-3.3,0,0),pied_G=(3.3,-.6,0),main_D=(-6.7,-.8,12.6),main_G=(6.7,-.8,12.6),coude_D=(-.7,1,-.2),coude_G=(.7,1,-.2),buste=(-5,0,0),tete=(-1,0,0)),
 'croises':V(PO['bras_croises'],tete=(1,0,-3)),
 'poignet':V(pied_D=(-2.9,.2,0),pied_G=(2.9,-.4,0),main_D=(-.7,-4.4,12.6),main_G=(1.0,-3.8,13.2),coude_D=(-1,.5,0),coude_G=(1,.5,0),buste=(-1,0,0),tete=(1,0,2)),
})
for _k in('detendu','croises','poignet'): PO[_k+'_m']=miroir(PO[_k])
JO=dict(INozh=('paf4a','coupeur0'),Itzz=('paf4a','coupeur1'),KC=('joua','coupeur1'),Kenshin=('paf4a','coupeur3'),Ky0=('paf4b','coupeur0'),M4h=('joua','coupeur0'),Mika=('paf4b','coupeur2'),Straw=('joua','coupeur2'),
 Yadi=('paf4c','coupeur0'),Yannir=('paf4c','coupeur1'),Yuno=('paf4c','coupeur2'),Zest=('paf4c','coupeur3'),Akh=('paf4d','coupeur0'),Eniy=('rallye','coupeur_chef'),Kavel=('paf4d','coupeur2'),K37=('paf4d','coupeur3'))
def _rang(y,h,*L): return [F(*JO[n],pose,x,y+dy,-3.0*x,(),haut=h) for n,pose,x,dy in L]
def _trio(xp,yp,xr,yr): return [F('paf3','coupeur_chef','chef_avance',xp,yp,0,()),F('paf3','coupeur0','repos',-xr,yr,10,(),tete=(0,0,-4)),F('paf3','coupeur1','radio',xr,yr,-10,(),tete=(4,2,10))]
G['paf_j']=_trio(0,-1.85,1.1,-1.4)+_rang(-.7,0,('Yuno','detendu',-3.1,0),('Mika','croises',-2.12,0),('Yannir','fier',2.06,0),('KC','poignet',3.16,.12))\
 +_rang(.5,.7,('Ky0','fier',-2.8,0),('INozh','repos',-1.68,0),('Eniy','detendu_m',-.56,0),('Akh','detendu',.56,0),('Kenshin','croises_m',1.68,0),('M4h','hanches',2.8,0))\
 +_rang(1.5,1.4,('Kavel','detendu',-2.38,0),('Zest','croises',-1.38,.36),('Straw','repos',-.46,0),('Yadi','poignet_m',.46,.36),('Itzz','detendu_m',1.38,0),('K37','croises_m',2.34,.36))
G['paf_j_v']=_trio(0,-1.8,.76,-1.35)+_rang(-.75,0,('Mika','croises',-1.58,0),('Yannir','detendu_m',1.58,0))\
 +_rang(.05,.68,('Yuno','detendu',-1.76,0),('Ky0','repos',-.88,.38),('Eniy','detendu_m',0,0),('KC','poignet',.88,.38),('Kenshin','croises_m',1.76,0))\
 +_rang(1.1,1.36,('INozh','repos',-1.76,0),('Akh','detendu',-.88,.38),('Straw','repos',0,0),('M4h','poignet_m',.88,.38),('Itzz','detendu_m',1.76,0))\
 +_rang(2.15,2.04,('Kavel','detendu',-1.34,0),('Zest','croises',-.44,.38),('Yadi','repos',.44,0),('K37','poignet',1.34,.38))
DECOR['paf_j']=[('gradin1',(0,.6,.35),(6.8,1.0,.7),'gray_concrete',0,False),('gradin2',(0,1.65,.7),(5.8,1.1,1.4),'gray_concrete',0,False)]
DECOR['paf_j_v']=[('gradin1',(0,.225,.34),(4.5,1.05,.68),'gray_concrete',0,False),('gradin2',(0,1.275,.68),(4.5,1.05,1.36),'gray_concrete',0,False),('gradin3',(0,2.325,1.02),(3.7,1.05,2.04),'gray_concrete',0,False)]
def config(n): return dict(figs=G[n],decor=DECOR[n])
