import bpy,math
from mathutils import Vector
import os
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

sc=bpy.context.scene; os.environ['G2_POTEAUX']='32,37,1,7'; vider_poteaux(sc); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); o=Vector((26.9,2.2,1.5)); c=Vector((31.93,4.06,1.95)); f=(c-o).normalized(); r=f.cross(Vector((0,0,1))).normalized(); u=r.cross(f)
W,H=2160,3840
def tir(px,py):
    d=(f+r*((px/330-.5)*2*18/23*9/16)+u*((.5-py/587)*2*18/23)).normalized(); p=o.copy(); L=[]
    for _ in range(12):
        ok,h,n,i,ob,m=sc.ray_cast(dg,p,d)
        if not ok: break
        L.append((ob.name,tuple(round(q,2) for q in h))); p=h+d*.02
    print('RAY',px,py,L,flush=True)
for px in (192,195,198,201): tir(px,262)
for px in (252,257,261): tir(px,262)
for x in (195,258): tir(x,225 if x<200 else 230)
