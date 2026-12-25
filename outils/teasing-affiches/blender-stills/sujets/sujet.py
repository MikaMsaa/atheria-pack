# ST_PRE (19/12, nouveaux sujets) : T-rex et Gele poses en memoire dans une scene verrouillee du trailer. SU_SUJET=trex|gele
# json : ancre [x,y], cap (deg, 0 = regarde +Y), pose (image du modele), plus {cube:[rx,ry,rz]}, rel/vise [dx,dy,h] depuis l'ancre au sol, lum, neige
import random
ICI=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/sujets'
from mathutils import Matrix, Euler
SU=os.environ['SU_SUJET']; FIC={'trex':'trex_poses','gele':'wendigo'}[SU]; S={}
def prepare(sc):
    for pre in [x for x in os.environ.get('SU_RETIRER','').split(',') if x]:
        rac=[o for o in sc.objects if o.name.startswith(pre)]; fam=set(rac)|{k for o in rac for k in o.children_recursive}
        for o in fam:
            for c in list(o.users_collection): c.objects.unlink(o)
        print('SU retire',pre,len(fam),flush=True)
    with bpy.data.libraries.load(f'{ICI}/modeles/{FIC}.blend',link=False) as (a,b): b.objects=list(a.objects); noms=list(a.objects)
    O={n:o for n,o in zip(noms,b.objects)}; R=next(o for o in O.values() if o.parent is None and o.type=='EMPTY')
    for o in O.values():
        if o.name not in sc.objects: sc.collection.objects.link(o)
    poses={}; nf=22 if SU=='trex' else 1; f0=sc.frame_current
    for f in range(1,nf+1):
        sc.frame_set(f); poses[f]={n:(o.location.copy(),o.rotation_euler.copy()) for n,o in O.items() if o is not R}
    for o in O.values(): o.animation_data_clear()
    sc.frame_set(f0); P=bpy.data.objects.new('SU_porteur',None); sc.collection.objects.link(P); base=R.matrix_basis.copy(); R.parent=P; R.matrix_parent_inverse=Matrix.Identity(4); R.matrix_basis=base
    S.update(O=O,R=R,P=P,poses=poses,base=base,noms={o.name for o in O.values()})
    if SU=='trex':          # defaut du modele : rangee droite de dents et bosse du nez detachees -> rangee gauche en miroir
        for n in ('teeth','teeth.001','teeth.002','teeth.003','teeth.004','nose bump'): O[n].hide_render=True
        S['mir']=[]
        for n in ('teeth.005','teeth.006','teeth.007','teeth.008','teeth.009'):
            c=bpy.data.objects.new('SU_dent_'+n,O[n].data); sc.collection.objects.link(c); S['mir'].append((c,O[n])); S['noms'].add(c.name)
    else:          # yeux emissifs du jeu
        m=bpy.data.materials.new('SU_yeux'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes.new
        tx=N('ShaderNodeTexImage'); tx.image=bpy.data.images.load(ICI+'/modeles/tex/wendigo_yeux.png'); tx.interpolation='Closest'; em=N('ShaderNodeEmission'); em.inputs['Strength'].default_value=float(os.environ.get('SU_YEUX','12')); tr=N('ShaderNodeBsdfTransparent'); mx=N('ShaderNodeMixShader'); ou=N('ShaderNodeOutputMaterial')
        for a,b in ((tx.outputs['Color'],em.inputs['Color']),(tx.outputs['Alpha'],mx.inputs[0]),(tr.outputs[0],mx.inputs[1]),(em.outputs[0],mx.inputs[2]),(mx.outputs[0],ou.inputs['Surface'])): nt.links.new(a,b)
        m.surface_render_method='BLENDED'
        for o in [O['Head']]+list(O['Head'].children_recursive):
            if o.type!='MESH' or o.hide_render: continue
            y=bpy.data.objects.new('SU_oeil_'+o.name,o.data.copy()); sc.collection.objects.link(y); y.parent=o; y.matrix_parent_inverse=Matrix.Identity(4); y.data.materials.clear(); y.data.materials.append(m); S['noms'].add(y.name)
            c=sum((Vector(v) for v in o.bound_box),Vector())/8; y.matrix_basis=Matrix.Translation(c)@Matrix.Scale(1.012,4)@Matrix.Translation(-c)
def sol(sc,dg,x,y,h=None):
    ori=Vector((x,y,h if h is not None else 250))
    for _ in range(60):
        ok,l,n,i,o,m=sc.ray_cast(dg,ori,Vector((0,0,-1)))
        if not ok: return None
        if o.name not in S['noms'] and not any(k in o.name.replace('grass_block','') for k in ('leaves','grass','plants','fern','bush','rose','flower','SU_')): return l.z
        ori=l-Vector((0,0,.01))
def apres_frame(sc,p):
    O=S['O']
    for n,(l,r) in S['poses'][p.get('pose',1)].items(): O[n].location=l; O[n].rotation_euler=r
    for n,a in p.get('plus',{}).items(): e=O[n].rotation_euler; O[n].rotation_euler=Euler([e[i]+math.radians(a[i]) for i in range(3)],'XYZ')
    S['P'].matrix_world=Matrix.Identity(4); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    x,y=p['ancre']; zs=[sol(sc,dg,x+a,y+b,p.get('haut')) for a in (-.8,0,.8) for b in (-.8,0,.8)]; zs=sorted(z for z in zs if z is not None); z=zs[len(zs)//2]+p.get('dz',0)
    bas=min((o.matrix_world@v.co).z for o in O.values() if o.type=='MESH' and not o.hide_render for v in o.data.vertices)
    S['P'].matrix_world=Matrix.Translation((x,y,z-bas))@Matrix.Rotation(math.radians(p.get('cap',0)),4,'Z'); bpy.context.view_layer.update()
    if SU=='trex':
        J=O['Upper Jaw']; cx=sum(v[0] for v in J.bound_box)/8; M=J.matrix_world; K=M@Matrix.Translation((2*cx,0,0))@Matrix.Diagonal((-1,1,1,1))@M.inverted()
        for c,s in S['mir']: c.matrix_world=K@s.matrix_world
    A=Vector((x,y,z)); p['loc']=list(A+Vector(p['rel'])); p['cible']=list(A+Vector(p['vise'])); T=O['Head'].matrix_world@(sum((Vector(v) for v in O['Head'].bound_box),Vector())/8)
    if p.get('vise_tete'): p['cible']=list(T+Vector(p['vise_tete']))
    if p.get('nette')=='tete': p['dof']={'cible':list(T),'f':p['dof']['f']}
    for o in S.pop('tmp',[]): bpy.data.objects.remove(o)
    S['tmp']=[]
    for k,(dx,dy,h,w,col,ta) in enumerate(p.get('lum',[])):
        l=bpy.data.lights.new('SU_lum%d'%k,'AREA'); l.energy=w; l.color=col; l.size=ta; o=bpy.data.objects.new('SU_lum%d'%k,l); sc.collection.objects.link(o); o.location=A+Vector((dx,dy,h)); o.rotation_euler=(T-o.location).to_track_quat('-Z','Y').to_euler(); S['tmp'].append(o)
    L,C=Vector(p['loc']),Vector(p['cible']); gl=sol(sc,dg,L.x,L.y,L.z+.5)
    if p.get('neige'):
        n,t=p['neige'][:2]; dm=(p['neige']+[1.2])[2]; m=bpy.data.materials.get('SU_neige') or bpy.data.materials.new('SU_neige'); m.use_nodes=True; b=next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(.9,.93,1,1); b.inputs['Emission Color'].default_value=(.8,.88,1,1); b.inputs['Emission Strength'].default_value=.35
        rg=random.Random(19); q=(C-L).to_track_quat('-Z','Y').to_matrix(); V=[];F=[]; asp=18/p['lens']*1.1
        for _ in range(int(n)):
            d=rg.uniform(dm,26); c=L+q@Vector((rg.uniform(-1,1)*d*asp,rg.uniform(-1,1)*d*asp,-d)); s=t*rg.uniform(.5,1.3); i=len(V)
            if d<(T-L).length and (c-L).angle(T-L)<.45/(T-L).length: continue          # aucun flocon devant le visage
            V+= [c+q@Vector((a*s,b*s,0)) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]; F.append((i,i+1,i+2,i+3))
        me=bpy.data.meshes.new('SU_neige'); me.from_pydata(V,[],F); me.materials.append(m); o=bpy.data.objects.new('SU_neige',me); sc.collection.objects.link(o); S['tmp'].append(o)
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); vis=[]; gene={}
    for nom in (['Head','Lower Jaw','Body 1','Foot Left','Foot Right','Tail 4'] if SU=='trex' else ['Head','TorsoTop','LeftHand','RightHand','LeftLegSeg1','RightLegSeg1']):
        o=O[nom]; c=o.matrix_world@(sum((Vector(v) for v in o.bound_box),Vector())/8); u=c-L; ok,l,nn,i,ob,mm=sc.ray_cast(dg,L+u.normalized()*.3,u.normalized(),distance=u.length)
        bon=(not ok) or ob.name in S['noms'] or ob.name.startswith('SU_'); vis.append((nom,bon if bon else ob.name))
    print('SU %s sol %.2f (%s) camera %.2f m au-dessus du sol, tete %s, vis %s'%(p['id'],z,zs,L.z-gl if gl is not None else -1,[round(a,2) for a in T],vis),flush=True)
