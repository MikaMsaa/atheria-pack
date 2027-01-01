# ST_PRE PAF v4 : portrait2.py + controles : corps qui se traversent (BVH des maillages poses) et part visible de chaque visage
exec(compile(open(r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/factions/portrait2.py',encoding='utf8').read(),'portrait2.py','exec'))
_af=apres_frame
def apres_frame(sc,p):
    for q in p.get('sans',[]):          # personnage du decor coupe par le cadre : retire de la scene en memoire
        T=[o for o in sc.objects if o.name==q or o.name.startswith(q+'_')]; T=set(T)|{k for o in T for k in o.children_recursive}
        for o in T:
            for c in list(o.users_collection): c.objects.unlink(o)
        print('G2 SANS',q,len(T),flush=True)
    _af(sc,p)
    from mathutils.bvhtree import BVHTree
    import persos as ps
    dg=bpy.context.evaluated_depsgraph_get(); R=ETAT['R']
    if 'BV' not in ETAT:
        B={}
        for n,r in R.items():
            V,F=[],[]
            for o in ps.objets(r):
                if o.type!='MESH' or o.hide_render: continue
                e=o.evaluated_get(dg); me=e.to_mesh(); k=len(V); V+=[e.matrix_world@v.co for v in me.vertices]; F+=[tuple(k+i for i in q.vertices) for q in me.polygons]; e.to_mesh_clear()
            B[n]=BVHTree.FromPolygons(V,F)
        N=list(B); ETAT['BV']=1; x=[(a,b,len(B[a].overlap(B[b]))) for i,a in enumerate(N) for b in N[i+1:]]; print('G2 CORPS TRAVERSES',[q for q in x if q[2]],flush=True)
    L=Vector(p['loc']); res={}
    for n,r in R.items():
        M=r.matrix_world@r.pose.bones['Head'].matrix; a=M.translation; ax=(M.to_3x3()@Vector((0,1,0))).normalized(); c=a+ax*.25          # os Head : base du cou vers le haut
        lat=ax.cross((L-c).normalized()).normalized(); vu=0; qui={}
        for i in(-.17,-.06,.06,.17):
            for j in(-.17,-.06,.06,.17):
                q=c+lat*i+ax*j; d=(q-L).normalized(); ok,lo,nn,i_,ob,m_=sc.ray_cast(dg,L,d,distance=(q-L).length+.3)
                w=ob.get('figurant') if ok else None
                if w==r['figurant']: vu+=1
                else: qui[str(w or (ob.name if ok else None))]=qui.get(str(w or (ob.name if ok else None)),0)+1
        res[n]=(vu,qui) if qui else vu
    print('G2 VISAGES %s : %d/%d au moins 12/16 ; %s'%(p['id'],sum((v if isinstance(v,int) else v[0])>=12 for v in res.values()),len(res),{k:v for k,v in res.items() if v!=16}),flush=True)
