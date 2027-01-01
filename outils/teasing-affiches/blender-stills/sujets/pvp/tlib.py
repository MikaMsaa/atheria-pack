# outils de l'affiche du tournoi : personnages des donneurs, equipement Fracture Point, prise en main des armes TaCZ (prises.json)
import bpy,sys,os,json,math
import numpy as np
from mathutils import Vector,Matrix
ICI=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[ICI,ICI+'/../../factions']
import persos as ps, arme_tacz as at
PR=json.load(open(ICI+'/prises.json'))
DON=dict(Angellow=('eniy2','coupeur2'),Foundi=('eniy2','coupeur0'),Eniy=('eniy2','coupeur_chef'),Mika=('paf4b','coupeur2'),Ky0=('paf4b','coupeur0'),KC=('joua','coupeur1'),Straw=('joua','coupeur2'),RD2A=('joua','coupeur3'),M4h=('joua','coupeur0'),Void=('joub','coupeur0'),aka=('joub','coupeur1'),Yannir=('paf4c','coupeur1'),Yuno=('paf4c','coupeur2'))
RIG={}
def charger(noms):
    L={}
    for n in noms: d,f=DON[n]; L.setdefault(d,[]).append(f)
    for d,q in L.items():
        r=ps.charger(bpy.context.scene,d,q)
        for n in noms:
            if DON[n][0]==d: RIG[n]=r[DON[n][1]]
def eq(r,L):
    for q in L:
        t,m=q.split(':'); m,_,tx=m.partition('@'); ps.equiper(r,m,{'gilet':('bipedBody',),'casque':('bipedHead',),'epaules':('bipedRightArm','bipedLeftArm'),'sac':('bipedBody',)}[t],tex=tx or None)
def armer(r,prise,pose,pos,lacet,ech=1.,nom='arme'):
    """pose : jambes, buste, tete, bassin ; l'arme et les deux mains viennent de la prise calculee ; arme parentee a l'os de la main droite."""
    q=PR[prise]; P=dict(pose,repere_mains='buste')
    for k in('main_D','main_G','coude_D','coude_G'): P[k]=q[k]
    # coudes : pole donne dans le repere du buste
    Rt=ps.rot(P.get('buste',(0,0,0)))
    for k in('coude_D','coude_G'): P[k]=tuple(Rt@np.array(P[k]))
    dz=ps.poser(r,P,pos,lacet,ech); bpy.context.view_layer.update(); U=.1
    a,pts=at.importer(bpy.context.scene.collection,q['arme'],nom=nom); bones=at._bones(json.load(open(os.path.join(at.GUNPACK,'geo_models','gun',q['arme']+'_geo.json'),encoding='utf-8'))['minecraft:geometry'][0])
    if q['arme']=='spas_12':   # vis du rail posees dans le vide par la conversion du modele : retirees
        import bmesh
        for ob in a.children:
            if ob.type!='MESH': continue
            bm=bmesh.new(); bm.from_mesh(ob.data); X=ob.matrix_basis.copy(); gp=Vector(pts['poignee']); L=[]
            for f in bm.faces:
                c=(X@f.calc_center_median()-gp)*16
                if max(e.calc_length() for e in f.edges)*16*X.to_scale().x<.42 and 8.<c.x<16. and c.z>2.05: L.append(f)
            Q=[(X@f.calc_center_median()-gp)*16 for f in bm.faces]; E_=sorted(max(e.calc_length() for e in f.edges)*16*X.to_scale().x for f in bm.faces); print('VIS',ob.name,len(L),[(round(min(q[i] for q in Q),1),round(max(q[i] for q in Q),1)) for i in range(3)],E_[:3],E_[len(E_)//2]); bmesh.ops.delete(bm,geom=L,context='FACES'); bm.to_mesh(ob.data); bm.free()
    g=Vector(pts['poignee']); k=16*U   # m de l'arme (1/16 = 1 px) -> unites du rig (.1 = 1 px)
    # poignee dans le repere du corps : Rt autour de la base du buste
    o=np.array(q['poing'])-np.array([0,0,18.]); sx=P.get('decal',0.); o=Rt@o+np.array([sx,0,18.+dz]); R=Rt@np.array(q['R']); pc=np.array([q['P'][0],0,q['P'][1]])
    M=Matrix(R.tolist()).to_4x4(); T=Vector(o*U)-M.to_3x3()@(g*k+Vector(pc*U)); W=r.matrix_world@Matrix.Translation(T)@M@Matrix.Scale(k,4)
    a.parent=r; a.parent_type='BONE'; a.parent_bone='Hand.R'; bpy.context.view_layer.update(); a.matrix_world=W; bpy.context.view_layer.update()
    for c in a.children: c['figurant']=r['figurant']; c['arme']=1
    hd,_=ps.main(r,'D'); hg,_=ps.main(r,'G'); mm=r.matrix_world; vd=mm@Vector((ps_c(P,Rt,q['main_D'],dz,sx)*U)); vg=mm@Vector((ps_c(P,Rt,q['main_G'],dz,sx)*U)); px=U*r.scale[0]
    print('PRISE',nom,q['arme'],'ecart main D %.2f px, main G %.2f px'%((hd-vd).length/px,(hg-vg).length/px),flush=True); return a
def ps_c(P,Rt,c,dz,sx): return Rt@(np.array(c)-np.array([0,0,18.]))+np.array([sx,0,18.+dz])
def bvh(L):
    from mathutils.bvhtree import BVHTree
    dg=bpy.context.evaluated_depsgraph_get(); V,F=[],[]
    for o in L:
        if o.type!='MESH' or o.hide_render: continue
        e=o.evaluated_get(dg); me=e.to_mesh(); k=len(V); V+=[e.matrix_world@v.co for v in me.vertices]; F+=[tuple(k+i for i in q.vertices) for q in me.polygons]; e.to_mesh_clear()
    return BVHTree.FromPolygons(V,F) if F else None
def croise(r):
    """parties du corps et de l'equipement que l'arme touche (hors bras)"""
    O=ps.objets(r); A=bvh([o for o in O if o.get('arme')]); res={}
    for o in O:
        if o.get('arme') or o.type!='MESH' or o.hide_render: continue
        t=bvh([o]); n=len(A.overlap(t)) if t else 0
        if n: res[o.name.split('.')[-1][-34:]]=n
    return res
def coupe():
    for o in bpy.data.objects:
        if o.type=='MESH' and o.name.startswith('decor_'): o.data.polygons.foreach_set('use_smooth',[False]*len(o.data.polygons))
