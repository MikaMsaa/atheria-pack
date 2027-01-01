s=open('pvp3.py',encoding='utf8').read()
a=s.index("def doigts(r,q):"); b=s.index("def tringles(a):")
new='''def doigts(r,q):   # etape 4 : main ouverte (bloc paume + 4 doigts cote a cote a 3 phalanges + pouce), paume vers la camera, teinte de la peau du visage
    D=q['doigts']; b=r.pose.bones['Bottom Arm.L']; h=ps.main(r,'G')[0]; px=.1*r.scale[0]; f=(r.matrix_world.to_3x3()@(b.tail-b.head)).normalized(); O=r.matrix_world.translation
    dg=bpy.context.evaluated_depsgraph_get(); V=[o.matrix_world@v.co for o in ps.objets(r) if o.type=='MESH' and not o.hide_render and not o.get('arme') for v in o.evaluated_get(dg).data.vertices]; V=[v for v in V if (v-h).length<5*px]; e=max((v-h).dot(f) for v in V)
    C=O+Vector(q['cam']['loc']); T=h+f*(e+D.get('sort',.3)*px); n=(C-T).normalized(); n=(n+Vector(D.get('incl',(0,0,0)))).normalized(); UP=(Vector((0,0,1))-n*n.z).normalized(); A=UP.cross(n).normalized(); g=math.radians(D.get('roulis',0)); UP,A=UP*math.cos(g)+A*math.sin(g),A*math.cos(g)-UP*math.sin(g)
    t=D.get('taille',1.)*px; T=T+UP*D.get('haut',1.)*px+A*D.get('cote',0)*px; print('MAIN4 bout %.2f'%(e/px),'f',f,'n',n)
    lin=lambda c:tuple((((v/255+.055)/1.055)**2.4 if v>10 else v/3294) for v in c); K=[lin(c) for c in((0x51,0x38,0x3a),(0x4e,0x34,0x35),(0x45,0x2d,0x2c),(0x5a,0x40,0x41))]; gl=D.get('clair',1.)
    def bloc(c,x,y,z,l,k):   # c = centre, axes x,y,z, dimensions l (px main)
        bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; W=(Matrix((x*l[0]*t,y*l[1]*t,z*l[2]*t)).transposed()).to_4x4(); W.translation=c; o.matrix_world=W; m=bpy.data.materials.new('main4'); m.use_nodes=True; B=m.node_tree.nodes['Principled BSDF']; B.inputs['Base Color'].default_value=(*[v*gl for v in K[k]],1); B.inputs['Roughness'].default_value=.9; o.data.materials.append(m); o['figurant']=r['figurant']; o.name='main4'
    bloc(T,A,UP,n,(4.1,3.5,1.3),1); bloc(T-A*1.15*t-UP*.55*t+n*.72*t,A,UP,n,(1.6,2.1,.35),3); bloc(T+A*1.25*t-UP*.55*t+n*.70*t,A,UP,n,(1.3,2.1,.25),0)   # paume, base du pouce, talon
    PL=D.get('plie',(8,24,42)); LG=((1.15,.95,.75),(1.35,1.1,.85),(1.3,1.05,.8),(1.0,.8,.65))   # index (cote pouce) -> auriculaire
    for i in range(4):
        u=i-1.5; c=T+A*u*1.04*t+UP*1.7*t; ev_=math.radians(u*D.get('ecart',5)); U0=UP*math.cos(ev_)+A*math.sin(ev_); X=A*math.cos(ev_)-UP*math.sin(ev_)
        for j in range(3):
            w=math.radians(PL[j]+(3 if i==3 else 0)); d=U0*math.cos(w)+n*math.sin(w); z=n*math.cos(w)-U0*math.sin(w); L=LG[i][j]; bloc(c+d*L*.5*t,X,d,z,(.88-.04*j,L+.12,.92-.05*j),(0,1,3)[j]); c=c+d*L*t
    c=T-A*1.75*t-UP*.75*t+n*.25*t
    for j,(gx,gu,gn,L) in enumerate(((.80,.58,.22,1.55),(.45,.82,.36,1.15))):
        d=(-A*gx+UP*gu+n*gn).normalized(); z=(n-d*n.dot(d)).normalized(); x=d.cross(z); bloc(c+d*L*.5*t,x,d,z,(1.05-.07*j,L+.15,1.0-.06*j),(0,3)[j]); c=c+d*L*t
def ecusson(r):   # carre clair de l'epaule gauche (pixels sable du skin) ramene au brun-vert de la manche, sur les faces du bras gauche seulement
    G={}
    for o in ps.objets(r):
        if o.type!='MESH' or '_FP_' in o.name or o.get('arme'): continue
        for sl in o.material_slots:
            m=sl.material; im=next((q.image for q in m.node_tree.nodes if q.type=='TEX_IMAGE' and q.image),None) if m and m.use_nodes else None
            if im: G.setdefault(im.name,(im,[]))[1].append(o.name)
    for im,L in G.values():
        w_,h_=im.size; P=np.array(im.pixels[:]).reshape(h_,w_,4); E=np.round(P[...,:3]*255); k=max(1,w_//64); N=0
        for c,d in(((0xae,0x9c,0x6e),(0x4a,0x43,0x33)),((0x92,0x80,0x5a),(0x45,0x3e,0x30)),((0x7c,0x6a,0x4b),(0x40,0x38,0x2c))):
            M=np.abs(E-np.array(c)).max(-1)<=3; Y,X=np.nonzero(M); N+=len(Y); print('ECUSSON',im.name,(w_,h_),len(Y),[(int(x),int(h_-1-y)) for x,y in list(zip(X,Y))[:6]]); P[M,:3]=np.array(d)/255
        if N: im.pixels=P.ravel().tolist(); im.update()
    print('ECUSSON objets',{k_:v_[1][:4] for k_,v_ in G.items()})
'''
s=s[:a]+new+s[b:]
s=s.replace("n=='Wah' and clair(r);","n=='Wah' and (clair(r),ecusson(r));")
open('pvp4.py','w',encoding='utf8').write(s)
m=open('mise4.py',encoding='utf8').read()
m=m.replace("doigts=1","doigts=dict(taille=.85,roulis=8)").replace("main_G=(5.2,-12.6,16.9)","main_G=(8.6,-11.2,17.2)").replace('h4.json','h5.json').replace('h4v.json','h5v.json')
open('mise5.py','w',encoding='utf8').write(m)
e=open('ess4.sh').read().replace('mise4','mise5').replace('pvp3','pvp4').replace('h4.json','h5.json').replace('CLAIR','CLAIR|ECUSSON|MAIN4'); open('ess5.sh','w',newline='\n').write(e)
import cv2,numpy as np,json
a=cv2.imread('essais/f1_Kav_amb.png',-1); I=json.load(open('essais/f1_info.json'))['Kav']; print(a.shape)
H=a.shape[0]; k=1.18*1080/H; col=np.nonzero((a[:int(H*.72),:,3]>30000).any(0))[0]; ox=.874*1920-I['tete'][0]*a.shape[1]*k; print('Kav bords px',ox+col[0]*k,ox+col[-1]*k)
