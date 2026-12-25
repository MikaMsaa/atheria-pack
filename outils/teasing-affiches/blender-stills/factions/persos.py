# Personnages poses a la main (poses fixes) a partir des rigs BPS des donneurs C40_fac_* : charge, pose (IK bras/jambes), equipe (Fracture Point), pose au sol.
# Repere du corps en px (1 px = 1/16 de bloc) : face -Y, sa droite -X, haut +Z, racine aux pieds. Angles en degres.
import bpy, json, os, sys, math, numpy as np
from mathutils import Vector, Matrix
T='C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer'; ICI=os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0,T+'/scripts')
import rig_bendy as rb, rig_pro as rp, arme_tacz as at
PX=0.05625
rx=lambda a: np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]])
ry=lambda a: np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]])
rz=lambda a: np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]])
def rot(pryaw):  # (penche avant, roulis vers sa gauche, lacet vers sa gauche)
    p,r,y=[math.radians(x) for x in (list(pryaw)+[0,0,0])[:3]]; return rz(y)@ry(r)@rx(p)
def charger(sc,don,figs):
    """{fig: rig} ; objets renommes <don>.<fig>... ; armes et sangles laissees de cote."""
    don=dict(x.split('=') for x in os.environ.get('FAC_DON_MAP','').split(',') if '=' in x).get(don,don)  # 23/12 : ex. paf3=paf3b
    f=T+'/style/brouillon/cache/C40_fac_%s.blend'%don
    with bpy.data.libraries.load(f,link=False) as (s,d): d.objects=[n for n in s.objects if any(n.startswith(q+'_') for q in figs)]
    out={}
    for o in d.objects:
        if o is None: continue
        q=next(q for q in figs if o.name.startswith(q+'_'))
        if any(k in o.name for k in ('ak_','dos_','main_','sangle','gilet')): continue
        sc.collection.objects.link(o); o['figurant']=don+'.'+q
        if o.type=='ARMATURE': out[q]=o
    return out
def objets(rig): return [o for o in bpy.data.objects if o.get('figurant')==rig['figurant']]
def ik(a,c,pole,la,lb):
    h,b=__import__('poses_cles').ik_bras(np.array(a,float),np.array(c,float),np.array(pole,float),la,lb); return h,b
def poser(rig,P,pos=(0,0,0),lacet=0.0,ech=1.0):
    """P : buste, tete, bassin = (avant, roulis, lacet) ; pied_D/G = (x,y,z) ; main_D/G = (x,y,z) ; coude_D/G, genou_D/G = direction ; dz = hauteur bassin imposee (px)."""
    Rb,Rt,Rh=rot(P.get('bassin',(0,0,0))),rot(P.get('buste',(0,0,0))),rot(P.get('tete',(0,0,0)))
    sx=P.get('decal',0.0)          # bassin decale (transfert de poids), px
    pied={'D':np.array(P.get('pied_D',(-2.3,0,0)),float),'G':np.array(P.get('pied_G',(2.3,0,0)),float)}
    han={S:Rb@np.array([x,0,-4.0])+np.array([0,0,16.0]) for S,x in (('D',-2.0),('G',2.0))}; dz=P.get('dz')
    corr={'D':0.0,'G':0.0}; R={'bassin':Rb[None],'poitrine':Rt[None],'tete':Rh[None]}
    for it in range(12):
        if P.get('dz') is None:
            dz=min(pied[S][2]+corr[S]+math.sqrt(max(11.97**2-(han[S][0]+sx-pied[S][0])**2-(han[S][1]-pied[S][1])**2,1))-han[S][2] for S in 'DG'); dz=min(dz,0.0)-P.get('flex',0.0)
        for S in 'DG':
            h=han[S]+np.array([sx,0,dz]); c=pied[S]+np.array([0,0,corr[S]])
            u,l=ik(h,c,P.get('genou_'+S,((-.15 if S=='D' else .15),-1,0)),6.0,6.0)
            R['jambe%s_haut'%S],R['jambe%s_bas'%S],_=rb._chaine(u,l,Rb[:,0][None],1,math.radians(125))
            genou=h+R['jambe%s_haut'%S][0]@np.array([0,0,-6.0]); bas=min((genou+R['jambe%s_bas'%S][0]@np.array([a,b,-6.0]))[2] for a in (-2,2) for b in (-2,2))
            if not P.get('libre_'+S): corr[S]+=pied[S][2]-bas
    ep={}
    for S,x in (('D',-6.0),('G',6.0)):
        ep[S]=Rt@np.array([x,0,4.0])+np.array([sx,0,18.0+dz]); c=np.array(P.get('main_'+S,(x*1.08,-.6,12.2+dz)),float)
        if P.get('repere_mains')=='buste': c=Rt@(c-np.array([0,0,18.0]))+np.array([sx,0,18.0+dz])
        u,l=ik(ep[S],c,P.get('coude_'+S,((-.35 if S=='D' else .35),1,-.2)),4.0,6.0)
        R['bras%s_haut'%S],R['bras%s_bas'%S],_=rb._chaine(u,l,Rt[:,0][None],-1,math.radians(135))
    for o in [rig]:
        if o.animation_data: o.animation_data.action=None
    for b in rig.pose.bones:
        if b.name in rp.CONFIGS['bps']['carte'] or b.name in ('Root','Hand.R','Hand.L','body bend','body bend tail','body bend head'): b.matrix_basis=Matrix.Identity(4)
    rig.animation_data_create(); rp.appliquer(rig,R,np.array([dz]))
    if sx:
        M=np.array(rig.data.bones['Pelvis'].matrix_local.to_3x3()); v=M.T@np.array([sx*.1,0,dz*.1]); rp.mc.key_curves(rig,'pose.bones["Pelvis"].location',v[None])
    rig.rotation_mode='XYZ'; e=ech*PX*10/0.625; rig.scale=(e,e,e); rig.rotation_euler=(0,0,math.radians(lacet)); rig.location=pos
    rig['dz']=dz; return dz
def main(rig,S):
    """Centre de la paume dans le monde + matrice de l'avant-bras."""
    b=rig.pose.bones['Bottom Arm.'+('R' if S=='D' else 'L')]; M=rig.matrix_world@b.matrix; L=b.bone.length
    h=rig.pose.bones['Hand.'+('R' if S=='D' else 'L')]; return rig.matrix_world@h.head, M
def _rotb(r):
    """Rotation Bedrock d'un cube ou d'un os, ordre verifie sur les casques (essais/rot.py) : X puis Y puis Z."""
    from mathutils import Euler
    return Euler((math.radians(-r[0]),math.radians(-r[1]),math.radians(r[2])),'XYZ').to_matrix().to_4x4() if r else Matrix.Identity(4)
def _mos(bones,nom):
    M=Matrix.Identity(4); ch=[]; b=bones.get(nom)
    while b is not None: ch.append(b); b=bones.get(b.get('parent'))
    for b in reversed(ch):
        if b.get('rotation'): M=M@at._autour(at._bb(b.get('pivot',[0,0,0])),_rotb(b['rotation']))
    return M
OSB={'bipedHead':'Head','bipedBody':'Torso','bipedRightArm':'Top Arm.R','bipedLeftArm':'Top Arm.L','bipedRightLeg':'Top Leg.R','bipedLeftLeg':'Top Leg.L'}
BOITE={'bipedHead':((0,0,28),),'bipedBody':((0,0,18),),'bipedRightArm':((-6,0,22),),'bipedLeftArm':((6,0,22),),'bipedRightLeg':((-2,0,9),),'bipedLeftLeg':((2,0,9),)}
def equiper(rig,modele,parties=('bipedHead','bipedBody'),tex=None,gonfle=1.0,sans=(),decal=(0,0,0),boite=False):
    """Vrai modele Fracture Point (geo.json + texture du jar), partie par partie, colle a l'os correspondant."""
    geo=json.load(open('%s/armures/%s.geo.json'%(ICI,modele),encoding='utf-8'))['minecraft:geometry'][0]; W,H=geo['description']['texture_width'],geo['description']['texture_height']
    bones=at._bones(geo); sc=bpy.context.scene; res=[]
    img=bpy.data.images.load('%s/armures/%s.png'%(ICI,tex or modele),check_existing=True); nm='FP_'+(tex or modele)
    mat=bpy.data.materials.get(nm)
    if mat is None:
        mat=bpy.data.materials.new(nm); mat.use_nodes=True; nt=mat.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=img; t.interpolation='Closest'
        bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); nt.links.new(t.outputs['Color'],bs.inputs['Base Color']); nt.links.new(t.outputs['Alpha'],bs.inputs['Alpha']); bs.inputs['Roughness'].default_value=.85
    for part in parties:
        V,F,UV=[],[],[]; ctr=Vector(BOITE[part][0])
        for bn,b in bones.items():
            ch=[]; x=b
            while x is not None: ch.append(x['name']); x=bones.get(x.get('parent'))
            if part not in ch or any(s in c for s in sans for c in ch): continue
            Mb=_mos(bones,bn)
            for c in b.get('cubes',[]):
                uv=c.get('uv',{}); o,s=c['origin'],c['size']; inf=c.get('inflate',0.0)
                if isinstance(uv,list):
                    if not boite: continue
                    u,v=uv; w,h,d=[math.floor(k) for k in s]
                    uv={'north':dict(uv=[u+d,v+d],uv_size=[w,h]),'south':dict(uv=[u+2*d+w,v+d],uv_size=[w,h]),'east':dict(uv=[u,v+d],uv_size=[d,h]),'west':dict(uv=[u+d+w,v+d],uv_size=[d,h]),'up':dict(uv=[u+d,v],uv_size=[w,d]),'down':dict(uv=[u+d+w,v+d],uv_size=[w,-d])}
                a=Vector((-(o[0]+s[0]),o[1],o[2]))-Vector((inf,)*3); bb=Vector((-o[0],o[1]+s[1],o[2]+s[2]))+Vector((inf,)*3)
                M=Mb@(at._autour(at._bb(c.get('pivot',[0,0,0])),_rotb(c.get('rotation'))) if c.get('rotation') else Matrix.Identity(4))
                for fn,f in uv.items():
                    if fn not in at.FACES or 'uv' not in f: continue
                    u,v=f['uv']; du,dv=f.get('uv_size',[0,0])
                    if du==0 and dv==0: continue
                    i0=len(V)
                    for p in at.FACES[fn](a,bb):
                        q=M@Vector(p); q=Vector((-q.x,q.z,q.y)); V.append(ctr+(q-ctr)*gonfle+Vector(decal))
                    F.append((i0,i0+1,i0+2,i0+3)); UV.append([(u/W,1-v/H),((u+du)/W,1-v/H),((u+du)/W,1-(v+dv)/H),(u/W,1-(v+dv)/H)])
        if not F: print('EQUIPE vide',modele,part); continue
        nom='%s_FP_%s_%s'%(rig['figurant'],modele,part); me=bpy.data.meshes.new(nom); B=rig.data.bones[OSB[part]]
        Mi=B.matrix_local.inverted(); me.from_pydata([tuple(Mi@(v*.1)) for v in V],[],F); lay=me.uv_layers.new()
        for fi,po in enumerate(me.polygons):
            for k,li in enumerate(po.loop_indices): lay.data[li].uv=UV[fi][k]
        me.materials.append(mat); me.update(); ob=bpy.data.objects.new(nom,me); sc.collection.objects.link(ob); ob['figurant']=rig['figurant']; ob['fp']=part
        ob.parent=rig; ob.parent_type='BONE'; ob.parent_bone=B.name; ob.matrix_parent_inverse=Matrix.Translation((0,-B.length,0)); res.append(ob)
    if 'bipedHead' in parties:
        for o in objets(rig):
            if 'layer head' in o.name and 'fp' not in o: o.hide_render=o.hide_viewport=True
    return res
def sol(rig,z):
    """Ecart (m) entre le point le plus bas des jambes et le sol z."""
    dg=bpy.context.evaluated_depsgraph_get(); m=9
    for o in objets(rig):
        if 'mesh leg' in o.name and 'fp' not in o:
            e=o.evaluated_get(dg); me=e.to_mesh()
            if me.vertices: m=min(m,min((e.matrix_world@v.co).z for v in me.vertices))
            e.to_mesh_clear()
    return m-z
