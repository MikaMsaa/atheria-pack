s=open('pvp4.py',encoding='utf8').read()
fn='''def m67(r,g):   # vraie grenade M67 du pack (LesRaisins Tactical : geo + texture) ; repere : x = levier, z haut, -y = goupille ; g = m par px du modele
    R_=ICI_+'/m67/assets/lrtactical/'; geo=json.load(open(R_+'geo_models/throwable/m67_grenade_geo.json',encoding='utf8'))['minecraft:geometry'][0]; W_,H_=geo['description']['texture_width'],geo['description']['texture_height']; bo=at._bones(geo); V,F,UV=[],[],[]
    for bn in('base','ring'):
        Mb=at._matrice_os(bo,bn)
        for c in bo[bn]['cubes']:
            o_,s_=c['origin'],c['size']; inf=c.get('inflate',0.); a=Vector((-(o_[0]+s_[0]),o_[1],o_[2]))-Vector((inf,)*3); b=Vector((-o_[0],o_[1]+s_[1],o_[2]+s_[2]))+Vector((inf,)*3)
            M=Mb@(at._autour(at._bb(c.get('pivot',[0,0,0])),at._rot_bb(c['rotation'])) if c.get('rotation') else Matrix.Identity(4))
            for n_,f in c['uv'].items():
                u,v=f['uv']; du,dv=f.get('uv_size',[0,0])
                if du==0 or dv==0: continue
                i0=len(V); V+=[(lambda p:(p.x*g,-p.z*g,p.y*g))(M@Vector(p)) for p in at.FACES[n_](a,b)]; F.append((i0,i0+1,i0+2,i0+3)); UV.append([(u/W_,1-v/H_),((u+du)/W_,1-v/H_),((u+du)/W_,1-(v+dv)/H_),(u/W_,1-(v+dv)/H_)])
    me=bpy.data.meshes.new('m67'); me.from_pydata(V,[],F); l=me.uv_layers.new()
    for i,p in enumerate(me.polygons):
        for k,li in enumerate(p.loop_indices): l.data[li].uv=UV[i][k]
    m=bpy.data.materials.new('m67'); m.use_nodes=True; nt=m.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.interpolation='Closest'; t.image=bpy.data.images.load(R_+'textures/throwable/m67_uv.png'); B=nt.nodes['Principled BSDF']; nt.links.new(t.outputs['Color'],B.inputs['Base Color']); nt.links.new(t.outputs['Alpha'],B.inputs['Alpha']); B.inputs['Roughness'].default_value=.5; me.materials.append(m)
    o=bpy.data.objects.new('m67',me); COL.objects.link(o); o['figurant']=r['figurant']; o['grenade']=1; return o
def main_grenade(r,q):   # la main gauche tient la M67 vers l'objectif : paume derriere, 4 doigts enroules par la droite de l'image, pouce sur le levier
    from mathutils.bvhtree import BVHTree
    D=q['doigts']; b=r.pose.bones['Bottom Arm.L']; h=ps.main(r,'G')[0]; px=.1*r.scale[0]; f=(r.matrix_world.to_3x3()@(b.tail-b.head)).normalized(); O=r.matrix_world.translation
    dg=bpy.context.evaluated_depsgraph_get(); V=[o.matrix_world@v.co for o in ps.objets(r) if o.type=='MESH' and not o.hide_render and not o.get('arme') for v in o.evaluated_get(dg).data.vertices]; V=[v for v in V if (v-h).length<5*px]; e=max((v-h).dot(f) for v in V)
    C=O+Vector(q['cam']['loc']); T=h+f*(e+D.get('sort',.3)*px); n=((C-T).normalized()+Vector(D.get('incl',(0,0,0)))).normalized(); UP=(Vector((0,0,1))-n*n.z).normalized(); A=UP.cross(n).normalized(); an=math.radians(D.get('roulis',0)); UP,A=UP*math.cos(an)+A*math.sin(an),A*math.cos(an)-UP*math.sin(an)
    t=D.get('taille',.55)*px; g=D.get('gren',.68)*px; T=T+UP*D.get('haut',0.)*px+A*D.get('cote',0)*px
    lin=lambda c:tuple(((v/255+.055)/1.055)**2.4 for v in c); K=[lin(c) for c in((0x51,0x38,0x3a),(0x4e,0x34,0x35),(0x45,0x2d,0x2c),(0x5a,0x40,0x41))]; gl=D.get('clair',1.)
    def bloc(c,x,y,z,l,k):
        bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; W=(Matrix((x*l[0],y*l[1],z*l[2])).transposed()).to_4x4(); W.translation=c; o.matrix_world=W; m=bpy.data.materials.new('main4'); m.use_nodes=True; B=m.node_tree.nodes['Principled BSDF']; B.inputs['Base Color'].default_value=(*[v*gl for v in K[k]],1); B.inputs['Roughness'].default_value=.9; o.data.materials.append(m); o['figurant']=r['figurant']; o.name='main4'
    def os_(p,q_,dehors,la,ep,k):   # phalange de p a q_, face interne tournee vers la grenade
        d=(q_-p).normalized(); z=(dehors-d*dehors.dot(d)).normalized(); bloc((p+q_)/2,d.cross(z),d,z,(la,(q_-p).length+ep*.45,ep),k)
    gr=m67(r,g); ph=math.radians(D.get('levier',-20)); X=n*math.cos(ph)+A*math.sin(ph); Yb=UP.cross(X); hb=1.75   # hauteur du milieu du corps (px modele)
    pre=BVHTree.FromPolygons([v.co.copy() for v in gr.data.vertices],[tuple(p.vertices) for p in gr.data.polygons]); R3=Matrix((X,Yb,UP)).transposed()
    def poser_g(G): W=R3.to_4x4(); W.translation=G-UP*hb*g; gr.matrix_world=W; return W
    W=poser_g(T+n*3*px); I=W.inverted(); ray=lambda o,d:(lambda k:None if k[0] is None else W@k[0])(pre.ray_cast(I@o,(I.to_3x3()@d).normalized()))
    G=T+n*3*px; back=max((ray(G-n*4*px+UP*u*g+A*a*g,n)-G).dot(-n) for u in(-.6,0,.6) for a in(-.5,0,.5) if ray(G-n*4*px+UP*u*g+A*a*g,n)); G2=T+n*(.6*t+back); W=poser_g(G2); I=W.inverted(); G=G2
    bloc(T-A*.2*t,A,UP,n,(3.5*t,4.1*t,1.2*t),1)
    def pt(th,u,ep):
        rr=0
        for dt in range(-24,25,6):
            a=math.radians(th+dt); d=A*math.cos(a)+n*math.sin(a); o=G+UP*u+d*5*px; k=ray(o,-d); rr=max(rr,(k-G-UP*u).dot(d)*math.cos(math.radians(dt))) if k else rr
        a=math.radians(th); return G+UP*u+(A*math.cos(a)+n*math.sin(a))*(rr+ep/2)
    for i in range(4):
        u=(1.5-i)*1.03*t+D.get('doigt_h',-.15)*g; ep=(.90,.95,.93,.80)[i]*t; P=[T+A*1.35*t+UP*u+n*.05*t]+[pt(th,u,ep) for th in((-8,34,68),(-8,36,74),(-8,36,72),(-8,32,62))[i]]
        for j in range(3): os_(P[j],P[j+1],((P[j]+P[j+1])/2-G-UP*u),.94*t,ep*(1-.04*j),(0,1,3)[j])
    k=ray(G+UP*5*px+A*D.get('p1',(1.15,.35))[0]*g+n*D.get('p1',(1.15,.35))[1]*g,-UP); P1=k+UP*.5*t; tp=D.get('p2',(.30,1.35)); k2=ray(G+n*5*px+A*tp[0]*g+UP*tp[1]*g,-n); P2=k2+n*.45*t; print('POUCE',(P1-G)/g,(P2-G)/g)
    P0=T+UP*1.75*t+A*.35*t+n*.2*t; os_(P0,P1,UP,1.08*t,1.0*t,0); os_(P1,P2,(UP*.6+n+A*.3).normalized(),1.0*t,.9*t,3)
    dg=bpy.context.evaluated_depsgraph_get(); print('GRENADE paume',back/px,'dist camera %.3f'%(C-G).length)
'''
i=s.index("def ecusson(r):"); s=s[:i]+fn+s[i:]
s=s.replace("q.get('doigts') and doigts(r,q)","q.get('doigts') and (main_grenade if q['doigts'].get('gren') else doigts)(r,q)")
s=s.replace("import tlib; from tlib import *","ICI_=os.path.dirname(os.path.abspath(__file__)); import tlib; from tlib import *")
s=s.replace("for v_ in(0,1):","for v_ in(0,1,2):").replace("(v_,v_,v_,1)","((0,0,0,1),(1,1,1,1),(1,0,0,1))[v_]").replace("PLAT[1 if o.get('arme') else 0]","PLAT[1 if o.get('arme') else 2 if o.get('grenade') else 0]")
open('pvp4.py','w',encoding='utf8').write(s)
m=open('monter5.py',encoding='utf8').read()
x="    return np.clip(o,0,1),a\n"; assert x in m
m=m.replace(x,'''    g_=p.get('grenade')
    if g_:   # grenade : garde son vert olive, lisere clair, detachee de la main
        z=cv2.imread(f'{PX[n]}_{n}_masque.png',-1).astype(np.float32)/65535; z=np.clip(z[...,2]-z[...,1],0,1)*a; h=f_ech(l); al=lire(n,'amb')[0]**(1/2.2)
        sh=np.clip(lum(s)*g_.get('lum',1.5)+.10,0,1); ov=np.clip(al/np.maximum(lum(al),.03)[...,None],.3,1.9)**g_.get('satur',1.5); ov/=np.maximum(lum(ov),.05)[...,None]; og=np.clip(ov*sh[...,None],0,1)*g_.get('part',.7)+rampe(c,sh)*(1-g_.get('part',.7))
        og=1-(1-og)*(1-rampe(c,np.full_like(l,.88))*np.clip(li*g_.get('lisere',1.2)-.05,0,.8)[...,None]); og=og*(1-(e*np.clip((lum(og)-.25)/.3,0,1)*.45)[...,None])
        di=lambda k:cv2.dilate(z,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*max(1,int(round(k*h)))+1,)*2)); om=np.clip(cv2.GaussianBlur(z,(0,0),8*h)*1.4,0,1)*(1-z); o=o*(1-om*.5)[...,None]; o=o*(1-z[...,None])+og*z[...,None]; bo=np.clip(z-cv2.erode(z,np.ones((3,3)),iterations=max(1,int(round(1.6*h)))),0,1); o=o+(rampe(c,np.full_like(l,.86))-o)*(bo*.75)[...,None]
'''+x); open('monter5.py','w',encoding='utf8').write(m)
m=open('mont5.py',encoding='utf8').read().replace("G=dict(fond=.80,","G=dict(fond=.80,grenade=dict(part=.7),"); open('mont5.py','w',encoding='utf8').write(m)
import re
e=open('mise5.py',encoding='utf8').read(); e=re.sub(r"doigts=dict\(.*?\)\),","doigts=dict(gren=.68,taille=.56,roulis=-10,sort=.6,haut=.3,cote=-.3,clair=.6,incl=(0,0,-.25)),",e); assert 'gren=' in e; open('mise5.py','w',encoding='utf8').write(e)
