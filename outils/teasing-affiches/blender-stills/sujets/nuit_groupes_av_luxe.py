# groupes de nuit : brasero des habitants (nuitA, nuitA_v), rallye (rallye)
F=sg.F; M1,M2,M3,DK='marche','marche2','marche3','dockers'; V=sg.V
sg.PO['chauffe']=V(pied_D=(-2.8,.8,0),pied_G=(2.8,-1.0,0),main_D=(-3.0,-8.6,17.6),main_G=(3.0,-8.8,17.2),coude_D=(-1,.4,-.5),coude_G=(1,.4,-.5),buste=(7,0,0),tete=(10,0,0))
sg.PO['volant']=V(sg.PO['vieux_assis'],buste=(2,0,0),main_D=(-3.0,-7.4,13.6),main_G=(3.0,-7.4,13.6),tete=(2,0,0))
sg.PO['drapeau']=V(pied_D=(-3.2,-1.6,0),pied_G=(3.0,1.6,0),main_D=(-9.0,-1.6,32.6),coude_D=(-1,0,0),main_G=(6.4,-1.0,13.4),coude_G=(1,.4,0),buste=(-2,-4,0),tete=(-4,0,0))
sg.PO['acclame']=V(pied_D=(-2.8,-1,0),pied_G=(2.8,1,0),main_D=(-7.0,-3.0,33.0),main_G=(7.0,-3.0,32.0),coude_D=(-1,0,0),coude_G=(1,0,0),buste=(-4,0,0),tete=(-6,0,0))
sg.G['nuitA']=[F(M1,'coupeur_chef','chauffe',-1.15,.35,38),F(M2,'coupeur_chef','chauffe',-.35,1.1,10,tete=(8,0,0)),F(DK,'coupeur_chef','bras_croises',.75,1.15,-22),F(M3,'coupeur_chef','vieux_assis',1.55,.1,-44,(),siege='cageot'),
 F(M3,'coupeur1','chauffe',-1.95,-.35,66,(),.66),F(M1,'coupeur2','panier_bras',2.9,1.9,-24,(),objet='panier'),F(DK,'coupeur2','hanches',-2.7,1.6,24),F(M2,'coupeur2','porte_pain',-1.5,3.2,8,(),objet='pain')]
sg.G['nuitA_v']=[F(M1,'coupeur_chef','chauffe',-.95,.25,40),F(M2,'coupeur_chef','chauffe',-.42,1.25,10,haut=.0),F(DK,'coupeur_chef','bras_croises',.5,1.35,-18),F(M3,'coupeur_chef','vieux_assis',1.1,.05,-44,(),siege='cageot'),F(M3,'coupeur1','chauffe',-.95,-.75,70,(),.66)]
BR=[('bras1',(0,0,.28),(.62,.62,.5),'#24211f',0),('bras2',(0,0,.56),(.7,.7,.08),'#3a2c22',0)]
sg.DECOR['nuitA']=sg.DECOR['nuitA_v']=BR+[('cs1',(-3.5,2.6,.45),(.9,.9,.9),sg.CAISSE,8),('ton',(3.7,2.7,.5),(.95,.95,.95),sg.TONNEAU,0)]
# rallye : centre (2.4,-13) ; voitures de front face a la camera, ligne a damier, public sur les trottoirs
sg.G['rallye']=[F(M2,'coupeur_chef','drapeau',.35,-2.6,14),
 F(M1,'coupeur_chef','acclame',-7.0,-1.6,40),F(M3,'coupeur2','hanches',-7.2,-.2,48),F(M3,'coupeur0','acclame',-6.6,-2.9,52,(),.68),F(DK,'coupeur0','bras_croises',-7.4,1.3,40),F(DK,'coupeur1','acclame',-7.9,-2.5,44),
 F(M2,'coupeur2','hanches',7.3,-1.2,-44),F(DK,'coupeur2','acclame',7.1,.3,-40),F(DK,'coupeur_chef','acclame',7.8,1.6,-36),F(M3,'coupeur_chef','hanches',7.5,-2.6,-52)]
sg.DECOR['rallye']=[('dam%d_%d'%(i,j),(-5.75+.5*i,-3.6+.5*j,.012),(.5,.5,.024),'white_concrete' if (i+j)%2 else 'black_concrete',0) for i in range(24) for j in range(3)]
def flamme(x,y,z,t=.8):
    im=bpy.data.images.load(sg.TX+'minecraft/campfire_fire.png',check_existing=True); m=bpy.data.materials.get('NU_feu')
    if not m:
        m=bpy.data.materials.new('NU_feu'); m.use_nodes=True; nt=m.node_tree; b=next(q for q in nt.nodes if q.type=='BSDF_PRINCIPLED'); q=nt.nodes.new('ShaderNodeTexImage'); q.image=im; q.interpolation='Closest'
        nt.links.new(q.outputs[0],b.inputs['Base Color']); nt.links.new(q.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=3; nt.links.new(q.outputs[1],b.inputs['Alpha']); m.surface_render_method='DITHERED'
    h=im.size[0]/im.size[1]; L=[]
    for a in(45,135):
        me=bpy.data.meshes.new('NU_feu'); me.from_pydata([(-t/2,0,0),(t/2,0,0),(t/2,0,t),(-t/2,0,t)],[],[(0,1,2,3)]); uv=me.uv_layers.new(); me.materials.append(m)
        for li,u in zip(range(4),((0,1-h),(1,1-h),(1,1),(0,1))): uv.data[li].uv=u
        o=bpy.data.objects.new('NU_feu',me); bpy.context.scene.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(0,0,math.radians(a)); L.append(o)
    return L
def drapeau(rig):
    m,_=ps.main(rig,'D'); L=[sg.boite('hampe',(m.x,m.y-.03,m.z+.25),(.05,.05,1.3),'stripped_spruce_log')]
    for i in range(6):
        for j in range(4): L.append(sg.boite('dr%d%d'%(i,j),(m.x-.1-.14*i,m.y-.03+.03*math.sin(i*1.1),m.z+.86-.14*j),(.14,.03,.14),'white_concrete' if (i+j)%2 else 'black_concrete'))
    return L
if not hasattr(sg,'_m0'): sg._m0=sg.monter
def monter(sc,C,R,z=0.,ox=0.,oy=0.,lac=0.):
    out=sg._m0(sc,C,R,z=z,ox=ox,oy=oy,lac=lac); g=os.environ['G2_GROUPE']
    if 'nuitA' in g: flamme(ox,oy,z+.5,.85); lampe('feu','POINT',(ox,oy,z+1.05),300,(1,.5,.18),.25)
    if 'rallye' in g: drapeau(out[M2+'.coupeur_chef'])
    return out
sg.monter=monter
_DEG=dict(nuitA='-4.2,5,11,27',nuitA_v='-4.2,5,11,27',rallye='-5,10,-27,-3.2')
if '_deg0' not in globals(): _deg0=degager2
def degager2(sc): os.environ['FAC_DEGAGER']=_DEG.get(os.environ['G2_GROUPE'],''); _deg0(sc)
# entree du district, la nuit : un garde PAF arrete un pick-up, des habitants rentrent (centre (2.4,-7))
NV2=('gilet:beta7_slate','casque:beta7_slate')
sg.G['nuitB']=[F('paf2','coupeur0','stop',-.75,-.9,-14,NV2),F('paf2','coupeur3','radio',-4.6,.2,26,('gilet:beta7_slate','casque:beta7_slate','sac:nato_sqad_leader_backpack')),F(M1,'coupeur2','panier_bras',1.55,-3.4,168,(),objet='panier'),F(M3,'coupeur1','hanches',.85,-3.2,186,(),.66),
 F(DK,'coupeur2','hanches',2.2,.6,-40),F(M1,'coupeur_chef','presente',1.0,1.2,34)]
sg.DECOR['nuitB']=[]; _DEG['nuitB']='-6,10,-27,-1.5'
