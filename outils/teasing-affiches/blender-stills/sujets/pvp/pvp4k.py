# pvp4k.py -- <script d'origine> <reglages.json> <hauteur> <ech> <prefixe> <nom> 0 : rendu d'origine + nettoyage des visages pour la 4K
# Kav : fente de la bouche bouchee ; YEUX=1 bouche aussi les 2 trous des yeux avec les pixels blancs du vrai skin (variante). Wah : eclats du gilet Ratnik qui percent la joue retires.
import sys,os,bpy
A=sys.argv[sys.argv.index('--')+1:]; S=A[0]; sys.argv=['x','--']+A[1:]; ici=os.path.dirname(os.path.abspath(__file__)); __file__=os.path.join(ici,S)
src=open(os.path.join(ici,S),encoding='utf8').read(); M_='INFO={}; TRA={}'; assert src.count(M_)==1; src=src.replace(M_,'corriger(); '+M_)
def corriger():
    import numpy as np,bmesh
    from mathutils import Vector
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); plus=[]
    def plan(r,nom):   # face avant du visage : uv -> monde (moindres carres)
        o=next(o for o in ps.objets(r) if o.name==nom); e=o.evaluated_get(dg); me=e.data; uv=me.uv_layers.active.data; T=[]
        f0=max(me.polygons,key=lambda f:f.area); n0=f0.normal.copy()
        for f in me.polygons:
            if f.normal.dot(n0)>.999 and abs((f.center-f0.center).dot(n0))<.002: T+=[(uv[l].uv[0]%1.0,uv[l].uv[1]%1.0,*(e.matrix_world@me.vertices[me.loops[l].vertex_index].co)) for l in f.loop_indices]
        T=np.array(T); X=np.c_[T[:,:2],np.ones(len(T))]; C,*_=np.linalg.lstsq(X,T[:,2:],rcond=None); print('PLAN',nom,len(T),'ecart max %.5f'%np.abs(X@C-T[:,2:]).max(),'uv',T[:,:2].min(0)*64,T[:,:2].max(0)*64)
        return o,C,(e.matrix_world.to_3x3()@n0).normalized()
    if 'Kav' in RIG:
        r=RIG['Kav']; o,C,n=plan(r,'coupeur2_BPS v4 - mesh face')
        Z=[('visage',8,8,16,16)] if os.environ.get('YEUX')=='1' else [('bouche',10,14,14,16)]
        for nom,x0,y0,x1,y1 in Z:
            q=[(x0/64,1-y1/64),(x1/64,1-y1/64),(x1/64,1-y0/64),(x0/64,1-y0/64)]; P=[Vector(np.array([u,v,1.])@C)+n*.0006 for u,v in q]
            if (P[1]-P[0]).cross(P[2]-P[0]).dot(n)<0: q.reverse(); P.reverse()
            m=bpy.data.meshes.new('bouche_trou_'+nom); m.from_pydata(P,[],[(0,1,2,3)]); L=m.uv_layers.new(name=o.data.uv_layers.active.name)
            for i,t in enumerate(q): L.data[i].uv=t
            m.materials.append(o.material_slots[0].material); b=bpy.data.objects.new('coupeur2_bouche_trou_'+nom,m); COL.objects.link(b); plus.append((r,b)); print('BOUCHE',nom,[tuple(round(c,3) for c in p) for p in P])
    if 'Wah' in RIG:
        r=RIG['Wah']; o,C,n=plan(r,'coupeur1_BPS v4 - mesh face'); bas=[Vector(np.array([u/64,1-16/64,1.])@C) for u in(8,16)]; haut=Vector(np.array([8/64,1-8/64,1.])@C)-bas[0]; haut.normalize(); g=next(o for o in ps.objets(r) if o.name.endswith('ratnik_variant_bipedBody')); I=g.matrix_world.inverted()
        bm=bmesh.new(); bm.from_mesh(g.data); bm.faces.ensure_lookup_table(); vus=set()
        cl=lambda v:tuple(round(c,4) for c in v.co); V_={cl(v) for i in(211,187) for v in bm.faces[i].verts}; F={f for f in bm.faces if any(cl(v) in V_ for v in f.verts)}; print('PIECE',len(F))   # les faces ne sont pas soudees : voisines par position
        no=I.to_3x3()
        for co,nr in((bas[0]-n*.001,n),(bas[0],haut)):
            nl=(g.matrix_world.to_3x3().transposed()@nr).normalized(); geo=list(F)+list({e for f in F for e in f.edges})+list({v for f in F for v in f.verts}); R_=bmesh.ops.bisect_plane(bm,geom=geo,plane_co=I@co,plane_no=nl,dist=1e-6); F={x for x in R_['geom'] if isinstance(x,bmesh.types.BMFace)}
        sup=[f for f in F if (g.matrix_world@f.calc_center_median()-(bas[0]-n*.001)).dot(n)>0 and (g.matrix_world@f.calc_center_median()-bas[0]).dot(haut)>0]; print('ECLATS',len(F),'->',len(sup),'retires'); bmesh.ops.delete(bm,geom=sup,context='FACES'); bm.to_mesh(g.data); bm.free()
    if plus:
        v=ps.objets; ps.objets=lambda r,*a,**k:list(v(r,*a,**k))+[b for q,b in plus if q is r]
    bpy.context.view_layer.update()
exec(compile(src,S,'exec'),globals())
