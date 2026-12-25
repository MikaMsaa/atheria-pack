# ST_PRE v2 (19/12) : groupes de scene_groupe.py dans le decor C37, en memoire seulement. G2_GROUPE=paf|dock|marche
import sys
_ici=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/factions'
sys.path.insert(0,_ici)
exec(compile(open(_ici+'/portrait.py',encoding='utf8').read(),'portrait.py','exec'))
_choisir=choisir
def prepare(sc):
    for pre in [x for x in os.environ.get('FAC_CACHER','').split(',') if x]:
        for o in sc.objects:
            if o.name.startswith(pre): o.hide_render=True
def chaines(sc):
    """Lanternes du decor : prolonge chaque maillon vertical jusqu'a la lanterne (dessous) et jusqu'a la guirlande (dessus)."""
    import numpy as np, bmesh
    def W(o):
        n=len(o.data.vertices); v=np.empty(n*3,np.float32); o.data.vertices.foreach_get('co',v); M=np.array(o.matrix_world); return v.reshape(-1,3)@M[:3,:3].T+M[:3,3]
    la=sc.objects['decor_lantern']; oc=sc.objects['decor_chain']; w=W(la); tops={}
    for x,y,z in w:
        if -9<x<10 and -5<y<33: k=(math.floor(x),math.floor(y),math.floor(z)); tops[k]=max(tops.get(k,-9),z)
    me=oc.data.copy(); oc.data=me; bm=bmesh.new(); bm.from_mesh(me); uv=bm.loops.layers.uv.active; M=oc.matrix_world; Mi=M.inverted(); n=0; cols=set()
    for f in list(bm.faces):
        p=[M@v.co for v in f.verts]; a=min(q.z for q in p); b=max(q.z for q in p); c=sum(p,Vector())/len(p); k=(math.floor(c.x),math.floor(c.y),round(a)-1)
        if len(p)!=4 or abs(b-a-1)>.02 or k not in tops or max(math.hypot(q.x-c.x,q.y-c.y) for q in p)>.2: continue
        cols.add(k); t=tops[k]; L=list(f.loops); hb=[q.z>a+.5 for q in p]
        bas=[i for i in range(4) if not hb[i]]; pair={i:min((j for j in range(4) if hb[j]!=hb[i]),key=lambda j:(p[i].xy-p[j].xy).length) for i in range(4)}
        for z0,z1,v0,v1 in ((t-.02,a,1-(a-t+.02),1.),(b,b+.5,0.,.5)):
            vs=[bm.verts.new(Mi@Vector((p[i].x,p[i].y,z1 if hb[i] else z0))) for i in range(4)]; g=bm.faces.new(vs); g.material_index=f.material_index; g.smooth=f.smooth; n+=1
            for i,l in enumerate(g.loops):
                lo,hi=(L[pair[i]],L[i]) if hb[i] else (L[i],L[pair[i]]); fr=v1 if hb[i] else v0
                for lay in bm.loops.layers.uv.values(): l[lay].uv=lo[lay].uv.lerp(hi[lay].uv,fr)
                for lay in list(bm.loops.layers.color.values())+list(bm.loops.layers.float_color.values()): l[lay]=L[i][lay]
    bm.to_mesh(me); bm.free(); me.update(); print('G2 chaines : %d lanternes, %d faces ajoutees'%(len(cols),n),flush=True)
def vider_poteaux(sc):
    """G2_POTEAUX=x0,x1,y0,y1 : enleve en memoire les poteaux du decor (tronc + lanterne + socle) dont la colonne est dans ce rectangle."""
    z=os.environ.get('G2_POTEAUX')
    if not z: return
    import numpy as np, bmesh
    x0,x1,y0,y1=[float(q) for q in z.split(',')]; D=[o for o in sc.objects if o.type=='MESH' and o.name.startswith('decor_')]
    def C(o):
        n=len(o.data.polygons); c=np.empty(n*3,np.float32); o.data.polygons.foreach_get('center',c); M=np.array(o.matrix_world); return c.reshape(-1,3)@M[:3,:3].T+M[:3,3]
    col=set()
    for o in D:
        if 'spruce_log' not in o.name: continue
        c=C(o)
        for x,y,h in c[(c[:,0]>x0)&(c[:,0]<x1)&(c[:,1]>y0)&(c[:,1]<y1)&(c[:,2]>1)&(c[:,2]<5)]: col.add((math.floor(x)+.5,round(y)))          # blocs centres sur x+0,5 et y entier
    fait={}
    for o in D:
        c=C(o)
        if not len(c): continue
        ok=np.zeros(len(c),bool)
        for a,b in col: ok|=(abs(c[:,0]-a)<.48)&(abs(c[:,1]-b)<.48)&(c[:,2]>.08)&(c[:,2]<6)
        if not ok.any(): continue
        me=o.data.copy(); o.data=me; bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[bm.faces[i] for i in np.nonzero(ok)[0]],context='FACES'); bm.to_mesh(me); bm.free(); me.update(); fait[o.name]=int(ok.sum())
    print('G2 poteaux',sorted(col),fait,flush=True)
def apres_frame(sc,p):
    sc.frame_set(p['f']); c=p['places']['coupeur_chef']
    if 'R' not in ETAT:
        bpy.context.preferences.view.use_translate_new_dataname=False
        ETAT['O']=[]; degager2(sc); chaines(sc); vider_poteaux(sc); bpy.context.view_layer.update()
        # vehicules du decor (et tout ce qui leur est attache : hayon, roues...) retires de la scene en memoire
        rac=[o for o in sc.objects if o.name.lower().startswith(('pickup','hayon','tailgate','berline','taxi','camion'))]
        fam=set(rac)|{k for o in rac for k in o.children_recursive}
        for o in list(fam):
            for q in list(o.users_collection): q.objects.unlink(o)
        print('G2 vehicules retires',len(fam),sorted(o.name for o in fam)[:20],flush=True)
        dd=bpy.context.evaluated_depsgraph_get(); zs=[]
        for dx in (-2.5,-1,0,1,2.5):
            for dy in (-1.2,0,1.5):
                ori=Vector((c[0]+dx,c[1]+dy,1.2))
                for _ in range(30):
                    ok,lo,nn,i_,ob,m_=sc.ray_cast(dd,ori,Vector((0,0,-1)),distance=4)
                    if not ok: break
                    if not ob.hide_render and nn.z>.7 and max(ob.dimensions.x,ob.dimensions.y)>1.5: zs.append(round(lo.z,3)); break
                    ori=lo-Vector((0,0,.002))
        z=sorted(zs)[len(zs)//2]; print('G2 sol',zs,'->',z,flush=True)
        av=set(bpy.data.objects); import persos as ps, scene_groupe as sg
        C=sg.config(os.environ['G2_GROUPE']); L={}
        for f in C['figs']: L.setdefault(f['don'],[]).append(f['fig'])
        R={d:ps.charger(sc,d,q) for d,q in L.items()}; out=sg.monter(sc,C,R,z=z,ox=c[0],oy=c[1],lac=c[3])
        neufs=[o for o in bpy.data.objects if o not in av]; ETAT['R']=out; ETAT['O']=neufs
        class _G:          # compatible avec choisir() : objets a ne pas compter comme obstacles
            children_recursive=neufs
        ETAT['G']={'tous':(_G,Vector())}
        ETAT['PTS']={n:[r.location.x,r.location.y,z,0] for n,r in out.items()}
        bb=[o for o in neufs if o.type=='MESH' and not o.hide_render]; print('G2 objets',len(neufs),'mailles',len(bb),flush=True)
        # traversees du decor : objets du decor dont la boite entre dans le volume du groupe
        ev=bpy.context.evaluated_depsgraph_get(); nn_={o.name for o in neufs}; touche=set()
        for n,r in out.items():
            for k in range(12):
                a=math.radians(30*k); o_=r.location+Vector((0,0,1.0)); ok,lo,nv,i_,ob,m_=sc.ray_cast(ev,o_,Vector((math.cos(a),math.sin(a),0)),distance=.45)
                if ok and ob.name not in nn_ and not ob.hide_render: touche.add((n,ob.name))
        print('G2 decor a moins de 45 cm',sorted(touche),flush=True)
        ETAT['nn']=nn_
    sc.frame_set(p['f'])
    if p.get('tele'): _choisir(sc,p,dict(ETAT['PTS'],coupeur_chef=[c[0],c[1],ETAT['PTS'][next(iter(ETAT['PTS']))][2],0]))
    ev=bpy.context.evaluated_depsgraph_get(); ori=Vector(p['loc']); gene={}
    for n,r in ETAT['R'].items():          # objet du decor entre la camera et un personnage : retire s'il est petit
        for h in (.4,1.0,1.6):
            for _ in range(6):
                v=r.location+Vector((0,0,h))-ori; ok,lo,nv,i_,ob,m_=sc.ray_cast(ev,ori,v.normalized(),distance=v.length-.4)
                if not ok or ob.name in ETAT['nn'] : break
                o=bpy.data.objects.get(ob.name); gene[ob.name]=gene.get(ob.name,0)+1
                if o is None or max(ob.dimensions)>7 or not o.users_collection: break
                for q in list(o.users_collection): q.objects.unlink(o)
                bpy.context.view_layer.update(); ev=bpy.context.evaluated_depsgraph_get()
    print('G2 devant la camera',p['id'],gene,flush=True)
    for o in ETAT.pop('LUM',[]): bpy.data.objects.remove(o)
    ETAT['LUM']=[]; ch=Vector(c[:3])
    for k,(dx,dy,h,w,col,ta) in enumerate(p.get('lum',[])):
        l=bpy.data.lights.new('FAC_lum%d'%k,'AREA'); l.energy=w; l.color=col; l.size=ta
        o=bpy.data.objects.new('FAC_lum%d'%k,l); sc.collection.objects.link(o); o.location=ch+Vector((dx,dy,h)); o.rotation_euler=(ch+Vector((-.3,.5,1.3))-o.location).to_track_quat('-Z','Y').to_euler(); ETAT['LUM'].append(o)
    bpy.context.view_layer.update()
