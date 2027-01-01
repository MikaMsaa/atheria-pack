# affiche « tournoi d'Angellow » : vraie arene (atheria_arene), 3 heros + combattants, prises calculees. args : <format h|v> <largeur> <ech> <sortie> [gros plans 0|1]
import bpy,sys,os,math,json,random
A=sys.argv[sys.argv.index('--')+1:]; FMT,LX,EC,OUT=A[0],int(A[1]),int(A[2]),A[3]; GP=len(A)>4 and A[4]=='1'
D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D)
bpy.ops.wm.open_mainfile(filepath=D+'/arene.blend'); bpy.context.preferences.view.use_translate_new_dataname=False
from tlib import *
import scene_groupe as sg
from persoT import QUI
from mise import MISE
R0='C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/'; sys.path.insert(0,R0+'trailer/vfx')
sc=bpy.context.scene; COL=sc.collection; M=MISE[FMT]; rg=random.Random(5); coupe(); bpy.context.view_layer.update()
CX,CY,Z0,CAP=M['lieu']; _a=math.radians(CAP); FX,FY=math.cos(_a),math.sin(_a); LAC0=CAP-90; YC=M['cam']['loc'][1]
def W(x,y,h=0.): y-=YC; return Vector((CX+x*FY+y*FX,CY-x*FX+y*FY,Z0+h))
# ville remontee (choix de cadrage) + socle
import numpy as np
def bouger():
    dz=M.get('ville_dz',0); O=W(0,0)
    for o in bpy.data.objects:
        if not o.name.startswith('decor_'): continue
        me=o.data; n=len(me.vertices); co=np.empty(n*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); v=(np.abs(co[:,0]-.0)<65.6)&(np.abs(co[:,1]+.0)<65.6); co[v,2]+=dz; me.vertices.foreach_set('co',co.ravel()); me.update()
        if any(k in o.name for k in('short_grass','fern','bush','tall_grass')) :
            d=np.hypot(co[:,0]-O.x,co[:,1]-O.y)<M.get('fauche',11)
            if d.any():
                import bmesh
                bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[bm.verts[i] for i in np.where(d)[0]],context='VERTS'); bm.to_mesh(me); bm.free()
bouger()
for m in bpy.data.materials:
    if m.node_tree:
        for n in m.node_tree.nodes:
            if n.type=='MIX_RGB' and n.blend_type=='MULTIPLY': n.inputs[2].default_value=(.18,.34,.05,1) if 'leaves' in m.name else (.283,.509,.10,1)
print('TEINTES',[m.name for m in bpy.data.materials if m.node_tree and any(n.type=='MIX_RGB' for n in m.node_tree.nodes)])
_dg=bpy.context.evaluated_depsgraph_get(); SOL={}
def solz(x,y):
    p=W(x,y); k=(round(p.x,2),round(p.y,2))
    if k in SOL: return SOL[k]
    o=Vector((p.x,p.y,80))
    for _ in range(40):
        ok,l,n,i,ob,m=sc.ray_cast(_dg,o,Vector((0,0,-1)))
        if not ok: SOL[k]=0; return 0
        if ob.name.startswith('decor_') and any(s in ob.name for s in('grass_block','dirt','sand','stone','concrete','mud','gravel')): SOL[k]=l.z-Z0; return l.z-Z0
        o=l-Vector((0,0,.01))
for y in range(-2,34,3): print('SOLS',y,[None if solz(x,y) is None else int(round(solz(x,y))) for x in range(-15,19,2)])
def combler():
    # la scene de jeu est mise a plat : les marches d'un ou deux blocs sous les personnages sont remplies de blocs d'herbe
    global _dg
    T={}
    for i in range(-14,19):
        for j in range(-8,14):
            x,y=i*.5,j*.5; p=W(x,y); k=(math.floor(p.x),math.floor(p.y))
            if k in T or not(-4.2<x<M.get('plat_x',3.6) and -4.2<y<3.4): continue
            q=Vector((k[0]+.5,k[1]+.5,0))-W(0,0); u,v=q.dot(W(1,0)-W(0,0)),q.dot(W(0,1)-W(0,0)); z=solz(u,v); T[k]=int(round(z)) if z is not None else 0
    C=[];F=[];Q=[];U=[]
    for (a,b),z in T.items():
        for h in range(z,0) if z<0 else ():
            if h<-3: continue
            n=len(C); o=(a,b,Z0+h); C+=[(o[0]+i,o[1]+j,o[2]+k) for k in(0,1) for i,j in((0,0),(1,0),(1,1),(0,1))]
            for f,mi in(((n+4,n+5,n+6,n+7),0),((n,n+1,n+5,n+4),1),((n+1,n+2,n+6,n+5),1),((n+2,n+3,n+7,n+6),1),((n+3,n,n+4,n+7),1)): F.append(f); Q.append(mi); U+=[(0,0),(1,0),(1,1),(0,1)]
    if F:
        me=bpy.data.meshes.new('comble'); me.from_pydata(C,[],F); uv=me.uv_layers.new(); uv.data.foreach_set('uv',[c for u in U for c in u]); g=lambda t:next(o.data.materials[0] for o in bpy.data.objects if o.name.startswith('decor_'+t)); me.materials.append(g('grass_block_top')); me.materials.append(g('grass_block_side')); me.polygons.foreach_set('material_index',Q); COL.objects.link(bpy.data.objects.new('decor_grass_block_comble',me))
    print('COMBLE',len(F)//5); bpy.context.view_layer.update(); _dg=bpy.context.evaluated_depsgraph_get(); SOL.clear()
combler()
def bo(nom,c,s,tex,rot=(0,0,0),etire=False): return sg.boite(nom,W(*c),s,tex,rot=(rot[0],rot[1],rot[2]+LAC0),etire=etire)
# ---- personnages
P=M['persos']; charger(list(P))
for n,v in P.items():
    if v[0]=='toit':
        k_=M['cam']; cl=W(*k_['loc']); q_=(W(*k_['cib'])-cl).to_track_quat('-Z','Y'); asp=9/16 if FMT=='h' else 16/9; tw=18/k_['lens']*(1 if FMT=='h' else 9/16); hit=None
        for iy in range(5,75):
            d_=q_@Vector(((v[1]-.5)*2*tw,(.5-iy/100)*2*tw*asp,-1)); ok,l,nn,i_,ob_,mm=sc.ray_cast(_dg,cl,d_.normalized())
            if ok and ob_.name.startswith('decor_') and (l-cl).length>14: hit=(l,iy,ob_.name); break
        l=hit[0]+Vector((d_.x,d_.y,0)).normalized()*.5; z=l.z
        for q in range(12):
            ok,l2,nn,i_,ob_,mm=sc.ray_cast(_dg,Vector((l.x,l.y,l.z+6)),Vector((0,0,-1)))
            if ok: z=l2.z; break
        e_=l-W(0,0); fw=W(0,1)-W(0,0); ri=W(1,0)-W(0,0); print('TOIT',n,hit,z); v=(e_.dot(ri),e_.dot(fw),v[2],z-Z0,v[4]); P[n]=v
    x,y,lac=v[:3]; h=v[3] if len(v)>3 else None; q=dict(QUI[n],**(v[4] if len(v)>4 else {})); r=RIG[n]; eq(r,q['eq']); z=solz(x,y) if h is None else h; armer(r,q['prise'],q['pose'],W(x,y,z),LAC0+lac,nom='arme_'+n); print('CROISE',n,croise(r),'sol %.3f'%ps.sol(r,Z0+z),flush=True)
# ---- mur de planches casse
def mur(x0,y0,lac,long,hg,hd):
    ca,sa=math.cos(math.radians(lac)),math.sin(math.radians(lac)); L=lambda u,v:(x0+u*ca-v*sa,y0+u*sa+v*ca); z=solz(x0+1,y0); n=0; T=('spruce_planks','spruce_planks','oak_planks','dark_oak_planks')
    h=.05
    while h<max(hg,hd):
        e=rg.uniform(.24,.33); u1=long*min(1,max(.12,(hg-h)/(hg-hd+1e-6)))*rg.uniform(.86,1.04) if h>hd else long*rg.uniform(.93,1.05); u0=rg.uniform(-.12,.1); m=(u0+u1)/2
        if rg.random()<.1 and u1>1.8:   # planche cassee en deux
            c=rg.uniform(.35,.6)*u1; morceaux=((u0,c-.05,rg.uniform(-1,2)),(c+.08,u1,rg.uniform(-3,-1)))
        else: morceaux=((u0,u1,rg.uniform(-1.2,1.2)),)
        for a,b,pen in morceaux: p=L((a+b)/2,rg.uniform(-.02,.02)); bo('pl%d'%n,(p[0],p[1],z+h+e/2),(b-a,.07,e-.025),rg.choice(T),rot=(0,-pen,lac)); n+=1
        h+=e
    for u,h_,pen in((.05,hg+.35,-3),(long*.36,hg*.93,4),(long*.68,hd+.55,-6),(long*.97,hd+.12,5)):
        p=L(u,-.11); bo('po',(p[0],p[1],z+h_/2),(.2,.16,h_),'stripped_spruce_log',rot=(0,pen,lac))
    p=L(long*.52,-.2); bo('tr',(p[0],p[1],z+.75),(.17,.1,2.4),'stripped_oak_log',rot=(0,52,lac))
mur(*M['mur'])
for x,y,l_,p_,h_ in M.get('supports',()): z=solz(x,y); bo('sup',(x,y,z+h_/2),(l_,p_,h_),'spruce_planks')
# ---- caisses d'armes et de munitions
def pose_arme(nom,x,y,h,lac):
    """arme couchee sur le flanc : face stable de son enveloppe convexe sous le centre de masse, posee exactement a la hauteur h, centree en (x,y)."""
    import bmesh
    a,p=at.importer(COL,nom,nom='pose_'+nom+str(x)); bpy.context.view_layer.update(); O=[o for o in a.children_recursive if o.type=='MESH']
    if nom=='ak47':       # tringles et anneaux de sangle de la crosse : ils tenaient l'arme en l'air
        for o in O:
            bm=bmesh.new(); bm.from_mesh(o.data); L=[f for f in bm.faces if max(abs((o.matrix_world@v.co).y) for v in f.verts)>.045 and max((o.matrix_world@v.co).x for v in f.verts)<-.15]; print('TRINGLES',len(L)); bmesh.ops.delete(bm,geom=L,context='FACES'); bm.to_mesh(o.data); bm.free()
    a.matrix_world=Matrix.Rotation(math.radians(-90),4,'X')@Matrix.Scale(.9,4); bpy.context.view_layer.update()
    V=lambda:[o.matrix_world@v.co for o in O for v in o.data.vertices]
    P_=V(); n=S0=0; cm=Vector((0,0,0))
    for o in O:
        for f in o.data.polygons: cm+=o.matrix_world@f.center*f.area; S0+=f.area
    cm/=S0; bm=bmesh.new(); [bm.verts.new(v) for v in P_]; bm.verts.ensure_lookup_table(); g=bmesh.ops.convex_hull(bm,input=bm.verts,use_existing_faces=False); bm.normal_update(); mieux=None
    for f in bm.faces:
        q=[v.co for v in f.verts]; nn=f.normal.copy(); nn=nn if nn.dot(q[0]-cm)>0 else -nn; pr=cm+nn*(q[0]-cm).dot(nn); m_=(q[0]+q[1]+q[2])/3
        ok=all(((q[(i+1)%3]-q[i]).cross(pr-q[i])).dot((q[1]-q[0]).cross(q[2]-q[0]))>=-1e-9 for i in range(3))
        if ok and (mieux is None or -nn.z>-mieux.z): mieux=nn
    bm.free(); a.matrix_world=mieux.rotation_difference(Vector((0,0,-1))).to_matrix().to_4x4()@a.matrix_world
    a.matrix_world=Matrix.Rotation(math.radians(LAC0+lac),4,'Z')@a.matrix_world; bpy.context.view_layer.update(); P_=V(); c_=[(min(v[i] for v in P_)+max(v[i] for v in P_))/2 for i in(0,1)]; zb=min(v.z for v in P_); w=W(x,y,h)
    a.matrix_world=Matrix.Translation((w.x-c_[0],w.y-c_[1],w.z-zb-.001))@a.matrix_world; bpy.context.view_layer.update(); P_=V(); u=Vector((math.cos(math.radians(LAC0+lac)),math.sin(math.radians(LAC0+lac)),0)); t=[v for v in P_ if v.z-w.z<.004]
    for i in range(12):
        lo,hi=min(v.dot(u) for v in P_),max(v.dot(u) for v in P_); q=[v.z-w.z for o in O for f in o.data.polygons for v in[o.matrix_world@o.data.vertices[j].co for j in f.vertices] if min((o.matrix_world@o.data.vertices[j].co).dot(u) for j in f.vertices)<=lo+(hi-lo)*(i+1)/12 and max((o.matrix_world@o.data.vertices[j].co).dot(u) for j in f.vertices)>=lo+(hi-lo)*i/12]; print('JOUR tranche',i,'%.1f cm'%(100*min(q)))
    print('POSEE',nom,'bascule %.1f deg'%math.degrees(math.acos(max(-1,min(1,-mieux.z)))),'dessous-caisse %.4f m'%(min(v.z for v in P_)-w.z),'longueur %.2f'%(max(v.dot(u) for v in P_)-min(v.dot(u) for v in P_)),'appuis',len(t),'etendue appui %.2f'%(max(v.dot(u) for v in t)-min(v.dot(u) for v in t)),flush=True)
def caisse_armes(x,y,lac,s=(1.15,.62,.5),arme='m16a1'):
    z=solz(x,y); a=math.radians(lac); L=lambda u,v:(x+u*math.cos(a)-v*math.sin(a),y+u*math.sin(a)+v*math.cos(a)); l,p,h=s
    bo('ca',(x,y,z+h/2),(l,p,h),'spruce_planks',rot=(0,0,lac))
    for u in(-l/2,l/2): bo('cb',(*L(u*.97,0),z+h/2),(.07,p+.05,h-.01),'dark_oak_planks',rot=(0,0,lac))
    for w in(.06,h-.06): bo('cc',(x,y,z+w),(l+.03,p+.03,.07),'dark_oak_planks',rot=(0,0,lac))
    if arme: pose_arme(arme,*L(0,-.02),z+h,lac-6)
def boite_mun(x,y,lac,z=None,e=1.):
    z=solz(x,y) if z is None else z; V,V2='#4d5a35','#39442a'
    bo('mu',(x,y,z+.13*e),(.42*e,.2*e,.26*e),V,rot=(0,0,lac)); bo('mv',(x,y,z+.275*e),(.45*e,.23*e,.05*e),V2,rot=(0,0,lac)); bo('mw',(x,y,z+.34*e),(.18*e,.03*e,.03*e),'#22251d',rot=(0,0,lac))
    a=math.radians(lac)
    for u in(-.075,.075): bo('mx',(x+u*e*math.cos(a),y+u*e*math.sin(a),z+.315*e),(.03*e,.03*e,.05*e),'#22251d',rot=(0,0,lac))
    bo('my',(x+.105*e*math.sin(a),y-.105*e*math.cos(a),z+.14*e),(.2*e,.006,.09*e),'#d8b13a',rot=(0,0,lac))
for c in M['caisses']: caisse_armes(*c[:3],**(c[3] if len(c)>3 else {}))
for c in M['munitions']: boite_mun(*c)
sg.boite('socle',(0,0,9-6+M.get('ville_dz',0)/2-5),(129,129,M.get('ville_dz',0)+6),'stone_bricks',etire=False)
# ---- largage : caisse sous parachute en blocs de laine
def parachute(x,y,h,r,coul,e,lac=0,charge=True,pen=0):
    a0=set(bpy.data.objects); n=int(math.ceil(r/e)); V=set()
    for i in range(-n,n+1):
        for j in range(-n,n+1):
            for k in range(0,n+1):
                d=math.sqrt((i*e)**2+(j*e)**2+(k*e*1.45)**2)
                if r-e*1.05<d<=r: V.add((i,j,k))
    for t in(0,1):
        Q=[v for v in V if (int((math.degrees(math.atan2(v[1],v[0]))+360+22.5)//45)%2)==t]; me=bpy.data.meshes.new('para'); C=[];F=[];U=[]
        for i,j,k in Q:
            for f,(dx,dy,dz) in enumerate(((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))):
                if (i+dx,j+dy,k+dz) in V: continue
                ax=(dx,dy,dz); o1=(0,1,0) if dx or dz else (1,0,0); o2=(0,0,1) if not dz else (1,0,0); b=len(C)
                for s1,s2 in((-1,-1),(1,-1),(1,1),(-1,1)): C.append([((i,j,k)[q]+.5*ax[q]+.5*s1*o1[q]+.5*s2*o2[q])*e for q in range(3)])
                F.append((b,b+1,b+2,b+3)); U+=[(0,0),(1,0),(1,1),(0,1)]
        me.from_pydata(C,[],F); uv=me.uv_layers.new(); uv.data.foreach_set('uv',[c for u in U for c in u]); me.materials.append(sg.mat(coul[t])); ob=bpy.data.objects.new('GP_para',me); COL.objects.link(ob); ob.location=(0,0,0)
    bas=-r*1.25; S=.8*r/2.6*1.9
    for q in range(8):
        w=math.radians(45*q+22.5); p=Vector((math.cos(w)*(r-e/2),math.sin(w)*(r-e/2),0)); f=Vector((math.cos(w)*S*.45,math.sin(w)*S*.45,bas)); d=f-p; o=sg.boite('corde',(p+f)/2,(.045*r/2.6,.045*r/2.6,d.length),'#d9cfb4'); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    if charge:
        zc=bas-S/2; sg.boite('lar',(0,0,zc),(S,S,S),M.get('tex_caisse','chipped/_jar:block_barrel_reinforced_birch_crate_side'),etire=True)
        for s1 in(-1,1):
            for s2 in(-1,1): sg.boite('la1',(s1*S/2,s2*S/2,zc),(S*.12,S*.12,S*1.04),'#e08a1e'); sg.boite('la2',(0,s1*S/2,zc+s2*S/2),(S,S*.12,S*.12),'#e08a1e'); sg.boite('la3',(s1*S/2,0,zc+s2*S/2),(S*.12,S,S*.12),'#e08a1e')
    e_=bpy.data.objects.new('largage',None); COL.objects.link(e_)
    for o in set(bpy.data.objects)-a0-{e_}: o.parent=e_
    e_.location=W(x,y,h); e_.rotation_euler=(math.radians(pen),math.radians(pen*.6),math.radians(lac)); return e_,S,bas
la=M['largage']; E_,S_,BAS=parachute(*la['pos'],la['r'],('orange_wool','white_wool'),la['e'],lac=20,pen=6)
for x,y,h,r,co,no in M.get('paras',()):
    p,_,_=parachute(x,y,h,r,co,r/5,lac=30,charge=False)
# ---- helicoptere et avion du pack (Immersive Vehicles, MTS Official Pack)
def mts(nom,png,sans):
    av=set(bpy.data.objects); bpy.ops.wm.obj_import(filepath=f'{D}/mts/{nom}.obj',forward_axis='NEGATIVE_Z',up_axis='Y'); e=bpy.data.objects.new('mts_'+nom,None); COL.objects.link(e)
    m=bpy.data.materials.new('mts_'+png); m.use_nodes=True; nt=m.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{D}/mts/{png}.png'); t.interpolation='Closest'; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.55
    v=sg.mat('#26303a')
    for o in set(bpy.data.objects)-av-{e}:
        if any(s in o.name.lower() for s in sans): bpy.data.objects.remove(o); continue
        o.data.materials.clear(); o.data.materials.append(v if 'wlndow' in o.name.lower() else m); o.parent=e
    return e       # avant = -Y, haut = +Z
def piece(e,c,s,t,rot=(0,0,0)): o=sg.boite('mtp',(0,0,0),s,t,rot=rot); o.parent=e; o.location=c; return o
SANS=('frost','blur','_interior','light','strobe','radio')
def orienter(e,p,k,cap,tang,roul):
    from mathutils import Euler
    e.matrix_world=Matrix.Translation(W(*p))@Matrix.Rotation(math.radians(LAC0+cap),4,'Z')@Euler((math.radians(tang),math.radians(roul),0)).to_matrix().to_4x4()@Matrix.Scale(k,4)
if M.get('helico'):
    # vrai rotor du Bell 206 (propellerrotor206 du pack) a son emplacement du jeu (0, 2.375, 0) tourne de -90 : son arbre descend dans le capot
    w_=math.radians(M['helico'].get('pale',35)); L_=[]
    for l in open(D+'/mts/rotor206.obj'):
        t=l.split()
        if t and t[0] in('v','vn'):
            x,y,z=map(float,t[1:4]); x,y=x*math.cos(w_)-y*math.sin(w_),x*math.sin(w_)+y*math.cos(w_); l='%s %.5f %.5f %.5f\n'%(t[0],x,z+(2.375 if t[0]=='v' else 0),-y)
        if t and t[0] in('mtllib','usemtl'): continue
        L_.append(l)
    open(D+'/mts/rotor206_monte.obj','w').writelines(L_); tx=M['helico'].get('tex','bell206_olive'); e=mts('bell206',tx,SANS); ro=mts('rotor206_monte',tx,('blur',)); ro.parent=e; bpy.context.view_layer.update()
    zz=lambda ob:[(o.matrix_world@v.co) for o in ob for v in o.data.vertices]; cap=max(v.z for v in zz([o for o in e.children if o.name.startswith('fuselage')]) if abs(v.x)<.5 and abs(v.y)<.5); bas=min(v.z for v in zz(ro.children)); print('ROTOR bas arbre %.3f, dessus capot %.3f -> enfonce de %.3f m'%(bas,cap,cap-bas)); orienter(e,*M['helico']['p'])
if M.get('avion'):
    e=mts('trimotor',M['avion'].get('tex','trimotor_white'),SANS)
    for x,z,y in((0,0,4.0),(2.875,0,1.5),(-2.875,0,1.5)):
        piece(e,(x,-y,z),(.95,.7,.95),'#3a3f45'); piece(e,(x,-y-.42,z),(2.5,.05,.2),'#1c1f23',rot=(0,rg.uniform(0,90),0)); piece(e,(x,-y-.45,z),(.25,.2,.25),'#c9ccd0')
    orienter(e,*M['avion']['p'])
# ---- camera
c=bpy.data.objects.new('cam_t',bpy.data.cameras.new('cam_t')); COL.objects.link(c); sc.camera=c; k=M['cam']; c.data.lens=k['lens']; c.data.clip_end=3000; c.data.clip_start=.05; c.location=W(*k['loc']); c.rotation_euler=(W(*k['cib'])-c.location).to_track_quat('-Z','Y').to_euler()
if FMT=='v': c.data.sensor_fit='VERTICAL'; c.data.sensor_height=36
sc.render.resolution_x=LX; sc.render.resolution_y=LX*9//16 if FMT=='h' else LX*16//9; sc.render.resolution_percentage=100
c.data.dof.use_dof=True; c.data.dof.focus_distance=(W(*P['Angellow'][:2],1.4)-c.location).length; c.data.dof.aperture_fstop=k.get('f',7.)
# ---- herbe haute et fleurs (blocs du jeu, en croix)
mh=next(o.data.materials[0] for o in bpy.data.objects if o.name.startswith('decor_') and 'short_grass' in o.name); pris=[(v[0],v[1],.42) for v in P.values()]+[(q[0],q[1],.75) for q in M['caisses']]+[(q[0],q[1],.4) for q in M['munitions']]
cx,cy=k['loc'][:2]; C=[];F=[];U=[];FL=[]
for i in range(-26,27):
    for j in range(-8,34):
        x,y=i*.5+rg.uniform(-.12,.12),j*.5+rg.uniform(-.12,.12)
        if rg.random()>(M.get('dens',.4) if y<7 else .3) or any(math.hypot(x-a,y-b)<r for a,b,r in pris) or math.hypot(x-cx,y-cy)<M.get('herbe_min',2.6) or (x<-1.2 and y<1.6 and rg.random()<.65): continue
        z=solz(x,y); q=rg.random(); w=W(x,y,z); t=rg.uniform(0,1.57); s=rg.uniform(.24,.38); h=rg.uniform(.28,.6)*(.62 if y<1 and abs(x-P['Angellow'][0])<1.2 else 1)
        if q<.06: FL.append((w,t)); continue
        for a in(t,t+1.5708):
            b=len(C); u=Vector((math.cos(a)*s,math.sin(a)*s,0)); C+=[w-u,w+u,w+u+Vector((0,0,h)),w-u+Vector((0,0,h))]; F.append((b,b+1,b+2,b+3)); U+=[(0,0),(1,0),(1,1),(0,1)]
me=bpy.data.meshes.new('herbes'); me.from_pydata(C,[],F); uv=me.uv_layers.new(); uv.data.foreach_set('uv',[v for u in U for v in u]); me.materials.append(mh); COL.objects.link(bpy.data.objects.new('herbes',me))
for n,(w,t) in enumerate(FL):
    nom=('dandelion','poppy','azure_bluet','cornflower')[n%4]; me=bpy.data.meshes.new('fleur'); C=[];F=[]
    for a in(t,t+1.57): u=Vector((math.cos(a)*.3,math.sin(a)*.3,0)); b=len(C); C+=[w-u,w+u,w+u+Vector((0,0,.6)),w-u+Vector((0,0,.6))]; F.append((b,b+1,b+2,b+3))
    me.from_pydata(C,[],F); uv=me.uv_layers.new(); uv.data.foreach_set('uv',[0,0,1,0,1,1,0,1]*2); me.materials.append(sg.mat(nom)); COL.objects.link(bpy.data.objects.new('fleur',me))
# ---- lumiere du jeu (Complementary, module du trailer) : soleil bas et chaud, ciel, nuages, brume, rendu des couleurs
LU=dict(elev=30,vers=(-7,-4.2),ambiant=.42,soleil=1.0,brume=1.0,dist=45,expo=1.0,env={}); LU.update(M.get('lumiere',{}))
for k_,v_ in dict(ECL_AMB=LU['ambiant'],ECL_SOLEIL=LU['soleil'],ECL_BROUILLARD=LU['brume'],ECL_EAU=0,ECL_BLOOM=.35,ECL_BLOOM_SEUIL=1.4,ECL_BLOOM_TAILLE=.8,**LU['env']).items(): os.environ[k_]=str(v_)
sys.path.insert(0,R0+'trailer/scripts/v6'); import eclairage_cu as E
E.CU['ATM_FOG_DISTANCE']=LU['dist']; E.CU['TM_EXPOSURE']*=LU['expo']
v_=W(*LU['vers'])-W(0,0); E.appliquer(sc,COL,elev=LU['elev'],lacet=math.degrees(math.atan2(v_.x,-v_.y)),y_cam=72.)
for x,y,z,cx_,cy_,cz_,en,ta,co in M.get('appoints',()):      # rebonds doux
    l=bpy.data.lights.new('app','AREA'); l.energy=en; l.size=ta; l.color=co; q=bpy.data.objects.new('app',l); COL.objects.link(q); q.location=W(x,y,z); q.rotation_euler=(W(cx_,cy_,cz_)-q.location).to_track_quat('-Z','Y').to_euler()
# ---- explosion et fumees du jeu
import vfx_particules as vp
vp.PLEIN=1.05; vp.AMBIANT[:]=[.8,.78,.76]; F0=M.get('image',8)
for x,y,k_,he in M['explosions']:       # gerbe : plusieurs explosions du jeu d'ages et de tailles differents + blocs de terre projetes
    for i,(dx,dy,dh,pu,ech,f_) in enumerate(((0,0,0,4,.5,3),(-2.3,.8,.6,3,.5,1),(2.1,.6,.9,3,.5,0),(-.7,1.2,2.6,3,.55,-1),(1.0,1.5,3.6,3,.42,-3),(-1.9,1.6,3.4,3,.36,-4),(.2,1.8,5.0,2,.5,-5))):
        vp.explosion_jeu(COL,W(x+dx*k_,y+dy,he+dh*k_),f_,c,puissance=pu,seed=11+i,echelle=ech*k_)
    for i in range(26):
        w_=rg.uniform(.15,2.99); d=rg.uniform(2.2,5.6)*k_; t_=rg.uniform(.16,.42); sg.boite('eclat',W(x+math.cos(w_)*d,y-rg.uniform(0,2.5),he+math.sin(w_)*d*1.05),(t_,)*3,rg.choice(('dirt','dirt','coarse_dirt','stone','oak_planks')),rot=(rg.uniform(0,90),rg.uniform(0,90),rg.uniform(0,90)))
    l=bpy.data.lights.new('exl','POINT'); l.energy=3500*k_; l.color=(1,.5,.16); l.shadow_soft_size=1.5; q=bpy.data.objects.new('exl',l); COL.objects.link(q); q.location=W(x,y-1.5,he+2)
if la.get('fumee',1):
    bpy.context.view_layer.update(); p=E_.matrix_world@Vector((0,0,BAS-S_)); vp.fumee_camp(COL,p,1,12,c,debit=14,signal=False,teinte=(1,.22,.12),echelle=S_*.9,preroll=2,vent=tuple((W(1.0,.2)-W(0,0))[:2]),nom='fum_rouge',seed=4)
sc.frame_set(F0); bpy.context.view_layer.update()
# ---- rendu
sc.render.engine='BLENDER_EEVEE'; ev=sc.eevee; ev.taa_render_samples=EC; ev.use_shadows=True; ev.shadow_resolution_scale=.5
try: ev.use_raytracing=True; ev.ray_tracing_options.resolution_scale='2'; ev.fast_gi_distance=3
except Exception as x_: print(x_)
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_depth='16'
from bpy_extras.object_utils import world_to_camera_view as w2c
Z={}
for n in P:
    r=RIG[n]; h=w2c(sc,c,r.matrix_world@r.pose.bones['Head'].tail); q=[o for o in ps.objets(r) if o.get('arme')]; B=[w2c(sc,c,o.matrix_world@Vector(v)) for o in q for v in o.bound_box]; Z[n]=[min(b.x for b in B),1-max(b.y for b in B),max(b.x for b in B),1-min(b.y for b in B)]; print('CADRE',n,'tete %.2f %.2f'%(h.x,1-h.y),'arme',[round(v,2) for v in Z[n]])
json.dump(Z,open(OUT[:-4]+'_armes.json','w')); sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
if GP:       # gros plan de chaque arme tenue : meme camera, cadre serre
    for n,(a,b,c1,d1) in Z.items():
        if c1-a<.03 or c1<0 or a>1: continue
        ex,ey=(c1-a)*.35+.01,(d1-b)*.55+.02; r=sc.render; r.use_border=True; r.use_crop_to_border=True; X0,X1,Y0,Y1=max(0,a-ex),min(1,c1+ex),max(0,1-d1-ey),min(1,1-b+ey); r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=X0,X1,Y0,Y1
        r.resolution_percentage=min(400,int(100*1400/((X1-X0)*r.resolution_x))); r.filepath=OUT[:-4]+f'_arme_{n}.png'; bpy.ops.render.render(write_still=True)
print('FINI',flush=True)
