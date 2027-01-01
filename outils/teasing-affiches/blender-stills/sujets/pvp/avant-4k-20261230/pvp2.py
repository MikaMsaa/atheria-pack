# affiche « refonte du PvP » : 3 combattants rendus separement (fond transparent, lumieres separees) ; le montage des panneaux est dans monter.py
# args : <reglages.json> <hauteur px> <ech> <prefixe> [noms] [gros plans 0|1]
import bpy,sys,os,math,json
A=sys.argv[sys.argv.index('--')+1:]; CF=json.load(open(A[0],encoding='utf8')); HP,EC,OUT=int(A[1]),int(A[2]),os.path.abspath(A[3]); NOMS=(A[4].split(',') if len(A)>4 and A[4] else list(CF)); GP=len(A)>5 and A[5]=='1'
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import tlib; from tlib import *
tlib.DON.update(Yad=('pvpa','coupeur0'),Wah=('pvpa','coupeur1'),Kav=('pvpa','coupeur2'))
sc=bpy.context.scene; COL=sc.collection; sc.render.engine='BLENDER_EEVEE'; ev=sc.eevee; ev.taa_render_samples=EC; ev.use_shadows=True
try: ev.use_raytracing=True; ev.ray_tracing_options.resolution_scale='2'; ev.fast_gi_distance=2
except Exception as x: print(x)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; BG=w.node_tree.nodes[0]; BG.inputs[0].default_value=(1,1,1,1)
sc.view_settings.view_transform='Standard'; sc.render.film_transparent=True; sc.render.filter_size=1.1
charger(NOMS); LUM={}
def lampe(gr,pos,cible,en,ta):
    l=bpy.data.lights.new(gr,'AREA'); l.energy=en; l.size=ta; q=bpy.data.objects.new(gr,l); COL.objects.link(q); q.location=pos; q.rotation_euler=(cible-q.location).to_track_quat('-Z','Y').to_euler(); LUM.setdefault(gr,[]).append(q)
CAM={}
def nettoyer(r,q):   # languettes plates du col et antenne du gilet Ratnik qui traversent la tete penchee
    import bmesh
    for o in ps.objets(r):
        if o.get('fp')!='bipedBody' or 'ratnik_variant' not in o.name: continue
        X=r.data.bones['Torso'].matrix_local; bm=bmesh.new(); bm.from_mesh(o.data); L=[f for f in bm.faces if max((X@v.co).z for v in f.verts)>2.55 or f.index in(208,243,244) or (max((X@v.co).z for v in f.verts)>2.45 and abs((X@f.calc_center_median()).x)<.34)]; print('NETTOYE',o.name,len(L),'faces'); bmesh.ops.delete(bm,geom=L,context='FACES'); bm.to_mesh(o.data); bm.free()
def tringles(a):     # anneaux de sangle de l'AK, detaches du modele
    import bmesh
    I=a.matrix_world.inverted()
    for o in a.children_recursive:
        if o.type!='MESH': continue
        X=o.matrix_basis; bm=bmesh.new(); bm.from_mesh(o.data); L=[f for f in bm.faces if max(abs((X@v.co).y) for v in f.verts)>.045 and max((X@v.co).x for v in f.verts)<-.15]; print('TRINGLES',len(L)); bmesh.ops.delete(bm,geom=L,context='FACES'); bm.to_mesh(o.data); bm.free()
def armer2(r,q,O,nom):
    """une main : corps pose d'abord, puis l'arme calee dans la paume reelle. d = canon, h = dessus de l'arme (repere du corps), P = point de l'arme dans la paume ; sol = crosse posee au sol"""
    a_=q['arme']; dz=ps.poser(r,q['pose'],O,q['lacet']); bpy.context.view_layer.update(); U=.1; Mi=r.matrix_world.inverted()
    for S in 'DG':
        c=np.array(q['pose']['main_'+S],float)
        if q['pose'].get('repere_mains')=='buste': c=ps.rot(q['pose'].get('buste',(0,0,0)))@(c-np.array([0,0,18.]))+np.array([q['pose'].get('decal',0),0,18.+dz])
        print('MAIN',S,'voulue',np.round(c,1),'obtenue',[round(v/U,1) for v in Mi@ps.main(r,S)[0]])
    h=Mi@ps.main(r,'D')[0]/U; b=r.pose.bones['Bottom Arm.R']; f=(b.tail-b.head).normalized(); g0=h-f*q.get('recul',1.0)+Vector(q.get('dec',(0,0,0)))
    a,pts=at.importer(bpy.context.scene.collection,a_,nom=nom); g=Vector(pts['poignee']); k=16*U
    d=Vector(q['d']).normalized(); s=Vector(q['h']).cross(d).normalized(); u=d.cross(s); R=Matrix((d,s,u)).transposed(); P=list(q['P'])
    if q.get('sol') is not None: P[0]=-10.6+(g0.z-q['sol'])/d.z; print('POINT DE PRISE',P)
    T=g0*U-R@(g*k+Vector((P[0],0,P[1]))*U); W=r.matrix_world@Matrix.Translation(T)@R.to_4x4()@Matrix.Scale(k,4)
    a.parent=r; a.parent_type='BONE'; a.parent_bone='Hand.R'; bpy.context.view_layer.update(); a.matrix_world=W; bpy.context.view_layer.update()
    for c in a.children: c['figurant']=r['figurant']; c['arme']=1
    if q.get('appui'):   # penche le canon vers l'arriere jusqu'au contact avec l'epauliere
        for j in range(60):
            d2=Vector((d.x,d.y+j*.02,d.z)).normalized(); s2=Vector(q['h']).cross(d2).normalized(); u2=d2.cross(s2); R=Matrix((d2,s2,u2)).transposed(); T=g0*U-R@(g*k+Vector((P[0],0,P[1]))*U); a.matrix_world=r.matrix_world@Matrix.Translation(T)@R.to_4x4()@Matrix.Scale(k,4); bpy.context.view_layer.update()
            c_={k_:v_ for k_,v_ in croise(r).items() if k_ not in('r','r voxels')}
            if c_: print('APPUI pas',j,c_); break
    zz=[(c.matrix_world@v.co).z for c in a.children_recursive if c.type=='MESH' for v in c.data.vertices]; print('ARME',nom,'z min %.3f max %.3f'%(min(zz),max(zz)),'pieds %.3f'%ps.sol(r,0),'dz %.2f'%dz,'echelle',r.scale[0]); return a
def socle(r,O,n):   # dalle de blocs sous le tireur
    import random; rn=random.Random(5); m=bpy.data.materials.new('dalle'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.018,.02,.018,1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.9
    e=r.scale[0]*.1*4
    for X in range(-13,14):
        for Y in range(-4,5):
            if abs(X)>10 and rn.random()<.5: continue
            bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=(e*.97,e*.97,e); o.location=O+Vector((X*e,Y*e,-e/2-(0 if abs(X)<4 and Y<2 else rn.choice((0,0,.15,.3))*e))); o['figurant']=r['figurant']; o['socle']=1; o.location.z-=rn.random()*.05*e; o.name='socle_%s_%d_%d'%(n,X,Y); o.data.materials.append(m)
for i,n in enumerate(NOMS):
    q=CF[n]; r=RIG[n]; O=Vector((i*30,0,0)); eq(r,q['eq']); nettoyer(r,q); ar=armer2(r,q,O,'arme_'+n); q['arme']=='ak47' and tringles(ar); q.get('socle') and socle(r,O,n); print('CROISE',n,croise(r),flush=True)
    k=q['cam']; c=bpy.data.objects.new('cam_'+n,bpy.data.cameras.new('c')); COL.objects.link(c); c.data.lens=k['lens']; c.data.sensor_fit='VERTICAL'; c.data.sensor_height=24; c.data.clip_start=.02; c.data.shift_y=k.get('shift',-.2)
    c.location=O+Vector(k['loc']); c.rotation_euler=((O+Vector(k['cib'])-c.location).to_track_quat('-Z','Y')@__import__('mathutils').Quaternion((0,0,1),math.radians(k.get('roll',0)))).to_euler(); CAM[n]=c
    T=O+Vector((0,0,1.45))
    for g,L in q['lum'].items():
        for p,en,ta in L: lampe(g,O+Vector(p),T,en,ta)
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as w2c
R=sc.render; R.image_settings.file_format='PNG'; R.image_settings.color_mode='RGBA'; R.image_settings.color_depth='16'
BASE={o:o.hide_render for o in bpy.data.objects}
def rendre(f,**k): R.filepath=f; bpy.ops.render.render(write_still=True)
INFO={}; TRA={}
for n in NOMS:
    r=RIG[n]; c=CAM[n]; sc.camera=c; R.resolution_y=HP; R.resolution_x=int(HP*CF[n]['cam']['asp']); mes={o for o in ps.objets(r) if 'boneshape' not in o.name}
    for o in bpy.data.objects:
        if o.type=='MESH': o.hide_render=BASE.get(o,False) or o not in mes
    i=NOMS.index(n)
    h=w2c(sc,c,r.matrix_world@r.pose.bones['Head'].tail); hb=w2c(sc,c,r.matrix_world@r.pose.bones['Head'].head); B=[w2c(sc,c,o.matrix_world@Vector(v)) for o in mes if o.get('arme') for v in o.bound_box]
    INFO[n]=dict(tete=(h.x,1-h.y),cou=(hb.x,1-hb.y),arme=[min(b.x for b in B),1-max(b.y for b in B),max(b.x for b in B),1-min(b.y for b in B)]); print('CADRE',n,INFO[n])
    def groupe(g):
        for gg,L in LUM.items():
            for q in L: q.hide_render=(gg!=g) or abs(q.location.x-i*30)>14
        BG.inputs[1].default_value=1.0 if g=='amb' else 0.0
    if n=='Wah' and os.environ.get('SONDE'):
        from bpy_extras.object_utils import world_to_camera_view
        dg=bpy.context.evaluated_depsgraph_get(); fr=c.data.view_frame(scene=sc); H_={}
        for o in mes:
            o.hide_viewport=o.hide_render
        bpy.context.view_layer.update(); x0,x1=min(v.x for v in fr),max(v.x for v in fr); y0,y1=min(v.y for v in fr),max(v.y for v in fr)
        for iy in range(300):
            for ix in range(300):
                u,v=.34+.32*ix/300,.36+.16*iy/300; d=Vector((x0+(x1-x0)*u,y1-(y1-y0)*v,fr[0].z)); d=(c.matrix_world.to_3x3()@d).normalized(); ok,l,nn,fi,ob,_m=sc.ray_cast(dg,c.location,d)
                if ok: H_.setdefault((ob.name,fi),[0,u,v]); H_[(ob.name,fi)][0]+=1
        for k_,v_ in sorted(H_.items(),key=lambda t:t[1][0]):
            if v_[0]<400 and not k_[0].startswith('arme'): print('SONDE',k_,v_[0],round(v_[1],3),round(v_[2],3))
    for g in('cle','rim','bas','amb'): groupe(g); rendre(f'{OUT}_{n}_{g}.png')
    # passe de traits : normale + teinte par objet, sans lumiere -> contours interieurs
    AL=[]
    for o in mes:
        if o.type!='MESH' or o.hide_render: continue
        for sl in o.material_slots: AL.append((sl,sl.material))
    for sl,m in AL:
        if m is None: continue
        t=TRA.get(m.name)
        if t is None:
            t=m.copy(); TRA[m.name]=t; nt=t.node_tree; b=next((q for q in nt.nodes if q.type=='BSDF_PRINCIPLED'),None); so=next((q for q in nt.nodes if q.type=='OUTPUT_MATERIAL' and q.is_active_output),None)
            if so is None: print('TRAIT sans sortie',m.name); continue
            g=nt.nodes.new('ShaderNodeNewGeometry'); v=nt.nodes.new('ShaderNodeVectorMath'); v.operation='MULTIPLY_ADD'; v.inputs[1].default_value=(.4,.4,.4); v.inputs[2].default_value=(.5,.5,.5); em=nt.nodes.new('ShaderNodeEmission'); nt.links.new(g.outputs['True Normal'],v.inputs[0]); nt.links.new(v.outputs[0],em.inputs['Color'])
            al=b.inputs['Alpha'] if b else None; mx=nt.nodes.new('ShaderNodeMixShader'); tr=nt.nodes.new('ShaderNodeBsdfTransparent'); mx.inputs[0].default_value=al.default_value if al else 1.
            if al and al.links: nt.links.new(al.links[0].from_socket,mx.inputs[0])
            nt.links.new(tr.outputs[0],mx.inputs[1]); nt.links.new(em.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],so.inputs['Surface'])
        sl.material=t
    groupe('rien'); rendre(f'{OUT}_{n}_trait.png')
    # masque de l'arme visible (blanc) devant le reste (noir)
    if 'PLAT' not in globals():
        PLAT={}
        for v_ in(0,1):
            t=bpy.data.materials.new('plat%d'%v_); t.use_nodes=True; nt=t.node_tree; nt.nodes.clear(); em=nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value=(v_,v_,v_,1); so=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0],so.inputs['Surface']); PLAT[v_]=t
    for o in mes:
        if o.type=='MESH' and not o.hide_render:
            for sl in o.material_slots: sl.material=PLAT[1 if o.get('arme') else 0]
    rendre(f'{OUT}_{n}_masque.png')
    for sl,m in AL: sl.material=m
    if GP:
        for g,L in LUM.items():
            for q in L: q.hide_render=abs(q.location.x-i*30)>14 or g=='bas'
        BG.inputs[1].default_value=.35; a,b,c1,d1=INFO[n]['arme']; X0,X1,Y0,Y1=max(0,a-.05),min(1,c1+.05),max(0,1-d1-.05),min(1,1-b+.05)
        R.use_border=R.use_crop_to_border=True; R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=X0,X1,Y0,Y1; p=R.resolution_percentage; R.resolution_percentage=min(300,int(100*1300/((X1-X0)*R.resolution_x))); rendre(f'{OUT}_{n}_arme.png'); R.resolution_percentage=p; R.use_border=False
        # deuxieme angle, de l'autre cote, pour verifier les mains
        c2=bpy.data.objects.new('ctl',bpy.data.cameras.new('ctl')); COL.objects.link(c2); O=Vector((i*30,0,0))
        for j,(an,h_) in enumerate(((10,1.5),(70,1.7),(-60,1.6))):
            t=math.radians(an); c2.location=O+Vector((math.sin(t)*3.2,-math.cos(t)*3.2,h_)); c2.data.lens=36; c2.rotation_euler=(O+Vector((0,0,1.0))-c2.location).to_track_quat('-Z','Y').to_euler(); sc.camera=c2; rx=R.resolution_x; ry=R.resolution_y; R.resolution_x=R.resolution_y=700; rendre(f'{OUT}_{n}_ctl{j}.png'); R.resolution_x,R.resolution_y=rx,ry
json.dump(INFO,open(OUT+'_info.json','w')); print('FINI',flush=True)
