# Fabrique un « gabarit » : un décor rendu par Blender + des emplacements où n'importe quel skin se pose ensuite sans Blender.
import bpy,json,math,os,sys,numpy as np
from mathutils import Matrix,Euler,Vector
ICI=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D=math.pi/180;U=1/16
MOD=json.load(open(ICI+'/modeles.json'))
IM=dict(infected='InfectedModel',inf_husk='InfectedHuskModel',inf_wanderer='InfectedWandererModel',inf_zombie_villager='InfectedZombieVillager',inf_witch='InfectedWitchModel',knight='KnightModel',inquisitor='InquisitorModel',stalker='StalkerModel',wendigo='WendigoModel')
C=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))   # repère du jeu -> Blender
S=None
def depart(w=1600,h=960,monde=(.02,.03,.05),force=1):
    global S;bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.render.threads_mode='AUTO'
    S.render.resolution_x,S.render.resolution_y=w,h;S.view_settings.view_transform='Raw';S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_depth='32'
    S.world=bpy.data.worlds.new('m');S.world.use_nodes=True;b=S.world.node_tree.nodes['Background'];b.inputs[0].default_value=(*monde,1);b.inputs[1].default_value=force;S.cycles.max_bounces=4
def camera(pos,vise,focale=35,flou=None):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);S.collection.objects.link(o);S.camera=o;o.location=pos;o.rotation_euler=(Vector(vise)-Vector(pos)).to_track_quat('-Z','Y').to_euler();c.lens=focale
def lampe(genre,pos,vise,w,coul=(1,1,1),taille=1):
    l=bpy.data.lights.new('l',genre);l.energy=w;l.color=coul;o=bpy.data.objects.new('l',l);S.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(vise)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    if genre=='AREA':l.size=taille
    elif genre=='SUN':l.angle=taille
    else:l.shadow_soft_size=taille
    return o
def mat_tex(img,emit=0,rug=.9,lisse=False):
    k=f'{img}|{emit}|{rug}'
    if k in bpy.data.materials:return bpy.data.materials[k]
    m=bpy.data.materials.new(k);m.use_nodes=True;n=m.node_tree;p=n.nodes['Principled BSDF'];t=n.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(img,check_existing=True) if isinstance(img,str) else img;t.interpolation='Linear' if lisse else 'Closest'
    n.links.new(t.outputs[0],p.inputs['Base Color']);n.links.new(t.outputs[1],p.inputs['Alpha']);p.inputs['Roughness'].default_value=rug
    if emit:n.links.new(t.outputs[0],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=emit
    return m
def mat(c,rug=.9,emit=0,metal=0):
    k=f'{c}{rug}{emit}{metal}'
    if k in bpy.data.materials:return bpy.data.materials[k]
    m=bpy.data.materials.new(k);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rug;p.inputs['Metallic'].default_value=metal
    if emit:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=emit
    return m
def pose(p):return Matrix.Translation(p[:3])@Euler(p[3:6],'XYZ').to_matrix().to_4x4()
def faces(c):
    x,y,z,w,h,d=c['b'];g=c.get('g',0);u,v=c['uv'];x0,x1,y0,y1,z0,z1=x-g,x+w+g,y-g,y+h+g,z-g,z+d+g
    if c.get('m'):x0,x1=x1,x0
    a,b,e,f=(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z0);a2,b2,e2,f2=(x1,y0,z1),(x1,y1,z1),(x0,y1,z1),(x0,y0,z1)
    return[((f2,a2,a,f),u+d,v,u+d+w,v+d),((e,b,b2,e2),u+d+w,v+d,u+d+2*w,v),((f2,f,e,e2),u,v+d,u+d,v+d+h),((f,a,b,e),u+d,v+d,u+d+w,v+d+h),((a,a2,b2,b),u+d+w,v+d,u+2*d+w,v+d+h),((a2,f2,e2,b2),u+2*d+w,v+d,u+2*d+2*w,v+d+h)]
def joueur_modele(slim=False):
    a=3 if slim else 4;ax=-2 if slim else -3
    q=lambda u,v,b,g=0:dict(uv=(u,v),b=b,g=g)
    P=lambda nom,x,y,c:dict(nom=nom,pose=[x,y,0,0,0,0],enf=[],cubes=c)
    return dict(nom='racine',pose=[0]*6,cubes=[],enf=[P('body',0,0,[q(16,16,[-4,0,-2,8,12,4]),q(16,32,[-4,0,-2,8,12,4],.25)]),P('head',0,0,[q(0,0,[-4,-8,-4,8,8,8]),q(32,0,[-4,-8,-4,8,8,8],.5)]),
     P('RightArm',-5,2,[q(40,16,[ax,-2,-2,a,12,4]),q(40,32,[ax,-2,-2,a,12,4],.25)]),P('LeftArm',5,2,[q(32,48,[-1,-2,-2,a,12,4]),q(48,48,[-1,-2,-2,a,12,4],.25)]),
     P('RightLeg',-1.9,12,[q(0,16,[-2,0,-2,4,12,4]),q(0,32,[-2,0,-2,4,12,4],.24)]),P('LeftLeg',1.9,12,[q(16,48,[-2,0,-2,4,12,4]),q(0,48,[-2,0,-2,4,12,4],.25)])])
def maille(nom,quads,m,tw,th):
    V=[];F=[];UV=[]
    for Q,(u0,v0,u1,v1) in quads:
        i=len(V);V+=[tuple(C@Vector(p)*U) for p in Q];F.append((i,i+1,i+2,i+3));UV+=[(u0/tw,1-v0/th),(u1/tw,1-v0/th),(u1/tw,1-v1/th),(u0/tw,1-v1/th)]
    me=bpy.data.meshes.new(nom);me.from_pydata(V,[],F);l=me.uv_layers.new()
    for i,q in enumerate(UV):l.data[i].uv=q
    me.materials.append(m);o=bpy.data.objects.new(nom,me);S.collection.objects.link(o);return o
def corps(modele,tw,th,m0,m1=None,x=0,y=0,z=0,tourne=0,roule=0,penche=0,taille=1,pos={},arme=None):
    """x : droite, y : profondeur, z : hauteur (en blocs) ; pose en degrés ; renvoie [base, dessus]"""
    R=Matrix.Translation((x/U,24-z/U,y/U))@Matrix.Rotation(tourne*D,4,'Y')@Matrix.Rotation(roule*D,4,'Z')@Matrix.Rotation(penche*D,4,'X')@Matrix.Scale(taille,4)@Matrix.Translation((0,-24,0));L=([],[])
    # le sol est à y=24 dans le repère du jeu : on remonte tout de 24 px à la fin
    def go(n,M):
        p=list(n['pose']);q=pos.get(n['nom'],())
        for i,a in enumerate(q):p[3+i]+=a*D
        M=M@pose(p)
        for i,c in enumerate(n['cubes']):
            for f in faces(c):L[1 if m1 and i==1 else 0].append(([(M@Vector(q))-Vector((0,24,0)) for q in f[0]],f[1:]))
        if arme and n['nom']==arme.get('main','RightArm'):fusil(M,**{k:v for k,v in arme.items() if k!='main'})
        for e in n['enf']:go(e,M)
    go(modele,R);return[maille('b',L[0],m0,tw,th)]+([maille('d',L[1],m1,tw,th)] if m1 else [])
def plat(M,n='ak47',long=26,prise=.6,hy=.32,ep=1.1,rx=90,ry=0,rz=0,pos=(0,10,-1)):
    im=bpy.data.images.load(f'{ICI}/a/objet/{n}.png',check_existing=True);w,h=im.size;px=np.array(im.pixels[:]).reshape(h,w,4)[::-1];k=long/w
    G=M@Matrix.Translation(pos)@Matrix.Rotation(rx*D,4,'X')@Matrix.Rotation(ry*D,4,'Y')@Matrix.Rotation(rz*D,4,'Z');P=lambda a,b,s:(G@Vector((s*ep/2,(b-hy*h)*k,(a-prise*w)*k)))-Vector((0,24,0));Q=[]
    plein=lambda a,b:0<=a<w and 0<=b<h and px[b,a,3]>.4
    for b in range(h):
        for a in range(w):
            if not plein(a,b):continue
            uv=(a+.1,b+.1,a+.9,b+.9)
            for s in(-1,1):Q.append(([P(a,b,s),P(a+1,b,s),P(a+1,b+1,s),P(a,b+1,s)],uv))
            for da,db,q in((0,-1,((a,b),(a+1,b))),(0,1,((a,b+1),(a+1,b+1))),(-1,0,((a,b),(a,b+1))),(1,0,((a+1,b),(a+1,b+1)))):
                if not plein(a+da,b+db):Q.append(([P(*q[0],-1),P(*q[1],-1),P(*q[1],1),P(*q[0],1)],uv))
    maille('arme',Q,mat_tex(f'{ICI}/a/objet/{n}.png',rug=.6),w,h)
SLOTS=[]
def joueur(slim=False,**k):
    blanc=mat((.8,.8,.8));o=corps(joueur_modele(slim),64,64,blanc,mat((.8,.8,.8001)),**k);SLOTS.append(('skin',o))
def plan_image(coins,tw=64,th=64):
    """emplacement plat (affiche, écran) : coins haut-gauche, haut-droite, bas-droite, bas-gauche, en blocs Blender"""
    me=bpy.data.meshes.new('p');me.from_pydata([Vector(c) for c in coins],[],[(0,1,2,3)]);l=me.uv_layers.new()
    for i,q in enumerate([(0,1),(1,1),(1,0),(0,0)]):l.data[i].uv=q
    me.materials.append(mat((.8,.8,.8)));o=bpy.data.objects.new('p',me);S.collection.objects.link(o);SLOTS.append(('plan',[o]))
def infecte(n,**k):t=MOD[IM[n]];corps(t['r'],*t['t'],mat_tex(f'{ICI}/a/{n}.png'),**k)
def boite(x,y,z,w,d,h,m,rot=0,rx=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z+h/2),rotation=(rx*D,0,rot*D));o=bpy.context.object;o.scale=(w,d,h);o.data.materials.append(m)
    for i,l in enumerate(o.data.uv_layers[0].data):l.uv=((0,0),(0,1),(1,1),(1,0))[i%4]
    return o
def tex_blocs(nom,base,var,n=16,graine=1,motif=None):
    p=f'{ICI}/blender/{nom}.png'
    from PIL import Image
    r=np.random.RandomState(graine);a=np.clip(np.array(base)[None,None]+r.randint(-var,var+1,(n,n,1)),0,255).astype('uint8');a=np.dstack([a,np.full((n,n),255,'uint8')])
    if motif:motif(a,r)
    Image.fromarray(a,'RGBA').save(p);return p
def sol(img,t=60,rep=60,z=0,rug=.9,x=0,y=0):
    bpy.ops.mesh.primitive_plane_add(size=t,location=(x,y,z));o=bpy.context.object;m=mat_tex(img,rug=rug);o.data.materials.append(m)
    for l in o.data.uv_layers[0].data:l.uv=(l.uv[0]*rep,l.uv[1]*rep)
    return o
def fond(img,y,l,z,emit=1):
    im=bpy.data.images.load(img,check_existing=True);h=l*im.size[1]/im.size[0]
    me=bpy.data.meshes.new('f');me.from_pydata([(-l/2,y,z),(l/2,y,z),(l/2,y,z+h),(-l/2,y,z+h)],[],[(0,1,2,3)]);u=me.uv_layers.new()
    for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]):u.data[i].uv=q
    m=bpy.data.materials.new('f');m.use_nodes=True;n=m.node_tree;n.nodes.clear();e=n.nodes.new('ShaderNodeEmission');t=n.nodes.new('ShaderNodeTexImage');t.image=im;o=n.nodes.new('ShaderNodeOutputMaterial');e.inputs[1].default_value=emit;n.links.new(t.outputs[0],e.inputs[0]);n.links.new(e.outputs[0],o.inputs[0])
    me.materials.append(m);S.collection.objects.link(bpy.data.objects.new('f',me))
def _rendu(nom,ech,net,k):
    S.cycles.samples=ech;S.cycles.use_denoising=not net;S.cycles.pixel_filter_type='BOX' if net else 'BLACKMAN_HARRIS';S.cycles.filter_width=.01 if net else 1.5;S.render.resolution_percentage=k*100
    S.render.filepath=f'/tmp/rendu_{nom}_{os.getpid()}.exr';bpy.ops.render.render(write_still=True);i=bpy.data.images.load(S.render.filepath,check_existing=False);w,h=i.size;a=np.empty(w*h*4,'f4');i.pixels.foreach_get(a);bpy.data.images.remove(i);os.remove(S.render.filepath);return a.reshape(h,w,4)[::-1]
def _uv(slot):
    m=bpy.data.materials.new('uv');m.use_nodes=True;n=m.node_tree;n.nodes.clear();e=n.nodes.new('ShaderNodeEmission');u=n.nodes.new('ShaderNodeUVMap');s=n.nodes.new('ShaderNodeSeparateXYZ');c=n.nodes.new('ShaderNodeCombineXYZ');o=n.nodes.new('ShaderNodeOutputMaterial');c.inputs[2].default_value=slot+1
    for a,b in((u.outputs[0],s.inputs[0]),(s.outputs[0],c.inputs[0]),(s.outputs[1],c.inputs[1]),(c.outputs[0],e.inputs[0]),(e.outputs[0],o.inputs[0])):n.links.new(a,b)
    return m
def gabarit(nom,ech=48,brume=None):
    ech=int(os.environ.get("ECH",ech))
    tous=[o for _,g in SLOTS for o in g];autres=[o for o in S.collection.all_objects if o.type=='MESH' and o not in tous]
    dessus=[g[1] for _,g in SLOTS if len(g)>1];base=[g[0] for _,g in SLOTS];R={}
    for o in tous:o.visible_camera=False
    if brume:
        S.view_layers[0].use_pass_mist=True
    R['fond']=_rendu('f',ech,False,1)[...,:3]
    S.render.film_transparent=True
    for o in autres:o.is_holdout=True
    for cle,vis,cache in(('base',base,dessus),('dessus',dessus,base)):
        if not vis:continue
        for o in vis:o.visible_camera=True
        for o in cache:o.visible_camera=False
        for o in cache:o.hide_render=cle=='base'
        R['lum_'+cle]=_rendu('l',ech,False,1);old=[o.data.materials[0] for o in vis];w=S.world.node_tree.nodes['Background'].inputs[1]
        for i,(_,g) in enumerate(SLOTS):
            o=g[0] if cle=='base' else (g[1] if len(g)>1 else None)
            if o:o.data.materials[0]=_uv(i)
        R['uv_'+cle]=_rendu('u',1,True,2)
        for o,m in zip(vis,old):o.data.materials[0]=m
        for o in cache:o.hide_render=False
    np.savez_compressed(f'{ICI}/gabarits/{nom}.npz',genres=[g for g,_ in SLOTS],**{k:v.astype('f2') for k,v in R.items()});SLOTS.clear();print('gabarit',nom)
# ---- vrais modèles du jeu (extrait_tout.py) ----
JEU=json.load(open(ICI+'/modeles-jeu.json'))
def etendue(modele,pos={},tourne=0,penche=0):
    P=[];R=Matrix.Rotation(tourne*D,4,'Y')@Matrix.Translation((0,24,0))@Matrix.Rotation(penche*D,4,'X')@Matrix.Translation((0,-24,0))
    def go(n,M):
        p=list(n['pose'])
        for i,a in enumerate(pos.get(n['nom'],())):p[3+i]+=a*D
        M=M@pose(p)
        for c in n['cubes']:
            x,y,z,w,h,d=c['b'];P.extend(M@Vector((x+i*w,y+j*h,z+k*d)) for i in(0,1) for j in(0,1) for k in(0,1))
        for e in n['enf']:go(e,M)
    go(modele,R);A=np.array([tuple(C@(q-Vector((0,24,0)))*U) for q in P]);return A.min(0),A.max(0)
def bete(n,x=0,y=0,z=0,taille=1,tourne=0,pos={},hmax=None,lmax=None,enfonce=0,emit=0):
    """bête du jeu posée au sol, centrée sur x,y ; hmax/lmax : réduite si elle dépasse"""
    t=JEU[n];a,b=etendue(t['r'],pos,tourne);k=taille
    if hmax:k=min(k,hmax/(b[2]-a[2]))
    if lmax:k=min(k,lmax/(b[0]-a[0]))
    corps(t['r'],*t['t'],mat_tex(f'{ICI}/a/{n}.png',emit),x=x-k*(a[0]+b[0])/2,y=y-k*(a[1]+b[1])/2,z=z-k*a[2]-enfonce,taille=k,tourne=tourne,pos=pos);return k*(b-a)
def bloc(x,y,z,cote,dessus,t=1,rot=0):
    o=boite(x,y,z,t,t,t,mat_tex(f'{ICI}/a/bloc/{cote}.png'),rot);o.data.materials.append(mat_tex(f'{ICI}/a/bloc/{dessus}.png'));l=o.data.uv_layers[0].data
    for p in o.data.polygons:
        if abs(p.normal.z)>.5:p.material_index=1
        for i in p.loop_indices:
            v=o.data.vertices[o.data.loops[i].vertex_index].co;l[i].uv=(v.x+.5,v.y+.5) if abs(p.normal.z)>.5 else ((v.x if abs(p.normal.y)>.5 else v.y)+.5,v.z+.5)
    return o
def _tacz(n):
    d=json.load(open(f'{ICI}/armes/{n}.json'))['minecraft:geometry'][0];de=d['description'];B={b['name']:b for b in d['bones']};Q=[]
    def autour(p,r):
        T=Matrix.Translation((-p[0],p[1],p[2]));return T@Euler((-r[0]*D,-r[1]*D,r[2]*D),'XYZ').to_matrix().to_4x4()@T.inverted()
    def mb(b):
        M=autour(b.get('pivot',(0,0,0)),b.get('rotation',(0,0,0)));return mb(B[b['parent']])@M if b.get('parent') in B else M
    for b in d['bones']:
        M=mb(b)
        for c in b.get('cubes',[]):
            N=M@autour(c['pivot'],c['rotation']) if c.get('rotation') else M
            (ox,oy,oz),(w,h,e)=c['origin'],c['size'];g=c.get('inflate',0);x0,x1,y0,y1,z0,z1=-ox-w-g,-ox+g,oy-g,oy+h+g,oz-g,oz+e+g;uv=c['uv']
            if isinstance(uv,list):
                u,v=uv;F=lambda a,b,c,d:dict(uv=(a,b),uv_size=(c,d));uv=dict(east=F(u,v+e,e,h),north=F(u+e,v+e,w,h),west=F(u+e+w,v+e,e,h),south=F(u+2*e+w,v+e,w,h),up=F(u+e,v,w,e),down=F(u+e+w,v+e,w,-e))
            K=dict(north=((x1,y1,z0),(x0,y1,z0),(x0,y0,z0),(x1,y0,z0)),south=((x0,y1,z1),(x1,y1,z1),(x1,y0,z1),(x0,y0,z1)),east=((x1,y1,z1),(x1,y1,z0),(x1,y0,z0),(x1,y0,z1)),west=((x0,y1,z0),(x0,y1,z1),(x0,y0,z1),(x0,y0,z0)),up=((x1,y1,z1),(x0,y1,z1),(x0,y1,z0),(x1,y1,z0)),down=((x1,y0,z0),(x0,y0,z0),(x0,y0,z1),(x1,y0,z1)))
            for f,i in uv.items():
                (a,b2),(l,m)=i['uv'],i['uv_size']
                if l and m:Q.append(([N@Vector(q) for q in K[f]],(a,b2,a+l,b2+m)))
    return Q,de['texture_width'],de['texture_height']
def fusil(M,n='ak47',long=26,prise=.6,hy=.32,ep=1.1,rx=90,ry=0,rz=0,pos=(0,10,-1)):
    if n[0]=='@':return plat(M,n[1:],long,prise,hy,ep,rx,ry,rz,pos)
    Q,tw,th=_tacz(n);A=np.array([tuple(p) for q,_ in Q for p in q]);a,b=A.min(0),A.max(0);k=long/(b[2]-a[2]);G=M@Matrix.Translation(pos)@Matrix.Rotation(rx*D,4,'X')@Matrix.Rotation(ry*D,4,'Y')@Matrix.Rotation(rz*D,4,'Z')
    yh=b[1]-hy*(b[1]-a[1]);zp=a[2]+prise*(b[2]-a[2]);xc=(a[0]+b[0])/2
    maille('arme',[([(G@Vector((-(p[0]-xc)*k,-(p[1]-yh)*k,(p[2]-zp)*k)))-Vector((0,24,0)) for p in q],uv) for q,uv in Q],mat_tex(f'{ICI}/armes/{n}-lod.png',rug=.45),tw,th)
